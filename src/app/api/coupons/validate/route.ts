import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requireCustomerSession } from "@/lib/auth/session";
import { evaluateCouponDiscount } from "@/lib/pricing/calculator";
import type { Coupon } from "@/lib/types/database";

export async function POST(request: NextRequest) {
  try {
    const session = await requireCustomerSession();
    const supabase = await createServerSupabaseClient();
    if (!supabase) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

    const { code, subtotal } = (await request.json()) as { code?: string; subtotal?: number };
    const cleanCode = code?.trim().toUpperCase();
    if (!cleanCode) {
      return NextResponse.json({ error: "Please enter a coupon code." }, { status: 400 });
    }

    const { data: couponRow } = await supabase
      .from("coupons")
      .select("*")
      .eq("code", cleanCode)
      .maybeSingle();

    if (!couponRow) {
      return NextResponse.json({ error: `Coupon "${cleanCode}" was not found.` }, { status: 404 });
    }

    const coupon = couponRow as Coupon;
    const { count: usedByUser } = await supabase
      .from("coupon_usage")
      .select("id", { count: "exact", head: true })
      .eq("coupon_id", coupon.id)
      .eq("user_id", session.userId);

    if ((usedByUser ?? 0) >= coupon.per_user_limit) {
      return NextResponse.json(
        { error: `You have already redeemed "${cleanCode}" the maximum allowed times.` },
        { status: 400 }
      );
    }

    const result = evaluateCouponDiscount(Number(subtotal ?? 0), coupon);
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      valid: true,
      coupon: {
        code: coupon.code,
        description: coupon.description,
        discountType: coupon.discount_type,
        discountValue: coupon.discount_value,
      },
      discountAmount: result.discountAmount,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Coupon validation failed";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 500 });
  }
}

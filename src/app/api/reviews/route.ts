import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireCustomerSession } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const reviewSchema = z.object({
  productId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(120).optional(),
  comment: z.string().min(10).max(1500),
});

export async function POST(request: NextRequest) {
  try {
    const session = await requireCustomerSession();
    const supabase = await createServerSupabaseClient();
    if (!supabase) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

    const body = await request.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please provide a valid rating and review comment." }, { status: 400 });
    }

    // Verify customer actually has a delivered order containing this product
    const { data: deliveredOrder } = await supabase
      .from("orders")
      .select("id, order_items!inner(product_id)")
      .eq("user_id", session.userId)
      .eq("order_status", "delivered")
      .eq("order_items.product_id", parsed.data.productId)
      .limit(1)
      .maybeSingle();

    if (!deliveredOrder) {
      return NextResponse.json(
        { error: "Only verified purchasers with a delivered order for this saree can leave a review." },
        { status: 403 }
      );
    }

    const { error } = await supabase.from("reviews").insert({
      product_id: parsed.data.productId,
      user_id: session.userId,
      order_id: deliveredOrder.id,
      rating: parsed.data.rating,
      title: parsed.data.title ?? null,
      comment: parsed.data.comment,
      is_verified_purchase: true,
      status: "pending",
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      ok: true,
      message: "Thank you! Your verified review has been submitted for approval.",
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to submit review";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 500 });
  }
}

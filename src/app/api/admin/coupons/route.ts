import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { handleAdminApiError, logAdminAction } from "@/lib/admin/audit";

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminSession();
    const body = (await request.json()) as Record<string, unknown>;
    const supabase = createServiceRoleClient();

    const payload = {
      ...body,
      code: String(body.code || "").trim().toUpperCase(),
    };

    const { data, error } = await supabase.from("coupons").insert(payload).select("*").single();
    if (error) throw new Error(error.message);

    await logAdminAction({
      adminUserId: admin.userId,
      action: "create_coupon",
      entityType: "coupon",
      entityId: data.id,
      details: { code: data.code },
    });

    return NextResponse.json({ coupon: data }, { status: 201 });
  } catch (err) {
    return handleAdminApiError(err);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdminSession();
    const body = (await request.json()) as { id?: string; [key: string]: unknown };
    if (!body.id) throw new Error("Coupon id is required");
    const { id, ...updates } = body;
    const supabase = createServiceRoleClient();

    const { error } = await supabase.from("coupons").update(updates).eq("id", id);
    if (error) throw new Error(error.message);

    await logAdminAction({
      adminUserId: admin.userId,
      action: "update_coupon",
      entityType: "coupon",
      entityId: id,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleAdminApiError(err);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await requireAdminSession();
    const id = request.nextUrl.searchParams.get("id");
    if (!id) throw new Error("Coupon id is required");
    const supabase = createServiceRoleClient();

    const { error } = await supabase.from("coupons").delete().eq("id", id);
    if (error) throw new Error(error.message);

    await logAdminAction({
      adminUserId: admin.userId,
      action: "delete_coupon",
      entityType: "coupon",
      entityId: id,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleAdminApiError(err);
  }
}

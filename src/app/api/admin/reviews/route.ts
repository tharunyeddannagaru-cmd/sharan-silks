import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { handleAdminApiError, logAdminAction } from "@/lib/admin/audit";

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdminSession();
    const { id, status } = (await request.json()) as { id?: string; status?: "approved" | "rejected" | "pending" };
    if (!id || !status) throw new Error("Review id and status are required");

    const supabase = createServiceRoleClient();
    const { error } = await supabase.from("reviews").update({ status }).eq("id", id);
    if (error) throw new Error(error.message);

    await logAdminAction({
      adminUserId: admin.userId,
      action: "moderate_review",
      entityType: "review",
      entityId: id,
      details: { status },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleAdminApiError(err);
  }
}

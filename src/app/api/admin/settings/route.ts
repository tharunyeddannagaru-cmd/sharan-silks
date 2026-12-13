import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { handleAdminApiError, logAdminAction } from "@/lib/admin/audit";
import type { UserRole } from "@/lib/types/database";

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdminSession();
    const body = (await request.json()) as {
      settings?: Record<string, unknown>;
      roleAssignment?: { userId: string; role: UserRole; isActive: boolean };
    };

    const supabase = createServiceRoleClient();

    if (body.settings) {
      const { error } = await supabase
        .from("store_settings")
        .update({ ...body.settings, updated_by: admin.userId })
        .eq("singleton_key", "default");
      if (error) throw new Error(error.message);

      await logAdminAction({
        adminUserId: admin.userId,
        action: "update_store_settings",
        entityType: "store_settings",
        entityId: "default",
      });
    }

    if (body.roleAssignment) {
      if (!admin.roles.includes("super_admin") && !admin.roles.includes("admin")) {
        return NextResponse.json({ error: "Only admins can assign roles." }, { status: 403 });
      }
      const { userId, role, isActive } = body.roleAssignment;
      const { error } = await supabase.from("user_roles").upsert(
        {
          user_id: userId,
          role,
          is_active: isActive,
          assigned_by: admin.userId,
        },
        { onConflict: "user_id,role" }
      );
      if (error) throw new Error(error.message);

      await logAdminAction({
        adminUserId: admin.userId,
        action: "assign_user_role",
        entityType: "user_roles",
        entityId: userId,
        details: { role, isActive },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleAdminApiError(err);
  }
}

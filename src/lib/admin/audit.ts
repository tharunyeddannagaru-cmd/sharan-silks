import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";

export async function logAdminAction(params: {
  adminUserId: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  module?: string;
  previousValue?: Record<string, unknown> | null;
  updatedValue?: Record<string, unknown> | null;
  details?: Record<string, unknown>;
}) {
  try {
    const supabase = createServiceRoleClient();
    await supabase.from("admin_activity_logs").insert({
      admin_user_id: params.adminUserId,
      action: params.action,
      entity_type: params.entityType,
      entity_id: params.entityId ?? null,
      module: params.module ?? params.entityType,
      previous_value: params.previousValue ?? null,
      updated_value: params.updatedValue ?? null,
      details: params.details ?? {},
    });
  } catch {
    // Audit log failures should not crash admin operations
  }
}

export function handleAdminApiError(err: unknown) {
  const msg = err instanceof Error ? err.message : "Server error";
  if (msg === "UNAUTHORIZED") {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (msg === "FORBIDDEN") {
    return NextResponse.json({ error: "Admin authorization required for this module" }, { status: 403 });
  }
  return NextResponse.json({ error: msg }, { status: 400 });
}

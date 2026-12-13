import React from "react";
import { requireAdminPage } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";
import type { StoreSettings } from "@/lib/types/database";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const { session, supabase } = await requireAdminPage();

  const [settingsRes, usersRes] = await Promise.all([
    supabase.from("store_settings").select("*").eq("singleton_key", "default").single(),
    supabase.from("profiles").select("id, email, full_name, user_roles(role, is_active)").order("created_at", { ascending: false }),
  ]);

  return (
    <AdminShell adminEmail={session.email} roles={session.roles}>
      <AdminSettingsClient
        initialSettings={settingsRes.data as StoreSettings}
        users={(usersRes.data ?? []) as unknown as Parameters<typeof AdminSettingsClient>[0]["users"]}
      />
    </AdminShell>
  );
}

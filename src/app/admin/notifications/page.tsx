import React from "react";
import { requireAdminPage } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { NotificationsSettingsClient } from "@/components/admin/NotificationsSettingsClient";
import type { StoreSettings } from "@/lib/types/database";

export const dynamic = "force-dynamic";

export default async function AdminNotificationsPage() {
  const { session, supabase } = await requireAdminPage();

  const [settingsRes, logsRes] = await Promise.all([
    supabase.from("store_settings").select("*").eq("singleton_key", "default").single(),
    supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(40),
  ]);

  return (
    <AdminShell adminEmail={session.email} roles={session.roles}>
      <NotificationsSettingsClient
        settings={settingsRes.data as StoreSettings}
        logs={(logsRes.data ?? []) as unknown as Parameters<typeof NotificationsSettingsClient>[0]["logs"]}
      />
    </AdminShell>
  );
}

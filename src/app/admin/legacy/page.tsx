import React from "react";
import { requireAdminPage } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { LegacyAdminClient } from "@/components/admin/LegacyAdminClient";

export const dynamic = "force-dynamic";

export default async function AdminLegacyPage() {
  const { session, supabase } = await requireAdminPage("legacy");
  const { data } = await supabase
    .from("store_settings")
    .select("cms_config")
    .eq("singleton_key", "default")
    .maybeSingle();

  return (
    <AdminShell adminEmail={session.email} roles={session.roles}>
      <LegacyAdminClient initialCms={(data?.cms_config as Record<string, unknown>) ?? {}} />
    </AdminShell>
  );
}

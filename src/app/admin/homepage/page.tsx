import React from "react";
import { requireAdminPage } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { HomepageManagerClient } from "@/components/admin/HomepageManagerClient";
import type { HomepageBanner } from "@/lib/types/database";

export const dynamic = "force-dynamic";

export default async function AdminHomepagePage() {
  const { session, supabase } = await requireAdminPage("homepage");

  const [bannersRes, settingsRes] = await Promise.all([
    supabase.from("homepage_banners").select("*").order("display_order", { ascending: true }),
    supabase
      .from("store_settings")
      .select("announcement_items, cms_config")
      .eq("singleton_key", "default")
      .maybeSingle(),
  ]);

  const announcements = Array.isArray(settingsRes.data?.announcement_items)
    ? (settingsRes.data.announcement_items as string[])
    : [];

  return (
    <AdminShell adminEmail={session.email} roles={session.roles}>
      <HomepageManagerClient
        initialBanners={(bannersRes.data ?? []) as HomepageBanner[]}
        initialAnnouncements={announcements}
        initialCms={(settingsRes.data?.cms_config as Record<string, unknown>) ?? {}}
      />
    </AdminShell>
  );
}

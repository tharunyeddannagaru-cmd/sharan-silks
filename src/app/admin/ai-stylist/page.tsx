import React from "react";
import { requireAdminPage } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { AiStylistAdminClient } from "@/components/admin/AiStylistAdminClient";

export const dynamic = "force-dynamic";

export default async function AdminAiStylistPage() {
  const { session, supabase } = await requireAdminPage("ai_stylist");

  const [settingsRes, prodRes] = await Promise.all([
    supabase.from("store_settings").select("stylist_config").eq("singleton_key", "default").maybeSingle(),
    supabase.from("products").select("id, name, sku, silk_type").eq("is_published", true).order("name"),
  ]);

  const raw = (settingsRes.data?.stylist_config as Record<string, unknown> | null) ?? {};

  return (
    <AdminShell adminEmail={session.email} roles={session.roles}>
      <AiStylistAdminClient
        initialConfig={{
          enabled: raw.enabled !== false,
          occasions: Array.isArray(raw.occasions)
            ? (raw.occasions as string[])
            : ["Wedding", "Bridal", "Festive", "Traditional", "Gifting", "Reception"],
          colors: Array.isArray(raw.colors)
            ? (raw.colors as string[])
            : ["Crimson Red", "Deep Maroon", "Royal Gold", "Emerald Green", "Peacock Blue", "Ivory & Cream"],
          styles: Array.isArray(raw.styles)
            ? (raw.styles as string[])
            : ["Kanchipuram Pure Silk", "Banarasi Pure Silk", "Soft Silk Designer", "Dharmavaram Pure Silk"],
          recipients: Array.isArray(raw.recipients)
            ? (raw.recipients as string[])
            : ["Myself", "Bride / Trousseau", "Mother", "Sister / Relative", "Special Gifting"],
          eligible_product_ids: Array.isArray(raw.eligible_product_ids)
            ? (raw.eligible_product_ids as string[])
            : [],
        }}
        allProducts={(prodRes.data ?? []) as Array<{ id: string; name: string; sku: string; silk_type: string }>}
      />
    </AdminShell>
  );
}

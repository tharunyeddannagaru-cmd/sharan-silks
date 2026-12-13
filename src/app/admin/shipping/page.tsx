import React from "react";
import { requireAdminPage } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { ShippingManagerClient } from "@/components/admin/ShippingManagerClient";

export const dynamic = "force-dynamic";

export default async function AdminShippingPage() {
  const { session, supabase } = await requireAdminPage("shipping");

  const [shipRes, settingsRes] = await Promise.all([
    supabase
      .from("shipments")
      .select("*, orders(order_number, customer_name, customer_phone, delivery_option, shipping_address)")
      .order("updated_at", { ascending: false }),
    supabase.from("store_settings").select("*").eq("singleton_key", "default").single(),
  ]);

  const s = settingsRes.data ?? {};
  const cms = (s.cms_config as Record<string, unknown>) ?? {};
  const zones = (cms.shipping_zones as Record<string, string>) ?? {};

  return (
    <AdminShell adminEmail={session.email} roles={session.roles}>
      <ShippingManagerClient
        initialShipments={(shipRes.data ?? []) as unknown as Parameters<typeof ShippingManagerClient>[0]["initialShipments"]}
        initialConfig={{
          free_shipping_threshold: Number(s.free_shipping_threshold ?? 5000),
          standard_shipping_fee: Number(s.standard_shipping_fee ?? 150),
          express_shipping_fee: Number(s.express_shipping_fee ?? 350),
          serviceable_pincodes: zones.serviceable_pincodes ?? "",
          standard_eta_days: zones.standard_eta_days ?? "3-5 business days",
          express_eta_days: zones.express_eta_days ?? "1-2 business days",
          cms_config: cms,
        }}
      />
    </AdminShell>
  );
}

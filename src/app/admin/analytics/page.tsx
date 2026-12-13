import React from "react";
import { requireAdminPage } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { AnalyticsClient } from "@/components/admin/AnalyticsClient";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  const { session, supabase } = await requireAdminPage();

  const { data: orders } = await supabase
    .from("orders")
    .select(
      `
      id, total_amount, order_status, placed_at,
      order_items (product_name, quantity, line_total, products(silk_type))
    `
    )
    .order("placed_at", { ascending: true });

  return (
    <AdminShell adminEmail={session.email} roles={session.roles}>
      <AnalyticsClient orders={(orders ?? []) as unknown as Parameters<typeof AnalyticsClient>[0]["orders"]} />
    </AdminShell>
  );
}

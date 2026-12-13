import React from "react";
import { requireAdminPage } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { OrdersManagerClient } from "@/components/admin/OrdersManagerClient";
import type { Order } from "@/lib/types/database";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const { session, supabase } = await requireAdminPage();

  const { data } = await supabase
    .from("orders")
    .select("*, order_items(*), shipments(*), invoices(id, invoice_number, invoice_date, status)")
    .order("placed_at", { ascending: false });

  return (
    <AdminShell adminEmail={session.email} roles={session.roles}>
      <OrdersManagerClient initialOrders={(data ?? []) as unknown as Order[]} />
    </AdminShell>
  );
}

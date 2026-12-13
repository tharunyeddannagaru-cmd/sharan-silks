import React from "react";
import { requireAdminPage } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  CustomersManagerClient,
  type CustomerSummaryRow,
} from "@/components/admin/CustomersManagerClient";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const { session, supabase } = await requireAdminPage("customers");

  const [profilesRes, ordersRes, addressesRes] = await Promise.all([
    supabase.from("profiles").select("*").order("created_at", { ascending: false }),
    supabase
      .from("orders")
      .select("id, user_id, order_number, total_amount, order_status, payment_status, placed_at")
      .order("placed_at", { ascending: false }),
    supabase.from("addresses").select("id, user_id, label, address_line1, city, state, postal_code"),
  ]);

  const ordersByUser = new Map<string, CustomerSummaryRow["orders"]>();
  for (const o of ordersRes.data ?? []) {
    if (!o.user_id) continue;
    const list = ordersByUser.get(o.user_id) ?? [];
    list.push({
      id: o.id,
      order_number: o.order_number,
      total_amount: Number(o.total_amount),
      order_status: o.order_status,
      payment_status: o.payment_status,
      placed_at: o.placed_at,
    });
    ordersByUser.set(o.user_id, list);
  }

  const addrsByUser = new Map<string, CustomerSummaryRow["addresses"]>();
  for (const a of addressesRes.data ?? []) {
    const list = addrsByUser.get(a.user_id) ?? [];
    list.push({
      id: a.id,
      label: a.label,
      address_line1: a.address_line1,
      city: a.city,
      state: a.state,
      postal_code: a.postal_code,
    });
    addrsByUser.set(a.user_id, list);
  }

  const rows: CustomerSummaryRow[] = (profilesRes.data ?? []).map((p) => {
    const userOrders = ordersByUser.get(p.id) ?? [];
    const validOrders = userOrders.filter((o) => o.order_status !== "cancelled");
    return {
      id: p.id,
      full_name: p.full_name,
      email: p.email,
      phone: p.phone,
      email_verified: Boolean(p.email_verified),
      created_at: p.created_at,
      orderCount: userOrders.length,
      totalSpent: validOrders.reduce((s, o) => s + o.total_amount, 0),
      lastOrderAt: userOrders[0]?.placed_at ?? null,
      addresses: addrsByUser.get(p.id) ?? [],
      orders: userOrders,
    };
  });

  return (
    <AdminShell adminEmail={session.email} roles={session.roles}>
      <CustomersManagerClient customers={rows} />
    </AdminShell>
  );
}

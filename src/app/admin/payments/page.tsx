import React from "react";
import { requireAdminPage } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { PaymentsManagerClient } from "@/components/admin/PaymentsManagerClient";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  const { session, supabase } = await requireAdminPage();

  const { data } = await supabase
    .from("payments")
    .select("*, orders(order_number, customer_name), refunds(*)")
    .order("created_at", { ascending: false });

  return (
    <AdminShell adminEmail={session.email} roles={session.roles}>
      <PaymentsManagerClient
        initialPayments={(data ?? []) as unknown as Parameters<typeof PaymentsManagerClient>[0]["initialPayments"]}
      />
    </AdminShell>
  );
}

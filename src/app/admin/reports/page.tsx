import React from "react";
import { requireAdminPage } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { ReportsClient } from "@/components/admin/ReportsClient";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const { session } = await requireAdminPage("reports");

  return (
    <AdminShell adminEmail={session.email} roles={session.roles}>
      <ReportsClient />
    </AdminShell>
  );
}

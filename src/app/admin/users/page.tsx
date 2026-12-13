import React from "react";
import { requireAdminPage } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminUsersClient } from "@/components/admin/AdminUsersClient";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const { session, supabase } = await requireAdminPage("users");

  const { data } = await supabase
    .from("profiles")
    .select("id, email, full_name, user_roles(role, is_active)")
    .order("created_at", { ascending: false });

  return (
    <AdminShell adminEmail={session.email} roles={session.roles}>
      <AdminUsersClient
        initialUsers={(data ?? []) as unknown as Parameters<typeof AdminUsersClient>[0]["initialUsers"]}
      />
    </AdminShell>
  );
}

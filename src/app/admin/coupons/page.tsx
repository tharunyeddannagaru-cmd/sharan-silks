import React from "react";
import { requireAdminPage } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { CouponsManagerClient } from "@/components/admin/CouponsManagerClient";
import type { Coupon } from "@/lib/types/database";

export const dynamic = "force-dynamic";

export default async function AdminCouponsPage() {
  const { session, supabase } = await requireAdminPage();
  const { data } = await supabase.from("coupons").select("*").order("created_at", { ascending: false });

  return (
    <AdminShell adminEmail={session.email} roles={session.roles}>
      <CouponsManagerClient initialCoupons={(data ?? []) as Coupon[]} />
    </AdminShell>
  );
}

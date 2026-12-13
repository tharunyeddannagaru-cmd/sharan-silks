import React from "react";
import { requireAdminPage } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { InventoryManagerClient } from "@/components/admin/InventoryManagerClient";

export const dynamic = "force-dynamic";

export default async function AdminInventoryPage() {
  const { session, supabase } = await requireAdminPage("inventory");

  const [invRes, movRes] = await Promise.all([
    supabase
      .from("inventory")
      .select("*, products(name, sku, silk_type, original_price, discounted_price)")
      .order("stock_quantity", { ascending: true }),
    supabase
      .from("inventory_movements")
      .select("*, products(name, sku)")
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  return (
    <AdminShell adminEmail={session.email} roles={session.roles}>
      <InventoryManagerClient
        initialInventory={(invRes.data ?? []) as unknown as Parameters<typeof InventoryManagerClient>[0]["initialInventory"]}
        initialMovements={(movRes.data ?? []) as unknown as Parameters<typeof InventoryManagerClient>[0]["initialMovements"]}
      />
    </AdminShell>
  );
}

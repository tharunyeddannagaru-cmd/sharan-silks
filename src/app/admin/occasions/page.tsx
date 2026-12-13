import React from "react";
import { requireAdminPage } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { CategoryCollectionManagerClient } from "@/components/admin/CategoryCollectionManagerClient";
import type { Category } from "@/lib/types/database";

export const dynamic = "force-dynamic";

export default async function AdminOccasionsPage() {
  const { session, supabase } = await requireAdminPage("occasions");

  const [catRes, prodRes, assignRes] = await Promise.all([
    supabase
      .from("categories")
      .select("*")
      .eq("category_type", "occasion")
      .order("display_order", { ascending: true }),
    supabase.from("products").select("id, name, sku").order("name"),
    supabase.from("product_categories").select("category_id, product_id"),
  ]);

  const assignments: Record<string, string[]> = {};
  for (const row of assignRes.data ?? []) {
    if (!assignments[row.category_id]) assignments[row.category_id] = [];
    assignments[row.category_id].push(row.product_id);
  }

  return (
    <AdminShell adminEmail={session.email} roles={session.roles}>
      <CategoryCollectionManagerClient
        mode="occasion"
        title="Occasion Management"
        subtitle="Manage Wedding, Bridal, Festive, Traditional, and Gifting homepage occasion cards and product assignments"
        initialCategories={(catRes.data ?? []) as Category[]}
        allProducts={(prodRes.data ?? []) as Array<{ id: string; name: string; sku: string }>}
        initialAssignments={assignments}
      />
    </AdminShell>
  );
}

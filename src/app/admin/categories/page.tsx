import React from "react";
import { requireAdminPage } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { CategoryCollectionManagerClient } from "@/components/admin/CategoryCollectionManagerClient";
import type { Category } from "@/lib/types/database";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const { session, supabase } = await requireAdminPage("categories");

  const [catRes, prodRes, assignRes] = await Promise.all([
    supabase.from("categories").select("*").order("display_order", { ascending: true }),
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
        mode="all"
        title="Category Management"
        subtitle="Manage all categories, parent hierarchies, SEO metadata, images, and storefront navigation order"
        initialCategories={(catRes.data ?? []) as Category[]}
        allProducts={(prodRes.data ?? []) as Array<{ id: string; name: string; sku: string }>}
        initialAssignments={assignments}
      />
    </AdminShell>
  );
}

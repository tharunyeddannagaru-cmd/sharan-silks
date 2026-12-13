import React from "react";
import { requireAdminPage } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { ProductsManagerClient } from "@/components/admin/ProductsManagerClient";
import type { Category } from "@/lib/types/database";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const { session, supabase } = await requireAdminPage();

  const [prodRes, catRes] = await Promise.all([
    supabase
      .from("products")
      .select("*, product_images(*), product_variants(*), inventory(*), product_categories(category_id)")
      .order("created_at", { ascending: false }),
    supabase.from("categories").select("*").order("display_order", { ascending: true }),
  ]);

  return (
    <AdminShell adminEmail={session.email} roles={session.roles}>
      <ProductsManagerClient
        initialProducts={(prodRes.data ?? []) as unknown as Parameters<typeof ProductsManagerClient>[0]["initialProducts"]}
        categories={(catRes.data ?? []) as Category[]}
      />
    </AdminShell>
  );
}

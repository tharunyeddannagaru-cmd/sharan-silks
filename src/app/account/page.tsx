import React from "react";
import { redirect } from "next/navigation";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { AccountPortalClient } from "@/components/storefront/AccountPortalClient";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ADMIN_ROLES } from "@/lib/auth/session";
import type { Address, Order, Product, Profile, UserRole } from "@/lib/types/database";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    redirect("/auth/login");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login?next=/account");
  }

  const [profileRes, addrRes, ordersRes, wishlistRes, rolesRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("addresses")
      .select("*")
      .eq("user_id", user.id)
      .order("is_default_shipping", { ascending: false }),
    supabase
      .from("orders")
      .select("*, order_items(*), shipments(*), invoices(id, invoice_number, invoice_date, status)")
      .eq("user_id", user.id)
      .order("placed_at", { ascending: false }),
    supabase
      .from("wishlists")
      .select(
        `
        wishlist_items (
          products (
            *,
            product_images (*),
            inventory (*)
          )
        )
      `
      )
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("user_roles")
      .select("role, is_active")
      .eq("user_id", user.id)
      .eq("is_active", true),
  ]);

  const isAdmin = (rolesRes.data ?? []).some((r) => ADMIN_ROLES.includes(r.role as UserRole));

  const wishlistItems =
    ((wishlistRes.data as { wishlist_items?: Array<{ products: Product | null }> } | null)
      ?.wishlist_items ?? [])
      .map((i) => i.products)
      .filter((p): p is Product => Boolean(p));

  return (
    <StorefrontShell>
      <AccountPortalClient
        profile={(profileRes.data as Profile | null) ?? null}
        initialAddresses={(addrRes.data as Address[]) ?? []}
        orders={(ordersRes.data as unknown as Order[]) ?? []}
        wishlistProducts={wishlistItems}
        isAdmin={isAdmin}
      />
    </StorefrontShell>
  );
}

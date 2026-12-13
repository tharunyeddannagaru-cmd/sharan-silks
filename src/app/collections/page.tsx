import React from "react";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { CatalogBrowser } from "@/components/storefront/CatalogBrowser";
import { getPublishedProducts } from "@/lib/store/queries";

export const dynamic = "force-dynamic";

export default async function CollectionsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    silkType?: string;
    occasion?: string;
    color?: string;
    sort?: string;
    newArrivals?: string;
  }>;
}) {
  const sp = await searchParams;
  const products = await getPublishedProducts({
    newArrivalsOnly: sp.newArrivals === "true",
    sort: (sp.sort as "newest" | "price_asc" | "price_desc" | "rating" | "featured") || "newest",
  });

  const heading = sp.silkType
    ? sp.silkType
    : sp.occasion
      ? `${sp.occasion.charAt(0).toUpperCase() + sp.occasion.slice(1)} Collection`
      : sp.newArrivals === "true"
        ? "New Arrivals"
        : "The Sharan Collection";

  return (
    <StorefrontShell>
      <section className="border-b border-[#C69A50]/35 bg-[#350B0D] py-12 text-center text-[#F8F2E9]">
        <div className="mx-auto max-w-4xl px-4">
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-[#C69A50]">
            Pure Handwoven Heritage
          </p>
          <h1 className="mt-2 font-heritage text-4xl font-bold text-[#E6C58B] sm:text-5xl">
            {heading}
          </h1>
          <p className="mt-2 text-sm text-[#F8F2E9]/80">
            Explore authenticated pure mulberry silk sarees woven with reverence for tradition.
          </p>
        </div>
      </section>

      <CatalogBrowser
        initialProducts={products}
        initialFilters={{
          q: sp.q,
          silkType: sp.silkType,
          occasion: sp.occasion,
          color: sp.color,
          sort: sp.sort,
          newArrivals: sp.newArrivals === "true",
        }}
      />
    </StorefrontShell>
  );
}

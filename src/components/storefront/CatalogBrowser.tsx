"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Filter, Search, SlidersHorizontal, X } from "lucide-react";
import type { Product } from "@/lib/types/database";
import { ProductCard } from "@/components/storefront/ProductCard";

const SILK_TYPES = [
  "Kanchipuram Pure Silk",
  "Pure Silk Kanjivaram",
  "Banarasi Pure Silk",
  "Soft Silk Designer",
  "Dharmavaram Pure Silk",
  "Mysore Silk",
  "Gadwal Silk",
  "Uppada Silk",
];

const OCCASIONS = ["wedding", "bridal", "festive", "traditional", "gifting"];
const COLORS = ["Red", "Maroon", "Gold", "Green", "Blue", "Ivory", "Yellow", "Pink"];

export function CatalogBrowser({
  initialProducts,
  initialFilters,
}: {
  initialProducts: Product[];
  initialFilters: {
    q?: string;
    silkType?: string;
    occasion?: string;
    color?: string;
    sort?: string;
    newArrivals?: boolean;
  };
}) {
  const router = useRouter();
  const [search, setSearch] = useState(initialFilters.q ?? "");
  const [silkType, setSilkType] = useState(initialFilters.silkType ?? "");
  const [occasion, setOccasion] = useState(initialFilters.occasion ?? "");
  const [color, setColor] = useState(initialFilters.color ?? "");
  const [maxPrice, setMaxPrice] = useState<number>(200000);
  const [sort, setSort] = useState(initialFilters.sort ?? "newest");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const filteredProducts = useMemo(() => {
    let list = [...initialProducts];
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.silk_type.toLowerCase().includes(q) ||
          (p.primary_color ?? "").toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
      );
    }
    if (silkType) {
      list = list.filter((p) => p.silk_type.toLowerCase().includes(silkType.toLowerCase()));
    }
    if (occasion) {
      list = list.filter((p) =>
        (p.occasion_tags ?? []).some((t) => t.toLowerCase() === occasion.toLowerCase())
      );
    }
    if (color) {
      list = list.filter((p) =>
        `${p.primary_color ?? ""} ${p.color_family ?? ""}`.toLowerCase().includes(color.toLowerCase())
      );
    }
    list = list.filter((p) => Number(p.discounted_price ?? p.original_price) <= maxPrice);

    if (sort === "price_asc") {
      list.sort(
        (a, b) => Number(a.discounted_price ?? a.original_price) - Number(b.discounted_price ?? b.original_price)
      );
    } else if (sort === "price_desc") {
      list.sort(
        (a, b) => Number(b.discounted_price ?? b.original_price) - Number(a.discounted_price ?? a.original_price)
      );
    } else if (sort === "rating") {
      list.sort((a, b) => Number(b.rating_avg) - Number(a.rating_avg));
    }
    return list;
  }, [initialProducts, search, silkType, occasion, color, maxPrice, sort]);

  function clearAll() {
    setSearch("");
    setSilkType("");
    setOccasion("");
    setColor("");
    setMaxPrice(200000);
    setSort("newest");
    router.push("/collections");
  }

  const filterPanel = (
    <div className="space-y-6 rounded-2xl border border-[#C69A50]/35 bg-white p-5 luxury-shadow">
      <div className="flex items-center justify-between border-b border-[#C69A50]/25 pb-3">
        <span className="flex items-center gap-2 font-heritage text-lg font-bold text-[#350B0D]">
          <SlidersHorizontal className="h-4 w-4 text-[#C69A50]" />
          Filter Weaves
        </span>
        <button type="button" onClick={clearAll} className="text-xs font-semibold text-[#C69A50] hover:underline">
          Reset
        </button>
      </div>

      {/* Silk Type */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#350B0D]">Saree Type</h3>
        <div className="mt-2.5 space-y-1.5">
          {SILK_TYPES.map((st) => (
            <label key={st} className="flex cursor-pointer items-center gap-2 text-xs text-[#2B1916]">
              <input
                type="radio"
                name="silkType"
                checked={silkType === st}
                onChange={() => setSilkType(silkType === st ? "" : st)}
                className="accent-[#350B0D]"
              />
              <span>{st}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Occasion */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#350B0D]">Occasion</h3>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {OCCASIONS.map((occ) => (
            <button
              key={occ}
              type="button"
              onClick={() => setOccasion(occasion === occ ? "" : occ)}
              className={`rounded-full border px-3 py-1 text-xs capitalize transition ${
                occasion === occ
                  ? "border-[#350B0D] bg-[#350B0D] text-[#E6C58B]"
                  : "border-[#C69A50]/40 bg-[#F8F2E9] text-[#2B1916]"
              }`}
            >
              {occ}
            </button>
          ))}
        </div>
      </div>

      {/* Color */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#350B0D]">Colour Palette</h3>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(color === c ? "" : c)}
              className={`rounded-full border px-3 py-1 text-xs transition ${
                color === c
                  ? "border-[#350B0D] bg-[#350B0D] text-[#E6C58B]"
                  : "border-[#C69A50]/40 bg-[#F8F2E9] text-[#2B1916]"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#350B0D]">
          <span>Max Price</span>
          <span className="text-[#C69A50]">₹{maxPrice.toLocaleString("en-IN")}</span>
        </div>
        <input
          type="range"
          min={5000}
          max={200000}
          step={2500}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="mt-3 w-full accent-[#350B0D]"
        />
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      {/* Search + Sort Bar */}
      <div className="mb-8 flex flex-col gap-4 rounded-2xl border border-[#C69A50]/35 bg-white p-4 luxury-shadow sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C69A50]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by saree name, weave, colour, or SKU..."
            className="w-full rounded-lg border border-[#C69A50]/35 bg-[#F8F2E9] py-2 pl-9 pr-4 text-sm focus:border-[#350B0D] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#350B0D] px-3.5 py-2 text-xs font-semibold text-[#350B0D] lg:hidden"
          >
            <Filter className="h-3.5 w-3.5" />
            Filters
          </button>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort sarees"
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-xs font-semibold text-[#350B0D] focus:outline-none"
          >
            <option value="newest">Newest Arrivals</option>
            <option value="featured">Featured Weaves</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>

          <span className="text-xs font-medium text-[#6B5650]">
            {filteredProducts.length} {filteredProducts.length === 1 ? "saree" : "sarees"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">{filterPanel}</aside>

        <div className="lg:col-span-9">
          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-3">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-[#C69A50]/40 bg-white p-12 text-center luxury-shadow">
              <p className="font-heritage text-2xl font-bold text-[#350B0D]">
                No Sarees Matched Your Filters
              </p>
              <p className="mt-2 text-sm text-[#6B5650]">
                Try broadening your price range, clearing filters, or adding products in Admin → Products.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="mt-5 rounded-lg bg-[#350B0D] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#E6C58B]"
              >
                Clear Filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileFilterOpen(false)} />
          <div className="relative z-10 h-full w-80 max-w-[85vw] overflow-y-auto bg-[#F8F2E9] p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-heritage text-xl font-bold text-[#350B0D]">Filters</span>
              <button type="button" onClick={() => setMobileFilterOpen(false)}>
                <X className="h-5 w-5 text-[#350B0D]" />
              </button>
            </div>
            {filterPanel}
          </div>
        </div>
      )}
    </div>
  );
}

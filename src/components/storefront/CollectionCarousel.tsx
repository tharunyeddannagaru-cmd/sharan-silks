"use client";

import React, { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Product } from "@/lib/types/database";
import { ProductCard } from "@/components/storefront/ProductCard";

export function CollectionCarousel({ products }: { products: Product[] }) {
  const ref = useRef<HTMLDivElement | null>(null);

  function scroll(dir: "left" | "right") {
    if (!ref.current) return;
    ref.current.scrollBy({ left: dir === "left" ? -320 : 320, behavior: "smooth" });
  }

  return (
    <div className="relative">
      {products.length > 0 && (
        <>
          <button
            type="button"
            aria-label="Previous sarees"
            onClick={() => scroll("left")}
            className="absolute -left-3 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[#210607] text-[#E6C58B] shadow-lg transition hover:bg-[#350B0D] md:flex"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Next sarees"
            onClick={() => scroll("right")}
            className="absolute -right-3 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[#210607] text-[#E6C58B] shadow-lg transition hover:bg-[#350B0D] md:flex"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </>
      )}

      <div
        ref={ref}
        className="grid auto-cols-[minmax(160px,46%)] grid-flow-col gap-3 overflow-x-auto pb-2 snap-x snap-mandatory sm:auto-cols-[minmax(230px,1fr)] sm:gap-4 lg:grid-flow-row lg:grid-cols-5 lg:overflow-visible"
      >
        {products.map((product) => (
          <div key={product.id} className="snap-start">
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </div>
  );
}

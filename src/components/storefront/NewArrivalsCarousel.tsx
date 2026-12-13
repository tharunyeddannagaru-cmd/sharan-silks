"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Heart, Sparkles, ZoomIn } from "lucide-react";
import { getPrimaryImage, type Product } from "@/lib/types/database";
import { OrnamentHeading } from "@/components/storefront/OrnamentHeading";
import { ProductZoomModal } from "@/components/storefront/ProductZoomModal";
import { useStore } from "@/components/shared/StoreProvider";

export function NewArrivalsCarousel({ products }: { products: Product[] }) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const { wishlistProductIds, toggleWishlist } = useStore();
  const [zoomProduct, setZoomProduct] = useState<Product | null>(null);

  function scrollByDir(dir: "left" | "right") {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({
      left: dir === "left" ? -320 : 320,
      behavior: "smooth",
    });
  }

  return (
    <div className="relative space-y-6">
      <OrnamentHeading title="New Arrivals" viewAllHref="/collections?newArrivals=true" />

      {products.length > 0 ? (
        <div className="relative">
          <button
            type="button"
            aria-label="Scroll left"
            onClick={() => scrollByDir("left")}
            className="absolute -left-3 top-1/2 z-10 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-[#210607] text-[#E6C58B] shadow-md md:flex"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Scroll right"
            onClick={() => scrollByDir("right")}
            className="absolute -right-3 top-1/2 z-10 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-[#210607] text-[#E6C58B] shadow-md md:flex"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <div
            ref={scrollRef}
            className="grid auto-cols-[minmax(145px,44%)] grid-flow-col gap-3 overflow-x-auto pb-2 snap-x snap-mandatory sm:auto-cols-[minmax(190px,1fr)] sm:gap-4 lg:grid-cols-6"
          >
            {products.map((product) => {
              const img = getPrimaryImage(product);
              const isWishlisted = wishlistProductIds.includes(product.id);
              return (
                <div
                  key={product.id}
                  className="group relative overflow-hidden rounded-lg border border-[#C69A50]/40 bg-white shadow-sm snap-start"
                >
                  <Link href={`/products/${product.slug}`} className="block aspect-[4/3] w-full overflow-hidden bg-[#F4EADF]">
                    {img ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={img}
                        alt={product.name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-[#350B0D] text-[#E6C58B]">
                        <Sparkles className="h-5 w-5" />
                      </div>
                    )}
                  </Link>
                  <span className="absolute left-2 top-2 rounded bg-[#C69A50] px-2 py-0.5 text-[9px] font-bold text-[#210607]">
                    New
                  </span>
                  <div className="absolute right-2 top-2 flex flex-col gap-1">
                    <button
                      type="button"
                      aria-label="Toggle wishlist"
                      onClick={() => void toggleWishlist(product.id)}
                      className="flex h-6 w-6 items-center justify-center rounded-full border border-white/40 bg-black/45 text-white"
                    >
                      <Heart className={`h-3 w-3 ${isWishlisted ? "fill-[#E6C58B] text-[#E6C58B]" : ""}`} />
                    </button>
                    <button
                      type="button"
                      aria-label="Quick zoom"
                      onClick={() => setZoomProduct(product)}
                      className="flex h-6 w-6 items-center justify-center rounded-full border border-[#C69A50]/70 bg-[#210607]/80 text-[#E6C58B] hover:bg-[#C69A50] hover:text-[#210607]"
                    >
                      <ZoomIn className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-[#C69A50]/40 bg-white p-8 text-center text-sm text-[#6B5650]">
          New arrival sarees published in Admin → Products will appear dynamically here.
        </div>
      )}

      {zoomProduct && (
        <ProductZoomModal product={zoomProduct} onClose={() => setZoomProduct(null)} />
      )}
    </div>
  );
}

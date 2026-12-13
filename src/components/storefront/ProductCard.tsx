"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronRight, Heart, Sparkles, Star, ZoomIn } from "lucide-react";
import {
  formatINR,
  getEffectivePrice,
  getPrimaryImage,
  getProductStock,
  type Product,
} from "@/lib/types/database";
import { useStore } from "@/components/shared/StoreProvider";
import { ProductZoomModal } from "@/components/storefront/ProductZoomModal";

export function ProductCard({ product }: { product: Product }) {
  const { wishlistProductIds, toggleWishlist, addToCart } = useStore();
  const [zoomOpen, setZoomOpen] = useState(false);

  const imageUrl = getPrimaryImage(product);
  const stock = getProductStock(product);
  const effectivePrice = getEffectivePrice(product);
  const hasDiscount =
    product.discounted_price !== null && Number(product.discounted_price) < Number(product.original_price);
  const isWishlisted = wishlistProductIds.includes(product.id);

  return (
    <>
      <div className="group flex flex-col overflow-hidden rounded-lg border border-[#C69A50]/35 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F4EADF]">
          <Link href={`/products/${product.slug}`} className="block h-full w-full">
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt={product.name}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#350B0D] to-[#210607] p-4 text-center text-[#E6C58B]">
                <Sparkles className="mb-1.5 h-6 w-6 text-[#C69A50]" />
                <span className="font-heritage text-base">{product.silk_type}</span>
              </div>
            )}
          </Link>

          {/* Top-left New badge */}
          <div className="absolute left-2.5 top-2.5 flex gap-1.5">
            {product.is_new_arrival && (
              <span className="rounded bg-[#C69A50] px-2 py-0.5 text-[10px] font-bold text-[#210607]">
                New
              </span>
            )}
          </div>

          {/* Top-right Wishlist + Quick Zoomer buttons */}
          <div className="absolute right-2.5 top-2.5 flex flex-col gap-1.5">
            <button
              type="button"
              aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
              onClick={() => void toggleWishlist(product.id)}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/40 bg-black/50 text-white backdrop-blur-xs transition hover:bg-[#350B0D]"
            >
              <Heart className={`h-3.5 w-3.5 ${isWishlisted ? "fill-[#E6C58B] text-[#E6C58B]" : ""}`} />
            </button>
            <button
              type="button"
              aria-label="Quick zoom product image"
              title="Quick Zoom"
              onClick={() => setZoomOpen(true)}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#C69A50]/70 bg-[#210607]/80 text-[#E6C58B] backdrop-blur-xs transition hover:bg-[#C69A50] hover:text-[#210607]"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Hover / Quick Zoom Pill */}
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full border border-[#C69A50]/60 bg-[#210607]/85 px-2.5 py-1 text-[10px] font-semibold text-[#E6C58B] opacity-90 shadow transition hover:bg-[#C69A50] hover:text-[#210607] sm:opacity-0 sm:group-hover:opacity-100"
          >
            <ZoomIn className="h-3 w-3" />
            <span>Quick Zoom</span>
          </button>
        </div>

        <div className="flex flex-1 flex-col p-2.5 sm:p-3.5">
          <Link
            href={`/products/${product.slug}`}
            className="line-clamp-2 font-heritage text-sm font-bold leading-snug text-[#2B1916] hover:text-[#350B0D] sm:text-base"
          >
            {product.name}
          </Link>
          <p className="mt-0.5 text-[11px] text-[#6B5650]">{product.silk_type}</p>

          {/* Stars + Review Count */}
          <div className="mt-2 flex items-center gap-1 text-[11px] text-[#6B5650]">
            <div className="flex items-center">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`h-3 w-3 ${
                    i < Math.round(Number(product.rating_avg || 5))
                      ? "fill-[#C69A50] text-[#C69A50]"
                      : "text-[#C69A50]/30"
                  }`}
                />
              ))}
            </div>
            <span>({product.review_count || 0})</span>
          </div>

          {/* Price + Stock indicator */}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-1 sm:gap-2">
            <div className="flex flex-wrap items-baseline gap-1.5">
              <span className="text-xs font-bold text-[#2B1916] sm:text-sm">{formatINR(effectivePrice)}</span>
              {hasDiscount && (
                <span className="text-[10px] text-[#6B5650] line-through sm:text-[11px]">
                  {formatINR(Number(product.original_price))}
                </span>
              )}
            </div>
            <span
              className={`text-[10px] font-semibold sm:text-[11px] ${
                stock > 0 ? "text-emerald-700" : "text-red-700"
              }`}
            >
              {stock > 0 ? "• In Stock" : "• Sold Out"}
            </span>
          </div>

          {/* Add to Cart + Buy Now buttons */}
          <div className="mt-auto grid grid-cols-1 gap-1.5 pt-3 sm:grid-cols-2 sm:gap-2">
            <button
              type="button"
              disabled={stock === 0}
              onClick={() => void addToCart(product.id, null, 1, false)}
              className="inline-flex items-center justify-center gap-1 rounded bg-[#350B0D] px-2 py-2 text-[10px] font-bold uppercase tracking-wider text-[#F8F2E9] transition hover:bg-[#210607] disabled:opacity-40"
            >
              <span>Add to Cart</span>
              <ChevronRight className="h-3 w-3" />
            </button>
            <button
              type="button"
              disabled={stock === 0}
              onClick={() => void addToCart(product.id, null, 1, true)}
              className="rounded bg-[#D6B479] px-2 py-2 text-[10px] font-bold uppercase tracking-wider text-[#210607] transition hover:bg-[#C69A50] disabled:opacity-40"
            >
              Buy Now
            </button>
          </div>
        </div>
      </div>

      {zoomOpen && <ProductZoomModal product={product} onClose={() => setZoomOpen(false)} />}
    </>
  );
}

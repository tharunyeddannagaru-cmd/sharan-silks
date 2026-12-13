"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ShoppingBag, X, ZoomIn, ZoomOut } from "lucide-react";
import {
  formatINR,
  getEffectivePrice,
  getProductStock,
  type Product,
} from "@/lib/types/database";
import { useStore } from "@/components/shared/StoreProvider";

export function ProductZoomModal({
  product,
  initialIndex = 0,
  onClose,
}: {
  product: Product;
  initialIndex?: number;
  onClose: () => void;
}) {
  const { addToCart } = useStore();
  const images = [...(product.product_images ?? [])].sort((a, b) =>
    a.is_primary === b.is_primary ? a.display_order - b.display_order : a.is_primary ? -1 : 1
  );
  const [index, setIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState<1 | 1.75 | 2.5>(1.75);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });

  const currentImg = images[index]?.image_url;
  const stock = getProductStock(product);
  const price = getEffectivePrice(product);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setOrigin({ x, y });
  }

  function cycleZoom() {
    setZoom((z) => (z === 1 ? 1.75 : z === 1.75 ? 2.5 : 1));
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-xs sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative grid max-h-[92vh] w-full max-w-5xl grid-cols-1 overflow-hidden rounded-2xl border border-[#C69A50]/60 bg-[#F8F2E9] shadow-2xl lg:grid-cols-12"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          aria-label="Close zoom viewer"
          onClick={onClose}
          className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-[#210607] text-[#E6C58B] shadow-md hover:bg-[#350B0D]"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Left: Interactive Zoomable Canvas */}
        <div className="relative flex flex-col bg-[#210607] lg:col-span-7">
          <div
            onMouseMove={handleMouseMove}
            onClick={cycleZoom}
            className="relative aspect-[4/3] w-full cursor-zoom-in overflow-hidden sm:aspect-[4/4]"
          >
            {currentImg ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={currentImg}
                alt={product.name}
                style={{
                  transform: `scale(${zoom})`,
                  transformOrigin: `${origin.x}% ${origin.y}%`,
                }}
                className="h-full w-full object-cover transition-transform duration-150 ease-out"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm text-[#E6C58B]">
                No product image uploaded
              </div>
            )}

            {/* Zoom Controls Bar */}
            <div
              className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full border border-[#C69A50]/50 bg-[#210607]/90 px-3 py-1.5 text-[11px] font-semibold text-[#E6C58B]"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => setZoom((z) => (z === 2.5 ? 1.75 : 1))}
                className="p-0.5 hover:text-white"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[38px] text-center">{zoom}x</span>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => setZoom((z) => (z === 1 ? 1.75 : 2.5))}
                className="p-0.5 hover:text-white"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <span className="ml-1 hidden text-[10px] text-[#F8F2E9]/70 sm:inline">
                Move cursor to inspect weave · Click to cycle zoom
              </span>
            </div>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIndex((i) => (i - 1 + images.length) % images.length);
                  }}
                  className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-2 text-white hover:bg-[#350B0D]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIndex((i) => (i + 1) % images.length);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-2 text-white hover:bg-[#350B0D]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto border-t border-[#C69A50]/25 bg-[#190405] p-2.5">
              {images.map((img, i) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  className={`h-14 w-12 shrink-0 overflow-hidden rounded border-2 ${
                    i === index ? "border-[#E6C58B]" : "border-transparent opacity-60"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.image_url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Saree Quick Details */}
        <div className="flex flex-col justify-between p-6 lg:col-span-5">
          <div className="space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C69A50]">
              {product.silk_type} · SKU {product.sku}
            </p>
            <h2 className="font-heritage text-2xl font-bold text-[#350B0D] sm:text-3xl">
              {product.name}
            </h2>
            <div className="flex items-baseline gap-2.5">
              <span className="text-2xl font-bold text-[#350B0D]">{formatINR(price)}</span>
              {price < Number(product.original_price) && (
                <span className="text-sm text-[#6B5650] line-through">
                  {formatINR(Number(product.original_price))}
                </span>
              )}
            </div>
            <p className={`text-xs font-semibold ${stock > 0 ? "text-emerald-700" : "text-red-700"}`}>
              {stock > 0 ? `• In Stock (${stock} available)` : "• Sold Out"}
            </p>
            {product.short_description && (
              <p className="text-xs leading-relaxed text-[#2B1916]/85">
                {product.short_description}
              </p>
            )}
            <div className="rounded-xl border border-[#C69A50]/30 bg-white p-3 text-xs space-y-1">
              {product.primary_color && (
                <p>
                  <span className="text-[#6B5650]">Colour:</span>{" "}
                  <strong>{product.primary_color}</strong>
                </p>
              )}
              {product.zari_type && (
                <p>
                  <span className="text-[#6B5650]">Zari:</span>{" "}
                  <strong>{product.zari_type}</strong>
                </p>
              )}
              <p>
                <span className="text-[#6B5650]">Fabric:</span>{" "}
                <strong>{product.fabric_purity || "100% Pure Mulberry Silk"}</strong>
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={stock === 0}
                onClick={() => {
                  void addToCart(product.id, null, 1, false);
                  onClose();
                }}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-[#350B0D] py-2.5 text-xs font-bold uppercase text-[#350B0D] hover:bg-[#350B0D] hover:text-[#E6C58B] disabled:opacity-40"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Add to Cart
              </button>
              <button
                type="button"
                disabled={stock === 0}
                onClick={() => {
                  void addToCart(product.id, null, 1, true);
                  onClose();
                }}
                className="rounded-lg bg-[#D4AD63] py-2.5 text-xs font-bold uppercase text-[#210607] hover:bg-[#C69A50] disabled:opacity-40"
              >
                Buy Now
              </button>
            </div>
            <Link
              href={`/products/${product.slug}`}
              onClick={onClose}
              className="block w-full rounded-lg bg-[#350B0D] py-2.5 text-center text-xs font-bold uppercase tracking-wider text-[#E6C58B] hover:bg-[#210607]"
            >
              View Full Saree Details →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { CheckCircle2, Heart, ShieldCheck, ShoppingBag, Sparkles, Star, Truck, ZoomIn } from "lucide-react";
import { ProductZoomModal } from "@/components/storefront/ProductZoomModal";
import {
  formatINR,
  getProductStock,
  type Product,
  type Review,
} from "@/lib/types/database";
import { useStore } from "@/components/shared/StoreProvider";

export function ProductDetailClient({
  product,
  reviews,
}: {
  product: Product;
  reviews: Review[];
}) {
  const { addToCart, toggleWishlist, wishlistProductIds, showToast } = useStore();
  const images = [...(product.product_images ?? [])].sort((a, b) =>
    a.is_primary === b.is_primary ? a.display_order - b.display_order : a.is_primary ? -1 : 1
  );
  const variants = (product.product_variants ?? []).filter((v) => v.is_active);
  const [selectedImage, setSelectedImage] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [hoverZoom, setHoverZoom] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(variants[0]?.id ?? null);
  const [quantity, setQuantity] = useState(1);

  // Review submission state
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const selectedVariant = variants.find((v) => v.id === selectedVariantId) ?? null;
  const stock = selectedVariant ? selectedVariant.stock_quantity : getProductStock(product);
  const activePrice =
    selectedVariant?.price_override !== null && selectedVariant?.price_override !== undefined
      ? Number(selectedVariant.price_override)
      : Number(product.discounted_price ?? product.original_price);
  const hasDiscount = activePrice < Number(product.original_price);
  const isWishlisted = wishlistProductIds.includes(product.id);

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          rating,
          title: reviewTitle,
          comment: reviewComment,
        }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast(json.error || "Unable to submit review.", "error");
      } else {
        showToast(json.message || "Review submitted!");
        setReviewTitle("");
        setReviewComment("");
      }
    } catch {
      showToast("Network error submitting review.", "error");
    } finally {
      setSubmittingReview(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:pt-10 lg:py-10">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Image Gallery with Interactive Quick Zoomer */}
        <div className="space-y-4 lg:col-span-6">
          <div
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") setHoverZoom(true);
            }}
            onPointerLeave={() => setHoverZoom(false)}
            onPointerMove={(e) => {
              if (e.pointerType !== "mouse") return;
              const r = e.currentTarget.getBoundingClientRect();
              setZoomOrigin({
                x: Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)),
                y: Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100)),
              });
            }}
            className="group relative aspect-[3/4] overflow-hidden rounded-2xl border border-[#C69A50]/40 bg-[#F4EADF] luxury-shadow"
          >
            {images[selectedImage]?.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={images[selectedImage].image_url}
                alt={images[selectedImage].alt_text || product.name}
                onClick={() => setZoomOpen(true)}
                style={{
                  transform: hoverZoom ? "scale(1.65)" : "scale(1)",
                  transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                }}
                className="h-full w-full cursor-zoom-in object-cover transition-transform duration-150 ease-out"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#350B0D] to-[#210607] p-8 text-center text-[#E6C58B]">
                <Sparkles className="h-12 w-12 text-[#C69A50]" />
                <p className="mt-3 font-heritage text-2xl">{product.silk_type}</p>
                <p className="mt-1 text-sm text-[#F8F2E9]/75">{product.name}</p>
              </div>
            )}

            {images[selectedImage]?.image_url && (
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full border border-[#C69A50]/70 bg-[#210607]/90 px-4 py-2 text-xs font-bold text-[#E6C58B] shadow-lg backdrop-blur-xs transition hover:bg-[#C69A50] hover:text-[#210607]"
              >
                <ZoomIn className="h-4 w-4" />
                <span>Quick Zoom</span>
              </button>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedImage(idx)}
                  className={`h-20 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                    selectedImage === idx ? "border-[#350B0D]" : "border-transparent opacity-70"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.image_url} alt={img.alt_text || product.name} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Details & Purchase Controls */}
        <div className="space-y-6 lg:col-span-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#C69A50]">
              {product.silk_type} · SKU {selectedVariant?.sku ?? product.sku}
            </p>
            <h1 className="mt-2 font-heritage text-3xl font-bold text-[#350B0D] sm:text-4xl">
              {product.name}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
              <div className="flex items-center gap-1">
                <Star className="h-4 w-4 fill-[#C69A50] text-[#C69A50]" />
                <span className="font-bold">{Number(product.rating_avg || 0).toFixed(1)}</span>
                <span className="text-[#6B5650]">({product.review_count || 0} verified reviews)</span>
              </div>
              <span
                className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                  stock > 0 ? "bg-emerald-100 text-emerald-900" : "bg-red-100 text-red-900"
                }`}
              >
                {stock > 0 ? `In Stock (${stock} available)` : "Currently Sold Out"}
              </span>
            </div>
          </div>

          {/* Pricing */}
          <div className="rounded-xl border border-[#C69A50]/35 bg-white p-4">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold text-[#350B0D]">{formatINR(activePrice)}</span>
              {hasDiscount && (
                <span className="text-lg text-[#6B5650] line-through">
                  {formatINR(Number(product.original_price))}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-[#6B5650]">
              Applicable GST ({product.gst_rate ?? 5}%) calculated transparently at checkout.
            </p>
          </div>

          {product.short_description && (
            <p className="text-sm leading-relaxed text-[#2B1916]/90">{product.short_description}</p>
          )}

          {/* Variant Selector */}
          {variants.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#350B0D]">
                Select Variant / Colourway
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                      selectedVariantId === v.id
                        ? "border-[#350B0D] bg-[#350B0D] text-[#E6C58B]"
                        : "border-[#C69A50]/40 bg-white text-[#2B1916]"
                    }`}
                  >
                    {v.color_hex && (
                      <span
                        className="h-3 w-3 rounded-full border border-white/40"
                        style={{ backgroundColor: v.color_hex }}
                      />
                    )}
                    <span>{v.variant_name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity + CTA Buttons */}
          <div className="space-y-3">
            <div className="flex items-center gap-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[#350B0D]">Quantity</span>
              <div className="flex items-center rounded-lg border border-[#C69A50]/50 bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3 py-1.5 text-sm font-bold text-[#350B0D]"
                >
                  −
                </button>
                <span className="px-4 text-sm font-semibold">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, stock), q + 1))}
                  className="px-3 py-1.5 text-sm font-bold text-[#350B0D]"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={stock === 0}
                onClick={() => void addToCart(product.id, selectedVariantId, quantity, false)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-[#350B0D] px-6 py-3.5 text-sm font-bold uppercase tracking-wider text-[#350B0D] transition hover:bg-[#350B0D] hover:text-[#E6C58B] disabled:opacity-40"
              >
                <ShoppingBag className="h-4 w-4" />
                Add to Cart
              </button>
              <button
                type="button"
                disabled={stock === 0}
                onClick={() => void addToCart(product.id, selectedVariantId, quantity, true)}
                className="flex-1 rounded-xl bg-[#350B0D] px-6 py-3.5 text-sm font-bold uppercase tracking-wider text-[#E6C58B] shadow-lg transition hover:bg-[#210607] disabled:opacity-40"
              >
                Buy Now
              </button>
              <button
                type="button"
                aria-label="Toggle wishlist"
                onClick={() => void toggleWishlist(product.id)}
                className="flex items-center justify-center rounded-xl border border-[#C69A50]/60 bg-white px-4 py-3.5 text-[#350B0D] hover:bg-[#F4EADF]"
              >
                <Heart className={`h-5 w-5 ${isWishlisted ? "fill-[#350B0D]" : ""}`} />
              </button>
            </div>
          </div>

          {/* Craft Specifications */}
          <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-5 space-y-3">
            <h2 className="font-heritage text-xl font-bold text-[#350B0D]">Silk & Craft Specifications</h2>
            <dl className="grid grid-cols-1 gap-x-4 gap-y-2.5 text-xs min-[380px]:grid-cols-2">
              <div>
                <dt className="text-[#6B5650]">Fabric Purity</dt>
                <dd className="font-semibold text-[#2B1916]">
                  {product.fabric_purity || "100% Pure Mulberry Silk"}
                </dd>
              </div>
              <div>
                <dt className="text-[#6B5650]">Weave Origin</dt>
                <dd className="font-semibold text-[#2B1916]">{product.weave_origin || product.silk_type}</dd>
              </div>
              <div>
                <dt className="text-[#6B5650]">Primary Colour</dt>
                <dd className="font-semibold text-[#2B1916]">{product.primary_color || "Traditional"}</dd>
              </div>
              <div>
                <dt className="text-[#6B5650]">Zari Craft</dt>
                <dd className="font-semibold text-[#2B1916]">{product.zari_type || "Pure Zari"}</dd>
              </div>
              <div>
                <dt className="text-[#6B5650]">Saree Length</dt>
                <dd className="font-semibold text-[#2B1916]">
                  {product.saree_length_meters ?? 6.2} meters (with blouse piece)
                </dd>
              </div>
              <div>
                <dt className="text-[#6B5650]">Blouse Piece</dt>
                <dd className="font-semibold text-[#2B1916]">
                  {product.blouse_piece_included ? "Included (Unstitched)" : "Not Included"}
                </dd>
              </div>
            </dl>
            {product.description && (
              <p className="border-t border-[#C69A50]/20 pt-3 text-sm leading-relaxed text-[#2B1916]/85">
                {product.description}
              </p>
            )}
            <div className="flex flex-wrap gap-4 border-t border-[#C69A50]/20 pt-3 text-xs text-[#350B0D]">
              <span className="flex items-center gap-1.5 font-medium">
                <ShieldCheck className="h-4 w-4 text-[#C69A50]" />
                Authenticated Pure Silk
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <Truck className="h-4 w-4 text-[#C69A50]" />
                Insured Pan-India Delivery
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Verified Reviews Section */}
      <section className="mt-14 border-t border-[#C69A50]/30 pt-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="font-heritage text-3xl font-bold text-[#350B0D]">
              Verified Customer Reviews ({reviews.length})
            </h2>
            {reviews.length > 0 ? (
              reviews.map((rev) => (
                <div key={rev.id} className="rounded-xl border border-[#C69A50]/35 bg-white p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${
                            i < rev.rating ? "fill-[#C69A50] text-[#C69A50]" : "text-[#C69A50]/30"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#350B0D]">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#C69A50]" />
                      Verified Purchase
                    </span>
                  </div>
                  {rev.title && <h3 className="mt-2 font-semibold text-[#2B1916]">{rev.title}</h3>}
                  <p className="mt-1 text-sm text-[#2B1916]/85">{rev.comment}</p>
                  <p className="mt-2 text-xs text-[#6B5650]">
                    — {rev.profiles?.full_name || "Sharan Silks Patron"}
                  </p>
                </div>
              ))
            ) : (
              <p className="rounded-xl border border-[#C69A50]/30 bg-white p-6 text-sm text-[#6B5650]">
                No verified reviews published for this saree yet.
              </p>
            )}
          </div>

          <div className="lg:col-span-5">
            <form
              onSubmit={handleReviewSubmit}
              className="space-y-4 rounded-2xl border border-[#C69A50]/40 bg-white p-6 luxury-shadow"
            >
              <h3 className="font-heritage text-2xl font-bold text-[#350B0D]">Write a Verified Review</h3>
              <p className="text-xs text-[#6B5650]">
                Only customers with a delivered order for this saree can submit a verified review.
              </p>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#350B0D]">
                  Rating
                </label>
                <div className="mt-1.5 flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-1"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          star <= rating ? "fill-[#C69A50] text-[#C69A50]" : "text-[#C69A50]/30"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#350B0D]">
                  Review Title
                </label>
                <input
                  type="text"
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Exquisite temple zari border"
                  className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#350B0D]">
                  Your Experience
                </label>
                <textarea
                  required
                  minLength={10}
                  rows={4}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share the drape, silk luster, and weaving details..."
                  className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submittingReview}
                className="w-full rounded-lg bg-[#350B0D] py-2.5 text-xs font-bold uppercase tracking-wider text-[#E6C58B] hover:bg-[#210607] disabled:opacity-60"
              >
                {submittingReview ? "Submitting..." : "Submit Verified Review"}
              </button>
            </form>
          </div>
        </div>
      </section>

      {zoomOpen && (
        <ProductZoomModal
          product={product}
          initialIndex={selectedImage}
          onClose={() => setZoomOpen(false)}
        />
      )}

      {/* Mobile Sticky Purchase Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#C69A50]/45 bg-[#F8F2E9]/95 px-3 py-2.5 shadow-[0_-8px_24px_-6px_rgba(33,6,7,0.16)] backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-2.5 pb-[env(safe-area-inset-bottom)]">
          <div className="min-w-0">
            <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-[#6B5650]">
              {product.silk_type}
            </p>
            <p className="text-base font-bold leading-tight text-[#350B0D]">
              {formatINR(activePrice)}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              disabled={stock === 0}
              onClick={() => void addToCart(product.id, selectedVariantId, quantity, false)}
              className="rounded-lg border border-[#350B0D] bg-white px-3.5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-[#350B0D] disabled:opacity-40"
            >
              Add to Bag
            </button>
            <button
              type="button"
              disabled={stock === 0}
              onClick={() => void addToCart(product.id, selectedVariantId, quantity, true)}
              className="rounded-lg bg-[#350B0D] px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-[#E6C58B] shadow disabled:opacity-40"
            >
              Buy Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

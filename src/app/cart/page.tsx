"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ShoppingBag, Tag, Trash2 } from "lucide-react";
import { formatINR, type Product } from "@/lib/types/database";
import { useStore } from "@/components/shared/StoreProvider";

interface CartItemRow {
  id: string;
  product_id: string;
  variant_id: string | null;
  quantity: number;
  products: Product;
  product_variants: { variant_name?: string; price_override?: number | null } | null;
}

interface CartPricing {
  subtotal: number;
  discountAmount: number;
  shippingAmount: number;
  taxAmount: number;
  totalAmount: number;
  couponError?: string;
}

export default function CartPage() {
  const { refreshCounts, showToast } = useStore();
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);
  const [items, setItems] = useState<CartItemRow[]>([]);
  const [pricing, setPricing] = useState<CartPricing | null>(null);
  const [delivery, setDelivery] = useState<"standard" | "express" | "boutique_pickup">("standard");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);

  const loadCart = useCallback(async (deliveryMode: typeof delivery = delivery) => {
    try {
      const res = await fetch(`/api/cart?delivery=${deliveryMode}`);
      if (res.status === 401) {
        setUnauthorized(true);
        setLoading(false);
        return;
      }
      const data = (await res.json()) as {
        items?: CartItemRow[];
        pricing?: CartPricing;
        appliedCouponCode?: string | null;
      };
      setItems(data.items ?? []);
      setPricing(data.pricing ?? null);
      setAppliedCoupon(data.appliedCouponCode ?? null);
      if (data.appliedCouponCode) setCouponInput(data.appliedCouponCode);
    } finally {
      setLoading(false);
    }
  }, [delivery]);

  useEffect(() => {
    let cancelled = false;
    async function fetchInitial() {
      try {
        const res = await fetch(`/api/cart?delivery=${delivery}`);
        if (cancelled) return;
        if (res.status === 401) {
          setUnauthorized(true);
          setLoading(false);
          return;
        }
        const data = (await res.json()) as {
          items?: CartItemRow[];
          pricing?: CartPricing;
          appliedCouponCode?: string | null;
        };
        if (cancelled) return;
        setItems(data.items ?? []);
        setPricing(data.pricing ?? null);
        setAppliedCoupon(data.appliedCouponCode ?? null);
        if (data.appliedCouponCode) setCouponInput(data.appliedCouponCode);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void fetchInitial();
    return () => {
      cancelled = true;
    };
  }, [delivery]);

  async function updateQty(cartItemId: string, quantity: number) {
    await fetch("/api/cart", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cartItemId, quantity }),
    });
    await refreshCounts();
    await loadCart();
  }

  async function removeItem(cartItemId: string) {
    await fetch(`/api/cart?itemId=${cartItemId}`, { method: "DELETE" });
    await refreshCounts();
    await loadCart();
  }

  async function applyCoupon(e: React.FormEvent) {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const valRes = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: couponInput.trim(),
        subtotal: pricing?.subtotal ?? 0,
      }),
    });
    const valData = (await valRes.json()) as { error?: string; coupon?: { code: string } };
    if (!valRes.ok) {
      showToast(valData.error || "Invalid coupon.", "error");
      return;
    }

    await fetch("/api/cart", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ couponCode: valData.coupon?.code || couponInput.trim() }),
    });
    showToast("Coupon applied to your bag.");
    await loadCart();
  }

  async function clearCoupon() {
    await fetch("/api/cart", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ couponCode: null }),
    });
    setCouponInput("");
    setAppliedCoupon(null);
    await loadCart();
  }

  return (
    <div className="min-h-screen bg-[#F8F2E9] text-[#2B1916]">
      <div className="border-b border-[#C69A50]/40 bg-[#350B0D] px-4 py-5 text-[#F8F2E9] sm:py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <div>
            <Link href="/" className="font-heritage text-xl font-bold tracking-wider text-[#E6C58B] sm:text-2xl">
              SHARAN SILKS
            </Link>
            <h1 className="mt-1 font-heritage text-2xl font-bold sm:text-3xl">Your Shopping Bag</h1>
          </div>
          <Link href="/collections" className="text-xs font-semibold uppercase tracking-wider text-[#E6C58B] hover:underline">
            Continue Shopping →
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10">
        {loading ? (
          <div className="rounded-2xl border border-[#C69A50]/30 bg-white p-10 text-center text-sm text-[#6B5650]">
            Loading your Sharan Silks shopping bag...
          </div>
        ) : unauthorized ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-[#C69A50]/40 bg-white p-8 text-center luxury-shadow">
            <ShoppingBag className="mx-auto h-10 w-10 text-[#C69A50]" />
            <h2 className="mt-3 font-heritage text-2xl font-bold text-[#350B0D]">
              Sign In to View Your Bag
            </h2>
            <p className="mt-2 text-sm text-[#6B5650]">
              Your shopping bag is securely synced to your Sharan Silks account in Supabase.
            </p>
            <Link
              href="/auth/login?next=/cart"
              className="mt-5 inline-block rounded-lg bg-[#350B0D] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#E6C58B]"
            >
              Sign In / Create Account
            </Link>
          </div>
        ) : items.length === 0 ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-[#C69A50]/40 bg-white p-10 text-center luxury-shadow">
            <ShoppingBag className="mx-auto h-10 w-10 text-[#C69A50]" />
            <h2 className="mt-3 font-heritage text-2xl font-bold text-[#350B0D]">Your Bag is Empty</h2>
            <p className="mt-2 text-sm text-[#6B5650]">
              Explore our Kanchipuram, Banarasi, and heritage pure silk collections.
            </p>
            <Link
              href="/collections"
              className="mt-5 inline-block rounded-lg bg-[#350B0D] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#E6C58B]"
            >
              Explore Pure Silks
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Items List */}
            <div className="space-y-4 lg:col-span-8">
              {items.map((item) => {
                const product = item.products;
                const price =
                  item.product_variants?.price_override ??
                  product.discounted_price ??
                  product.original_price;
                const img =
                  product.product_images?.find((i) => i.is_primary)?.image_url ??
                  product.product_images?.[0]?.image_url;

                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-4 rounded-2xl border border-[#C69A50]/35 bg-white p-4 luxury-shadow sm:flex-row sm:items-center"
                  >
                    <div className="h-28 w-22 shrink-0 overflow-hidden rounded-xl bg-[#F4EADF]">
                      {img ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={img} alt={product.name} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[#350B0D] text-[10px] text-[#E6C58B]">
                          SILK
                        </div>
                      )}
                    </div>

                    <div className="flex-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C69A50]">
                        {product.silk_type}
                      </p>
                      <Link
                        href={`/products/${product.slug}`}
                        className="font-heritage text-xl font-bold text-[#350B0D] hover:underline"
                      >
                        {product.name}
                      </Link>
                      {item.product_variants?.variant_name && (
                        <p className="text-xs text-[#6B5650]">Variant: {item.product_variants.variant_name}</p>
                      )}
                      <p className="mt-1 text-sm font-bold text-[#2B1916]">
                        {formatINR(Number(price))} each
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="flex items-center rounded-lg border border-[#C69A50]/50">
                        <button
                          type="button"
                          onClick={() => void updateQty(item.id, item.quantity - 1)}
                          className="px-3 py-1 font-bold text-[#350B0D]"
                        >
                          −
                        </button>
                        <span className="px-3 text-sm font-semibold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => void updateQty(item.id, item.quantity + 1)}
                          className="px-3 py-1 font-bold text-[#350B0D]"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        aria-label="Remove item"
                        onClick={() => void removeItem(item.id)}
                        className="rounded-lg p-2 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Order Summary */}
            <div className="space-y-5 lg:col-span-4">
              <div className="rounded-2xl border border-[#C69A50]/45 bg-white p-6 luxury-shadow space-y-5">
                <h2 className="font-heritage text-2xl font-bold text-[#350B0D]">Order Summary</h2>

                {/* Delivery Option */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#350B0D]">
                    Delivery Method
                  </label>
                  <select
                    value={delivery}
                    onChange={(e) =>
                      setDelivery(e.target.value as "standard" | "express" | "boutique_pickup")
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
                  >
                    <option value="standard">Standard Insured Delivery</option>
                    <option value="express">Express Priority Air Shipping</option>
                    <option value="boutique_pickup">Boutique Pickup (Free)</option>
                  </select>
                </div>

                {/* Coupon Form */}
                <form onSubmit={applyCoupon} className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#350B0D]">
                    Coupon Code
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#C69A50]" />
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="SHARAN10"
                        className="w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] py-2 pl-8 pr-3 text-xs uppercase"
                      />
                    </div>
                    <button
                      type="submit"
                      className="rounded-lg border border-[#350B0D] px-4 py-2 text-xs font-bold text-[#350B0D] hover:bg-[#350B0D] hover:text-[#E6C58B]"
                    >
                      Apply
                    </button>
                  </div>
                  {appliedCoupon && (
                    <div className="flex items-center justify-between text-xs text-emerald-800">
                      <span>Applied: {appliedCoupon}</span>
                      <button type="button" onClick={() => void clearCoupon()} className="underline">
                        Remove
                      </button>
                    </div>
                  )}
                  {pricing?.couponError && <p className="text-xs text-red-700">{pricing.couponError}</p>}
                </form>

                {pricing && (
                  <div className="space-y-2.5 border-t border-[#C69A50]/30 pt-4 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[#6B5650]">Subtotal</span>
                      <span className="font-semibold">{formatINR(pricing.subtotal)}</span>
                    </div>
                    {pricing.discountAmount > 0 && (
                      <div className="flex justify-between text-emerald-800">
                        <span>Coupon Discount</span>
                        <span>− {formatINR(pricing.discountAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-[#6B5650]">Shipping</span>
                      <span className="font-semibold">
                        {pricing.shippingAmount === 0 ? "FREE" : formatINR(pricing.shippingAmount)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6B5650]">Estimated GST</span>
                      <span className="font-semibold">{formatINR(pricing.taxAmount)}</span>
                    </div>
                    <div className="flex justify-between border-t border-[#C69A50]/40 pt-3 text-lg font-bold text-[#350B0D]">
                      <span>Total</span>
                      <span>{formatINR(pricing.totalAmount)}</span>
                    </div>
                  </div>
                )}

                <Link
                  href={`/checkout?delivery=${delivery}`}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#350B0D] py-3.5 text-sm font-bold uppercase tracking-wider text-[#E6C58B] shadow-lg hover:bg-[#210607]"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Coupon } from "@/lib/types/database";

export function CouponsManagerClient({ initialCoupons }: { initialCoupons: Coupon[] }) {
  const [coupons, setCoupons] = useState(initialCoupons);
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">("percentage");
  const [discountValue, setDiscountValue] = useState("10");
  const [minOrder, setMinOrder] = useState("5000");
  const [maxDiscount, setMaxDiscount] = useState("2500");
  const [usageLimit, setUsageLimit] = useState("100");
  const [expiresAt, setExpiresAt] = useState("");

  async function createCoupon(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        discount_type: discountType,
        discount_value: Number(discountValue),
        min_order_amount: Number(minOrder || 0),
        max_discount_amount: maxDiscount ? Number(maxDiscount) : null,
        usage_limit: usageLimit ? Number(usageLimit) : null,
        expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
        is_active: true,
      }),
    });
    const json = (await res.json()) as { coupon?: Coupon };
    if (res.ok && json.coupon) {
      setCoupons((prev) => [json.coupon!, ...prev]);
      setCode("");
    }
  }

  async function toggleCoupon(c: Coupon) {
    const res = await fetch("/api/admin/coupons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: c.id, is_active: !c.is_active }),
    });
    if (res.ok) {
      setCoupons((prev) => prev.map((x) => (x.id === c.id ? { ...x, is_active: !x.is_active } : x)));
    }
  }

  async function deleteCoupon(id: string) {
    const res = await fetch(`/api/admin/coupons?id=${id}`, { method: "DELETE" });
    if (res.ok) setCoupons((prev) => prev.filter((x) => x.id !== id));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">Coupon Management</h1>
        <p className="text-xs text-[#6B5650]">Create percentage or fixed discounts with order minimums and limits</p>
      </div>

      <form
        onSubmit={createCoupon}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-[#C69A50]/35 bg-white p-5 sm:grid-cols-4"
      >
        <input
          required
          placeholder="CODE (e.g. BRIDAL10)"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-xs uppercase"
        />
        <select
          value={discountType}
          onChange={(e) => setDiscountType(e.target.value as typeof discountType)}
          className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-xs"
        >
          <option value="percentage">Percentage (%)</option>
          <option value="fixed">Fixed Amount (INR)</option>
        </select>
        <input
          type="number"
          required
          placeholder="Value"
          value={discountValue}
          onChange={(e) => setDiscountValue(e.target.value)}
          className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-xs"
        />
        <input
          type="number"
          placeholder="Min Order (INR)"
          value={minOrder}
          onChange={(e) => setMinOrder(e.target.value)}
          className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-xs"
        />
        <input
          type="number"
          placeholder="Max Discount Cap (INR)"
          value={maxDiscount}
          onChange={(e) => setMaxDiscount(e.target.value)}
          className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-xs"
        />
        <input
          type="number"
          placeholder="Usage Limit"
          value={usageLimit}
          onChange={(e) => setUsageLimit(e.target.value)}
          className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-xs"
        />
        <input
          type="date"
          value={expiresAt}
          onChange={(e) => setExpiresAt(e.target.value)}
          className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-xs"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#350B0D] px-4 py-2 text-xs font-bold uppercase text-[#E6C58B]"
        >
          <Plus className="h-4 w-4" />
          Create Coupon
        </button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-[#C69A50]/35 bg-white luxury-shadow">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#C69A50]/30 bg-[#F4EADF] text-[#350B0D]">
            <tr>
              <th className="p-3.5">Code</th>
              <th className="p-3.5">Discount</th>
              <th className="p-3.5">Min Order</th>
              <th className="p-3.5">Used / Limit</th>
              <th className="p-3.5">Expires</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {coupons.map((c) => (
              <tr key={c.id} className="border-b border-[#F4EADF]">
                <td className="p-3.5 font-mono font-bold text-[#350B0D]">{c.code}</td>
                <td className="p-3.5">
                  {c.discount_type === "percentage" ? `${c.discount_value}%` : `₹${c.discount_value}`}
                </td>
                <td className="p-3.5">₹{c.min_order_amount}</td>
                <td className="p-3.5">
                  {c.used_count} / {c.usage_limit ?? "∞"}
                </td>
                <td className="p-3.5">
                  {c.expires_at ? new Date(c.expires_at).toLocaleDateString("en-IN") : "Never"}
                </td>
                <td className="p-3.5">
                  <button
                    type="button"
                    onClick={() => void toggleCoupon(c)}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      c.is_active ? "bg-emerald-100 text-emerald-800" : "bg-gray-200 text-gray-700"
                    }`}
                  >
                    {c.is_active ? "Active" : "Disabled"}
                  </button>
                </td>
                <td className="p-3.5 text-right">
                  <button type="button" onClick={() => void deleteCoupon(c.id)} className="text-red-700">
                    <Trash2 className="inline h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { Check, CheckCircle2, X } from "lucide-react";
import type { Review } from "@/lib/types/database";

export function ReviewsManagerClient({ initialReviews }: { initialReviews: Review[] }) {
  const [reviews, setReviews] = useState(initialReviews);

  async function moderate(id: string, status: "approved" | "rejected") {
    const res = await fetch("/api/admin/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">Reviews Management</h1>
        <p className="text-xs text-[#6B5650]">Moderate verified purchase customer testimonials</p>
      </div>

      <div className="space-y-4">
        {reviews.map((r) => (
          <div
            key={r.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#C69A50]/35 bg-white p-5 luxury-shadow"
          >
            <div className="space-y-1 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-[#350B0D]">{r.profiles?.full_name || "Customer"}</span>
                <span className="text-[#C69A50] font-bold">{r.rating} ★</span>
                {r.is_verified_purchase && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                    <CheckCircle2 className="h-3 w-3" />
                    Verified Purchase
                  </span>
                )}
                <span className="rounded bg-[#F4EADF] px-2 py-0.5 uppercase font-semibold">
                  {r.status}
                </span>
              </div>
              <p className="font-semibold text-[#2B1916]">{r.products?.name}</p>
              <p className="text-sm text-[#2B1916]/85">{r.comment}</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void moderate(r.id, "approved")}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white"
              >
                <Check className="h-3.5 w-3.5" />
                Approve
              </button>
              <button
                type="button"
                onClick={() => void moderate(r.id, "rejected")}
                className="inline-flex items-center gap-1 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white"
              >
                <X className="h-3.5 w-3.5" />
                Reject
              </button>
            </div>
          </div>
        ))}
        {reviews.length === 0 && (
          <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-8 text-center text-sm text-[#6B5650]">
            No customer reviews submitted yet.
          </div>
        )}
      </div>
    </div>
  );
}

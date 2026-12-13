"use client";

import React, { useState } from "react";
import { RotateCcw } from "lucide-react";
import { formatINR } from "@/lib/types/database";

interface PaymentRow {
  id: string;
  order_id: string;
  provider: string;
  razorpay_payment_id: string | null;
  razorpay_order_id: string | null;
  method_detail: string | null;
  amount: number;
  status: string;
  created_at: string;
  orders: { order_number: string; customer_name: string } | null;
  refunds: Array<{ id: string; amount: number; status: string; razorpay_refund_id: string | null }>;
}

export function PaymentsManagerClient({ initialPayments }: { initialPayments: PaymentRow[] }) {
  const [payments, setPayments] = useState(initialPayments);
  const [refundTarget, setRefundTarget] = useState<PaymentRow | null>(null);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("Customer requested cancellation/return");
  const [processing, setProcessing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function submitRefund(e: React.FormEvent) {
    e.preventDefault();
    if (!refundTarget) return;
    setProcessing(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/payments/refund", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentId: refundTarget.id,
          amount: Number(amount),
          reason,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback(json.error || "Refund failed.");
      } else {
        setPayments((prev) =>
          prev.map((p) =>
            p.id === refundTarget.id
              ? {
                  ...p,
                  status: Number(amount) >= Number(p.amount) ? "refunded" : "partially_refunded",
                }
              : p
          )
        );
        setRefundTarget(null);
        setFeedback("Refund processed via Razorpay.");
      }
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">Razorpay & Payment Management</h1>
        <p className="text-xs text-[#6B5650]">Verify online transactions, COD records, and initiate secure refunds</p>
      </div>

      {feedback && <p className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-900">{feedback}</p>}

      <div className="overflow-x-auto rounded-2xl border border-[#C69A50]/35 bg-white luxury-shadow">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#C69A50]/30 bg-[#F4EADF] text-[#350B0D]">
            <tr>
              <th className="p-3.5">Payment ID</th>
              <th className="p-3.5">Order</th>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Method</th>
              <th className="p-3.5">Amount</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Refunds</th>
              <th className="p-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p.id} className="border-b border-[#F4EADF]">
                <td className="p-3.5 font-mono text-[11px]">
                  {p.razorpay_payment_id || p.razorpay_order_id || p.id.slice(0, 8)}
                </td>
                <td className="p-3.5 font-bold text-[#350B0D]">{p.orders?.order_number}</td>
                <td className="p-3.5">{p.orders?.customer_name}</td>
                <td className="p-3.5 uppercase">{p.method_detail || p.provider}</td>
                <td className="p-3.5 font-bold">{formatINR(Number(p.amount))}</td>
                <td className="p-3.5 uppercase font-semibold">{p.status.replace(/_/g, " ")}</td>
                <td className="p-3.5">
                  {p.refunds?.length
                    ? p.refunds.map((r) => `${formatINR(Number(r.amount))} (${r.status})`).join(", ")
                    : "None"}
                </td>
                <td className="p-3.5 text-right">
                  {p.provider === "razorpay" && p.status === "captured" && (
                    <button
                      type="button"
                      onClick={() => {
                        setRefundTarget(p);
                        setAmount(String(p.amount));
                      }}
                      className="inline-flex items-center gap-1 rounded bg-[#350B0D] px-3 py-1 text-[#E6C58B]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Refund
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {payments.length === 0 && (
              <tr>
                <td colSpan={8} className="p-8 text-center text-[#6B5650]">
                  No payment records yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {refundTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <form
            onSubmit={submitRefund}
            className="w-full max-w-md space-y-4 rounded-2xl border border-[#C69A50] bg-[#F8F2E9] p-6"
          >
            <h2 className="font-heritage text-2xl font-bold text-[#350B0D]">
              Process Razorpay Refund
            </h2>
            <p className="text-xs text-[#6B5650]">
              Order {refundTarget.orders?.order_number} · Max {formatINR(Number(refundTarget.amount))}
            </p>
            <input
              type="number"
              required
              min={1}
              max={Number(refundTarget.amount)}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-lg border border-[#C69A50]/40 bg-white px-3 py-2 text-sm"
            />
            <textarea
              required
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-lg border border-[#C69A50]/40 bg-white px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRefundTarget(null)}
                className="rounded-lg border px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={processing}
                className="rounded-lg bg-[#350B0D] px-5 py-2 text-xs font-bold uppercase text-[#E6C58B]"
              >
                {processing ? "Refunding..." : "Confirm Refund"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

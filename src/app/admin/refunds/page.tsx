import React from "react";
import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { formatINR } from "@/lib/types/database";

export const dynamic = "force-dynamic";

export default async function AdminRefundsPage() {
  const { session, supabase } = await requireAdminPage("refunds");

  const { data: refunds } = await supabase
    .from("refunds")
    .select(
      "*, orders(order_number, customer_name, customer_email, total_amount), payments(razorpay_payment_id, provider)"
    )
    .order("created_at", { ascending: false });

  const list = refunds ?? [];
  const totalRefunded = list.reduce((s, r) => s + Number(r.amount || 0), 0);

  return (
    <AdminShell adminEmail={session.email} roles={session.roles}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">Refund Management</h1>
            <p className="text-xs text-[#6B5650]">
              Track Razorpay refunds, cancellation reversals, and refund audit records
            </p>
          </div>
          <Link
            href="/admin/payments"
            className="rounded-lg bg-[#350B0D] px-4 py-2 text-xs font-bold uppercase text-[#E6C58B]"
          >
            Issue Refund from Payments →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-5">
            <p className="text-xs uppercase text-[#6B5650]">Total Refund Records</p>
            <p className="mt-1 font-heritage text-3xl font-bold text-[#350B0D]">{list.length}</p>
          </div>
          <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-5">
            <p className="text-xs uppercase text-[#6B5650]">Total Refunded Value</p>
            <p className="mt-1 font-heritage text-3xl font-bold text-[#350B0D]">
              {formatINR(totalRefunded)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-5">
            <p className="text-xs uppercase text-[#6B5650]">Processed Refunds</p>
            <p className="mt-1 font-heritage text-3xl font-bold text-[#350B0D]">
              {list.filter((r) => r.status === "processed").length}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#C69A50]/35 bg-white luxury-shadow">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#C69A50]/30 bg-[#F4EADF] text-[#350B0D]">
              <tr>
                <th className="p-3.5">Razorpay Refund ID</th>
                <th className="p-3.5">Order</th>
                <th className="p-3.5">Customer</th>
                <th className="p-3.5">Payment ID</th>
                <th className="p-3.5">Amount</th>
                <th className="p-3.5">Reason</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Date</th>
              </tr>
            </thead>
            <tbody>
              {list.map((r) => {
                const ord = r.orders as unknown as {
                  order_number?: string;
                  customer_name?: string;
                  customer_email?: string;
                } | null;
                const pay = r.payments as unknown as { razorpay_payment_id?: string } | null;
                return (
                  <tr key={r.id} className="border-b border-[#F4EADF]">
                    <td className="p-3.5 font-mono text-[11px]">
                      {r.razorpay_refund_id || r.id.slice(0, 8)}
                    </td>
                    <td className="p-3.5 font-bold text-[#350B0D]">{ord?.order_number}</td>
                    <td className="p-3.5">
                      {ord?.customer_name}
                      <span className="block text-[10px] text-[#6B5650]">{ord?.customer_email}</span>
                    </td>
                    <td className="p-3.5 font-mono text-[11px]">{pay?.razorpay_payment_id || "—"}</td>
                    <td className="p-3.5 font-bold">{formatINR(Number(r.amount))}</td>
                    <td className="p-3.5 max-w-xs truncate">{r.reason || "—"}</td>
                    <td className="p-3.5">
                      <span className="rounded-full bg-[#350B0D] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#E6C58B]">
                        {r.status}
                      </span>
                    </td>
                    <td className="p-3.5">{new Date(r.created_at).toLocaleDateString("en-IN")}</td>
                  </tr>
                );
              })}
              {list.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-[#6B5650]">
                    No refunds have been processed yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}

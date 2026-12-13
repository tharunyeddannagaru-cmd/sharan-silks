"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Download, Eye, Search, X } from "lucide-react";
import { formatINR } from "@/lib/types/database";

export interface CustomerSummaryRow {
  id: string;
  full_name: string | null;
  email: string;
  phone: string | null;
  email_verified: boolean;
  created_at: string;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
  addresses: Array<{
    id: string;
    label: string;
    address_line1: string;
    city: string;
    state: string;
    postal_code: string;
  }>;
  orders: Array<{
    id: string;
    order_number: string;
    total_amount: number;
    order_status: string;
    payment_status: string;
    placed_at: string;
  }>;
}

export function CustomersManagerClient({ customers }: { customers: CustomerSummaryRow[] }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "verified" | "buyers">("all");
  const [selected, setSelected] = useState<CustomerSummaryRow | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (statusFilter === "verified" && !c.email_verified) return false;
      if (statusFilter === "buyers" && c.orderCount === 0) return false;
      if (!q) return true;
      return (
        (c.full_name ?? "").toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.phone ?? "").toLowerCase().includes(q)
      );
    });
  }, [customers, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">Customer Management</h1>
          <p className="text-xs text-[#6B5650]">
            Search patrons, inspect saved addresses, and review order & spending history
          </p>
        </div>
        <a
          href="/api/admin/reports/export?type=customers"
          className="inline-flex items-center gap-2 rounded-lg bg-[#350B0D] px-4 py-2 text-xs font-bold uppercase text-[#E6C58B]"
        >
          <Download className="h-4 w-4" />
          Export Customers CSV
        </a>
      </div>

      <div className="flex flex-wrap gap-3 rounded-2xl border border-[#C69A50]/35 bg-white p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C69A50]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or phone..."
            className="w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] py-2 pl-9 pr-3 text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-xs"
        >
          <option value="all">All Customers</option>
          <option value="verified">Email Verified</option>
          <option value="buyers">Repeat / Paying Buyers</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#C69A50]/35 bg-white luxury-shadow">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#C69A50]/30 bg-[#F4EADF] text-[#350B0D]">
            <tr>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Email & Phone</th>
              <th className="p-3.5">Registered</th>
              <th className="p-3.5">Orders</th>
              <th className="p-3.5">Total Spend</th>
              <th className="p-3.5">Last Order</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Profile</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id} className="border-b border-[#F4EADF]">
                <td className="p-3.5 font-semibold text-[#350B0D]">{c.full_name || "Patron"}</td>
                <td className="p-3.5">
                  <p>{c.email}</p>
                  <p className="text-[11px] text-[#6B5650]">{c.phone || "—"}</p>
                </td>
                <td className="p-3.5">{new Date(c.created_at).toLocaleDateString("en-IN")}</td>
                <td className="p-3.5 font-bold">{c.orderCount}</td>
                <td className="p-3.5 font-bold text-[#350B0D]">{formatINR(c.totalSpent)}</td>
                <td className="p-3.5">
                  {c.lastOrderAt ? new Date(c.lastOrderAt).toLocaleDateString("en-IN") : "—"}
                </td>
                <td className="p-3.5">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      c.email_verified ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {c.email_verified ? "Verified" : "Unverified"}
                  </span>
                </td>
                <td className="p-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => setSelected(c)}
                    className="inline-flex items-center gap-1 rounded bg-[#350B0D] px-3 py-1 text-[#E6C58B]"
                  >
                    <Eye className="h-3 w-3" />
                    View
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="p-8 text-center text-[#6B5650]">
                  No customers matched your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#C69A50] bg-[#F8F2E9] p-6">
            <div className="mb-4 flex items-center justify-between border-b border-[#C69A50]/30 pb-3">
              <div>
                <h2 className="font-heritage text-2xl font-bold text-[#350B0D]">
                  {selected.full_name || "Patron Profile"}
                </h2>
                <p className="text-xs text-[#6B5650]">
                  {selected.email} · {selected.phone || "No phone"}
                </p>
              </div>
              <button type="button" onClick={() => setSelected(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="rounded-xl border border-[#C69A50]/35 bg-white p-4">
                <p className="font-bold uppercase text-[#350B0D]">Saved Addresses</p>
                {selected.addresses.length > 0 ? (
                  selected.addresses.map((a) => (
                    <p key={a.id} className="mt-1.5 text-[#6B5650]">
                      <strong>{a.label}:</strong> {a.address_line1}, {a.city}, {a.state} –{" "}
                      {a.postal_code}
                    </p>
                  ))
                ) : (
                  <p className="mt-1 text-[#6B5650]">No saved addresses.</p>
                )}
              </div>

              <div className="rounded-xl border border-[#C69A50]/35 bg-white p-4">
                <div className="mb-2 flex items-center justify-between">
                  <p className="font-bold uppercase text-[#350B0D]">
                    Order History ({selected.orders.length})
                  </p>
                  <Link href="/admin/orders" className="text-[#C69A50] underline">
                    Manage in Orders →
                  </Link>
                </div>
                {selected.orders.length > 0 ? (
                  selected.orders.map((o) => (
                    <div key={o.id} className="flex justify-between border-b border-[#F4EADF] py-2">
                      <span>
                        <strong>{o.order_number}</strong> · {new Date(o.placed_at).toLocaleDateString("en-IN")}
                      </span>
                      <span>
                        {o.order_status.toUpperCase()} ·{" "}
                        <strong>{formatINR(Number(o.total_amount))}</strong>
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-[#6B5650]">No orders placed yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

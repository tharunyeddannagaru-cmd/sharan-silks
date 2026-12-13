"use client";

import React, { useState } from "react";
import { Download, FileText, Printer } from "lucide-react";

const REPORTS = [
  { type: "sales", title: "Sales Report", desc: "Order revenue, taxes, discounts, and net totals" },
  { type: "orders", title: "Order Report", desc: "Full fulfilment, payment, and status ledger" },
  { type: "customers", title: "Customer Report", desc: "Patron profiles, verified emails, and phone numbers" },
  { type: "products", title: "Product Catalog Report", desc: "SKUs, pricing, ratings, and publication status" },
  { type: "inventory", title: "Inventory Stock Report", desc: "Current stock, reserved units, and thresholds" },
  { type: "payments", title: "Payment Transactions Report", desc: "Razorpay IDs, COD records, and statuses" },
  { type: "newsletter", title: "Newsletter Subscribers Report", desc: "Subscribed emails and opt-in dates" },
];

export function ReportsClient() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");

  const dateQuery = `${from ? `&from=${encodeURIComponent(from)}` : ""}${
    to ? `&to=${encodeURIComponent(to)}` : ""
  }`;
  const filteredReports = REPORTS.filter(
    (r) =>
      !search.trim() ||
      r.title.toLowerCase().includes(search.toLowerCase()) ||
      r.desc.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">Sales Reports & Exports</h1>
          <p className="text-xs text-[#6B5650]">
            Filter by date and download live CSV, PDF, or print-ready business reports
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={`/api/admin/reports/pdf?${dateQuery.replace(/^&/, "")}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-[#C69A50] px-4 py-2 text-xs font-bold uppercase text-[#210607]"
          >
            <FileText className="h-4 w-4" />
            Download Sales PDF
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg border border-[#350B0D] px-4 py-2 text-xs font-bold uppercase text-[#350B0D]"
          >
            <Printer className="h-4 w-4" />
            Print Page
          </button>
        </div>
      </div>

      {/* Date & Search Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#C69A50]/35 bg-white p-4 text-xs">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search report type..."
          className="flex-1 min-w-[200px] rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
        />
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
        />
        <span>to</span>
        <input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filteredReports.map((r) => (
          <div
            key={r.type}
            className="flex flex-col justify-between rounded-2xl border border-[#C69A50]/35 bg-white p-5 luxury-shadow"
          >
            <div>
              <h2 className="font-heritage text-xl font-bold text-[#350B0D]">{r.title}</h2>
              <p className="mt-1 text-xs text-[#6B5650]">{r.desc}</p>
            </div>
            <a
              href={`/api/admin/reports/export?type=${r.type}${dateQuery}`}
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-[#350B0D] px-4 py-2.5 text-xs font-bold uppercase text-[#E6C58B]"
            >
              <Download className="h-4 w-4" />
              Download CSV
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}

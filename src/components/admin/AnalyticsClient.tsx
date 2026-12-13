"use client";

import React, { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { DashboardCharts } from "@/components/admin/DashboardCharts";
import { formatINR } from "@/lib/types/database";

interface AnalyticsOrder {
  id: string;
  total_amount: number;
  order_status: string;
  placed_at: string;
  order_items: Array<{
    product_name: string;
    quantity: number;
    line_total: number;
    products?: { silk_type?: string } | null;
  }>;
}

export function AnalyticsClient({ orders }: { orders: AnalyticsOrder[] }) {
  const [granularity, setGranularity] = useState<"daily" | "weekly" | "monthly" | "yearly">("daily");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (o.order_status === "cancelled") return false;
      const dt = new Date(o.placed_at).getTime();
      if (fromDate && dt < new Date(fromDate).getTime()) return false;
      if (toDate && dt > new Date(toDate + "T23:59:59").getTime()) return false;
      return true;
    });
  }, [orders, fromDate, toDate]);

  const totalRevenue = filtered.reduce((s, o) => s + Number(o.total_amount || 0), 0);
  const aov = filtered.length > 0 ? totalRevenue / filtered.length : 0;

  const chartData = useMemo(() => {
    const map = new Map<string, { revenue: number; orders: number }>();
    for (const o of filtered) {
      const d = new Date(o.placed_at);
      let key = "";
      if (granularity === "yearly") {
        key = String(d.getFullYear());
      } else if (granularity === "monthly") {
        key = d.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
      } else if (granularity === "weekly") {
        const weekStart = new Date(d);
        weekStart.setDate(d.getDate() - d.getDay());
        key = `Wk ${weekStart.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`;
      } else {
        key = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
      }
      const prev = map.get(key) ?? { revenue: 0, orders: 0 };
      map.set(key, {
        revenue: prev.revenue + Number(o.total_amount || 0),
        orders: prev.orders + 1,
      });
    }
    return Array.from(map.entries()).map(([label, v]) => ({ label, ...v }));
  }, [filtered, granularity]);

  const { productPerf, categoryPerf } = useMemo(() => {
    const prodMap = new Map<string, { qty: number; revenue: number }>();
    const catMap = new Map<string, { qty: number; revenue: number }>();

    for (const ord of filtered) {
      for (const item of ord.order_items ?? []) {
        const pPrev = prodMap.get(item.product_name) ?? { qty: 0, revenue: 0 };
        prodMap.set(item.product_name, {
          qty: pPrev.qty + Number(item.quantity || 0),
          revenue: pPrev.revenue + Number(item.line_total || 0),
        });

        const catName = item.products?.silk_type || "Pure Silk";
        const cPrev = catMap.get(catName) ?? { qty: 0, revenue: 0 };
        catMap.set(catName, {
          qty: cPrev.qty + Number(item.quantity || 0),
          revenue: cPrev.revenue + Number(item.line_total || 0),
        });
      }
    }

    return {
      productPerf: Array.from(prodMap.entries())
        .map(([name, v]) => ({ name, ...v }))
        .sort((a, b) => b.revenue - a.revenue),
      categoryPerf: Array.from(catMap.entries())
        .map(([name, v]) => ({ name, ...v }))
        .sort((a, b) => b.revenue - a.revenue),
    };
  }, [filtered]);

  const exportUrl = `/api/admin/reports/export?type=sales${
    fromDate ? `&from=${encodeURIComponent(fromDate)}` : ""
  }${toDate ? `&to=${encodeURIComponent(toDate)}` : ""}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">Sales Analytics</h1>
          <p className="text-xs text-[#6B5650]">Live revenue, order, product, and category trends</p>
        </div>
        <a
          href={exportUrl}
          className="inline-flex items-center gap-2 rounded-lg bg-[#350B0D] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#E6C58B]"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </a>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#C69A50]/35 bg-white p-4">
        <div className="flex flex-wrap gap-2">
          {(["daily", "weekly", "monthly", "yearly"] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGranularity(g)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider ${
                granularity === g
                  ? "bg-[#350B0D] text-[#E6C58B]"
                  : "border border-[#C69A50]/40 text-[#350B0D]"
              }`}
            >
              {g}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-1.5"
          />
          <span>to</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-1.5"
          />
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-5">
          <p className="text-xs uppercase text-[#6B5650]">Filtered Revenue</p>
          <p className="mt-1 font-heritage text-3xl font-bold text-[#350B0D]">
            {formatINR(totalRevenue)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-5">
          <p className="text-xs uppercase text-[#6B5650]">Orders</p>
          <p className="mt-1 font-heritage text-3xl font-bold text-[#350B0D]">{filtered.length}</p>
        </div>
        <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-5">
          <p className="text-xs uppercase text-[#6B5650]">Average Order Value</p>
          <p className="mt-1 font-heritage text-3xl font-bold text-[#350B0D]">{formatINR(aov)}</p>
        </div>
      </div>

      <DashboardCharts data={chartData} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-5">
          <h2 className="font-heritage text-xl font-bold text-[#350B0D]">Product Performance</h2>
          <div className="mt-3 space-y-2 text-xs">
            {productPerf.map((p) => (
              <div key={p.name} className="flex justify-between border-b border-[#F4EADF] pb-2">
                <span className="font-medium">{p.name}</span>
                <span className="font-bold text-[#350B0D]">
                  {p.qty} units · {formatINR(p.revenue)}
                </span>
              </div>
            ))}
            {productPerf.length === 0 && <p className="text-[#6B5650]">No product sales in range.</p>}
          </div>
        </div>

        <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-5">
          <h2 className="font-heritage text-xl font-bold text-[#350B0D]">Category Performance</h2>
          <div className="mt-3 space-y-2 text-xs">
            {categoryPerf.map((c) => (
              <div key={c.name} className="flex justify-between border-b border-[#F4EADF] pb-2">
                <span className="font-medium">{c.name}</span>
                <span className="font-bold text-[#350B0D]">
                  {c.qty} units · {formatINR(c.revenue)}
                </span>
              </div>
            ))}
            {categoryPerf.length === 0 && <p className="text-[#6B5650]">No category sales in range.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

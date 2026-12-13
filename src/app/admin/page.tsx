import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Cog,
  CreditCard,
  IndianRupee,
  Package,
  RotateCcw,
  ShoppingBag,
  TrendingUp,
  Truck,
  Undo2,
  Users,
  XCircle,
} from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  DashboardCharts,
  type ChartDataPoint,
  type DistributionSlice,
} from "@/components/admin/DashboardCharts";
import { formatINR } from "@/lib/types/database";

export const dynamic = "force-dynamic";

function calcPercentChange(current: number, previous: number): string | null {
  if (previous <= 0 && current <= 0) return null;
  if (previous <= 0) return "+100% vs prev";
  const pct = Math.round(((current - previous) / previous) * 100);
  return `${pct >= 0 ? "+" : ""}${pct}% vs prev`;
}

export default async function AdminDashboardPage() {
  const { session, supabase } = await requireAdminPage("dashboard");

  const [ordersRes, customersRes, productsRes, inventoryRes, orderItemsRes, paymentsRes, refundsRes] =
    await Promise.all([
      supabase
        .from("orders")
        .select(
          "id, order_number, customer_name, total_amount, order_status, payment_status, payment_method, placed_at"
        )
        .order("placed_at", { ascending: false }),
      supabase
        .from("profiles")
        .select("id, full_name, email, created_at")
        .order("created_at", { ascending: false }),
      supabase.from("products").select("id, name, sku", { count: "exact" }),
      supabase
        .from("inventory")
        .select("product_id, stock_quantity, low_stock_threshold, products(name, sku)"),
      supabase.from("order_items").select("product_id, product_name, quantity, line_total"),
      supabase.from("payments").select("provider, status, amount"),
      supabase.from("refunds").select("amount, status"),
    ]);

  const orders = ordersRes.data ?? [];
  const customers = customersRes.data ?? [];
  const totalProducts = productsRes.count ?? 0;
  const inventoryRows = inventoryRes.data ?? [];
  const refunds = refundsRes.data ?? [];

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().slice(0, 10);

  const monthPrefix = now.toISOString().slice(0, 7);
  const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonthPrefix = prevMonthDate.toISOString().slice(0, 7);

  const nonCancelledOrders = orders.filter((o) => o.order_status !== "cancelled");
  const totalRevenue = nonCancelledOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

  const todayRevenue = nonCancelledOrders
    .filter((o) => o.placed_at.slice(0, 10) === todayStr)
    .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
  const yesterdayRevenue = nonCancelledOrders
    .filter((o) => o.placed_at.slice(0, 10) === yesterdayStr)
    .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

  const monthlyRevenue = nonCancelledOrders
    .filter((o) => o.placed_at.slice(0, 7) === monthPrefix)
    .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
  const prevMonthRevenue = nonCancelledOrders
    .filter((o) => o.placed_at.slice(0, 7) === prevMonthPrefix)
    .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

  const pendingOrders = orders.filter((o) =>
    ["pending", "payment_pending", "confirmed"].includes(o.order_status)
  ).length;
  const processingOrders = orders.filter((o) =>
    ["processing", "quality_check", "packed"].includes(o.order_status)
  ).length;
  const shippedOrders = orders.filter((o) =>
    ["shipped", "out_for_delivery"].includes(o.order_status)
  ).length;
  const deliveredOrders = orders.filter((o) => o.order_status === "delivered").length;
  const cancelledOrders = orders.filter((o) => o.order_status === "cancelled").length;
  const returnedOrders = orders.filter((o) =>
    ["returned", "refunded"].includes(o.order_status)
  ).length;

  const lowStockItems = inventoryRows.filter(
    (inv) => Number(inv.stock_quantity) <= Number(inv.low_stock_threshold)
  );
  const totalRefundAmount = refunds.reduce((sum, r) => sum + Number(r.amount || 0), 0);

  // Daily sales chart
  const dailyMap = new Map<string, { revenue: number; orders: number }>();
  for (const ord of nonCancelledOrders) {
    const day = new Date(ord.placed_at).toLocaleDateString("en-IN", {
      month: "short",
      day: "numeric",
    });
    const prev = dailyMap.get(day) ?? { revenue: 0, orders: 0 };
    dailyMap.set(day, {
      revenue: prev.revenue + Number(ord.total_amount || 0),
      orders: prev.orders + 1,
    });
  }
  const chartData: ChartDataPoint[] = Array.from(dailyMap.entries())
    .slice(0, 14)
    .reverse()
    .map(([label, val]) => ({ label, revenue: val.revenue, orders: val.orders }));

  // Status distribution chart
  const statusMap = new Map<string, number>();
  for (const o of orders) {
    const label = o.order_status.replace(/_/g, " ").toUpperCase();
    statusMap.set(label, (statusMap.get(label) ?? 0) + 1);
  }
  const statusDistribution: DistributionSlice[] = Array.from(statusMap.entries()).map(
    ([name, value]) => ({ name, value })
  );

  // Best-selling products
  const bestSellerMap = new Map<string, { name: string; qty: number; revenue: number }>();
  for (const item of orderItemsRes.data ?? []) {
    const key = item.product_id || item.product_name;
    const prev = bestSellerMap.get(key) ?? { name: item.product_name, qty: 0, revenue: 0 };
    bestSellerMap.set(key, {
      name: item.product_name,
      qty: prev.qty + Number(item.quantity || 0),
      revenue: prev.revenue + Number(item.line_total || 0),
    });
  }
  const bestSellers = Array.from(bestSellerMap.values())
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);

  const payments = paymentsRes.data ?? [];
  const capturedOnline = payments
    .filter((p) => p.provider === "razorpay" && p.status === "captured")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const codPendingAmount = payments
    .filter((p) => p.provider === "cod" && p.status === "cod_pending")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const kpis = [
    { label: "Total Revenue", value: formatINR(totalRevenue), href: "/admin/analytics", icon: IndianRupee, trend: null },
    { label: "Today's Revenue", value: formatINR(todayRevenue), href: "/admin/analytics", icon: TrendingUp, trend: calcPercentChange(todayRevenue, yesterdayRevenue) },
    { label: "Monthly Revenue", value: formatINR(monthlyRevenue), href: "/admin/analytics", icon: Calendar, trend: calcPercentChange(monthlyRevenue, prevMonthRevenue) },
    { label: "Total Orders", value: String(orders.length), href: "/admin/orders", icon: Package, trend: null },
    { label: "Total Customers", value: String(customers.length), href: "/admin/customers", icon: Users, trend: null },
    { label: "Total Products", value: String(totalProducts), href: "/admin/products", icon: ShoppingBag, trend: null },
    { label: "Pending Orders", value: String(pendingOrders), href: "/admin/orders", icon: Clock, trend: null },
    { label: "Processing Orders", value: String(processingOrders), href: "/admin/orders", icon: Cog, trend: null },
    { label: "Shipped Orders", value: String(shippedOrders), href: "/admin/shipping", icon: Truck, trend: null },
    { label: "Delivered Orders", value: String(deliveredOrders), href: "/admin/orders", icon: CheckCircle2, trend: null },
    { label: "Cancelled Orders", value: String(cancelledOrders), href: "/admin/orders", icon: XCircle, trend: null },
    { label: "Returned Orders", value: String(returnedOrders), href: "/admin/refunds", icon: Undo2, trend: null },
    { label: "Low Stock Products", value: String(lowStockItems.length), href: "/admin/inventory", icon: AlertTriangle, trend: null },
    { label: "Total Refunds", value: formatINR(totalRefundAmount), href: "/admin/refunds", icon: RotateCcw, trend: `${refunds.length} record(s)` },
  ];

  return (
    <AdminShell adminEmail={session.email} roles={session.roles}>
      <div className="space-y-8">
        <div>
          <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">Store Overview</h1>
          <p className="text-xs text-[#6B5650]">
            Real-time metrics computed directly from Supabase PostgreSQL records
          </p>
        </div>

        {/* 14 Clickable KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <Link
                key={kpi.label}
                href={kpi.href}
                className="group flex items-center justify-between rounded-2xl border border-[#C69A50]/35 bg-white p-4 luxury-shadow transition hover:-translate-y-0.5 hover:border-[#C69A50]"
              >
                <div className="min-w-0 pr-2">
                  <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-[#6B5650]">
                    {kpi.label}
                  </p>
                  <p className="mt-1 font-heritage text-2xl font-bold text-[#350B0D]">{kpi.value}</p>
                  {kpi.trend && (
                    <p className="mt-0.5 text-[10px] font-semibold text-[#C69A50]">{kpi.trend}</p>
                  )}
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#350B0D] text-[#E6C58B] transition group-hover:bg-[#210607]">
                  <Icon className="h-4 w-4 text-[#C69A50]" />
                </div>
              </Link>
            );
          })}
        </div>

        {/* Charts */}
        <DashboardCharts data={chartData} statusDistribution={statusDistribution} />

        {/* Payment Summary + Best Sellers + Low Stock */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-5 luxury-shadow">
            <h2 className="flex items-center gap-2 font-heritage text-xl font-bold text-[#350B0D]">
              <CreditCard className="h-5 w-5 text-[#C69A50]" />
              Payment Summary
            </h2>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[#6B5650]">Razorpay Captured</span>
                <span className="font-bold text-emerald-800">{formatINR(capturedOnline)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B5650]">COD Pending Collection</span>
                <span className="font-bold text-amber-800">{formatINR(codPendingAmount)}</span>
              </div>
              <Link
                href="/admin/payments"
                className="mt-2 inline-block text-xs font-semibold text-[#350B0D] underline"
              >
                View All Transactions →
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-5 luxury-shadow">
            <h2 className="font-heritage text-xl font-bold text-[#350B0D]">Top-Selling Sarees</h2>
            <div className="mt-4 space-y-2.5 text-xs">
              {bestSellers.length > 0 ? (
                bestSellers.map((bs) => (
                  <div key={bs.name} className="flex justify-between border-b border-[#F4EADF] pb-2">
                    <span className="truncate pr-2 font-medium">{bs.name}</span>
                    <span className="shrink-0 font-bold text-[#350B0D]">
                      {bs.qty} sold · {formatINR(bs.revenue)}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-[#6B5650]">No sales recorded yet.</p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-5 luxury-shadow">
            <h2 className="font-heritage text-xl font-bold text-[#350B0D]">Low-Stock Alerts</h2>
            <div className="mt-4 space-y-2.5 text-xs">
              {lowStockItems.length > 0 ? (
                lowStockItems.slice(0, 5).map((item) => {
                  const prod = item.products as unknown as { name?: string; sku?: string } | null;
                  return (
                    <div key={item.product_id} className="flex justify-between border-b border-[#F4EADF] pb-2">
                      <span className="truncate pr-2 font-medium">{prod?.name || prod?.sku}</span>
                      <span className="shrink-0 rounded bg-red-100 px-2 py-0.5 font-bold text-red-800">
                        {item.stock_quantity} left
                      </span>
                    </div>
                  );
                })
              ) : (
                <p className="text-[#6B5650]">All products are above low-stock thresholds.</p>
              )}
            </div>
          </div>
        </div>

        {/* Recent Orders & Recent Customers */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-5 luxury-shadow">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-heritage text-xl font-bold text-[#350B0D]">Recent Orders</h2>
              <Link href="/admin/orders" className="text-xs font-semibold text-[#C69A50] hover:underline">
                View All
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#C69A50]/30 text-[#6B5650]">
                    <th className="py-2">Order</th>
                    <th className="py-2">Customer</th>
                    <th className="py-2">Status</th>
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.slice(0, 6).map((ord) => (
                    <tr key={ord.id} className="border-b border-[#F4EADF]">
                      <td className="py-2.5 font-semibold text-[#350B0D]">{ord.order_number}</td>
                      <td className="py-2.5">{ord.customer_name}</td>
                      <td className="py-2.5 uppercase">{ord.order_status.replace(/_/g, " ")}</td>
                      <td className="py-2.5 text-right font-bold">
                        {formatINR(Number(ord.total_amount))}
                      </td>
                    </tr>
                  ))}
                  {orders.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-[#6B5650]">
                        No orders yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-5 luxury-shadow">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-heritage text-xl font-bold text-[#350B0D]">Recent Customers</h2>
              <Link href="/admin/customers" className="text-xs font-semibold text-[#C69A50] hover:underline">
                View All
              </Link>
            </div>
            <div className="space-y-3 text-xs">
              {customers.slice(0, 6).map((cust) => (
                <div key={cust.id} className="flex items-center justify-between border-b border-[#F4EADF] pb-2">
                  <div>
                    <p className="font-semibold text-[#350B0D]">{cust.full_name || "Unnamed Patron"}</p>
                    <p className="text-[#6B5650]">{cust.email}</p>
                  </div>
                  <span className="text-[#6B5650]">
                    {new Date(cust.created_at).toLocaleDateString("en-IN")}
                  </span>
                </div>
              ))}
              {customers.length === 0 && <p className="text-[#6B5650]">No registered customers yet.</p>}
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

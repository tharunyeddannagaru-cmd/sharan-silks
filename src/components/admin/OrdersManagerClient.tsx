"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Download, FileDown, Search, Send, X } from "lucide-react";
import { formatINR, type Order } from "@/lib/types/database";

const ORDER_STATUSES = [
  "pending",
  "payment_pending",
  "confirmed",
  "processing",
  "quality_check",
  "packed",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
  "returned",
  "refunded",
] as const;

export function OrdersManagerClient({ initialOrders }: { initialOrders: Order[] }) {
  const [orders, setOrders] = useState(initialOrders);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderStatus, setOrderStatus] = useState("confirmed");
  const [paymentStatus, setPaymentStatus] = useState("paid");
  const [courierName, setCourierName] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [estimatedDelivery, setEstimatedDelivery] = useState("");
  const [notifyCustomer, setNotifyCustomer] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((ord) => {
      if (statusFilter !== "all" && ord.order_status !== statusFilter) return false;
      if (paymentFilter !== "all" && ord.payment_method !== paymentFilter) return false;
      if (!q) return true;
      return (
        ord.order_number.toLowerCase().includes(q) ||
        ord.customer_name.toLowerCase().includes(q) ||
        ord.customer_email.toLowerCase().includes(q) ||
        ord.customer_phone.toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter, paymentFilter]);

  function openOrder(ord: Order) {
    setSelectedOrder(ord);
    setOrderStatus(ord.order_status);
    setPaymentStatus(ord.payment_status);
    setCourierName(ord.shipments?.courier_name ?? "");
    setTrackingNumber(ord.shipments?.tracking_number ?? "");
    setTrackingUrl(ord.shipments?.tracking_url ?? "");
    setEstimatedDelivery(
      ord.shipments?.estimated_delivery ? ord.shipments.estimated_delivery.slice(0, 10) : ""
    );
    setFeedback(null);
  }

  async function saveOrderUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedOrder) return;
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/orders/${selectedOrder.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_status: orderStatus,
          payment_status: paymentStatus,
          courier_name: courierName,
          tracking_number: trackingNumber,
          tracking_url: trackingUrl,
          estimated_delivery: estimatedDelivery ? new Date(estimatedDelivery).toISOString() : null,
          notify_customer: notifyCustomer,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        notificationResult?: { status?: string; error?: string } | null;
      };
      if (!res.ok) {
        setFeedback(json.error || "Update failed.");
      } else {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === selectedOrder.id
              ? {
                  ...o,
                  order_status: orderStatus as Order["order_status"],
                  payment_status: paymentStatus as Order["payment_status"],
                  shipments: {
                    courier_name: courierName,
                    tracking_number: trackingNumber,
                    tracking_url: trackingUrl,
                    shipment_status: orderStatus,
                    estimated_delivery: estimatedDelivery
                      ? new Date(estimatedDelivery).toISOString()
                      : null,
                  },
                }
              : o
          )
        );
        const waMsg = json.notificationResult
          ? ` WhatsApp status: ${json.notificationResult.status}${
              json.notificationResult.error ? ` (${json.notificationResult.error})` : ""
            }`
          : "";
        setFeedback(`Order updated successfully.${waMsg}`);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">Order Management</h1>
          <p className="text-xs text-[#6B5650]">
            Search, filter, and manage individual orders, courier tracking, PDF invoices, and WhatsApp alerts
          </p>
        </div>
        <a
          href="/api/admin/reports/export?type=orders"
          className="inline-flex items-center gap-2 rounded-lg bg-[#350B0D] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#E6C58B]"
        >
          <Download className="h-4 w-4" />
          Export Orders CSV
        </a>
      </div>

      {/* Search & Filter Bar */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#C69A50]/35 bg-white p-4 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C69A50]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order ID, customer name, email, or phone..."
            className="w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] py-2 pl-9 pr-3 text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-xs"
        >
          <option value="all">All Delivery Statuses</option>
          {ORDER_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st.replace(/_/g, " ").toUpperCase()}
            </option>
          ))}
        </select>
        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-xs"
        >
          <option value="all">All Payment Methods</option>
          <option value="razorpay">Razorpay Online</option>
          <option value="cod">Cash on Delivery (COD)</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#C69A50]/35 bg-white luxury-shadow">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#C69A50]/30 bg-[#F4EADF] text-[#350B0D]">
            <tr>
              <th className="p-3.5">Order ID</th>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Date</th>
              <th className="p-3.5">Items</th>
              <th className="p-3.5">Total</th>
              <th className="p-3.5">Payment</th>
              <th className="p-3.5">Delivery Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.map((ord) => (
              <tr key={ord.id} className="border-b border-[#F4EADF]">
                <td className="p-3.5 font-bold text-[#350B0D]">{ord.order_number}</td>
                <td className="p-3.5">
                  <p className="font-semibold">{ord.customer_name}</p>
                  <p className="text-[11px] text-[#6B5650]">{ord.customer_phone}</p>
                </td>
                <td className="p-3.5">{new Date(ord.placed_at).toLocaleDateString("en-IN")}</td>
                <td className="p-3.5">{ord.order_items?.length ?? 0} saree(s)</td>
                <td className="p-3.5 font-bold">{formatINR(Number(ord.total_amount))}</td>
                <td className="p-3.5">
                  <span className="uppercase font-semibold">{ord.payment_method}</span>
                  <span className="block text-[10px] text-[#6B5650]">
                    {ord.payment_status.replace(/_/g, " ")}
                  </span>
                </td>
                <td className="p-3.5">
                  <span className="rounded-full bg-[#350B0D] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#E6C58B]">
                    {ord.order_status.replace(/_/g, " ")}
                  </span>
                </td>
                <td className="p-3.5 text-right space-x-2">
                  <a
                    href={`/api/invoices/${ord.id}/pdf`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded border border-[#C69A50] px-2.5 py-1 text-[#350B0D]"
                  >
                    <FileDown className="h-3 w-3" />
                    Invoice
                  </a>
                  <button
                    type="button"
                    onClick={() => openOrder(ord)}
                    className="rounded bg-[#350B0D] px-3 py-1 font-semibold text-[#E6C58B]"
                  >
                    Manage
                  </button>
                </td>
              </tr>
            ))}
            {filteredOrders.length === 0 && (
              <tr>
                <td colSpan={8} className="p-8 text-center text-[#6B5650]">
                  No orders matched your current search or filter criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#C69A50] bg-[#F8F2E9] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#C69A50]/30 pb-3">
              <div>
                <h2 className="font-heritage text-2xl font-bold text-[#350B0D]">
                  Order {selectedOrder.order_number}
                </h2>
                <p className="text-xs text-[#6B5650]">
                  {selectedOrder.customer_name} · {selectedOrder.customer_email} ·{" "}
                  {selectedOrder.customer_phone}
                </p>
              </div>
              <button type="button" onClick={() => setSelectedOrder(null)}>
                <X className="h-5 w-5 text-[#350B0D]" />
              </button>
            </div>

            {/* Detailed Line Items, Totals & Addresses */}
            <div className="mb-4 space-y-3 rounded-xl border border-[#C69A50]/35 bg-white p-4 text-xs">
              <p className="font-bold uppercase tracking-wider text-[#350B0D]">Ordered Sarees</p>
              {(selectedOrder.order_items ?? []).map((item) => (
                <div key={item.id} className="flex justify-between">
                  <span>
                    {item.product_name} ({item.product_sku}) × {item.quantity}
                  </span>
                  <span className="font-bold">{formatINR(Number(item.line_total))}</span>
                </div>
              ))}

              <div className="grid grid-cols-2 gap-2 border-t border-[#F4EADF] pt-2 text-[11px] text-[#6B5650]">
                <span>Subtotal: {formatINR(Number(selectedOrder.subtotal))}</span>
                <span>Discount: {formatINR(Number(selectedOrder.discount_amount))}</span>
                <span>Shipping: {formatINR(Number(selectedOrder.shipping_amount))}</span>
                <span>Tax (GST): {formatINR(Number(selectedOrder.tax_amount))}</span>
              </div>
              <div className="flex justify-between border-t border-[#C69A50]/30 pt-2 font-bold text-[#350B0D]">
                <span>Grand Total ({selectedOrder.delivery_option.replace(/_/g, " ")})</span>
                <span>{formatINR(Number(selectedOrder.total_amount))}</span>
              </div>

              <div className="grid grid-cols-1 gap-2 border-t border-[#F4EADF] pt-2 text-[#6B5650] sm:grid-cols-2">
                <div>
                  <p className="font-semibold text-[#350B0D]">Shipping Address</p>
                  <p>
                    {selectedOrder.shipping_address?.address_line1},{" "}
                    {selectedOrder.shipping_address?.city},{" "}
                    {selectedOrder.shipping_address?.state} –{" "}
                    {selectedOrder.shipping_address?.postal_code}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[#350B0D]">Billing Address</p>
                  <p>
                    {selectedOrder.billing_address?.address_line1},{" "}
                    {selectedOrder.billing_address?.city},{" "}
                    {selectedOrder.billing_address?.state} –{" "}
                    {selectedOrder.billing_address?.postal_code}
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={saveOrderUpdate} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="font-semibold">Order / Delivery Status</label>
                  <select
                    value={orderStatus}
                    onChange={(e) => setOrderStatus(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-white px-3 py-2"
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st.replace(/_/g, " ").toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold">Payment Status</label>
                  <select
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-white px-3 py-2"
                  >
                    {["pending", "paid", "failed", "cod_pending", "refunded", "partially_refunded"].map(
                      (ps) => (
                        <option key={ps} value={ps}>
                          {ps.replace(/_/g, " ").toUpperCase()}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label className="font-semibold">Courier Partner</label>
                  <input
                    value={courierName}
                    onChange={(e) => setCourierName(e.target.value)}
                    placeholder="BlueDart / Delhivery"
                    className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold">Tracking Number</label>
                  <input
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold">Tracking URL</label>
                  <input
                    value={trackingUrl}
                    onChange={(e) => setTrackingUrl(e.target.value)}
                    placeholder="https://..."
                    className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold">Estimated Delivery Date</label>
                  <input
                    type="date"
                    value={estimatedDelivery}
                    onChange={(e) => setEstimatedDelivery(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-white px-3 py-2"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={notifyCustomer}
                  onChange={(e) => setNotifyCustomer(e.target.checked)}
                  className="accent-[#350B0D]"
                />
                Send WhatsApp Cloud API notification to customer
              </label>

              {feedback && <p className="rounded-lg bg-emerald-50 p-2.5 text-emerald-900">{feedback}</p>}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex gap-2">
                  <a
                    href={`/api/invoices/${selectedOrder.id}/pdf`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#C69A50] bg-white px-3.5 py-2 font-semibold text-[#350B0D]"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    Download Invoice PDF
                  </a>
                  {selectedOrder.payment_method === "razorpay" &&
                    selectedOrder.payment_status === "paid" && (
                      <Link
                        href="/admin/payments"
                        className="rounded-lg border border-red-300 bg-white px-3.5 py-2 font-semibold text-red-700"
                      >
                        Process Refund →
                      </Link>
                    )}
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#350B0D] px-5 py-2.5 font-bold uppercase text-[#E6C58B]"
                >
                  <Send className="h-3.5 w-3.5" />
                  {saving ? "Updating..." : "Save & Notify"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

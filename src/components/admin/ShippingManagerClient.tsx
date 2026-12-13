"use client";

import React, { useState } from "react";
import { Truck } from "lucide-react";

interface ShipmentRow {
  id: string;
  order_id: string;
  courier_name: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  shipment_status: string;
  estimated_delivery: string | null;
  orders: {
    order_number: string;
    customer_name: string;
    customer_phone: string;
    delivery_option: string;
    shipping_address: Record<string, string>;
  } | null;
}

export function ShippingManagerClient({
  initialShipments,
  initialConfig,
}: {
  initialShipments: ShipmentRow[];
  initialConfig: {
    free_shipping_threshold: number;
    standard_shipping_fee: number;
    express_shipping_fee: number;
    serviceable_pincodes: string;
    standard_eta_days: string;
    express_eta_days: string;
    cms_config: Record<string, unknown>;
  };
}) {
  const [shipments, setShipments] = useState(initialShipments);
  const [freeThreshold, setFreeThreshold] = useState(String(initialConfig.free_shipping_threshold));
  const [stdFee, setStdFee] = useState(String(initialConfig.standard_shipping_fee));
  const [expFee, setExpFee] = useState(String(initialConfig.express_shipping_fee));
  const [pincodes, setPincodes] = useState(initialConfig.serviceable_pincodes);
  const [stdEta, setStdEta] = useState(initialConfig.standard_eta_days);
  const [expEta, setExpEta] = useState(initialConfig.express_eta_days);
  const [msg, setMsg] = useState<string | null>(null);

  async function saveShippingSettings(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const updatedCms = {
      ...initialConfig.cms_config,
      shipping_zones: {
        serviceable_pincodes: pincodes,
        standard_eta_days: stdEta,
        express_eta_days: expEta,
      },
    };
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        settings: {
          free_shipping_threshold: Number(freeThreshold),
          standard_shipping_fee: Number(stdFee),
          express_shipping_fee: Number(expFee),
          cms_config: updatedCms,
        },
      }),
    });
    setMsg(res.ok ? "Shipping configuration saved." : "Failed to save shipping rules.");
  }

  async function updateShipment(row: ShipmentRow, status: string, courier: string, tracking: string) {
    const orderStatus =
      status === "delivered"
        ? "delivered"
        : status === "out_for_delivery"
          ? "out_for_delivery"
          : status === "shipped"
            ? "shipped"
            : status === "returned"
              ? "returned"
              : "packed";

    const res = await fetch(`/api/admin/orders/${row.order_id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        order_status: orderStatus,
        courier_name: courier,
        tracking_number: tracking,
        notify_customer: true,
      }),
    });
    if (res.ok) {
      setShipments((prev) =>
        prev.map((s) =>
          s.id === row.id
            ? { ...s, shipment_status: status, courier_name: courier, tracking_number: tracking }
            : s
        )
      );
      setMsg(`Updated shipment for ${row.orders?.order_number}`);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">Shipping Management</h1>
        <p className="text-xs text-[#6B5650]">
          Configure shipping rates, free-shipping thresholds, pincode serviceability, and courier tracking
        </p>
      </div>

      {msg && <p className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-900">{msg}</p>}

      <form
        onSubmit={saveShippingSettings}
        className="grid grid-cols-1 gap-4 rounded-2xl border border-[#C69A50]/35 bg-white p-5 text-xs sm:grid-cols-3 luxury-shadow"
      >
        <div>
          <label className="font-semibold">Free Shipping Threshold (INR)</label>
          <input
            type="number"
            value={freeThreshold}
            onChange={(e) => setFreeThreshold(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
        </div>
        <div>
          <label className="font-semibold">Standard Shipping Fee (INR)</label>
          <input
            type="number"
            value={stdFee}
            onChange={(e) => setStdFee(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
        </div>
        <div>
          <label className="font-semibold">Express Shipping Fee (INR)</label>
          <input
            type="number"
            value={expFee}
            onChange={(e) => setExpFee(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
        </div>
        <div>
          <label className="font-semibold">Standard ETA</label>
          <input
            value={stdEta}
            onChange={(e) => setStdEta(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
        </div>
        <div>
          <label className="font-semibold">Express ETA</label>
          <input
            value={expEta}
            onChange={(e) => setExpEta(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
        </div>
        <div>
          <label className="font-semibold">Serviceable PIN Codes (blank = All India)</label>
          <input
            value={pincodes}
            onChange={(e) => setPincodes(e.target.value)}
            placeholder="560001, 600001, 400001..."
            className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
        </div>
        <div className="sm:col-span-3">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-[#350B0D] px-5 py-2.5 font-bold uppercase text-[#E6C58B]"
          >
            <Truck className="h-4 w-4" />
            Save Shipping Rules
          </button>
        </div>
      </form>

      {/* Shipments Table */}
      <div className="overflow-x-auto rounded-2xl border border-[#C69A50]/35 bg-white luxury-shadow">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#C69A50]/30 bg-[#F4EADF] text-[#350B0D]">
            <tr>
              <th className="p-3.5">Order</th>
              <th className="p-3.5">Destination</th>
              <th className="p-3.5">Method</th>
              <th className="p-3.5">Courier</th>
              <th className="p-3.5">Tracking No.</th>
              <th className="p-3.5">Status</th>
            </tr>
          </thead>
          <tbody>
            {shipments.map((s) => (
              <tr key={s.id} className="border-b border-[#F4EADF]">
                <td className="p-3.5 font-bold text-[#350B0D]">{s.orders?.order_number}</td>
                <td className="p-3.5">
                  {s.orders?.shipping_address?.city}, {s.orders?.shipping_address?.state} –{" "}
                  {s.orders?.shipping_address?.postal_code}
                </td>
                <td className="p-3.5 uppercase">{s.orders?.delivery_option}</td>
                <td className="p-3.5">{s.courier_name || "Unassigned"}</td>
                <td className="p-3.5 font-mono">{s.tracking_number || "Pending"}</td>
                <td className="p-3.5">
                  <select
                    value={s.shipment_status}
                    onChange={(e) =>
                      void updateShipment(
                        s,
                        e.target.value,
                        s.courier_name || "BlueDart",
                        s.tracking_number || ""
                      )
                    }
                    className="rounded border border-[#C69A50]/40 bg-[#F8F2E9] px-2 py-1 text-xs"
                  >
                    {["pending", "packed", "shipped", "in_transit", "out_for_delivery", "delivered", "returned"].map(
                      (st) => (
                        <option key={st} value={st}>
                          {st.replace(/_/g, " ").toUpperCase()}
                        </option>
                      )
                    )}
                  </select>
                </td>
              </tr>
            ))}
            {shipments.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-[#6B5650]">
                  Shipments appear automatically as orders are placed.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

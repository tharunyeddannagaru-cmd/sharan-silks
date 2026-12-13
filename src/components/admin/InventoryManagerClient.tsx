"use client";

import React, { useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import { formatINR } from "@/lib/types/database";

interface InventoryItem {
  id: string;
  product_id: string;
  stock_quantity: number;
  reserved_quantity: number;
  low_stock_threshold: number;
  products: {
    name: string;
    sku: string;
    silk_type: string;
    original_price: number;
    discounted_price: number | null;
  } | null;
}

interface Movement {
  id: string;
  movement_type: string;
  quantity_change: number;
  previous_quantity: number;
  new_quantity: number;
  notes: string | null;
  created_at: string;
  products: { name: string; sku: string } | null;
}

export function InventoryManagerClient({
  initialInventory,
  initialMovements,
}: {
  initialInventory: InventoryItem[];
  initialMovements: Movement[];
}) {
  const [inventory, setInventory] = useState(initialInventory);
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState<"all" | "low" | "out">("all");
  const [productId, setProductId] = useState(initialInventory[0]?.product_id ?? "");
  const [delta, setDelta] = useState("5");
  const [threshold, setThreshold] = useState("3");
  const [movementType, setMovementType] = useState<"restock" | "adjustment" | "return">("restock");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const totalUnits = inventory.reduce((s, i) => s + Number(i.stock_quantity || 0), 0);
  const totalValuation = inventory.reduce((s, i) => {
    const unitPrice = Number(i.products?.discounted_price ?? i.products?.original_price ?? 0);
    return s + unitPrice * Number(i.stock_quantity || 0);
  }, 0);
  const outOfStockCount = inventory.filter((i) => i.stock_quantity === 0).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventory.filter((inv) => {
      if (stockFilter === "out" && inv.stock_quantity > 0) return false;
      if (stockFilter === "low" && inv.stock_quantity > inv.low_stock_threshold) return false;
      if (!q) return true;
      return (
        (inv.products?.name ?? "").toLowerCase().includes(q) ||
        (inv.products?.sku ?? "").toLowerCase().includes(q)
      );
    });
  }, [inventory, search, stockFilter]);

  async function handleAdjust(e: React.FormEvent) {
    e.preventDefault();
    if (!productId) return;
    setMessage(null);
    const res = await fetch("/api/admin/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId,
        delta: Number(delta),
        movementType,
        notes: notes || undefined,
        lowStockThreshold: threshold ? Number(threshold) : undefined,
      }),
    });
    const json = (await res.json()) as { ok?: boolean; newQuantity?: number; error?: string };
    if (!res.ok) {
      setMessage(json.error || "Failed to adjust stock");
      return;
    }
    setInventory((prev) =>
      prev.map((inv) =>
        inv.product_id === productId
          ? {
              ...inv,
              stock_quantity: json.newQuantity ?? inv.stock_quantity,
              low_stock_threshold: threshold ? Number(threshold) : inv.low_stock_threshold,
            }
          : inv
      )
    );
    setNotes("");
    setMessage(`Stock updated. New quantity: ${json.newQuantity}`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">Inventory Management</h1>
          <p className="text-xs text-[#6B5650]">
            Real-time stock valuation, low/out-of-stock alerts, thresholds, and movement audit ledger
          </p>
        </div>
        <a
          href="/api/admin/reports/export?type=inventory"
          className="inline-flex items-center gap-2 rounded-lg bg-[#350B0D] px-4 py-2 text-xs font-bold uppercase text-[#E6C58B]"
        >
          <Download className="h-4 w-4" />
          Export Inventory CSV
        </a>
      </div>

      {/* Valuation Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-5">
          <p className="text-xs uppercase text-[#6B5650]">Total Stock Valuation</p>
          <p className="mt-1 font-heritage text-3xl font-bold text-[#350B0D]">
            {formatINR(totalValuation)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-5">
          <p className="text-xs uppercase text-[#6B5650]">Total Available Units</p>
          <p className="mt-1 font-heritage text-3xl font-bold text-[#350B0D]">{totalUnits}</p>
        </div>
        <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-5">
          <p className="text-xs uppercase text-[#6B5650]">Out-of-Stock SKUs</p>
          <p className="mt-1 font-heritage text-3xl font-bold text-red-800">{outOfStockCount}</p>
        </div>
      </div>

      {/* Stock Adjustment Form */}
      <form
        onSubmit={handleAdjust}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-[#C69A50]/35 bg-white p-5 sm:grid-cols-6"
      >
        <select
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
          className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-xs sm:col-span-2"
        >
          {inventory.map((inv) => (
            <option key={inv.product_id} value={inv.product_id}>
              {inv.products?.sku} — {inv.products?.name} (Qty: {inv.stock_quantity})
            </option>
          ))}
        </select>
        <select
          value={movementType}
          onChange={(e) => setMovementType(e.target.value as typeof movementType)}
          className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-xs"
        >
          <option value="restock">Restock (+)</option>
          <option value="adjustment">Adjustment (+/-)</option>
          <option value="return">Customer Return (+)</option>
        </select>
        <input
          type="number"
          required
          value={delta}
          onChange={(e) => setDelta(e.target.value)}
          placeholder="Qty delta"
          className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-xs"
        />
        <input
          type="number"
          min={0}
          value={threshold}
          onChange={(e) => setThreshold(e.target.value)}
          placeholder="Low-stock alert"
          className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-xs"
        />
        <button
          type="submit"
          className="rounded-lg bg-[#350B0D] px-4 py-2 text-xs font-bold uppercase text-[#E6C58B]"
        >
          Apply Stock Change
        </button>
        <input
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Movement notes (e.g., Fresh Kanchipuram loom batch)"
          className="sm:col-span-6 rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-xs"
        />
        {message && <p className="sm:col-span-6 text-xs font-semibold text-[#350B0D]">{message}</p>}
      </form>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#C69A50]/35 bg-white p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C69A50]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SKU or saree name..."
            className="w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] py-2 pl-9 pr-3 text-xs"
          />
        </div>
        <div className="flex gap-2 text-xs">
          {(["all", "low", "out"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setStockFilter(f)}
              className={`rounded-lg px-3 py-1.5 font-bold uppercase ${
                stockFilter === f
                  ? "bg-[#350B0D] text-[#E6C58B]"
                  : "border border-[#C69A50]/40 text-[#350B0D]"
              }`}
            >
              {f === "all" ? "All SKUs" : f === "low" ? "Low Stock" : "Out of Stock"}
            </button>
          ))}
        </div>
      </div>

      {/* Current Stock Table */}
      <div className="overflow-x-auto rounded-2xl border border-[#C69A50]/35 bg-white luxury-shadow">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#C69A50]/30 bg-[#F4EADF] text-[#350B0D]">
            <tr>
              <th className="p-3.5">SKU</th>
              <th className="p-3.5">Product</th>
              <th className="p-3.5">Silk Type</th>
              <th className="p-3.5">Stock</th>
              <th className="p-3.5">Valuation</th>
              <th className="p-3.5">Alert Threshold</th>
              <th className="p-3.5">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((inv) => {
              const unit = Number(inv.products?.discounted_price ?? inv.products?.original_price ?? 0);
              const status =
                inv.stock_quantity === 0
                  ? "Out of Stock"
                  : inv.stock_quantity <= inv.low_stock_threshold
                    ? "Low Stock"
                    : "Healthy";
              return (
                <tr key={inv.id} className="border-b border-[#F4EADF]">
                  <td className="p-3.5 font-mono text-[11px]">{inv.products?.sku}</td>
                  <td className="p-3.5 font-semibold text-[#350B0D]">{inv.products?.name}</td>
                  <td className="p-3.5">{inv.products?.silk_type}</td>
                  <td className="p-3.5 font-bold">{inv.stock_quantity}</td>
                  <td className="p-3.5 font-semibold">{formatINR(unit * inv.stock_quantity)}</td>
                  <td className="p-3.5">{inv.low_stock_threshold}</td>
                  <td className="p-3.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        status === "Out of Stock"
                          ? "bg-red-100 text-red-800"
                          : status === "Low Stock"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {status}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Movement History */}
      <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-5">
        <h2 className="font-heritage text-xl font-bold text-[#350B0D]">Stock Movement History</h2>
        <div className="mt-3 space-y-2 text-xs">
          {initialMovements.map((m) => (
            <div key={m.id} className="flex flex-wrap justify-between border-b border-[#F4EADF] pb-2">
              <span>
                <strong>{m.products?.name}</strong> ({m.movement_type}): {m.previous_quantity} →{" "}
                <strong>{m.new_quantity}</strong> (
                {m.quantity_change > 0 ? `+${m.quantity_change}` : m.quantity_change})
              </span>
              <span className="text-[#6B5650]">
                {m.notes || ""} · {new Date(m.created_at).toLocaleString("en-IN")}
              </span>
            </div>
          ))}
          {initialMovements.length === 0 && <p className="text-[#6B5650]">No stock movements logged yet.</p>}
        </div>
      </div>
    </div>
  );
}

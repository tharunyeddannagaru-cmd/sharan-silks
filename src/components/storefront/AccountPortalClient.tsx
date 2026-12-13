"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileDown, Heart, LogOut, MapPin, Package, Plus, ShieldCheck, Trash2, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatINR, type Address, type Order, type Product, type Profile } from "@/lib/types/database";
import { ProductCard } from "@/components/storefront/ProductCard";
import { useStore } from "@/components/shared/StoreProvider";

export function AccountPortalClient({
  profile,
  initialAddresses,
  orders,
  wishlistProducts,
  isAdmin = false,
}: {
  profile: Profile | null;
  initialAddresses: Address[];
  orders: Order[];
  wishlistProducts: Product[];
  isAdmin?: boolean;
}) {
  const router = useRouter();
  const { showToast, refreshCounts } = useStore();
  const [tab, setTab] = useState<"orders" | "profile" | "addresses" | "wishlist">("orders");
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [addresses, setAddresses] = useState<Address[]>(initialAddresses);

  // New Address Form
  const [label, setLabel] = useState("Home");
  const [recipientName, setRecipientName] = useState(profile?.full_name ?? "");
  const [addrPhone, setAddrPhone] = useState(profile?.phone ?? "");
  const [line1, setLine1] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [postalCode, setPostalCode] = useState("");

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ full_name: fullName, phone }),
    });
    if (res.ok) showToast("Profile saved.");
    else showToast("Could not update profile.", "error");
  }

  async function addAddress(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/account/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label,
        recipient_name: recipientName,
        phone: addrPhone,
        address_line1: line1,
        city,
        state,
        postal_code: postalCode,
        is_default_shipping: addresses.length === 0,
      }),
    });
    const json = (await res.json()) as { address?: Address; error?: string };
    if (res.ok && json.address) {
      setAddresses((prev) => [json.address!, ...prev]);
      setLine1("");
      setCity("");
      setState("");
      setPostalCode("");
      showToast("Address saved.");
    } else {
      showToast(json.error || "Failed to save address.", "error");
    }
  }

  async function deleteAddress(id: string) {
    const res = await fetch(`/api/account/addresses?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      showToast("Address removed.");
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    await refreshCounts();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#C69A50]/30 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#C69A50]">
            My Sharan Silks Account
          </p>
          <h1 className="mt-1 font-heritage text-3xl font-bold text-[#350B0D]">
            Welcome, {profile?.full_name || profile?.email || "Patron"}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin ? (
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-lg bg-[#C69A50] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#210607] hover:bg-[#E6C58B]"
            >
              <ShieldCheck className="h-4 w-4" />
              Admin Dashboard →
            </Link>
          ) : (
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#C69A50]/60 px-3.5 py-2 text-xs font-semibold text-[#350B0D] hover:bg-[#F4EADF]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#C69A50]" />
              Admin Login
            </Link>
          )}
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-2 rounded-lg border border-[#350B0D] px-4 py-2 text-xs font-semibold text-[#350B0D] hover:bg-[#350B0D] hover:text-[#E6C58B]"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-8 flex flex-wrap gap-2">
        {[
          { key: "orders", label: "Orders & Tracking", icon: Package },
          { key: "profile", label: "Profile", icon: User },
          { key: "addresses", label: "Saved Addresses", icon: MapPin },
          { key: "wishlist", label: "Wishlist", icon: Heart },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key as typeof tab)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition ${
                tab === item.key
                  ? "bg-[#350B0D] text-[#E6C58B]"
                  : "border border-[#C69A50]/40 bg-white text-[#350B0D]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Orders Tab */}
      {tab === "orders" && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-10 text-center">
              <p className="font-heritage text-2xl font-bold text-[#350B0D]">No Orders Yet</p>
              <Link
                href="/collections"
                className="mt-4 inline-block rounded-lg bg-[#350B0D] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#E6C58B]"
              >
                Discover Pure Silks
              </Link>
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl border border-[#C69A50]/35 bg-white p-6 luxury-shadow"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#C69A50]/20 pb-4">
                  <div>
                    <p className="font-heritage text-xl font-bold text-[#350B0D]">
                      Order {order.order_number}
                    </p>
                    <p className="text-xs text-[#6B5650]">
                      Placed {new Date(order.placed_at).toLocaleDateString("en-IN")} ·{" "}
                      {order.payment_method.toUpperCase()} ({order.payment_status.replace(/_/g, " ")})
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-[#350B0D] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#E6C58B]">
                      {order.order_status.replace(/_/g, " ")}
                    </span>
                    <span className="text-lg font-bold text-[#350B0D]">
                      {formatINR(Number(order.total_amount))}
                    </span>
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-sm">
                  {(order.order_items ?? []).map((item) => (
                    <div key={item.id} className="flex justify-between text-xs sm:text-sm">
                      <span>
                        {item.product_name} × {item.quantity}
                      </span>
                      <span className="font-semibold">{formatINR(Number(item.line_total))}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#C69A50]/20 pt-4 text-xs">
                  <div>
                    {order.shipments?.tracking_number ? (
                      <p className="text-[#350B0D]">
                        Tracking: <strong>{order.shipments.courier_name || "Courier"}</strong> –{" "}
                        {order.shipments.tracking_number}
                      </p>
                    ) : (
                      <p className="text-[#6B5650]">Tracking details will appear once shipped.</p>
                    )}
                  </div>
                  <a
                    href={`/api/invoices/${order.id}/pdf`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#C69A50] px-3.5 py-1.5 font-semibold text-[#350B0D] hover:bg-[#F4EADF]"
                  >
                    <FileDown className="h-3.5 w-3.5 text-[#C69A50]" />
                    Download PDF Invoice
                  </a>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Profile Tab */}
      {tab === "profile" && (
        <form
          onSubmit={saveProfile}
          className="max-w-xl space-y-4 rounded-2xl border border-[#C69A50]/35 bg-white p-6 luxury-shadow"
        >
          <h2 className="font-heritage text-2xl font-bold text-[#350B0D]">Personal Information</h2>
          <div>
            <label className="block text-xs font-semibold text-[#350B0D]">Email</label>
            <input
              disabled
              value={profile?.email ?? ""}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/30 bg-[#F4EADF] px-3 py-2 text-sm text-[#6B5650]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#350B0D]">Full Name</label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#350B0D]">Phone / WhatsApp</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#350B0D] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[#E6C58B]"
          >
            Save Profile
          </button>
        </form>
      )}

      {/* Addresses Tab */}
      {tab === "addresses" && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="flex items-start justify-between rounded-2xl border border-[#C69A50]/35 bg-white p-5"
              >
                <div className="text-sm">
                  <p className="font-bold text-[#350B0D]">
                    {addr.label} · {addr.recipient_name}
                  </p>
                  <p className="mt-1 text-xs text-[#6B5650]">
                    {addr.address_line1}, {addr.city}, {addr.state} – {addr.postal_code}
                  </p>
                  <p className="mt-1 text-xs text-[#6B5650]">Phone: {addr.phone}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void deleteAddress(addr.id)}
                  className="rounded-lg p-2 text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={addAddress}
            className="space-y-3 rounded-2xl border border-[#C69A50]/35 bg-white p-6 lg:col-span-5"
          >
            <h2 className="flex items-center gap-2 font-heritage text-2xl font-bold text-[#350B0D]">
              <Plus className="h-5 w-5 text-[#C69A50]" />
              Add New Address
            </h2>
            <input
              required
              placeholder="Label (Home / Boutique)"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Recipient Name"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              className="w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Phone"
              value={addrPhone}
              onChange={(e) => setAddrPhone(e.target.value)}
              className="w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Address Line 1"
              value={line1}
              onChange={(e) => setLine1(e.target.value)}
              className="w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="City"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="State"
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
              />
            </div>
            <input
              required
              placeholder="PIN Code"
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              className="w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-[#350B0D] py-2.5 text-xs font-bold uppercase tracking-wider text-[#E6C58B]"
            >
              Save Address
            </button>
          </form>
        </div>
      )}

      {/* Wishlist Tab */}
      {tab === "wishlist" && (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {wishlistProducts.length > 0 ? (
            wishlistProducts.map((product) => <ProductCard key={product.id} product={product} />)
          ) : (
            <div className="col-span-full rounded-2xl border border-[#C69A50]/35 bg-white p-10 text-center text-sm text-[#6B5650]">
              Your wishlist is empty. Tap the heart icon on any saree to save it here.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

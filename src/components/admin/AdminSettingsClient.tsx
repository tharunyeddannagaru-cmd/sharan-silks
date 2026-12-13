"use client";

import React, { useState } from "react";
import type { StoreSettings, UserRole } from "@/lib/types/database";

interface AdminUserRow {
  id: string;
  email: string;
  full_name: string | null;
  user_roles: Array<{ role: UserRole; is_active: boolean }>;
}

export function AdminSettingsClient({
  initialSettings,
  users,
}: {
  initialSettings: StoreSettings;
  users: AdminUserRow[];
}) {
  const [storeName, setStoreName] = useState(initialSettings.store_name);
  const [tagline, setTagline] = useState(initialSettings.tagline);
  const [legalName, setLegalName] = useState(initialSettings.business_legal_name ?? "");
  const [address, setAddress] = useState(initialSettings.business_address ?? "");
  const [city, setCity] = useState(initialSettings.business_city ?? "");
  const [state, setState] = useState(initialSettings.business_state ?? "");
  const [postal, setPostal] = useState(initialSettings.business_postal_code ?? "");
  const existingCms = (initialSettings.cms_config ?? {}) as Record<string, unknown>;
  const existingLocation = (existingCms.shop_location ?? {}) as Record<string, string | undefined>;
  const [storeHours, setStoreHours] = useState(existingLocation.store_hours ?? "");
  const [googleMapsUrl, setGoogleMapsUrl] = useState(existingLocation.google_maps_url ?? "");
  const [googleMapsEmbedUrl, setGoogleMapsEmbedUrl] = useState(existingLocation.google_maps_embed_url ?? "");
  const [latitude, setLatitude] = useState(existingLocation.latitude ?? "");
  const [longitude, setLongitude] = useState(existingLocation.longitude ?? "");
  const [gstin, setGstin] = useState(initialSettings.gstin ?? "");
  const [supportPhone, setSupportPhone] = useState(initialSettings.support_phone ?? "");
  const [supportWhatsapp, setSupportWhatsapp] = useState(initialSettings.support_whatsapp ?? "");
  const [supportEmail, setSupportEmail] = useState(initialSettings.support_email ?? "");
  const [freeShipThreshold, setFreeShipThreshold] = useState(
    String(initialSettings.free_shipping_threshold ?? 5000)
  );
  const [stdShipping, setStdShipping] = useState(String(initialSettings.standard_shipping_fee ?? 150));
  const [expShipping, setExpShipping] = useState(String(initialSettings.express_shipping_fee ?? 350));
  const [taxRate, setTaxRate] = useState(String(initialSettings.default_tax_rate ?? 5));
  const [codEnabled, setCodEnabled] = useState(initialSettings.cod_enabled);
  const [codMax, setCodMax] = useState(String(initialSettings.cod_max_order_amount ?? 50000));
  const [razorpayMode, setRazorpayMode] = useState<"test" | "live">(initialSettings.razorpay_mode);

  const [roleUserId, setRoleUserId] = useState(users[0]?.id ?? "");
  const [roleName, setRoleName] = useState<UserRole>("manager");
  const [roleActive, setRoleActive] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        settings: {
          store_name: storeName,
          tagline,
          business_legal_name: legalName || null,
          business_address: address || null,
          business_city: city || null,
          business_state: state || null,
          business_postal_code: postal || null,
          gstin: gstin.trim() || null,
          support_phone: supportPhone || null,
          support_whatsapp: supportWhatsapp || null,
          support_email: supportEmail || null,
          free_shipping_threshold: Number(freeShipThreshold),
          standard_shipping_fee: Number(stdShipping),
          express_shipping_fee: Number(expShipping),
          default_tax_rate: Number(taxRate),
          cod_enabled: codEnabled,
          cod_max_order_amount: codMax ? Number(codMax) : null,
          razorpay_mode: razorpayMode,
          cms_config: {
            ...existingCms,
            shop_location: {
              address: address.trim() || null,
              city: city.trim() || null,
              state: state.trim() || null,
              postal_code: postal.trim() || null,
              store_hours: storeHours.trim() || null,
              google_maps_url: googleMapsUrl.trim() || null,
              google_maps_embed_url: googleMapsEmbedUrl.trim() || null,
              latitude: latitude.trim() || null,
              longitude: longitude.trim() || null,
            },
          },
        },
      }),
    });
    setMsg(res.ok ? "Store settings updated." : "Failed to save settings.");
  }

  async function assignRole(e: React.FormEvent) {
    e.preventDefault();
    if (!roleUserId) return;
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roleAssignment: {
          userId: roleUserId,
          role: roleName,
          isActive: roleActive,
        },
      }),
    });
    const json = (await res.json()) as { error?: string };
    setMsg(res.ok ? "Role permissions updated." : json.error || "Failed to update role.");
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">Admin & Store Settings</h1>
        <p className="text-xs text-[#6B5650]">
          Configure business identity, GSTIN (optional), shipping, tax, Razorpay/COD, and admin RBAC roles
        </p>
      </div>

      {msg && <p className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-900">{msg}</p>}

      <form
        onSubmit={saveSettings}
        className="space-y-6 rounded-2xl border border-[#C69A50]/35 bg-white p-6 text-xs luxury-shadow"
      >
        <h2 className="font-heritage text-2xl font-bold text-[#350B0D]">Storefront & Business Identity</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="font-semibold">Store Name</label>
            <input
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
          <div>
            <label className="font-semibold">Tagline</label>
            <input
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
          <div>
            <label className="font-semibold">Legal Business Name</label>
            <input
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
              placeholder="Configured legal entity name"
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold">Business Address</label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
          <div>
            <label className="font-semibold">GSTIN (shown on invoices only if set)</label>
            <input
              value={gstin}
              onChange={(e) => setGstin(e.target.value.toUpperCase())}
              placeholder="Leave blank if unregistered"
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 font-mono"
            />
          </div>
          <div>
            <label className="font-semibold">City</label>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
          <div>
            <label className="font-semibold">State</label>
            <input
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
          <div>
            <label className="font-semibold">PIN Code</label>
            <input
              value={postal}
              onChange={(e) => setPostal(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
        </div>

        <h2 className="font-heritage text-2xl font-bold text-[#350B0D] pt-2">
          Support, Shipping, Tax & Payments
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="font-semibold">Support Phone</label>
            <input
              value={supportPhone}
              onChange={(e) => setSupportPhone(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
          <div>
            <label className="font-semibold">Support WhatsApp</label>
            <input
              value={supportWhatsapp}
              onChange={(e) => setSupportWhatsapp(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
          <div>
            <label className="font-semibold">Support Email</label>
            <input
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
          <div>
            <label className="font-semibold">Free Shipping Threshold (INR)</label>
            <input
              type="number"
              value={freeShipThreshold}
              onChange={(e) => setFreeShipThreshold(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
          <div>
            <label className="font-semibold">Standard Shipping Fee (INR)</label>
            <input
              type="number"
              value={stdShipping}
              onChange={(e) => setStdShipping(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
          <div>
            <label className="font-semibold">Express Shipping Fee (INR)</label>
            <input
              type="number"
              value={expShipping}
              onChange={(e) => setExpShipping(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
          <div>
            <label className="font-semibold">Default GST Rate (%)</label>
            <input
              type="number"
              step="0.5"
              value={taxRate}
              onChange={(e) => setTaxRate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
          <div>
            <label className="font-semibold">Razorpay Environment Mode</label>
            <select
              value={razorpayMode}
              onChange={(e) => setRazorpayMode(e.target.value as "test" | "live")}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            >
              <option value="test">Test Mode</option>
              <option value="live">Live Mode</option>
            </select>
          </div>
          <div>
            <label className="font-semibold">Max COD Order Limit (INR)</label>
            <input
              type="number"
              value={codMax}
              onChange={(e) => setCodMax(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
        </div>

        <div className="rounded-xl border border-[#C69A50]/35 bg-[#F8F2E9]/60 p-4">
          <h3 className="font-heritage text-base font-bold text-[#350B0D]">
            Shop Location &amp; Google Maps
          </h3>
          <p className="mt-1 text-xs text-[#6B5650]">
            Displayed publicly on the Contact Us showroom section and Footer.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="font-semibold">Showroom Hours</label>
              <input
                type="text"
                placeholder="e.g. Mon - Sun: 10:00 AM - 8:30 PM"
                value={storeHours}
                onChange={(e) => setStoreHours(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="font-semibold">Google Maps Link (Directions URL)</label>
              <input
                type="url"
                placeholder="https://maps.google.com/?q=..."
                value={googleMapsUrl}
                onChange={(e) => setGoogleMapsUrl(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="font-semibold">Latitude (Optional)</label>
              <input
                type="text"
                placeholder="e.g. 12.8342"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="font-semibold">Longitude (Optional)</label>
              <input
                type="text"
                placeholder="e.g. 79.7036"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-white px-3 py-2"
              />
            </div>
            <div className="md:col-span-2">
              <label className="font-semibold">Google Maps Embed URL (Optional)</label>
              <input
                type="url"
                placeholder="https://www.google.com/maps/embed?pb=..."
                value={googleMapsEmbedUrl}
                onChange={(e) => setGoogleMapsEmbedUrl(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-white px-3 py-2"
              />
            </div>
          </div>
        </div>

        <label className="flex items-center gap-2 font-bold text-[#350B0D]">
          <input
            type="checkbox"
            checked={codEnabled}
            onChange={(e) => setCodEnabled(e.target.checked)}
            className="accent-[#350B0D]"
          />
          Enable Cash on Delivery (COD)
        </label>

        <button
          type="submit"
          className="rounded-lg bg-[#350B0D] px-6 py-2.5 font-bold uppercase text-[#E6C58B]"
        >
          Save Store Settings
        </button>
      </form>

      {/* Admin Users & RBAC */}
      <form
        onSubmit={assignRole}
        className="space-y-4 rounded-2xl border border-[#C69A50]/35 bg-white p-6 text-xs luxury-shadow"
      >
        <h2 className="font-heritage text-2xl font-bold text-[#350B0D]">Admin Users & Role Permissions</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <select
            value={roleUserId}
            onChange={(e) => setRoleUserId(e.target.value)}
            className="sm:col-span-2 rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          >
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.email} ({u.user_roles.filter((r) => r.is_active).map((r) => r.role).join(", ") || "customer"})
              </option>
            ))}
          </select>
          <select
            value={roleName}
            onChange={(e) => setRoleName(e.target.value as UserRole)}
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          >
            <option value="staff">Staff</option>
            <option value="manager">Manager</option>
            <option value="admin">Admin</option>
            <option value="super_admin">Super Admin</option>
            <option value="customer">Customer</option>
          </select>
          <label className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={roleActive}
              onChange={(e) => setRoleActive(e.target.checked)}
              className="accent-[#350B0D]"
            />
            Active Role
          </label>
        </div>
        <button
          type="submit"
          className="rounded-lg border border-[#350B0D] px-5 py-2 font-bold uppercase text-[#350B0D] hover:bg-[#350B0D] hover:text-[#E6C58B]"
        >
          Update Role Assignment
        </button>
      </form>
    </div>
  );
}

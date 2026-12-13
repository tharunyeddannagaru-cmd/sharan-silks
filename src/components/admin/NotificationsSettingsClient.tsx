"use client";

import React, { useState } from "react";
import type { StoreSettings } from "@/lib/types/database";

interface NotificationRow {
  id: string;
  channel: string;
  recipient_type: string;
  recipient_address: string;
  event_type: string;
  template_name: string | null;
  status: string;
  error_message: string | null;
  created_at: string;
}

export function NotificationsSettingsClient({
  settings,
  logs,
}: {
  settings: StoreSettings;
  logs: NotificationRow[];
}) {
  const [waEnabled, setWaEnabled] = useState(settings.whatsapp_enabled);
  const [phoneNumberId, setPhoneNumberId] = useState(settings.whatsapp_phone_number_id ?? "");
  const [wabaId, setWabaId] = useState(settings.whatsapp_business_account_id ?? "");
  const [sellerPhone, setSellerPhone] = useState(settings.whatsapp_seller_phone ?? "");
  const [emailEnabled, setEmailEnabled] = useState(settings.email_notifications_enabled);
  const [templates, setTemplates] = useState<Record<string, string>>(settings.whatsapp_templates ?? {});
  const [prefs, setPrefs] = useState<Record<string, boolean>>(settings.whatsapp_preferences ?? {});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        settings: {
          whatsapp_enabled: waEnabled,
          whatsapp_phone_number_id: phoneNumberId || null,
          whatsapp_business_account_id: wabaId || null,
          whatsapp_seller_phone: sellerPhone || null,
          whatsapp_templates: templates,
          whatsapp_preferences: prefs,
          email_notifications_enabled: emailEnabled,
        },
      }),
    });
    setSaving(false);
    setMsg(res.ok ? "WhatsApp & Email settings saved." : "Failed to save settings.");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">
          WhatsApp Business Cloud API & Email Settings
        </h1>
        <p className="text-xs text-[#6B5650]">
          Configure Meta Cloud API IDs, approved templates, notification toggles, and view delivery statuses.
          Permanent access tokens stay securely in environment variables (`WHATSAPP_ACCESS_TOKEN`).
        </p>
      </div>

      <form onSubmit={save} className="rounded-2xl border border-[#C69A50]/35 bg-white p-6 space-y-5 text-xs luxury-shadow">
        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 font-bold text-[#350B0D]">
            <input
              type="checkbox"
              checked={waEnabled}
              onChange={(e) => setWaEnabled(e.target.checked)}
              className="accent-[#350B0D]"
            />
            Enable WhatsApp Business Cloud API Dispatch
          </label>
          <label className="flex items-center gap-2 font-bold text-[#350B0D]">
            <input
              type="checkbox"
              checked={emailEnabled}
              onChange={(e) => setEmailEnabled(e.target.checked)}
              className="accent-[#350B0D]"
            />
            Enable Email Notifications
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="font-semibold">WhatsApp Phone Number ID</label>
            <input
              value={phoneNumberId}
              onChange={(e) => setPhoneNumberId(e.target.value)}
              placeholder="1029384756..."
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
          <div>
            <label className="font-semibold">Business Account (WABA) ID</label>
            <input
              value={wabaId}
              onChange={(e) => setWabaId(e.target.value)}
              placeholder="5566778899..."
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
          <div>
            <label className="font-semibold">Seller Alert WhatsApp Number</label>
            <input
              value={sellerPhone}
              onChange={(e) => setSellerPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
        </div>

        {/* Templates */}
        <div>
          <h2 className="font-heritage text-xl font-bold text-[#350B0D]">Approved Meta Template Names</h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Object.entries(templates).map(([key, val]) => (
              <div key={key}>
                <label className="block capitalize text-[#6B5650]">{key.replace(/_/g, " ")}</label>
                <input
                  value={val}
                  onChange={(e) => setTemplates((prev) => ({ ...prev, [key]: e.target.value }))}
                  className="mt-1 w-full rounded border border-[#C69A50]/40 bg-[#F8F2E9] px-2.5 py-1.5 font-mono"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Event Toggles */}
        <div>
          <h2 className="font-heritage text-xl font-bold text-[#350B0D]">Notification Preferences</h2>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {Object.entries(prefs).map(([key, enabled]) => (
              <label key={key} className="flex items-center gap-2 rounded-lg bg-[#F8F2E9] px-3 py-2">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setPrefs((prev) => ({ ...prev, [key]: e.target.checked }))}
                  className="accent-[#350B0D]"
                />
                <span className="capitalize">{key.replace(/_/g, " ")}</span>
              </label>
            ))}
          </div>
        </div>

        {msg && <p className="rounded bg-emerald-50 p-2.5 text-emerald-900">{msg}</p>}

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[#350B0D] px-6 py-2.5 font-bold uppercase text-[#E6C58B]"
        >
          {saving ? "Saving..." : "Save Notification Settings"}
        </button>
      </form>

      {/* Delivery Logs */}
      <div className="overflow-x-auto rounded-2xl border border-[#C69A50]/35 bg-white luxury-shadow">
        <div className="border-b border-[#C69A50]/25 px-5 py-4">
          <h2 className="font-heritage text-xl font-bold text-[#350B0D]">Message Delivery Logs</h2>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#C69A50]/25 bg-[#F4EADF]">
            <tr>
              <th className="p-3">Time</th>
              <th className="p-3">Recipient</th>
              <th className="p-3">Event</th>
              <th className="p-3">Template</th>
              <th className="p-3">Status</th>
              <th className="p-3">Details</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id} className="border-b border-[#F4EADF]">
                <td className="p-3">{new Date(l.created_at).toLocaleString("en-IN")}</td>
                <td className="p-3">
                  {l.recipient_type.toUpperCase()} ({l.recipient_address})
                </td>
                <td className="p-3">{l.event_type}</td>
                <td className="p-3 font-mono">{l.template_name || "—"}</td>
                <td className="p-3 font-bold uppercase">{l.status}</td>
                <td className="p-3 text-[#6B5650]">{l.error_message || "OK"}</td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-[#6B5650]">
                  No notifications dispatched yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

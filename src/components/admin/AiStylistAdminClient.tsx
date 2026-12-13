"use client";

import React, { useState } from "react";
import { Sparkles } from "lucide-react";

interface StylistConfig {
  enabled: boolean;
  occasions: string[];
  colors: string[];
  styles: string[];
  recipients: string[];
  eligible_product_ids: string[];
}

export function AiStylistAdminClient({
  initialConfig,
  allProducts,
}: {
  initialConfig: StylistConfig;
  allProducts: Array<{ id: string; name: string; sku: string; silk_type: string }>;
}) {
  const [enabled, setEnabled] = useState(initialConfig.enabled);
  const [occasionsText, setOccasionsText] = useState(initialConfig.occasions.join(", "));
  const [colorsText, setColorsText] = useState(initialConfig.colors.join(", "));
  const [stylesText, setStylesText] = useState(initialConfig.styles.join(", "));
  const [recipientsText, setRecipientsText] = useState(initialConfig.recipients.join(", "));
  const [eligibleIds, setEligibleIds] = useState<string[]>(initialConfig.eligible_product_ids ?? []);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const splitCsv = (s: string) =>
      s
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);

    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        settings: {
          stylist_config: {
            enabled,
            occasions: splitCsv(occasionsText),
            colors: splitCsv(colorsText),
            styles: splitCsv(stylesText),
            recipients: splitCsv(recipientsText),
            eligible_product_ids: eligibleIds,
          },
        },
      }),
    });
    setSaving(false);
    setMsg(res.ok ? "AI Silk Stylist configuration saved." : "Failed to save configuration.");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">AI Silk Stylist Management</h1>
        <p className="text-xs text-[#6B5650]">
          Configure quiz options, recommendation eligibility, and live catalog matching behavior
        </p>
      </div>

      {msg && <p className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-900">{msg}</p>}

      <form
        onSubmit={save}
        className="space-y-5 rounded-2xl border border-[#C69A50]/35 bg-white p-6 text-xs luxury-shadow"
      >
        <label className="flex items-center gap-2 font-bold text-[#350B0D]">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="accent-[#350B0D]"
          />
          Enable AI Silk Stylist on Storefront
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="font-semibold">Occasion Options (comma separated)</label>
            <input
              value={occasionsText}
              onChange={(e) => setOccasionsText(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
          <div>
            <label className="font-semibold">Preferred Colour Options (comma separated)</label>
            <input
              value={colorsText}
              onChange={(e) => setColorsText(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
          <div>
            <label className="font-semibold">Style / Weave Categories (comma separated)</label>
            <input
              value={stylesText}
              onChange={(e) => setStylesText(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
          <div>
            <label className="font-semibold">Recipient Options (&ldquo;For Whom?&rdquo;)</label>
            <input
              value={recipientsText}
              onChange={(e) => setRecipientsText(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold">
            Eligible Sarees (leave all unchecked to evaluate the full published in-stock catalog)
          </label>
          <div className="mt-2 grid max-h-60 grid-cols-1 gap-2 overflow-y-auto rounded-xl border border-[#C69A50]/30 bg-[#F8F2E9] p-3 sm:grid-cols-2">
            {allProducts.map((p) => {
              const checked = eligibleIds.includes(p.id);
              return (
                <label key={p.id} className="flex items-center gap-2 rounded bg-white p-2">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setEligibleIds((prev) =>
                        checked ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                      )
                    }
                    className="accent-[#350B0D]"
                  />
                  <span className="truncate font-medium">
                    {p.name} ({p.sku})
                  </span>
                </label>
              );
            })}
            {allProducts.length === 0 && (
              <p className="text-[#6B5650]">No published products in catalog yet.</p>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-[#350B0D] px-6 py-2.5 font-bold uppercase text-[#E6C58B]"
        >
          <Sparkles className="h-4 w-4" />
          {saving ? "Saving..." : "Save AI Stylist Settings"}
        </button>
      </form>
    </div>
  );
}

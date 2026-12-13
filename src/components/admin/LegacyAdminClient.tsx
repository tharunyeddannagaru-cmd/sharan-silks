"use client";

import React, { useState } from "react";
import { Landmark, Upload } from "lucide-react";

export function LegacyAdminClient({
  initialCms,
}: {
  initialCms: Record<string, unknown>;
}) {
  const legacy = (initialCms.legacy_section as Record<string, unknown>) ?? {};
  const stats = (legacy.stats as Record<string, string>) ?? {};

  const [eyebrow, setEyebrow] = useState(String(legacy.eyebrow ?? "OUR LEGACY"));
  const [heading, setHeading] = useState(String(legacy.heading ?? "HIS VALUES STILL GUIDE OUR LOOM."));
  const [description, setDescription] = useState(
    String(
      legacy.description ??
        "Built on honesty, hard work, and a passion for pure silk, our journey continues with the same values today."
    )
  );
  const [ctaLabel, setCtaLabel] = useState(String(legacy.cta_label ?? "READ OUR STORY"));
  const [ctaHref, setCtaHref] = useState(String(legacy.cta_href ?? "/our-legacy"));
  const [imageUrl, setImageUrl] = useState(String(legacy.image_url ?? ""));

  const [yearsTradition, setYearsTradition] = useState(String(stats.years_tradition ?? "25+"));
  const [exclusiveDesigns, setExclusiveDesigns] = useState(String(stats.exclusive_designs ?? "500+"));
  const [happyCustomers, setHappyCustomers] = useState(String(stats.happy_customers ?? "10K+"));
  const [pureSilkPromise, setPureSilkPromise] = useState(String(stats.pure_silk_promise ?? "100%"));
  const [msg, setMsg] = useState<string | null>(null);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("bucket", "banners");
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const json = (await res.json()) as { imageUrl?: string };
    if (res.ok && json.imageUrl) setImageUrl(json.imageUrl);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const updatedCms = {
      ...initialCms,
      legacy_section: {
        eyebrow,
        heading,
        description,
        cta_label: ctaLabel,
        cta_href: ctaHref,
        image_url: imageUrl,
        stats: {
          years_tradition: yearsTradition,
          exclusive_designs: exclusiveDesigns,
          happy_customers: happyCustomers,
          pure_silk_promise: pureSilkPromise,
        },
      },
    };
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings: { cms_config: updatedCms } }),
    });
    setMsg(res.ok ? "Our Legacy & Brand Statistics updated on live website." : "Save failed.");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">
          Our Legacy & Brand Statistics
        </h1>
        <p className="text-xs text-[#6B5650]">
          Edit heritage narrative and promotional brand statistics independently from live sales analytics
        </p>
      </div>

      {msg && <p className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-900">{msg}</p>}

      <form
        onSubmit={save}
        className="space-y-5 rounded-2xl border border-[#C69A50]/35 bg-white p-6 text-xs luxury-shadow"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="font-semibold">Section Eyebrow</label>
            <input
              value={eyebrow}
              onChange={(e) => setEyebrow(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
          <div>
            <label className="font-semibold">Headline</label>
            <input
              value={heading}
              onChange={(e) => setHeading(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold">Heritage Story Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
          <div>
            <label className="font-semibold">CTA Label</label>
            <input
              value={ctaLabel}
              onChange={(e) => setCtaLabel(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
          <div>
            <label className="font-semibold">CTA Link</label>
            <input
              value={ctaHref}
              onChange={(e) => setCtaHref(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#350B0D] px-3 py-2 font-semibold">
            <Upload className="h-3.5 w-3.5" />
            Upload Legacy Image
            <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          </label>
          <input
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="Legacy image URL"
            className="flex-1 rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
        </div>

        <div className="border-t border-[#C69A50]/25 pt-4">
          <h2 className="font-heritage text-xl font-bold text-[#350B0D]">
            Homepage Brand Statistics
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <label className="font-semibold">Years of Tradition</label>
              <input
                value={yearsTradition}
                onChange={(e) => setYearsTradition(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 font-bold"
              />
            </div>
            <div>
              <label className="font-semibold">Exclusive Designs</label>
              <input
                value={exclusiveDesigns}
                onChange={(e) => setExclusiveDesigns(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 font-bold"
              />
            </div>
            <div>
              <label className="font-semibold">Happy Customers</label>
              <input
                value={happyCustomers}
                onChange={(e) => setHappyCustomers(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 font-bold"
              />
            </div>
            <div>
              <label className="font-semibold">Pure Silk Promise</label>
              <input
                value={pureSilkPromise}
                onChange={(e) => setPureSilkPromise(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 font-bold"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-lg bg-[#350B0D] px-6 py-2.5 font-bold uppercase text-[#E6C58B]"
        >
          <Landmark className="h-4 w-4" />
          Save Legacy Content
        </button>
      </form>
    </div>
  );
}

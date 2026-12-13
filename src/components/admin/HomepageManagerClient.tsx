"use client";

import React, { useState } from "react";
import { Plus, Trash2, Upload } from "lucide-react";
import type { HomepageBanner } from "@/lib/types/database";

export function HomepageManagerClient({
  initialBanners,
  initialAnnouncements,
  initialCms,
}: {
  initialBanners: HomepageBanner[];
  initialAnnouncements: string[];
  initialCms: Record<string, unknown>;
}) {
  const [banners, setBanners] = useState(initialBanners);
  const [announcementsText, setAnnouncementsText] = useState(initialAnnouncements.join("\n"));

  // Banner Form
  const [section, setSection] = useState<HomepageBanner["section"]>("hero");
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [badgeText, setBadgeText] = useState("");
  const [ctaLabel, setCtaLabel] = useState("Explore Pure Silks");
  const [ctaHref, setCtaHref] = useState("/collections");
  const [imageUrl, setImageUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");

  // CMS Config Sections (AI Banner, Looms, Footer)
  const aiBanner = (initialCms.ai_stylist_banner as Record<string, unknown>) ?? {};
  const looms = (initialCms.looms_section as Record<string, unknown>) ?? {};
  const footer = (initialCms.footer as Record<string, unknown>) ?? {};

  const [aiHeading, setAiHeading] = useState(
    String(aiBanner.heading ?? "NOT SURE WHICH SILK SPEAKS FOR YOU?")
  );
  const [aiDesc, setAiDesc] = useState(
    String(
      aiBanner.description ??
        "Answer a few simple questions and our AI will find the perfect saree for you."
    )
  );
  const [aiCta, setAiCta] = useState(String(aiBanner.cta_label ?? "FIND MY SAREE NOW"));

  const [loomsHeading, setLoomsHeading] = useState(String(looms.heading ?? "FROM OUR LOOMS"));
  const [loomsDesc, setLoomsDesc] = useState(
    String(
      looms.description ??
        "Every saree is crafted with pure silk, traditional techniques and a promise of unmatched quality."
    )
  );
  const [loomsVideo, setLoomsVideo] = useState(String(looms.video_url ?? ""));
  const [loomsThumb, setLoomsThumb] = useState(String(looms.thumbnail_url ?? "/images/looms-weaving.jpg"));

  const [footerDesc, setFooterDesc] = useState(
    String(
      footer.brand_description ??
        "Celebrating India's rich weaving heritage with pure mulberry silk, traditional techniques, and timeless craftsmanship."
    )
  );
  const [igUrl, setIgUrl] = useState(String(footer.instagram_url ?? "https://instagram.com"));
  const [fbUrl, setFbUrl] = useState(String(footer.facebook_url ?? "https://facebook.com"));
  const [ytUrl, setYtUrl] = useState(String(footer.youtube_url ?? "https://youtube.com"));

  const [msg, setMsg] = useState<string | null>(null);

  async function handleBannerUpload(e: React.ChangeEvent<HTMLInputElement>, setter: (u: string) => void) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("bucket", "banners");
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const json = (await res.json()) as { imageUrl?: string };
    if (res.ok && json.imageUrl) setter(json.imageUrl);
  }

  async function saveAnnouncements(e: React.FormEvent) {
    e.preventDefault();
    const list = announcementsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await fetch("/api/admin/homepage", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ announcement_items: list }),
    });
    if (res.ok) setMsg("Announcement bar updated.");
  }

  async function saveCmsSections(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const updatedCms = {
      ...initialCms,
      ai_stylist_banner: {
        ...aiBanner,
        enabled: true,
        heading: aiHeading,
        description: aiDesc,
        cta_label: aiCta,
      },
      looms_section: {
        ...looms,
        heading: loomsHeading,
        description: loomsDesc,
        video_url: loomsVideo,
        thumbnail_url: loomsThumb,
      },
      footer: {
        ...footer,
        brand_description: footerDesc,
        instagram_url: igUrl,
        facebook_url: fbUrl,
        youtube_url: ytUrl,
      },
    };
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings: { cms_config: updatedCms } }),
    });
    setMsg(res.ok ? "Homepage CMS sections synced to live website." : "Failed to save CMS sections.");
  }

  async function addBanner(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/homepage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        section,
        title,
        subtitle: subtitle || null,
        badge_text: badgeText || null,
        cta_label: ctaLabel || null,
        cta_href: ctaHref || null,
        image_url: imageUrl || null,
        video_url: videoUrl || null,
        display_order: banners.length + 1,
        is_active: true,
      }),
    });
    const json = (await res.json()) as { banner?: HomepageBanner };
    if (res.ok && json.banner) {
      setBanners((prev) => [...prev, json.banner!]);
      setTitle("");
      setSubtitle("");
      setImageUrl("");
      setVideoUrl("");
      setMsg("Banner published dynamically to homepage.");
    }
  }

  async function toggleBanner(b: HomepageBanner) {
    const res = await fetch("/api/admin/homepage", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: b.id, is_active: !b.is_active }),
    });
    if (res.ok) {
      setBanners((prev) => prev.map((x) => (x.id === b.id ? { ...x, is_active: !x.is_active } : x)));
    }
  }

  async function deleteBanner(id: string) {
    const res = await fetch(`/api/admin/homepage?id=${id}`, { method: "DELETE" });
    if (res.ok) setBanners((prev) => prev.filter((x) => x.id !== id));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">Homepage Management</h1>
        <p className="text-xs text-[#6B5650]">
          Edit Announcement Bar, Hero Slides, Promotional Banners, AI Banner, From Our Looms, and Footer
        </p>
      </div>

      {msg && <p className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-900">{msg}</p>}

      {/* Announcement Bar */}
      <form onSubmit={saveAnnouncements} className="rounded-2xl border border-[#C69A50]/35 bg-white p-5 space-y-3">
        <h2 className="font-heritage text-xl font-bold text-[#350B0D]">A. Top Announcement Bar</h2>
        <textarea
          rows={3}
          value={announcementsText}
          onChange={(e) => setAnnouncementsText(e.target.value)}
          className="w-full rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] p-3 text-xs"
        />
        <button
          type="submit"
          className="rounded-lg bg-[#350B0D] px-5 py-2 text-xs font-bold uppercase text-[#E6C58B]"
        >
          Save Announcements
        </button>
      </form>

      {/* AI Banner, From Our Looms, Footer CMS */}
      <form
        onSubmit={saveCmsSections}
        className="space-y-4 rounded-2xl border border-[#C69A50]/35 bg-white p-5 text-xs"
      >
        <h2 className="font-heritage text-xl font-bold text-[#350B0D]">
          B. AI Stylist Banner, From Our Looms & Footer Content
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            placeholder="AI Banner Heading"
            value={aiHeading}
            onChange={(e) => setAiHeading(e.target.value)}
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
          <input
            placeholder="AI Banner Description"
            value={aiDesc}
            onChange={(e) => setAiDesc(e.target.value)}
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
          <input
            placeholder="AI CTA Label"
            value={aiCta}
            onChange={(e) => setAiCta(e.target.value)}
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
          <input
            placeholder="From Our Looms Heading"
            value={loomsHeading}
            onChange={(e) => setLoomsHeading(e.target.value)}
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
          <input
            placeholder="Looms Video URL (MP4)"
            value={loomsVideo}
            onChange={(e) => setLoomsVideo(e.target.value)}
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
          <div className="flex gap-2">
            <input
              placeholder="Looms Thumbnail URL"
              value={loomsThumb}
              onChange={(e) => setLoomsThumb(e.target.value)}
              className="flex-1 rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            />
            <label className="inline-flex cursor-pointer items-center rounded-lg border border-[#350B0D] px-2.5 py-2">
              <Upload className="h-3.5 w-3.5" />
              <input
                type="file"
                accept="image/*"
                onChange={(e) => void handleBannerUpload(e, setLoomsThumb)}
                className="hidden"
              />
            </label>
          </div>
          <input
            placeholder="From Our Looms Description"
            value={loomsDesc}
            onChange={(e) => setLoomsDesc(e.target.value)}
            className="sm:col-span-3 rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
          <input
            placeholder="Footer Brand Description"
            value={footerDesc}
            onChange={(e) => setFooterDesc(e.target.value)}
            className="sm:col-span-3 rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
          <input
            placeholder="Instagram URL"
            value={igUrl}
            onChange={(e) => setIgUrl(e.target.value)}
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
          <input
            placeholder="Facebook URL"
            value={fbUrl}
            onChange={(e) => setFbUrl(e.target.value)}
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
          <input
            placeholder="YouTube URL"
            value={ytUrl}
            onChange={(e) => setYtUrl(e.target.value)}
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-[#350B0D] px-5 py-2 font-bold uppercase text-[#E6C58B]"
        >
          Save Homepage CMS Sections
        </button>
      </form>

      {/* Hero & Promotional Banners */}
      <form onSubmit={addBanner} className="rounded-2xl border border-[#C69A50]/35 bg-white p-5 space-y-3 text-xs">
        <h2 className="font-heritage text-xl font-bold text-[#350B0D]">C. Add Hero Slide or Promo Banner</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <select
            value={section}
            onChange={(e) => setSection(e.target.value as HomepageBanner["section"])}
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          >
            <option value="hero">Hero Carousel</option>
            <option value="promotional">Promotional Strip</option>
            <option value="looms">From Our Looms (Video)</option>
          </select>
          <input
            required
            placeholder="Heading Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
          <input
            placeholder="Badge Text"
            value={badgeText}
            onChange={(e) => setBadgeText(e.target.value)}
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
          <input
            placeholder="Subtitle"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            className="sm:col-span-3 rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
          <input
            placeholder="CTA Label"
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value)}
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
          <input
            placeholder="CTA Link (/collections)"
            value={ctaHref}
            onChange={(e) => setCtaHref(e.target.value)}
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
          <input
            placeholder="Video URL (optional)"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#350B0D] px-3 py-2 font-semibold">
            <Upload className="h-3.5 w-3.5" />
            Upload Banner Image
            <input
              type="file"
              accept="image/*"
              onChange={(e) => void handleBannerUpload(e, setImageUrl)}
              className="hidden"
            />
          </label>
          <input
            placeholder="Or paste Image URL"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            className="flex-1 rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#350B0D] px-5 py-2 font-bold uppercase text-[#E6C58B]"
          >
            <Plus className="h-4 w-4" />
            Add Banner
          </button>
        </div>
      </form>

      {/* Banners Table */}
      <div className="overflow-x-auto rounded-2xl border border-[#C69A50]/35 bg-white luxury-shadow">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#C69A50]/30 bg-[#F4EADF] text-[#350B0D]">
            <tr>
              <th className="p-3.5">Section</th>
              <th className="p-3.5">Title</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {banners.map((b) => (
              <tr key={b.id} className="border-b border-[#F4EADF]">
                <td className="p-3.5 uppercase font-semibold">{b.section}</td>
                <td className="p-3.5 font-bold text-[#350B0D]">{b.title}</td>
                <td className="p-3.5">
                  <button
                    type="button"
                    onClick={() => void toggleBanner(b)}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      b.is_active ? "bg-emerald-100 text-emerald-800" : "bg-gray-200 text-gray-700"
                    }`}
                  >
                    {b.is_active ? "Active" : "Hidden"}
                  </button>
                </td>
                <td className="p-3.5 text-right">
                  <button type="button" onClick={() => void deleteBanner(b.id)} className="text-red-700">
                    <Trash2 className="inline h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

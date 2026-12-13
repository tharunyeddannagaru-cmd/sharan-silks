"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import type { HomepageBanner } from "@/lib/types/database";

const DEFAULT_SLIDES: Array<Partial<HomepageBanner>> = [
  {
    id: "default-1",
    badge_text: "PURE SILK • WOVEN WITH TRADITION",
    title: "A Legacy Woven in Pure Silk.",
    subtitle: "From our looms to your traditions.",
    cta_label: "EXPLORE PURE SILKS",
    cta_href: "/collections",
    secondary_cta_label: "FIND MY SAREE",
    secondary_cta_href: "/ai-stylist",
    image_url: "/images/hero-palace-bride.jpg",
  },
  {
    id: "default-2",
    badge_text: "ROYAL BRIDAL MUHURTHAM EDIT",
    title: "Heirloom Kanchipuram & Banarasi Silks.",
    subtitle: "Handcrafted by master weavers with pure gold zari.",
    cta_label: "SHOP BRIDAL SILKS",
    cta_href: "/collections?occasion=bridal",
    secondary_cta_label: "FIND MY SAREE",
    secondary_cta_href: "/ai-stylist",
    image_url: "/images/occasion-bridal.jpg",
  },
];

export function HeroCarousel({ banners }: { banners: HomepageBanner[] }) {
  const heroSlides = banners.filter((b) => b.section === "hero");
  const slides = heroSlides.length > 0 ? heroSlides : DEFAULT_SLIDES;
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [slides.length]);

  const current = slides[active] ?? slides[0];
  const bgImage = current.image_url || "/images/hero-palace-bride.jpg";

  return (
    <section className="relative overflow-hidden border-b-2 border-[#C69A50]/40 bg-[#2A0608] text-[#F8F2E9]">
      {/* Full-bleed palace saree photograph with rich maroon brocade left vignette matching screenshot */}
      <div className="absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={bgImage}
          alt={current.title || "Sharan Silks Heritage"}
          className="h-full w-full object-cover object-[76%_20%] sm:object-right"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#2A0507]/95 via-[#350B0D]/80 to-[#2A0507]/45 sm:bg-gradient-to-r sm:from-[#2A0507] sm:via-[#350B0D]/90 sm:via-45% sm:to-transparent" />
        <div className="zari-pattern absolute inset-y-0 left-0 w-1/2 opacity-25 pointer-events-none" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-28 sm:py-24 lg:py-28">
        <div className="max-w-2xl space-y-4 sm:space-y-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#D4AD63] sm:text-[11px] sm:tracking-[0.28em]">
            {current.badge_text || "PURE SILK • WOVEN WITH TRADITION"}
          </p>

          <h1 className="font-heritage text-[2.25rem] font-semibold leading-[1.08] text-white sm:text-6xl lg:text-7xl">
            {current.title === "A LEGACY WOVEN IN PURE SILK" ||
            current.title === "A LEGACY WOVEN IN PURE SILK." ||
            current.title === "A Legacy Woven in Pure Silk." ? (
              <>
                A Legacy Woven
                <br />
                in <span className="text-[#D4AD63]">Pure Silk.</span>
              </>
            ) : (
              current.title
            )}
          </h1>

          <p className="text-sm text-[#F8F2E9]/90 sm:text-lg">
            {current.subtitle || "From our looms to your traditions."}
          </p>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <Link
              href={current.cta_href || "/collections"}
              className="inline-flex w-full items-center justify-center gap-2 rounded bg-[#D4AD63] px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-[#210607] shadow-lg transition hover:bg-[#E6C58B] sm:w-auto"
            >
              <span>{current.cta_label || "EXPLORE PURE SILKS"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href={current.secondary_cta_href || "/ai-stylist"}
              className="inline-flex w-full items-center justify-center gap-2 rounded border border-[#C69A50]/60 bg-[#210607]/70 px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-[#E6C58B] backdrop-blur-xs transition hover:bg-[#350B0D] sm:w-auto"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#D4AD63]" />
              <span>{current.secondary_cta_label || "FIND MY SAREE"}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Carousel Dots (bottom-centered on mobile, right-edge vertical on tablet/desktop) */}
      {slides.length > 1 && (
        <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 flex-row gap-2 sm:bottom-auto sm:left-auto sm:right-4 sm:top-1/2 sm:translate-x-0 sm:-translate-y-1/2 sm:flex-col">
          {slides.map((s, idx) => (
            <button
              key={s.id || idx}
              type="button"
              aria-label={`Slide ${idx + 1}`}
              onClick={() => setActive(idx)}
              className={`h-2 w-2 rounded-full transition ${
                idx === active ? "bg-[#E6C58B] ring-2 ring-[#C69A50]/50" : "bg-[#F8F2E9]/40"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

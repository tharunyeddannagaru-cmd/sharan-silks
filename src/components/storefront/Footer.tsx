"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Headphones,
  Mail,
  MapPin,
  MessageCircle,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import type { PublicStoreSettings } from "@/lib/types/database";

export function Footer({ settings }: { settings: PublicStoreSettings }) {
  const [email, setEmail] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const whatsappDigits = (settings.support_whatsapp || settings.support_phone || "").replace(/\D/g, "");
  const whatsappUrl = whatsappDigits ? `https://wa.me/${whatsappDigits}` : "/contact";
  const cmsConfig = (settings.cms_config ?? {}) as Record<string, unknown>;
  const footerConfig = cmsConfig.footer as
    | {
        instagram_url?: string | null;
        facebook_url?: string | null;
        youtube_url?: string | null;
      }
    | undefined;
  const safeSocialUrl = (url: string | null | undefined, fallback: string) =>
    url && /^https?:\/\//i.test(url.trim()) ? url.trim() : fallback;
  const instagramUrl = safeSocialUrl(footerConfig?.instagram_url, "https://instagram.com");
  const facebookUrl = safeSocialUrl(footerConfig?.facebook_url, "https://facebook.com");
  const youtubeUrl = safeSocialUrl(footerConfig?.youtube_url, "https://youtube.com");

  const shopLocation = cmsConfig.shop_location as
    | {
        address?: string | null;
        city?: string | null;
        state?: string | null;
        postal_code?: string | null;
        store_hours?: string | null;
        google_maps_url?: string | null;
      }
    | undefined;
  const formattedAddress = [
    shopLocation?.address,
    shopLocation?.city,
    shopLocation?.state,
    shopLocation?.postal_code,
  ]
    .map((p) => (typeof p === "string" ? p.trim() : ""))
    .filter(Boolean)
    .join(", ");
  const shopHours = shopLocation?.store_hours?.trim() || "";
  const mapsUrl =
    shopLocation?.google_maps_url && /^https?:\/\//i.test(shopLocation.google_maps_url.trim())
      ? shopLocation.google_maps_url.trim()
      : "/contact#location";

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      setStatusMsg(res.ok ? data.message || "Subscribed!" : data.error || "Failed to subscribe.");
      if (res.ok) setEmail("");
    } catch {
      setStatusMsg("Unable to connect right now.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <footer className="mt-auto bg-[#1B0405] text-[#F8F2E9]">
      {/* Trust Strip matching blueprint */}
      <div className="border-y border-[#C69A50]/25 bg-[#2A0809] px-4 py-5">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 text-xs sm:grid-cols-3 lg:grid-cols-5">
          {[
            { icon: Truck, title: "FREE SHIPPING", sub: "Across India" },
            { icon: ShieldCheck, title: "SECURE PAYMENT", sub: "100% Safe & Secure" },
            { icon: RotateCcw, title: "EASY RETURNS", sub: "7 Days Return Policy" },
            { icon: Sparkles, title: "100% PURE SILK", sub: "Handwoven Heritage" },
            { icon: Headphones, title: "24/7 SUPPORT", sub: "We're here to help" },
          ].map((badge) => {
            const Icon = badge.icon;
            return (
              <div key={badge.title} className="flex items-center gap-3">
                <Icon className="h-5 w-5 shrink-0 text-[#C69A50]" />
                <div>
                  <p className="font-bold uppercase tracking-wider text-[#E6C58B]">{badge.title}</p>
                  <p className="text-[11px] text-[#F8F2E9]/70">{badge.sub}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main 6-Column Blueprint Footer */}
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-6">
          {/* Brand */}
          <div className="lg:col-span-1">
            <span className="font-heritage text-xl font-bold tracking-[0.14em] text-[#E6C58B]">
              {settings.store_name || "SHARAN SILKS"}
            </span>
            <p className="text-[9px] uppercase tracking-[0.26em] text-[#C69A50]">
              {settings.tagline || "PURE SILK SAREES"}
            </p>
            <p className="mt-3 text-[11px] leading-relaxed text-[#F8F2E9]/70">
              Celebrating India&apos;s rich weaving heritage with pure mulberry silk, traditional
              techniques, and timeless craftsmanship.
            </p>
            {(formattedAddress || shopHours) ? (
              <p className="mt-2.5 text-[11px] leading-relaxed text-[#E6C58B]/90">
                {formattedAddress}
                {formattedAddress && shopHours ? " • " : ""}
                {shopHours}
              </p>
            ) : null}
            <div className="mt-4 flex items-center gap-2.5">
              <a
                href={instagramUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-[#C69A50]/40 text-[#E6C58B] hover:bg-[#C69A50] hover:text-[#210607]"
              >
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth="2">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <circle cx="12" cy="12" r="4" />
                </svg>
              </a>
              <a
                href={facebookUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-[#C69A50]/40 text-[#E6C58B] hover:bg-[#C69A50] hover:text-[#210607]"
              >
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth="2">
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                </svg>
              </a>
              <a
                href={youtubeUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-[#C69A50]/40 text-[#E6C58B] hover:bg-[#C69A50] hover:text-[#210607]"
              >
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth="2">
                  <polygon points="8 5 19 12 8 19 8 5" />
                </svg>
              </a>
              <a
                href={whatsappUrl}
                target={whatsappDigits ? "_blank" : undefined}
                rel={whatsappDigits ? "noreferrer" : undefined}
                aria-label="WhatsApp"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-[#C69A50]/40 text-[#E6C58B] hover:bg-[#C69A50] hover:text-[#210607]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
              </a>
              <a
                href={mapsUrl}
                target={mapsUrl.startsWith("http") ? "_blank" : undefined}
                rel={mapsUrl.startsWith("http") ? "noreferrer" : undefined}
                aria-label="Shop Location on Google Maps"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-[#C69A50]/40 text-[#E6C58B] hover:bg-[#C69A50] hover:text-[#210607]"
              >
                <MapPin className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {/* SHOP */}
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-[#E6C58B]">Shop</h3>
            <ul className="mt-3 space-y-2 text-xs text-[#F8F2E9]/75">
              <li><Link href="/collections" className="hover:text-[#E6C58B]">All Sarees</Link></li>
              <li><Link href="/collections?silkType=Kanchipuram%20Pure%20Silk" className="hover:text-[#E6C58B]">Pure Silk Sarees</Link></li>
              <li><Link href="/collections?newArrivals=true" className="hover:text-[#E6C58B]">New Arrivals</Link></li>
              <li><Link href="/collections?sort=featured" className="hover:text-[#E6C58B]">Featured Weaves</Link></li>
              <li><Link href="/collections?occasion=gifting" className="hover:text-[#E6C58B]">Gifting Sarees</Link></li>
            </ul>
          </div>

          {/* CUSTOMER CARE */}
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-[#E6C58B]">Customer Care</h3>
            <ul className="mt-3 space-y-2 text-xs text-[#F8F2E9]/75">
              <li><Link href="/contact" className="hover:text-[#E6C58B]">Contact Us</Link></li>
              <li><Link href="/contact#location" className="hover:text-[#E6C58B]">Visit Showroom</Link></li>
              <li><Link href="/faqs" className="hover:text-[#E6C58B]">FAQs</Link></li>
              <li><Link href="/shipping-policy" className="hover:text-[#E6C58B]">Shipping Policy</Link></li>
              <li><Link href="/returns-refunds" className="hover:text-[#E6C58B]">Returns & Refunds</Link></li>
              <li><Link href="/account" className="hover:text-[#E6C58B]">Track Order</Link></li>
            </ul>
          </div>

          {/* MY ACCOUNT */}
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-[#E6C58B]">My Account</h3>
            <ul className="mt-3 space-y-2 text-xs text-[#F8F2E9]/75">
              <li><Link href="/account" className="hover:text-[#E6C58B]">My Orders</Link></li>
              <li><Link href="/account?tab=wishlist" className="hover:text-[#E6C58B]">My Wishlist</Link></li>
              <li><Link href="/account?tab=addresses" className="hover:text-[#E6C58B]">Saved Addresses</Link></li>
              <li><Link href="/account?tab=profile" className="hover:text-[#E6C58B]">Account Details</Link></li>
              <li><Link href="/cart" className="hover:text-[#E6C58B]">Shopping Bag</Link></li>
            </ul>
          </div>

          {/* INFORMATION */}
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-[#E6C58B]">Information</h3>
            <ul className="mt-3 space-y-2 text-xs text-[#F8F2E9]/75">
              <li><Link href="/about-us" className="hover:text-[#E6C58B]">About Us</Link></li>
              <li><Link href="/our-legacy" className="hover:text-[#E6C58B]">Our Legacy</Link></li>
              <li><Link href="/terms" className="hover:text-[#E6C58B]">Terms & Conditions</Link></li>
              <li><Link href="/privacy-policy" className="hover:text-[#E6C58B]">Privacy Policy</Link></li>
            </ul>
          </div>

          {/* NEWSLETTER */}
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-[#E6C58B]">Newsletter</h3>
            <p className="mt-3 text-[11px] text-[#F8F2E9]/75">
              Stay updated with our latest collections and exclusive offers.
            </p>
            <form onSubmit={handleSubscribe} className="mt-3 space-y-2">
              <div className="flex overflow-hidden rounded border border-[#C69A50]/50 bg-[#2A0809]">
                <span className="flex items-center pl-2.5 text-[#C69A50]">
                  <Mail className="h-3.5 w-3.5" />
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="min-w-0 w-full bg-transparent px-2 py-2 text-xs text-[#F8F2E9] placeholder-[#F8F2E9]/50 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="shrink-0 bg-[#D6B479] px-3 py-2 text-[10px] font-bold uppercase text-[#210607] hover:bg-[#E6C58B]"
                >
                  {submitting ? "..." : "Subscribe"}
                </button>
              </div>
              {statusMsg && <p className="text-[11px] text-[#E6C58B]">{statusMsg}</p>}
            </form>
            <p className="mt-3 text-[11px] text-[#F8F2E9]/65">
              Made with <span className="text-[#C69A50]">♥</span> for our traditions.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}

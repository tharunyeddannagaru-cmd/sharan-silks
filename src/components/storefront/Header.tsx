"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  Heart,
  Menu,
  MessageCircle,
  Phone,
  Search,
  ShoppingBag,
  Sparkles,
  Truck,
  User,
  X,
} from "lucide-react";
import type { Category, PublicStoreSettings } from "@/lib/types/database";
import { useStore } from "@/components/shared/StoreProvider";
import { SharanLogoMark } from "@/components/shared/SharanLogoMark";

const SILK_CATEGORIES_FALLBACK = [
  "Kanchipuram Pure Silk",
  "Pure Silk Kanjivaram",
  "Banarasi Pure Silk",
  "Soft Silk Designer",
  "Dharmavaram Pure Silk",
  "Mysore Silk",
  "Gadwal Silk",
  "Uppada Silk",
];

const OCCASIONS_FALLBACK = ["Wedding", "Bridal", "Festive", "Traditional", "Gifting"];

export function Header({
  settings,
  categories,
}: {
  settings: PublicStoreSettings;
  categories: Category[];
}) {
  const router = useRouter();
  const { cartCount, wishlistProductIds } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [openDropdown, setOpenDropdown] = useState<"silks" | "collections" | null>(null);
  const [mobileSection, setMobileSection] = useState<"silks" | "collections" | null>("silks");

  const silkCats = categories.filter((c) => c.category_type === "silk_type");
  const occasionCats = categories.filter((c) => c.category_type === "occasion");

  const supportPhone = settings.support_phone || "+91 72072 59627";
  const whatsappDigits = (settings.support_whatsapp || supportPhone).replace(/\D/g, "");
  const whatsappUrl = whatsappDigits ? `https://wa.me/${whatsappDigits}` : "/contact";

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchOpen(false);
    router.push(`/collections?q=${encodeURIComponent(searchQuery.trim())}`);
  }

  return (
    <header className="sticky top-0 z-40 w-full shadow-md">
      {/* 1. Primary Navigation Bar (matches uploaded screenshot top bar) */}
      <div className="border-b border-[#C69A50]/25 bg-[#350B0D] text-[#F8F2E9]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-4 sm:py-3">
          {/* Mobile menu toggle */}
          <button
            type="button"
            aria-label="Open navigation menu"
            onClick={() => setMobileOpen(true)}
            className="-ml-1 rounded-md p-2 text-[#E6C58B] hover:bg-[#210607] lg:hidden"
          >
            <Menu className="h-6 w-6" />
          </button>

          {/* Left: Heritage Crest + Sharan Silks Wordmark */}
          <Link href="/" className="flex min-w-0 items-center gap-2 shrink-0 sm:gap-2.5">
            <SharanLogoMark className="h-9 w-9 shrink-0 sm:h-10 sm:w-10" logoUrl={settings.logo_url} />
            <div className="min-w-0">
              <span className="block truncate font-heritage text-lg font-bold leading-none text-white sm:text-2xl">
                Sharan Silks
              </span>
              <span className="mt-0.5 block truncate text-[7px] font-semibold uppercase tracking-[0.22em] text-[#C69A50] sm:text-[8px] sm:tracking-[0.26em]">
                {settings.tagline || "PURE SILK SAREES"}
              </span>
            </div>
          </Link>

          {/* Center Nav Links */}
          <nav className="hidden items-center gap-5 text-[11px] font-semibold uppercase tracking-[0.1em] lg:flex">
            <Link href="/" className="text-white transition hover:text-[#E6C58B]">
              Home
            </Link>

            {/* Pure Silks Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setOpenDropdown("silks")}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button
                type="button"
                onClick={() => setOpenDropdown(openDropdown === "silks" ? null : "silks")}
                className="flex items-center gap-1 py-1.5 text-white/90 transition hover:text-[#E6C58B]"
              >
                <span>Pure Silks</span>
                <ChevronDown className="h-3 w-3 text-[#C69A50]" />
              </button>
              {openDropdown === "silks" && (
                <div className="absolute left-0 top-full w-64 rounded-xl border border-[#C69A50]/40 bg-[#210607] p-2 shadow-2xl">
                  {(silkCats.length
                    ? silkCats.map((c) => ({
                        name: c.name,
                        href: `/collections?silkType=${encodeURIComponent(c.name)}`,
                      }))
                    : SILK_CATEGORIES_FALLBACK.map((name) => ({
                        name,
                        href: `/collections?silkType=${encodeURIComponent(name)}`,
                      }))
                  ).map((item) => (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setOpenDropdown(null)}
                      className="block rounded-lg px-3 py-2 text-xs normal-case tracking-normal text-[#F8F2E9] transition hover:bg-[#350B0D] hover:text-[#E6C58B]"
                    >
                      {item.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Collections Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setOpenDropdown("collections")}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown(openDropdown === "collections" ? null : "collections")
                }
                className="flex items-center gap-1 py-1.5 text-white/90 transition hover:text-[#E6C58B]"
              >
                <span>Collections</span>
                <ChevronDown className="h-3 w-3 text-[#C69A50]" />
              </button>
              {openDropdown === "collections" && (
                <div className="absolute left-0 top-full w-56 rounded-xl border border-[#C69A50]/40 bg-[#210607] p-2 shadow-2xl">
                  <Link
                    href="/collections"
                    onClick={() => setOpenDropdown(null)}
                    className="block rounded-lg px-3 py-2 text-xs font-semibold normal-case tracking-normal text-[#E6C58B] hover:bg-[#350B0D]"
                  >
                    All Pure Silk Sarees
                  </Link>
                  {(occasionCats.length
                    ? occasionCats.map((c) => ({ name: c.name, slug: c.slug }))
                    : OCCASIONS_FALLBACK.map((name) => ({ name, slug: name.toLowerCase() }))
                  ).map((occ) => (
                    <Link
                      key={occ.slug}
                      href={`/collections?occasion=${encodeURIComponent(occ.slug)}`}
                      onClick={() => setOpenDropdown(null)}
                      className="block rounded-lg px-3 py-2 text-xs normal-case tracking-normal text-[#F8F2E9] transition hover:bg-[#350B0D] hover:text-[#E6C58B]"
                    >
                      {occ.name} Collection
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link
              href="/collections?newArrivals=true"
              className="text-white/90 transition hover:text-[#E6C58B]"
            >
              New Arrivals
            </Link>
            <Link href="/our-legacy" className="text-white/90 transition hover:text-[#E6C58B]">
              Our Legacy
            </Link>
            <Link
              href="/ai-stylist"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AD63] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#210607] shadow-sm transition hover:bg-[#E6C58B]"
            >
              <Sparkles className="h-3 w-3" />
              <span>AI Stylist</span>
            </Link>
          </nav>

          {/* Right: Search, Wishlist, Cart, Account, Admin */}
          <div className="flex items-center gap-1 sm:gap-3">
            <button
              type="button"
              aria-label="Search"
              onClick={() => setSearchOpen(!searchOpen)}
              className="rounded-full p-2 text-white/90 transition hover:bg-[#210607] hover:text-[#E6C58B] sm:p-1.5"
            >
              <Search className="h-4 w-4" />
            </button>

            <Link
              href="/account?tab=wishlist"
              aria-label="Wishlist"
              className="relative rounded-full p-2 text-white/90 transition hover:bg-[#210607] hover:text-[#E6C58B] sm:p-1.5"
            >
              <Heart className="h-4 w-4" />
              {wishlistProductIds.length > 0 && (
                <span className="absolute -right-1 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C69A50] px-1 text-[10px] font-bold text-[#210607]">
                  {wishlistProductIds.length}
                </span>
              )}
            </Link>

            <Link
              href="/cart"
              aria-label="Cart"
              className="relative rounded-full p-2 text-white/90 transition hover:bg-[#210607] hover:text-[#E6C58B] sm:p-1.5"
            >
              <ShoppingBag className="h-4 w-4" />
              {cartCount > 0 && (
                <span className="absolute -right-1 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C69A50] px-1 text-[10px] font-bold text-[#210607]">
                  {cartCount}
                </span>
              )}
            </Link>

            <Link
              href="/account"
              aria-label="My Account"
              className="rounded-full p-2 text-white/90 transition hover:bg-[#210607] hover:text-[#E6C58B] sm:p-1.5"
            >
              <User className="h-4 w-4" />
            </Link>

            <Link
              href="/admin"
              className="hidden rounded-md bg-[#D4AD63] px-3 py-1.5 text-xs font-bold text-[#210607] transition hover:bg-[#E6C58B] sm:inline-block"
            >
              Admin
            </Link>
          </div>
        </div>

        {/* Inline Search */}
        {searchOpen && (
          <div className="border-t border-[#C69A50]/20 bg-[#210607] px-4 py-3">
            <form onSubmit={handleSearchSubmit} className="mx-auto flex max-w-2xl items-center gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Kanchipuram, Banarasi, bridal crimson, SKU..."
                className="w-full rounded-lg border border-[#C69A50]/40 bg-[#350B0D] px-4 py-2 text-sm text-[#F8F2E9] placeholder-[#F8F2E9]/50 focus:border-[#C69A50] focus:outline-none"
                autoFocus
              />
              <button
                type="submit"
                className="rounded-lg bg-[#C69A50] px-5 py-2 text-xs font-bold uppercase tracking-wider text-[#210607] hover:bg-[#E6C58B]"
              >
                Search
              </button>
            </form>
          </div>
        )}
      </div>

      {/* 2. Sub-Header Announcement Strip (below main nav matching screenshot) */}
      <div className="border-b border-[#C69A50]/20 bg-[#1B0405] px-4 py-1.5 text-[11px] text-[#E6C58B]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[#F8F2E9]/85">
            <Truck className="h-3.5 w-3.5 text-[#C69A50]" />
            <span>Free Shipping Across India</span>
          </div>

          <div className="hidden items-center gap-2 font-medium tracking-[0.18em] text-[#E6C58B]/90 md:flex">
            <span>PURE SILK</span>
            <span className="text-[#C69A50]">•</span>
            <span>ORIGINAL DESIGNS</span>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-[#E6C58B]/90">
            <Link href="/contact" className="hover:underline">
              Customer Support
            </Link>
            <a href={`tel:${supportPhone}`} className="hidden items-center gap-1 sm:inline-flex hover:underline">
              <Phone className="h-3 w-3 text-[#C69A50]" />
              <span>{supportPhone}</span>
            </a>
            <a
              href={whatsappUrl}
              target={whatsappDigits ? "_blank" : undefined}
              rel={whatsappDigits ? "noreferrer" : undefined}
              className="inline-flex items-center gap-1 hover:underline"
            >
              <MessageCircle className="h-3 w-3 text-[#C69A50]" />
              <span className="hidden sm:inline">WhatsApp</span>
            </a>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col overflow-y-auto bg-[#210607] p-6 text-[#F8F2E9]">
            <div className="flex items-center justify-between border-b border-[#C69A50]/30 pb-4">
              <span className="font-heritage text-xl font-bold tracking-wider text-[#E6C58B]">
                SHARAN SILKS
              </span>
              <button type="button" onClick={() => setMobileOpen(false)} className="text-[#E6C58B]">
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="mt-6 flex flex-col gap-3 text-sm">
              <Link href="/" onClick={() => setMobileOpen(false)} className="py-1.5 font-medium">
                Home
              </Link>
              <Link href="/collections" onClick={() => setMobileOpen(false)} className="py-1.5 font-medium">
                All Pure Silks
              </Link>
              <Link
                href="/collections?newArrivals=true"
                onClick={() => setMobileOpen(false)}
                className="py-1.5 font-medium"
              >
                New Arrivals
              </Link>
              <Link href="/ai-stylist" onClick={() => setMobileOpen(false)} className="py-1.5 font-semibold text-[#E6C58B]">
                AI Silk Stylist
              </Link>
              <Link href="/our-legacy" onClick={() => setMobileOpen(false)} className="py-1.5 font-medium">
                Our Legacy
              </Link>
              <div className="mt-2 border-t border-[#C69A50]/20 pt-3">
                <button
                  type="button"
                  onClick={() => setMobileSection(mobileSection === "silks" ? null : "silks")}
                  className="flex w-full items-center justify-between py-1.5 text-left text-[11px] font-bold uppercase tracking-widest text-[#C69A50]"
                >
                  <span>Pure Silks</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${
                      mobileSection === "silks" ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {mobileSection === "silks" && (
                  <div className="mt-1 space-y-0.5 pl-1">
                    {(silkCats.length
                      ? silkCats.map((c) => ({
                          name: c.name,
                          href: `/collections?silkType=${encodeURIComponent(c.name)}`,
                        }))
                      : SILK_CATEGORIES_FALLBACK.map((name) => ({
                          name,
                          href: `/collections?silkType=${encodeURIComponent(name)}`,
                        }))
                    ).map((item) => (
                      <Link
                        key={item.name}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className="block rounded-md px-2 py-2 text-xs text-[#F8F2E9]/85 active:bg-[#350B0D]"
                      >
                        {item.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-[#C69A50]/20 pt-3">
                <button
                  type="button"
                  onClick={() =>
                    setMobileSection(mobileSection === "collections" ? null : "collections")
                  }
                  className="flex w-full items-center justify-between py-1.5 text-left text-[11px] font-bold uppercase tracking-widest text-[#C69A50]"
                >
                  <span>Collections</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${
                      mobileSection === "collections" ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {mobileSection === "collections" && (
                  <div className="mt-1 space-y-0.5 pl-1">
                    {(occasionCats.length
                      ? occasionCats.map((c) => ({ name: c.name, slug: c.slug }))
                      : OCCASIONS_FALLBACK.map((name) => ({ name, slug: name.toLowerCase() }))
                    ).map((occ) => (
                      <Link
                        key={occ.slug}
                        href={`/collections?occasion=${encodeURIComponent(occ.slug)}`}
                        onClick={() => setMobileOpen(false)}
                        className="block rounded-md px-2 py-2 text-xs text-[#F8F2E9]/85 active:bg-[#350B0D]"
                      >
                        {occ.name} Collection
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-2 border-t border-[#C69A50]/20 pt-3 pb-6 space-y-2">
                <Link href="/contact#location" onClick={() => setMobileOpen(false)} className="block py-1.5 text-[#F8F2E9]/90">
                  Showroom &amp; Contact Us
                </Link>
                <Link href="/account" onClick={() => setMobileOpen(false)} className="block py-1.5 text-[#E6C58B]">
                  My Account & Orders
                </Link>
                <Link href="/admin" onClick={() => setMobileOpen(false)} className="block py-1.5 font-bold text-[#D4AD63]">
                  Admin Dashboard
                </Link>
                <Link href="/cart" onClick={() => setMobileOpen(false)} className="block py-1.5 text-[#E6C58B]">
                  Shopping Bag ({cartCount})
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

import React from "react";
import Link from "next/link";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { getPublicStoreSettings } from "@/lib/store/queries";
import { Clock, ExternalLink, Mail, MapPin, MessageCircle, Phone } from "lucide-react";

export const dynamic = "force-dynamic";

type ShopLocationConfig = {
  address?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  store_hours?: string | null;
  google_maps_url?: string | null;
  google_maps_embed_url?: string | null;
  latitude?: string | null;
  longitude?: string | null;
};

function safeHttpUrl(value?: string | null): string {
  if (!value) return "";
  const trimmed = value.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : "";
}

function extractEmbedSrc(value?: string | null): string {
  if (!value) return "";
  const trimmed = value.trim();
  const iframeMatch = trimmed.match(/src=["']([^"']+)["']/i);
  return safeHttpUrl(iframeMatch ? iframeMatch[1] : trimmed);
}

function buildEmbedUrlFromResolvedMapsUrl(resolvedUrl: string): string {
  const latLngMatch = resolvedUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (latLngMatch) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(`${latLngMatch[1]},${latLngMatch[2]}`)}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
  }
  const dataPinMatch = resolvedUrl.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (dataPinMatch) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(`${dataPinMatch[1]},${dataPinMatch[2]}`)}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
  }
  const placeMatch = resolvedUrl.match(/\/maps\/place\/([^/@?]+)/);
  if (placeMatch) {
    const placeName = decodeURIComponent(placeMatch[1].replace(/\+/g, " "));
    return `https://maps.google.com/maps?q=${encodeURIComponent(placeName)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
  }
  return "";
}

async function resolveGoogleMapsShortLink(url: string): Promise<string> {
  if (!/^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//i.test(url)) {
    return buildEmbedUrlFromResolvedMapsUrl(url);
  }
  let currentUrl = url;
  for (let hop = 0; hop < 3; hop += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    try {
      const res = await fetch(currentUrl, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        cache: "force-cache",
      });
      const next = res.headers.get("location");
      if (!next) break;
      currentUrl = new URL(next, currentUrl).toString();
      const candidate = buildEmbedUrlFromResolvedMapsUrl(currentUrl);
      if (candidate) return candidate;
    } catch {
      break;
    } finally {
      clearTimeout(timer);
    }
  }
  return "";
}

export default async function ContactPage() {
  const settings = await getPublicStoreSettings();
  const cmsConfig = (settings.cms_config ?? {}) as Record<string, unknown>;
  const shopLocation = (cmsConfig.shop_location ?? {}) as ShopLocationConfig;

  const addressParts = [
    shopLocation.address,
    shopLocation.city,
    shopLocation.state,
    shopLocation.postal_code,
  ]
    .map((part) => (typeof part === "string" ? part.trim() : ""))
    .filter(Boolean);
  const formattedAddress = addressParts.join(", ");
  const hasCoords = Boolean(shopLocation.latitude?.trim() && shopLocation.longitude?.trim());
  const mapQuery = hasCoords
    ? `${shopLocation.latitude!.trim()},${shopLocation.longitude!.trim()}`
    : formattedAddress;

  const directionsUrl =
    safeHttpUrl(shopLocation.google_maps_url) ||
    (mapQuery
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`
      : "");

  const explicitEmbed = extractEmbedSrc(shopLocation.google_maps_embed_url);
  const resolvedShortEmbed =
    !explicitEmbed && !mapQuery && directionsUrl
      ? await resolveGoogleMapsShortLink(directionsUrl)
      : "";

  const embedUrl =
    explicitEmbed ||
    (mapQuery
      ? `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&t=&z=15&ie=UTF8&iwloc=&output=embed`
      : resolvedShortEmbed);

  return (
    <StorefrontShell>
      <section className="border-b border-[#C69A50]/35 bg-[#350B0D] py-14 text-center text-[#F8F2E9]">
        <div className="mx-auto max-w-3xl px-4">
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-[#C69A50]">Concierge</p>
          <h1 className="mt-2 font-heritage text-4xl font-bold text-[#E6C58B] sm:text-5xl">Contact Us</h1>
        </div>
      </section>
      <section className="mx-auto grid max-w-4xl grid-cols-1 gap-6 px-4 py-12 md:grid-cols-3">
        <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-6 text-center luxury-shadow">
          <Phone className="mx-auto h-7 w-7 text-[#C69A50]" />
          <h2 className="mt-3 font-heritage text-xl font-bold text-[#350B0D]">Customer Care</h2>
          <p className="mt-2 text-sm text-[#6B5650]">{settings.support_phone || "Configured in Store Settings"}</p>
        </div>
        <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-6 text-center luxury-shadow">
          <MessageCircle className="mx-auto h-7 w-7 text-[#C69A50]" />
          <h2 className="mt-3 font-heritage text-xl font-bold text-[#350B0D]">WhatsApp Concierge</h2>
          <p className="mt-2 text-sm text-[#6B5650]">{settings.support_whatsapp || "Configured in Store Settings"}</p>
        </div>
        <div className="rounded-2xl border border-[#C69A50]/35 bg-white p-6 text-center luxury-shadow">
          <Mail className="mx-auto h-7 w-7 text-[#C69A50]" />
          <h2 className="mt-3 font-heritage text-xl font-bold text-[#350B0D]">Email</h2>
          <p className="mt-2 text-sm text-[#6B5650]">{settings.support_email || "care@sharansilks.com"}</p>
        </div>
      </section>

      <section id="location" className="mx-auto max-w-4xl px-4 pb-16">
        <div className="overflow-hidden rounded-2xl border border-[#C69A50]/35 bg-white luxury-shadow">
          <div className="grid grid-cols-1 md:grid-cols-5">
            <div className="flex flex-col justify-between bg-[#F8F2E9]/70 p-6 md:col-span-2 md:p-8">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C69A50]">
                  Showroom Location
                </p>
                <h2 className="mt-2 font-heritage text-2xl font-bold text-[#350B0D]">
                  Visit Our Boutique
                </h2>

                <div className="mt-5 space-y-4 text-sm text-[#2B1916]">
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#C69A50]" />
                    <div>
                      <p className="font-semibold text-[#350B0D]">Address</p>
                      <p className="mt-0.5 text-[#6B5650]">
                        {formattedAddress || "Shop address can be configured in Admin -> Store Settings."}
                      </p>
                    </div>
                  </div>

                  {shopLocation.store_hours?.trim() ? (
                    <div className="flex items-start gap-3">
                      <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#C69A50]" />
                      <div>
                        <p className="font-semibold text-[#350B0D]">Showroom Hours</p>
                        <p className="mt-0.5 text-[#6B5650]">{shopLocation.store_hours.trim()}</p>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="mt-6">
                {directionsUrl ? (
                  <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#350B0D] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#E6C58B] transition hover:bg-[#210607]"
                  >
                    <span>Get Directions</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <Link
                    href="/admin/settings"
                    className="inline-flex w-full items-center justify-center rounded-full border border-[#C69A50]/50 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#350B0D] transition hover:bg-[#F4EADF]"
                  >
                    Configure in Store Settings
                  </Link>
                )}
              </div>
            </div>

            <div className="min-h-[300px] bg-[#F4EADF] md:col-span-3">
              {embedUrl ? (
                <iframe
                  title="Sharan Silks Showroom Location"
                  src={embedUrl}
                  className="h-full min-h-[300px] w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              ) : directionsUrl ? (
                <div className="flex h-full min-h-[300px] flex-col items-center justify-center bg-[#350B0D]/5 p-8 text-center">
                  <MapPin className="h-11 w-11 text-[#C69A50]" />
                  <p className="mt-3 font-heritage text-xl font-bold text-[#350B0D]">
                    Sharan Silks on Google Maps
                  </p>
                  <p className="mt-1 max-w-sm text-xs text-[#6B5650]">
                    Open our verified Google Maps pin for turn-by-turn directions to the showroom.
                  </p>
                  <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#C69A50] bg-white px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[#350B0D] transition hover:bg-[#F8F2E9]"
                  >
                    <span>Open Location in Google Maps</span>
                    <ExternalLink className="h-3.5 w-3.5 text-[#C69A50]" />
                  </a>
                </div>
              ) : (
                <div className="flex h-full min-h-[300px] flex-col items-center justify-center p-8 text-center">
                  <MapPin className="h-10 w-10 text-[#C69A50]" />
                  <p className="mt-3 font-heritage text-lg font-bold text-[#350B0D]">
                    Interactive Map Preview
                  </p>
                  <p className="mt-1 max-w-xs text-xs text-[#6B5650]">
                    Add your shop address, coordinates, or Google Maps link in Admin Store Settings to display your live showroom map here.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}

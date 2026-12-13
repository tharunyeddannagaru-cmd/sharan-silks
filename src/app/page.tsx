import React from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, Sparkles, Star } from "lucide-react";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { HeroCarousel } from "@/components/storefront/HeroCarousel";
import { OrnamentHeading } from "@/components/storefront/OrnamentHeading";
import { CollectionCarousel } from "@/components/storefront/CollectionCarousel";
import { AiStylistWidget } from "@/components/storefront/AiStylistWidget";
import { LoomsSection } from "@/components/storefront/LoomsSection";
import { NewArrivalsCarousel } from "@/components/storefront/NewArrivalsCarousel";
import {
  getActiveCategories,
  getApprovedVerifiedReviews,
  getHomepageBanners,
  getPublicStoreSettings,
  getPublishedProducts,
} from "@/lib/store/queries";

export const dynamic = "force-dynamic";

const OCCASION_CARDS = [
  { name: "Wedding", slug: "wedding", defaultImage: "/images/occasion-wedding.jpg" },
  { name: "Bridal", slug: "bridal", defaultImage: "/images/occasion-bridal.jpg" },
  { name: "Festive", slug: "festive", defaultImage: "/images/occasion-festive.jpg" },
  { name: "Traditional", slug: "traditional", defaultImage: "/images/occasion-traditional.jpg" },
  { name: "Gifting", slug: "gifting", defaultImage: "/images/occasion-gifting.jpg" },
];

const SILK_COLLECTION_TABS = [
  "Kanchipuram Pure Silk",
  "Pure Silk Kanjivaram",
  "Banarasi Pure Silk",
  "Soft Silk Designer",
  "Dharmavaram Pure Silk",
  "Mysore Silk",
  "Gadwal Silk",
  "Uppada Silk",
];

export default async function HomePage() {
  const [banners, categories, allProducts, newArrivals, verifiedReviews, publicSettings] =
    await Promise.all([
      getHomepageBanners(),
      getActiveCategories(),
      getPublishedProducts({ sort: "featured", limit: 10 }),
      getPublishedProducts({ newArrivalsOnly: true, limit: 12 }),
      getApprovedVerifiedReviews(6),
      getPublicStoreSettings(),
    ]);

  const occasionCats = categories.filter((c) => c.category_type === "occasion");
  const promoBanners = banners.filter((b) => b.section === "promotional");
  const loomBanner = banners.find((b) => b.section === "looms");
  const cms = (publicSettings.cms_config as Record<string, unknown> | undefined) ?? {};
  const legacyCms = (cms.legacy_section as Record<string, unknown> | undefined) ?? {};
  const legacyStats = (legacyCms.stats as Record<string, string> | undefined) ?? {};
  const loomsCms = (cms.looms_section as Record<string, unknown> | undefined) ?? {};

  return (
    <StorefrontShell>
      {/* 3. Hero Banner & Carousel */}
      <HeroCarousel banners={banners} />

      {/* Optional Admin CMS Promotional Strip */}
      {promoBanners.length > 0 && (
        <section className="border-b border-[#C69A50]/30 bg-[#350B0D] py-3 text-center text-[#E6C58B]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-4 px-4 text-xs">
            <span className="font-heritage text-base font-semibold">{promoBanners[0].title}</span>
            {promoBanners[0].subtitle && (
              <span className="text-[#F8F2E9]/85">{promoBanners[0].subtitle}</span>
            )}
            {promoBanners[0].cta_href && (
              <Link
                href={promoBanners[0].cta_href}
                className="rounded border border-[#C69A50] px-3 py-1 text-[10px] font-bold uppercase tracking-wider hover:bg-[#C69A50] hover:text-[#210607]"
              >
                {promoBanners[0].cta_label || "Explore"}
              </Link>
            )}
          </div>
        </section>
      )}

      {/* 4. Shop by Occasion (5 Visual Cards matching blueprint) */}
      <section className="mx-auto max-w-7xl px-4 py-12">
        <OrnamentHeading title="Shop by Occasion" />

        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
          {OCCASION_CARDS.map((card, idx) => {
            const dbCat = occasionCats.find((c) => c.slug === card.slug);
            const imgSrc = dbCat?.image_url || card.defaultImage;
            const isLastOdd = idx === OCCASION_CARDS.length - 1;
            return (
              <Link
                key={card.slug}
                href={`/collections?occasion=${encodeURIComponent(card.slug)}`}
                className={`group relative overflow-hidden rounded-xl border border-[#C69A50]/40 bg-[#210607] shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                  isLastOdd ? "col-span-2 sm:col-span-1" : ""
                }`}
              >
                <div
                  className={`relative w-full overflow-hidden ${
                    isLastOdd ? "aspect-[16/9] sm:aspect-[4/5]" : "aspect-[4/5]"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imgSrc}
                    alt={card.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#190405] via-transparent to-transparent opacity-90" />
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between px-3 pb-3 pt-6 sm:px-4 sm:pb-3.5">
                    <h3 className="font-heritage text-base font-bold uppercase tracking-wider text-[#F8F2E9] sm:text-xl">
                      {card.name}
                    </h3>
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#C69A50]/70 text-[#E6C58B] transition group-hover:bg-[#C69A50] group-hover:text-[#210607]">
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 5. The Sharan Collection */}
      <section className="mx-auto max-w-7xl px-4 py-6">
        <OrnamentHeading title="The Sharan Collection" viewAllHref="/collections" />

        {/* 8 Pure Silk Category Quick Filter Pills */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {SILK_COLLECTION_TABS.map((silk) => (
            <Link
              key={silk}
              href={`/collections?silkType=${encodeURIComponent(silk)}`}
              className="rounded-full border border-[#C69A50]/45 bg-white px-3.5 py-1 text-[11px] font-semibold text-[#350B0D] transition hover:bg-[#350B0D] hover:text-[#E6C58B]"
            >
              {silk}
            </Link>
          ))}
        </div>

        <div className="mt-6">
          {allProducts.length > 0 ? (
            <CollectionCarousel products={allProducts} />
          ) : (
            <div className="rounded-xl border border-[#C69A50]/40 bg-white p-10 text-center luxury-shadow">
              <Sparkles className="mx-auto h-8 w-8 text-[#C69A50]" />
              <h3 className="mt-3 font-heritage text-2xl font-bold text-[#350B0D]">
                Our Pure Silk Vault Awaits Your Catalog
              </h3>
              <p className="mx-auto mt-2 max-w-lg text-sm text-[#6B5650]">
                Products load live from Supabase PostgreSQL. Add your Kanchipuram, Banarasi,
                Dharmavaram, Mysore, Gadwal, and Uppada silk sarees in the Admin Dashboard to
                display them here.
              </p>
              <Link
                href="/admin/products"
                className="mt-4 inline-block rounded bg-[#350B0D] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#E6C58B]"
              >
                Add Products in Admin
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 6. AI Silk Stylist Dark Maroon Banner + Expandable 5-Step Assistant */}
      <AiStylistWidget embedded />

      {/* 7. From Our Looms */}
      <LoomsSection videoUrl={loomBanner?.video_url || (loomsCms.video_url as string | undefined)} />

      {/* 8. Our Legacy (dynamically synced from Admin -> Our Legacy Management) */}
      <section className="border-y border-[#C69A50]/25 bg-[#F4EADF] py-12">
        <div className="mx-auto max-w-7xl px-4">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C69A50]">
                {String(legacyCms.eyebrow || "Our Legacy")}
              </p>
              <h2 className="font-heritage text-3xl font-bold uppercase leading-tight text-[#350B0D] sm:text-4xl">
                {String(legacyCms.heading || "His Values Still Guide Our Loom.")}
              </h2>
              <p className="text-sm leading-relaxed text-[#6B5650]">
                {String(
                  legacyCms.description ||
                    "Built on honesty, hard work, and a passion for pure silk, our journey continues with the same values today—bridging generational master weavers with timeless Indian traditions."
                )}
              </p>
              <Link
                href={String(legacyCms.cta_href || "/our-legacy")}
                className="inline-flex items-center gap-2 rounded bg-[#350B0D] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[#F8F2E9] hover:bg-[#210607]"
              >
                <span>{String(legacyCms.cta_label || "Read Our Story")}</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 lg:col-span-7">
              {[
                { num: legacyStats.years_tradition || "25+", top: "YEARS OF", bottom: "TRADITION" },
                { num: legacyStats.exclusive_designs || "500+", top: "EXCLUSIVE", bottom: "DESIGNS" },
                { num: legacyStats.happy_customers || "10K+", top: "HAPPY", bottom: "CUSTOMERS" },
                { num: legacyStats.pure_silk_promise || "100%", top: "PURE SILK", bottom: "PROMISE" },
              ].map((stat) => (
                <div key={stat.bottom} className="border-l border-[#C69A50]/40 pl-4">
                  <p className="font-heritage text-3xl font-bold text-[#350B0D] sm:text-4xl">
                    {stat.num}
                  </p>
                  <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#C69A50]">
                    {stat.top}
                  </p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#2B1916]">
                    {stat.bottom}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 9. New Arrivals Carousel */}
      <section className="mx-auto max-w-7xl px-4 py-12">
        <NewArrivalsCarousel products={newArrivals.length > 0 ? newArrivals : allProducts.slice(0, 6)} />
      </section>

      {/* 10. What Our Customers Say (Verified DB Reviews Only) */}
      <section className="mx-auto max-w-7xl px-4 pb-14">
        <OrnamentHeading title="What Our Customers Say" />

        {verifiedReviews.length > 0 ? (
          <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-3">
            {verifiedReviews.slice(0, 3).map((review) => {
              const reviewerName = review.profiles?.full_name || "Verified Patron";
              const initials = reviewerName
                .split(" ")
                .map((p) => p[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();
              return (
                <div
                  key={review.id}
                  className="relative rounded-xl border border-[#C69A50]/35 bg-white p-5 shadow-sm"
                >
                  <span className="absolute right-5 top-4 font-heritage text-3xl leading-none text-[#C69A50]/35">
                    &rdquo;
                  </span>
                  <div className="flex items-center gap-3">
                    {review.profiles?.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={review.profiles.avatar_url}
                        alt={reviewerName}
                        className="h-11 w-11 rounded-full object-cover border border-[#C69A50]"
                      />
                    ) : (
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#350B0D] text-xs font-bold text-[#E6C58B]">
                        {initials}
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-bold text-[#350B0D]">{reviewerName}</p>
                      <p className="text-[11px] font-medium text-[#6B5650]">Verified Purchase</p>
                      <div className="mt-0.5 flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3 w-3 ${
                              i < review.rating
                                ? "fill-[#C69A50] text-[#C69A50]"
                                : "text-[#C69A50]/30"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[#2B1916]/85">
                    &lsquo;{review.comment}&rsquo;
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-6 rounded-xl border border-[#C69A50]/35 bg-white p-8 text-center text-sm text-[#6B5650]">
            Verified customer reviews from delivered orders will appear here once approved in Admin
            → Reviews Management.
          </div>
        )}
      </section>
    </StorefrontShell>
  );
}

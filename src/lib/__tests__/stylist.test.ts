import { describe, expect, it } from "vitest";
import { scoreAndRankProducts } from "@/lib/stylist/matcher";
import type { Product } from "@/lib/types/database";

const sampleProducts: Product[] = [
  {
    id: "p1",
    sku: "SS-1",
    name: "Crimson Korvai Kanchipuram Bridal Silk",
    slug: "crimson-korvai",
    short_description: "Bridal crimson zari border",
    description: null,
    silk_type: "Kanchipuram Pure Silk",
    weave_origin: "Kanchipuram",
    occasion_tags: ["bridal", "wedding"],
    primary_color: "Crimson Red",
    color_family: "Red",
    zari_type: "Pure Zari",
    fabric_purity: "100% Pure Mulberry Silk",
    blouse_piece_included: true,
    saree_length_meters: 6.2,
    weight_grams: 750,
    care_instructions: null,
    original_price: 48000,
    discounted_price: 42000,
    gst_rate: 5,
    rating_avg: 4.9,
    review_count: 12,
    is_featured: true,
    is_new_arrival: true,
    is_published: true,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    inventory: {
      id: "inv1",
      product_id: "p1",
      stock_quantity: 4,
      reserved_quantity: 0,
      low_stock_threshold: 2,
      warehouse_location: "Main",
      updated_at: "2026-01-01T00:00:00Z",
    },
  },
  {
    id: "p2",
    sku: "SS-2",
    name: "Emerald Mysore Silk Classic",
    slug: "emerald-mysore",
    short_description: "Lightweight festive silk",
    description: null,
    silk_type: "Mysore Silk",
    weave_origin: "Mysore",
    occasion_tags: ["festive", "gifting"],
    primary_color: "Emerald Green",
    color_family: "Green",
    zari_type: "Gold Zari",
    fabric_purity: "100% Pure Mulberry Silk",
    blouse_piece_included: true,
    saree_length_meters: 6.2,
    weight_grams: 450,
    care_instructions: null,
    original_price: 16000,
    discounted_price: null,
    gst_rate: 5,
    rating_avg: 4.5,
    review_count: 4,
    is_featured: false,
    is_new_arrival: false,
    is_published: true,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    inventory: {
      id: "inv2",
      product_id: "p2",
      stock_quantity: 0, // Out of stock -> excluded
      reserved_quantity: 0,
      low_stock_threshold: 2,
      warehouse_location: "Main",
      updated_at: "2026-01-01T00:00:00Z",
    },
  },
];

describe("AI Silk Stylist Matcher", () => {
  it("ranks in-stock published sarees and excludes out-of-stock items", () => {
    const ranked = scoreAndRankProducts(sampleProducts, {
      occasion: "Bridal",
      budgetRange: "35000_75000",
      colors: ["Crimson Red"],
      style: "Kanchipuram Pure Silk",
      recipient: "Bride",
    });

    expect(ranked).toHaveLength(1);
    expect(ranked[0].product.id).toBe("p1");
    expect(ranked[0].matchScore).toBeGreaterThan(70);
  });
});

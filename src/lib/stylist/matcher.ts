import { getEffectivePrice, getProductStock, type Product } from "@/lib/types/database";

export interface StylistQuery {
  occasion: string;
  budgetRange: "under_15000" | "15000_35000" | "35000_75000" | "above_75000" | "any";
  colors: string[];
  style: string;
  recipient: string;
}

export interface StylistRecommendation {
  product: Product;
  matchScore: number;
  matchReasons: string[];
}

function getBudgetBounds(range: StylistQuery["budgetRange"]): [number, number] {
  switch (range) {
    case "under_15000":
      return [0, 15000];
    case "15000_35000":
      return [15000, 35000];
    case "35000_75000":
      return [35000, 75000];
    case "above_75000":
      return [75000, Number.MAX_SAFE_INTEGER];
    default:
      return [0, Number.MAX_SAFE_INTEGER];
  }
}

export function scoreAndRankProducts(products: Product[], query: StylistQuery): StylistRecommendation[] {
  const [minBudget, maxBudget] = getBudgetBounds(query.budgetRange);
  const occasionLower = query.occasion.trim().toLowerCase();
  const styleLower = query.style.trim().toLowerCase();
  const colorsLower = query.colors.map((c) => c.trim().toLowerCase()).filter(Boolean);

  const inStockPublished = products.filter((p) => p.is_published && getProductStock(p) > 0);

  const scored: StylistRecommendation[] = inStockPublished.map((product) => {
    let score = 10;
    const reasons: string[] = [];
    const price = getEffectivePrice(product);

    // 1. Occasion match
    const occTags = (product.occasion_tags ?? []).map((t) => t.toLowerCase());
    const textBlob = `${product.name} ${product.short_description ?? ""} ${product.description ?? ""}`.toLowerCase();
    if (occasionLower && (occTags.some((t) => t.includes(occasionLower)) || textBlob.includes(occasionLower))) {
      score += 32;
      reasons.push(`Curated for ${query.occasion} celebrations`);
    }

    // 2. Budget match
    if (price >= minBudget && price <= maxBudget) {
      score += 28;
      reasons.push("Within your preferred budget range");
    } else if (price <= maxBudget * 1.15 && price >= minBudget * 0.8) {
      score += 10;
    }

    // 3. Color preference match
    const pColor = `${product.primary_color ?? ""} ${product.color_family ?? ""}`.toLowerCase();
    const matchedColors = colorsLower.filter((c) => pColor.includes(c) || textBlob.includes(c));
    if (matchedColors.length > 0) {
      score += 24;
      reasons.push(`Matches your ${matchedColors[0]} palette preference`);
    }

    // 4. Style / silk weave match
    const silkLower = product.silk_type.toLowerCase();
    if (styleLower && (silkLower.includes(styleLower) || textBlob.includes(styleLower))) {
      score += 22;
      reasons.push(`${product.silk_type} weave aligns with your style`);
    }

    // 5. Recipient contextual boost
    const recLower = query.recipient.toLowerCase();
    if (recLower.includes("bride") && (occTags.includes("bridal") || occTags.includes("wedding") || price >= 25000)) {
      score += 12;
      reasons.push("Heirloom-grade weave suited for a bride");
    } else if (recLower.includes("mother") && (silkLower.includes("mysore") || silkLower.includes("kanchipuram") || occTags.includes("traditional"))) {
      score += 10;
      reasons.push("Timeless elegance ideal for gifting to mother");
    } else if (recLower.includes("gift") && (occTags.includes("gifting") || price <= 35000)) {
      score += 10;
      reasons.push("Thoughtful luxury silk gifting choice");
    }

    // 6. Rating / featured tiebreaker
    if (product.is_featured) score += 5;
    if (Number(product.rating_avg) >= 4.5) score += 4;

    if (reasons.length === 0) {
      reasons.push(`Authentic ${product.silk_type} available in stock`);
    }

    return {
      product,
      matchScore: Math.min(99, score),
      matchReasons: reasons,
    };
  });

  return scored.sort((a, b) => b.matchScore - a.matchScore).slice(0, 6);
}

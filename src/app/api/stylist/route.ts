import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getPublishedProducts, getPublicStoreSettings } from "@/lib/store/queries";
import { scoreAndRankProducts } from "@/lib/stylist/matcher";

const stylistSchema = z.object({
  occasion: z.string().min(1),
  budgetRange: z.enum(["under_15000", "15000_35000", "35000_75000", "above_75000", "any"]),
  colors: z.array(z.string()).default([]),
  style: z.string().default(""),
  recipient: z.string().default("Self"),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = stylistSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid stylist preferences." }, { status: 400 });
    }

    const [settings, allProducts] = await Promise.all([
      getPublicStoreSettings(),
      getPublishedProducts({ limit: 150 }),
    ]);

    const stylistCfg = (settings.stylist_config as Record<string, unknown> | undefined) ?? {};
    if (stylistCfg.enabled === false) {
      return NextResponse.json(
        { error: "AI Silk Stylist is currently paused by the store administrator." },
        { status: 503 }
      );
    }

    const eligibleIds = Array.isArray(stylistCfg.eligible_product_ids)
      ? (stylistCfg.eligible_product_ids as string[])
      : [];
    const candidateProducts =
      eligibleIds.length > 0 ? allProducts.filter((p) => eligibleIds.includes(p.id)) : allProducts;

    const recommendations = scoreAndRankProducts(candidateProducts, parsed.data);

    return NextResponse.json({
      recommendations,
      totalCatalogEvaluated: candidateProducts.length,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unable to generate recommendations" },
      { status: 500 }
    );
  }
}

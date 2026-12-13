import { NextRequest, NextResponse } from "next/server";
import { getPublishedProducts } from "@/lib/store/queries";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const products = await getPublishedProducts({
      search: sp.get("q") || undefined,
      silkType: sp.get("silkType") || undefined,
      occasion: sp.get("occasion") || undefined,
      color: sp.get("color") || undefined,
      minPrice: sp.get("minPrice") ? Number(sp.get("minPrice")) : undefined,
      maxPrice: sp.get("maxPrice") ? Number(sp.get("maxPrice")) : undefined,
      featuredOnly: sp.get("featured") === "true",
      newArrivalsOnly: sp.get("newArrivals") === "true",
      sort: (sp.get("sort") as "newest" | "price_asc" | "price_desc" | "rating" | "featured") || "newest",
      limit: sp.get("limit") ? Number(sp.get("limit")) : undefined,
    });
    return NextResponse.json({ products });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load products" },
      { status: 500 }
    );
  }
}

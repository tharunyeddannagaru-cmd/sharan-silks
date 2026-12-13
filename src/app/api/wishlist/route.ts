import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requireCustomerSession } from "@/lib/auth/session";

async function getOrCreateWishlist(
  supabase: NonNullable<Awaited<ReturnType<typeof createServerSupabaseClient>>>,
  userId: string
) {
  const { data: existing } = await supabase
    .from("wishlists")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();
  if (existing) return existing;

  const { data: created, error } = await supabase
    .from("wishlists")
    .insert({ user_id: userId })
    .select("id")
    .single();
  if (error || !created) throw new Error("Unable to initialize wishlist.");
  return created;
}

export async function GET() {
  try {
    const session = await requireCustomerSession();
    const supabase = await createServerSupabaseClient();
    if (!supabase) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

    const wl = await getOrCreateWishlist(supabase, session.userId);
    const { data: items } = await supabase
      .from("wishlist_items")
      .select(
        `
        id, product_id, created_at,
        products (
          *,
          product_images (id, image_url, is_primary, display_order),
          inventory (stock_quantity, reserved_quantity)
        )
      `
      )
      .eq("wishlist_id", wl.id);

    return NextResponse.json({ items: items ?? [] });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to load wishlist";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireCustomerSession();
    const supabase = await createServerSupabaseClient();
    if (!supabase) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

    const { productId } = (await request.json()) as { productId?: string };
    if (!productId) return NextResponse.json({ error: "productId is required" }, { status: 400 });

    const wl = await getOrCreateWishlist(supabase, session.userId);

    const { data: existing } = await supabase
      .from("wishlist_items")
      .select("id")
      .eq("wishlist_id", wl.id)
      .eq("product_id", productId)
      .maybeSingle();

    if (existing) {
      await supabase.from("wishlist_items").delete().eq("id", existing.id);
      return NextResponse.json({ wishlisted: false });
    }

    await supabase.from("wishlist_items").insert({ wishlist_id: wl.id, product_id: productId });
    return NextResponse.json({ wishlisted: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to toggle wishlist";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 500 });
  }
}

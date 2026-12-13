import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requireCustomerSession } from "@/lib/auth/session";
import { calculateOrderTotals } from "@/lib/pricing/calculator";
import { getPublicStoreSettings } from "@/lib/store/queries";
import type { Coupon, Product } from "@/lib/types/database";

const cartItemSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid().nullable().optional(),
  quantity: z.number().int().min(1).max(20).default(1),
});

async function getOrCreateUserCart(supabase: NonNullable<Awaited<ReturnType<typeof createServerSupabaseClient>>>, userId: string) {
  const { data: existing } = await supabase
    .from("carts")
    .select("id, applied_coupon_code")
    .eq("user_id", userId)
    .maybeSingle();

  if (existing) return existing;

  const { data: created, error } = await supabase
    .from("carts")
    .insert({ user_id: userId })
    .select("id, applied_coupon_code")
    .single();
  if (error || !created) throw new Error("Could not initialize cart.");
  return created;
}

export async function GET(request: NextRequest) {
  try {
    const session = await requireCustomerSession();
    const supabase = await createServerSupabaseClient();
    if (!supabase) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

    const cart = await getOrCreateUserCart(supabase, session.userId);
    const { data: rows } = await supabase
      .from("cart_items")
      .select(
        `
        id, product_id, variant_id, quantity,
        products (
          *,
          product_images (id, image_url, is_primary, display_order),
          inventory (stock_quantity, reserved_quantity)
        ),
        product_variants (*)
      `
      )
      .eq("cart_id", cart.id);

    const deliveryOption =
      (request.nextUrl.searchParams.get("delivery") as "standard" | "express" | "boutique_pickup") || "standard";
    const settings = await getPublicStoreSettings();

    let coupon: Coupon | null = null;
    if (cart.applied_coupon_code) {
      const { data: cRow } = await supabase
        .from("coupons")
        .select("*")
        .eq("code", cart.applied_coupon_code)
        .maybeSingle();
      coupon = (cRow as Coupon | null) ?? null;
    }

    const items = (rows ?? []).filter((r) => Boolean(r.products));
    const pricing = calculateOrderTotals({
      items: items.map((row) => {
        const product = row.products as unknown as Product;
        const variant = row.product_variants as unknown as { price_override?: number | null } | null;
        const unitPrice =
          variant?.price_override !== null && variant?.price_override !== undefined
            ? Number(variant.price_override)
            : Number(product.discounted_price ?? product.original_price);
        return {
          productId: row.product_id,
          variantId: row.variant_id,
          unitPrice,
          quantity: row.quantity,
          gstRate: Number(product.gst_rate ?? settings.default_tax_rate ?? 5),
        };
      }),
      deliveryOption,
      settings,
      coupon,
    });

    return NextResponse.json({
      cartId: cart.id,
      appliedCouponCode: cart.applied_coupon_code,
      items,
      pricing,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to load cart";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireCustomerSession();
    const supabase = await createServerSupabaseClient();
    if (!supabase) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

    const body = await request.json();
    const parsed = cartItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid cart item." }, { status: 400 });
    }

    const cart = await getOrCreateUserCart(supabase, session.userId);
    const { productId, variantId = null, quantity } = parsed.data;

    let query = supabase
      .from("cart_items")
      .select("id, quantity")
      .eq("cart_id", cart.id)
      .eq("product_id", productId);

    query = variantId ? query.eq("variant_id", variantId) : query.is("variant_id", null);
    const { data: existing } = await query.maybeSingle();

    if (existing) {
      await supabase
        .from("cart_items")
        .update({ quantity: Math.min(20, existing.quantity + quantity) })
        .eq("id", existing.id);
    } else {
      await supabase.from("cart_items").insert({
        cart_id: cart.id,
        product_id: productId,
        variant_id: variantId,
        quantity,
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update cart";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await requireCustomerSession();
    const supabase = await createServerSupabaseClient();
    if (!supabase) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

    const body = (await request.json()) as {
      cartItemId?: string;
      quantity?: number;
      couponCode?: string | null;
    };

    const cart = await getOrCreateUserCart(supabase, session.userId);

    if (body.couponCode !== undefined) {
      const code = body.couponCode ? body.couponCode.trim().toUpperCase() : null;
      await supabase.from("carts").update({ applied_coupon_code: code }).eq("id", cart.id);
      return NextResponse.json({ ok: true });
    }

    if (body.cartItemId && typeof body.quantity === "number") {
      if (body.quantity <= 0) {
        await supabase.from("cart_items").delete().eq("id", body.cartItemId).eq("cart_id", cart.id);
      } else {
        await supabase
          .from("cart_items")
          .update({ quantity: Math.min(20, body.quantity) })
          .eq("id", body.cartItemId)
          .eq("cart_id", cart.id);
      }
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "No valid update fields supplied." }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update cart";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await requireCustomerSession();
    const supabase = await createServerSupabaseClient();
    if (!supabase) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

    const itemId = request.nextUrl.searchParams.get("itemId");
    const cart = await getOrCreateUserCart(supabase, session.userId);

    if (itemId) {
      await supabase.from("cart_items").delete().eq("id", itemId).eq("cart_id", cart.id);
    } else {
      await supabase.from("cart_items").delete().eq("cart_id", cart.id);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to remove item";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { handleAdminApiError, logAdminAction } from "@/lib/admin/audit";

const productSchema = z.object({
  sku: z.string().min(2),
  name: z.string().min(2),
  slug: z.string().min(2),
  short_description: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  silk_type: z.string().min(2),
  weave_origin: z.string().optional().nullable(),
  occasion_tags: z.array(z.string()).default([]),
  primary_color: z.string().optional().nullable(),
  color_family: z.string().optional().nullable(),
  zari_type: z.string().optional().nullable(),
  fabric_purity: z.string().optional().nullable(),
  blouse_piece_included: z.boolean().default(true),
  saree_length_meters: z.number().optional().nullable(),
  weight_grams: z.number().int().optional().nullable(),
  care_instructions: z.string().optional().nullable(),
  weaving_technique: z.string().optional().nullable(),
  border_design: z.string().optional().nullable(),
  blouse_details: z.string().optional().nullable(),
  collection_name: z.string().optional().nullable(),
  dimensions_text: z.string().optional().nullable(),
  original_price: z.number().nonnegative(),
  discounted_price: z.number().nonnegative().nullable().optional(),
  gst_rate: z.number().nonnegative().default(5),
  is_featured: z.boolean().default(false),
  is_new_arrival: z.boolean().default(false),
  is_best_seller: z.boolean().default(false),
  is_published: z.boolean().default(true),
  initial_stock: z.number().int().nonnegative().default(0),
  low_stock_threshold: z.number().int().nonnegative().default(3),
  category_ids: z.array(z.string().uuid()).default([]),
  images: z
    .array(
      z.object({
        image_url: z.string().url(),
        storage_path: z.string().optional().nullable(),
        alt_text: z.string().optional().nullable(),
        is_primary: z.boolean().default(false),
      })
    )
    .default([]),
  variants: z
    .array(
      z.object({
        sku: z.string().min(2),
        variant_name: z.string().min(1),
        color_name: z.string().optional().nullable(),
        color_hex: z.string().optional().nullable(),
        blouse_option: z.string().optional().nullable(),
        price_override: z.number().nonnegative().nullable().optional(),
        stock_quantity: z.number().int().nonnegative().default(0),
      })
    )
    .default([]),
});

export async function GET() {
  try {
    await requireAdminSession("products");
    const supabase = createServiceRoleClient();
    const { data, error } = await supabase
      .from("products")
      .select(
        `
        *,
        product_images (*),
        product_variants (*),
        inventory (*),
        product_categories (category_id)
      `
      )
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    return NextResponse.json({ products: data ?? [] });
  } catch (err) {
    return handleAdminApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminSession("products");
    const body = await request.json();
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid product data" }, { status: 400 });
    }

    const { initial_stock, low_stock_threshold, category_ids, images, variants, ...productFields } = parsed.data;
    const supabase = createServiceRoleClient();

    const { data: created, error } = await supabase
      .from("products")
      .insert(productFields)
      .select("*")
      .single();

    if (error || !created) throw new Error(error?.message || "Failed to create product");

    // Initialize inventory & audit log
    await supabase.from("inventory").insert({
      product_id: created.id,
      stock_quantity: 0,
      low_stock_threshold,
    });
    if (initial_stock > 0) {
      await supabase.rpc("adjust_inventory_stock", {
        p_product_id: created.id,
        p_delta: initial_stock,
        p_movement_type: "restock",
        p_reference_type: "product_create",
        p_reference_id: created.id,
        p_notes: "Initial stock added on product creation",
        p_actor_id: admin.userId,
      });
    }

    if (category_ids.length > 0) {
      await supabase
        .from("product_categories")
        .insert(category_ids.map((cid) => ({ product_id: created.id, category_id: cid })));
    }

    if (images.length > 0) {
      await supabase.from("product_images").insert(
        images.map((img, idx) => ({
          product_id: created.id,
          image_url: img.image_url,
          storage_path: img.storage_path ?? null,
          alt_text: img.alt_text ?? created.name,
          display_order: idx,
          is_primary: img.is_primary || idx === 0,
        }))
      );
    }

    if (variants.length > 0) {
      await supabase.from("product_variants").insert(
        variants.map((v) => ({
          ...v,
          product_id: created.id,
        }))
      );
    }

    await logAdminAction({
      adminUserId: admin.userId,
      action: "create_product",
      entityType: "product",
      entityId: created.id,
      details: { sku: created.sku, name: created.name },
    });

    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err) {
    return handleAdminApiError(err);
  }
}

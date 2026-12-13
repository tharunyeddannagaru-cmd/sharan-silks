import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { handleAdminApiError, logAdminAction } from "@/lib/admin/audit";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminSession();
    const { id } = await context.params;
    const body = (await request.json()) as Record<string, unknown>;
    const supabase = createServiceRoleClient();

    const { category_ids, images, variants, stock_quantity, low_stock_threshold, ...productUpdates } = body;

    if (Object.keys(productUpdates).length > 0) {
      const { error } = await supabase.from("products").update(productUpdates).eq("id", id);
      if (error) throw new Error(error.message);
    }

    if (Array.isArray(category_ids)) {
      await supabase.from("product_categories").delete().eq("product_id", id);
      if (category_ids.length > 0) {
        await supabase
          .from("product_categories")
          .insert((category_ids as string[]).map((cid) => ({ product_id: id, category_id: cid })));
      }
    }

    if (Array.isArray(images)) {
      await supabase.from("product_images").delete().eq("product_id", id);
      if (images.length > 0) {
        await supabase.from("product_images").insert(
          (images as Array<{ image_url: string; storage_path?: string; alt_text?: string; is_primary?: boolean }>).map(
            (img, idx) => ({
              product_id: id,
              image_url: img.image_url,
              storage_path: img.storage_path ?? null,
              alt_text: img.alt_text ?? null,
              display_order: idx,
              is_primary: Boolean(img.is_primary || idx === 0),
            })
          )
        );
      }
    }

    if (Array.isArray(variants)) {
      await supabase.from("product_variants").delete().eq("product_id", id);
      if (variants.length > 0) {
        await supabase.from("product_variants").insert(
          (variants as Array<Record<string, unknown>>).map((v) => ({
            ...v,
            product_id: id,
          }))
        );
      }
    }

    if (typeof stock_quantity === "number" || typeof low_stock_threshold === "number") {
      const { data: currentInv } = await supabase
        .from("inventory")
        .select("stock_quantity")
        .eq("product_id", id)
        .maybeSingle();

      if (typeof stock_quantity === "number") {
        const delta = stock_quantity - Number(currentInv?.stock_quantity ?? 0);
        if (delta !== 0) {
          await supabase.rpc("adjust_inventory_stock", {
            p_product_id: id,
            p_delta: delta,
            p_movement_type: "adjustment",
            p_reference_type: "product_edit",
            p_reference_id: id,
            p_notes: "Stock updated from product editor",
            p_actor_id: admin.userId,
          });
        }
      }
      if (typeof low_stock_threshold === "number") {
        await supabase.from("inventory").update({ low_stock_threshold }).eq("product_id", id);
      }
    }

    await logAdminAction({
      adminUserId: admin.userId,
      action: "update_product",
      entityType: "product",
      entityId: id,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleAdminApiError(err);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminSession();
    const { id } = await context.params;
    const supabase = createServiceRoleClient();

    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) throw new Error(error.message);

    await logAdminAction({
      adminUserId: admin.userId,
      action: "delete_product",
      entityType: "product",
      entityId: id,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleAdminApiError(err);
  }
}

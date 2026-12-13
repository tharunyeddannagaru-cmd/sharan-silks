import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { handleAdminApiError, logAdminAction } from "@/lib/admin/audit";

const adjustSchema = z.object({
  productId: z.string().uuid(),
  delta: z.number().int().refine((n) => n !== 0, "Delta cannot be zero"),
  movementType: z.enum(["restock", "adjustment", "return"]),
  notes: z.string().max(300).optional(),
  lowStockThreshold: z.number().int().nonnegative().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminSession();
    const body = await request.json();
    const parsed = adjustSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid inventory input" }, { status: 400 });
    }

    const supabase = createServiceRoleClient();
    const { data: newQty, error } = await supabase.rpc("adjust_inventory_stock", {
      p_product_id: parsed.data.productId,
      p_delta: parsed.data.delta,
      p_movement_type: parsed.data.movementType,
      p_reference_type: "admin_manual",
      p_reference_id: null,
      p_notes: parsed.data.notes ?? "Manual admin inventory adjustment",
      p_actor_id: admin.userId,
    });

    if (error) throw new Error(error.message);

    if (typeof parsed.data.lowStockThreshold === "number") {
      await supabase
        .from("inventory")
        .update({ low_stock_threshold: parsed.data.lowStockThreshold })
        .eq("product_id", parsed.data.productId);
    }

    await logAdminAction({
      adminUserId: admin.userId,
      action: "adjust_inventory",
      entityType: "inventory",
      entityId: parsed.data.productId,
      details: { delta: parsed.data.delta, newQty },
    });

    return NextResponse.json({ ok: true, newQuantity: newQty });
  } catch (err) {
    return handleAdminApiError(err);
  }
}

import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { handleAdminApiError, logAdminAction } from "@/lib/admin/audit";

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminSession("categories");
    const { categoryId, productIds } = (await request.json()) as {
      categoryId?: string;
      productIds?: string[];
    };
    if (!categoryId || !Array.isArray(productIds)) {
      return NextResponse.json({ error: "categoryId and productIds[] required" }, { status: 400 });
    }

    const supabase = createServiceRoleClient();
    await supabase.from("product_categories").delete().eq("category_id", categoryId);
    if (productIds.length > 0) {
      await supabase.from("product_categories").insert(
        productIds.map((pid) => ({
          category_id: categoryId,
          product_id: pid,
        }))
      );
    }

    await logAdminAction({
      adminUserId: admin.userId,
      action: "assign_category_products",
      entityType: "category",
      entityId: categoryId,
      module: "categories",
      updatedValue: { productCount: productIds.length },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleAdminApiError(err);
  }
}

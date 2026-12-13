import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { handleAdminApiError } from "@/lib/admin/audit";

function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const escape = (val: unknown) => {
    const str = val === null || val === undefined ? "" : typeof val === "object" ? JSON.stringify(val) : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };
  return [headers.join(","), ...rows.map((r) => headers.map((h) => escape(r[h])).join(","))].join("\n");
}

export async function GET(request: NextRequest) {
  try {
    await requireAdminSession();
    const type = request.nextUrl.searchParams.get("type") || "orders";
    const from = request.nextUrl.searchParams.get("from");
    const to = request.nextUrl.searchParams.get("to");

    const supabase = createServiceRoleClient();
    let rows: Record<string, unknown>[] = [];

    if (type === "orders" || type === "sales") {
      let query = supabase
        .from("orders")
        .select(
          "order_number, placed_at, customer_name, customer_email, customer_phone, payment_method, payment_status, order_status, subtotal, discount_amount, shipping_amount, tax_amount, total_amount"
        )
        .order("placed_at", { ascending: false });
      if (from) query = query.gte("placed_at", from);
      if (to) query = query.lte("placed_at", to);
      const { data } = await query;
      rows = (data ?? []) as Record<string, unknown>[];
    } else if (type === "customers") {
      const { data } = await supabase
        .from("profiles")
        .select("id, full_name, email, phone, email_verified, created_at")
        .order("created_at", { ascending: false });
      rows = (data ?? []) as Record<string, unknown>[];
    } else if (type === "products") {
      const { data } = await supabase
        .from("products")
        .select("sku, name, silk_type, original_price, discounted_price, is_featured, is_new_arrival, is_published, rating_avg, review_count, created_at")
        .order("created_at", { ascending: false });
      rows = (data ?? []) as Record<string, unknown>[];
    } else if (type === "inventory") {
      const { data } = await supabase
        .from("inventory")
        .select("stock_quantity, reserved_quantity, low_stock_threshold, warehouse_location, updated_at, products(sku, name, silk_type)");
      rows = ((data ?? []) as Array<Record<string, unknown>>).map((row) => {
        const prod = row.products as { sku?: string; name?: string; silk_type?: string } | null;
        return {
          sku: prod?.sku ?? "",
          product_name: prod?.name ?? "",
          silk_type: prod?.silk_type ?? "",
          stock_quantity: row.stock_quantity,
          reserved_quantity: row.reserved_quantity,
          low_stock_threshold: row.low_stock_threshold,
          warehouse_location: row.warehouse_location,
          updated_at: row.updated_at,
        };
      });
    } else if (type === "payments") {
      const { data } = await supabase
        .from("payments")
        .select("id, order_id, provider, razorpay_payment_id, razorpay_order_id, method_detail, amount, currency, status, paid_at, created_at")
        .order("created_at", { ascending: false });
      rows = (data ?? []) as Record<string, unknown>[];
    } else if (type === "newsletter") {
      const { data } = await supabase
        .from("newsletter_subscribers")
        .select("email, full_name, status, source, subscribed_at")
        .order("subscribed_at", { ascending: false });
      rows = (data ?? []) as Record<string, unknown>[];
    }

    const csv = toCsv(rows);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="sharan-silks-${type}-report.csv"`,
      },
    });
  } catch (err) {
    return handleAdminApiError(err);
  }
}

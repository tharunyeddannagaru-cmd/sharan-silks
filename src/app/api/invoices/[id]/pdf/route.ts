import { NextRequest, NextResponse } from "next/server";
import { requireCustomerSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { generateInvoicePdfBuffer } from "@/lib/invoices/pdf";
import type { Order, StoreSettings } from "@/lib/types/database";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireCustomerSession();
    const { id } = await context.params;
    const supabase = createServiceRoleClient();

    // Lookup invoice by invoice ID or order_id
    const { data: invoice } = await supabase
      .from("invoices")
      .select("*")
      .or(`id.eq.${id},order_id.eq.${id}`)
      .maybeSingle();

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
    }

    if (!session.isAdmin && invoice.user_id !== session.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { data: order } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("id", invoice.order_id)
      .single();

    if (!order) {
      return NextResponse.json({ error: "Associated order not found." }, { status: 404 });
    }

    const { data: settings } = await supabase
      .from("store_settings")
      .select("*")
      .eq("singleton_key", "default")
      .maybeSingle();

    const pdfBuffer = await generateInvoicePdfBuffer({
      invoiceNumber: invoice.invoice_number,
      invoiceDate: invoice.invoice_date,
      invoiceStatus: invoice.status,
      order: order as unknown as Order,
      settings: (settings ?? {}) as Partial<StoreSettings>,
      gstNumberSnapshot: invoice.gst_number_snapshot,
    });

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${invoice.invoice_number}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to generate PDF";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 500 });
  }
}

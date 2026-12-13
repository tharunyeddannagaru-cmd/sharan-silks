import { NextRequest, NextResponse } from "next/server";
import PDFDocument from "pdfkit";
import { requireAdminSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { handleAdminApiError } from "@/lib/admin/audit";

export async function GET(request: NextRequest) {
  try {
    await requireAdminSession("reports");
    const from = request.nextUrl.searchParams.get("from");
    const to = request.nextUrl.searchParams.get("to");

    const supabase = createServiceRoleClient();
    let query = supabase
      .from("orders")
      .select("order_number, placed_at, customer_name, payment_method, payment_status, order_status, discount_amount, tax_amount, total_amount")
      .order("placed_at", { ascending: false });

    if (from) query = query.gte("placed_at", from);
    if (to) query = query.lte("placed_at", `${to}T23:59:59`);

    const { data: orders } = await query;
    const rows = orders ?? [];

    const valid = rows.filter((r) => r.order_status !== "cancelled");
    const totalRev = valid.reduce((s, r) => s + Number(r.total_amount || 0), 0);
    const totalDisc = valid.reduce((s, r) => s + Number(r.discount_amount || 0), 0);
    const totalTax = valid.reduce((s, r) => s + Number(r.tax_amount || 0), 0);

    const pdfBuf = await new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({ size: "A4", margin: 40 });
      const chunks: Buffer[] = [];
      doc.on("data", (c: Buffer) => chunks.push(c));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      doc.rect(0, 0, doc.page.width, 82).fill("#350B0D");
      doc.fillColor("#E6C58B").font("Helvetica-Bold").fontSize(18).text("SHARAN SILKS – SALES REPORT", 40, 24);
      doc
        .fillColor("#F8F2E9")
        .font("Helvetica")
        .fontSize(9)
        .text(`Generated: ${new Date().toLocaleString("en-IN")}${from ? ` | From ${from}` : ""}${to ? ` To ${to}` : ""}`, 40, 50);

      let y = 104;
      doc.fillColor("#2B1916").font("Helvetica-Bold").fontSize(11).text(
        `Orders: ${rows.length}   |   Net Revenue: INR ${totalRev.toLocaleString("en-IN")}   |   Discounts: INR ${totalDisc.toLocaleString("en-IN")}   |   GST: INR ${totalTax.toLocaleString("en-IN")}`,
        40,
        y
      );

      y += 28;
      doc.rect(40, y, 515, 22).fill("#350B0D");
      doc
        .fillColor("#E6C58B")
        .font("Helvetica-Bold")
        .fontSize(8)
        .text("ORDER #", 48, y + 7)
        .text("DATE", 145, y + 7)
        .text("CUSTOMER", 220, y + 7)
        .text("PAYMENT", 345, y + 7)
        .text("STATUS", 420, y + 7)
        .text("TOTAL (INR)", 485, y + 7, { width: 65, align: "right" });

      y += 28;
      for (const r of rows.slice(0, 45)) {
        if (y > 760) {
          doc.addPage();
          y = 40;
        }
        doc
          .fillColor("#2B1916")
          .font("Helvetica")
          .fontSize(8)
          .text(r.order_number, 48, y)
          .text(new Date(r.placed_at).toLocaleDateString("en-IN"), 145, y)
          .text(r.customer_name.slice(0, 22), 220, y)
          .text(r.payment_method.toUpperCase(), 345, y)
          .text(r.order_status.toUpperCase(), 420, y)
          .text(Number(r.total_amount).toLocaleString("en-IN"), 485, y, { width: 65, align: "right" });
        y += 18;
      }

      doc.end();
    });

    return new NextResponse(new Uint8Array(pdfBuf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'inline; filename="sharan-silks-sales-report.pdf"',
      },
    });
  } catch (err) {
    return handleAdminApiError(err);
  }
}

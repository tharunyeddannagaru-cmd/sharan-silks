import PDFDocument from "pdfkit";
import type { Order, StoreSettings } from "@/lib/types/database";

export interface InvoicePdfInput {
  invoiceNumber: string;
  invoiceDate: string;
  invoiceStatus: string;
  order: Order;
  settings: Partial<StoreSettings>;
  gstNumberSnapshot?: string | null;
}

function formatCurrencyForPdf(amount: number): string {
  return `INR ${Number(amount).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export async function generateInvoicePdfBuffer(input: InvoicePdfInput): Promise<Buffer> {
  const { invoiceNumber, invoiceDate, invoiceStatus, order, settings, gstNumberSnapshot } = input;

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 45 });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const burgundy = "#350B0D";
    const gold = "#C69A50";
    const ivory = "#F8F2E9";
    const darkText = "#2B1916";
    const muted = "#6B5650";

    // Header Banner
    doc.rect(0, 0, doc.page.width, 108).fill(burgundy);
    doc.rect(0, 108, doc.page.width, 4).fill(gold);

    doc
      .fillColor("#E6C58B")
      .font("Helvetica-Bold")
      .fontSize(22)
      .text(settings.store_name || "SHARAN SILKS", 45, 28);

    doc
      .fillColor("#F8F2E9")
      .font("Helvetica")
      .fontSize(9.5)
      .text(settings.tagline || "PURE SILK SAREES", 45, 55, { characterSpacing: 2 });

    if (settings.business_legal_name) {
      doc.fontSize(8.5).fillColor("#E6C58B").text(settings.business_legal_name, 45, 73);
    }

    // Invoice title on right
    doc
      .fillColor("#FFFFFF")
      .font("Helvetica-Bold")
      .fontSize(16)
      .text("TAX INVOICE", 340, 28, { align: "right", width: 210 });

    doc
      .fillColor("#F8F2E9")
      .font("Helvetica")
      .fontSize(9)
      .text(`Invoice No: ${invoiceNumber}`, 340, 50, { align: "right", width: 210 })
      .text(`Date: ${new Date(invoiceDate).toLocaleDateString("en-IN")}`, 340, 64, {
        align: "right",
        width: 210,
      })
      .text(`Order Ref: ${order.order_number}`, 340, 78, { align: "right", width: 210 });

    // Business & GST + Customer Details Row
    let y = 132;
    const gstin = gstNumberSnapshot?.trim() || settings.gstin?.trim() || "";

    doc.fillColor(burgundy).font("Helvetica-Bold").fontSize(10).text("SOLD BY", 45, y);
    doc.fillColor(burgundy).font("Helvetica-Bold").fontSize(10).text("BILLED & SHIPPED TO", 310, y);

    y += 16;
    doc.fillColor(darkText).font("Helvetica-Bold").fontSize(9.5).text(
      settings.business_legal_name || settings.store_name || "SHARAN SILKS",
      45,
      y
    );

    const sellerLines: string[] = [];
    if (settings.business_address) sellerLines.push(settings.business_address);
    const cityState = [settings.business_city, settings.business_state, settings.business_postal_code]
      .filter(Boolean)
      .join(", ");
    if (cityState) sellerLines.push(cityState);
    if (settings.support_phone) sellerLines.push(`Phone: ${settings.support_phone}`);
    if (settings.support_email) sellerLines.push(`Email: ${settings.support_email}`);
    if (gstin) sellerLines.push(`GSTIN: ${gstin}`);

    doc
      .font("Helvetica")
      .fontSize(8.8)
      .fillColor(muted)
      .text(sellerLines.join("\n") || "Contact details configured in Store Settings", 45, y + 14, {
        width: 235,
        lineGap: 2,
      });

    // Customer block
    const ship = order.shipping_address || {};
    const customerLines = [
      order.customer_email,
      `Phone: ${order.customer_phone}`,
      ship.address_line1 || "",
      ship.address_line2 || "",
      [ship.city, ship.state, ship.postal_code].filter(Boolean).join(", "),
      ship.country || "India",
    ].filter(Boolean);

    doc.fillColor(darkText).font("Helvetica-Bold").fontSize(9.5).text(order.customer_name, 310, y);
    doc
      .font("Helvetica")
      .fontSize(8.8)
      .fillColor(muted)
      .text(customerLines.join("\n"), 310, y + 14, { width: 240, lineGap: 2 });

    // Payment Meta Strip
    y = 248;
    doc.rect(45, y, 505, 36).fill(ivory).strokeColor(gold).lineWidth(0.8).stroke();
    doc
      .fillColor(darkText)
      .font("Helvetica-Bold")
      .fontSize(8.8)
      .text(`Payment Method: ${order.payment_method.toUpperCase()}`, 58, y + 12)
      .text(`Payment Status: ${order.payment_status.replace(/_/g, " ").toUpperCase()}`, 230, y + 12)
      .text(`Invoice Status: ${invoiceStatus.toUpperCase()}`, 415, y + 12);

    // Line Items Table Header
    y = 304;
    doc.rect(45, y, 505, 24).fill(burgundy);
    doc
      .fillColor("#E6C58B")
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text("SAREE / DESCRIPTION", 54, y + 8, { width: 215 })
      .text("QTY", 275, y + 8, { width: 35, align: "right" })
      .text("UNIT PRICE", 320, y + 8, { width: 75, align: "right" })
      .text("TAX", 400, y + 8, { width: 55, align: "right" })
      .text("LINE TOTAL", 460, y + 8, { width: 82, align: "right" });

    y += 28;
    const items = order.order_items ?? [];
    for (const item of items) {
      if (y > 680) {
        doc.addPage();
        y = 45;
      }

      const itemTitle = item.variant_name
        ? `${item.product_name} (${item.variant_name})`
        : item.product_name;

      doc
        .fillColor(darkText)
        .font("Helvetica-Bold")
        .fontSize(9)
        .text(itemTitle, 54, y, { width: 215 });

      doc
        .fillColor(muted)
        .font("Helvetica")
        .fontSize(7.8)
        .text(`SKU: ${item.product_sku}  |  GST ${item.tax_rate}%`, 54, y + 13, { width: 215 });

      doc
        .fillColor(darkText)
        .font("Helvetica")
        .fontSize(9)
        .text(String(item.quantity), 275, y + 3, { width: 35, align: "right" })
        .text(formatCurrencyForPdf(item.unit_price), 320, y + 3, { width: 75, align: "right" })
        .text(formatCurrencyForPdf(item.tax_amount), 400, y + 3, { width: 55, align: "right" })
        .font("Helvetica-Bold")
        .text(formatCurrencyForPdf(item.line_total), 460, y + 3, { width: 82, align: "right" });

      y += 32;
      doc.moveTo(45, y).lineTo(550, y).strokeColor("#E6D9C7").lineWidth(0.5).stroke();
      y += 8;
    }

    // Totals Box
    y += 10;
    const totalsX = 330;
    const drawSummaryLine = (label: string, value: string, bold = false) => {
      doc
        .fillColor(bold ? burgundy : muted)
        .font(bold ? "Helvetica-Bold" : "Helvetica")
        .fontSize(bold ? 10.5 : 9)
        .text(label, totalsX, y, { width: 115 })
        .fillColor(bold ? burgundy : darkText)
        .text(value, totalsX + 115, y, { width: 105, align: "right" });
      y += bold ? 20 : 16;
    };

    drawSummaryLine("Subtotal", formatCurrencyForPdf(order.subtotal));
    if (Number(order.discount_amount) > 0) {
      drawSummaryLine(
        `Discount${order.coupon_code ? ` (${order.coupon_code})` : ""}`,
        `- ${formatCurrencyForPdf(order.discount_amount)}`
      );
    }
    drawSummaryLine("Applicable Tax", formatCurrencyForPdf(order.tax_amount));
    drawSummaryLine(
      "Shipping Charges",
      Number(order.shipping_amount) === 0 ? "FREE" : formatCurrencyForPdf(order.shipping_amount)
    );

    doc.moveTo(totalsX, y - 4).lineTo(550, y - 4).strokeColor(gold).lineWidth(1).stroke();
    y += 4;
    drawSummaryLine("Grand Total", formatCurrencyForPdf(order.total_amount), true);

    // Footer Note
    const footerY = Math.max(y + 30, 745);
    doc
      .moveTo(45, footerY)
      .lineTo(550, footerY)
      .strokeColor(gold)
      .lineWidth(0.75)
      .stroke();
    doc
      .fillColor(muted)
      .font("Helvetica")
      .fontSize(8)
      .text(
        `Thank you for choosing ${settings.store_name || "SHARAN SILKS"}. Handwoven heritage pure silk crafted with devotion. This is a computer-generated invoice.`,
        45,
        footerY + 10,
        { align: "center", width: 505 }
      );

    doc.end();
  });
}

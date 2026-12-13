import { describe, expect, it } from "vitest";
import { generateInvoicePdfBuffer } from "@/lib/invoices/pdf";
import type { Order } from "@/lib/types/database";

const mockOrder: Order = {
  id: "ord-1",
  order_number: "SS-202612-01001",
  user_id: "u1",
  customer_name: "Ananya Rao",
  customer_email: "ananya@example.com",
  customer_phone: "+91 9876543210",
  shipping_address: {
    address_line1: "14 Heritage Lane",
    city: "Bengaluru",
    state: "Karnataka",
    postal_code: "560001",
    country: "India",
  },
  billing_address: {
    address_line1: "14 Heritage Lane",
    city: "Bengaluru",
    state: "Karnataka",
    postal_code: "560001",
    country: "India",
  },
  delivery_option: "standard",
  payment_method: "razorpay",
  payment_status: "paid",
  order_status: "confirmed",
  coupon_code: null,
  subtotal: 25000,
  discount_amount: 0,
  shipping_amount: 0,
  tax_amount: 1250,
  total_amount: 26250,
  notes: null,
  placed_at: "2026-12-11T10:00:00Z",
  order_items: [
    {
      id: "oi1",
      order_id: "ord-1",
      product_id: "p1",
      variant_id: null,
      product_name: "Kanchipuram Pure Mulberry Silk",
      product_sku: "SS-KAN-001",
      variant_name: "Maroon Zari",
      image_url: null,
      unit_price: 25000,
      quantity: 1,
      tax_rate: 5,
      tax_amount: 1250,
      line_total: 26250,
    },
  ],
};

describe("PDF Invoice Generator", () => {
  it("produces a valid PDF buffer", async () => {
    const buf = await generateInvoicePdfBuffer({
      invoiceNumber: "INV-SS-2026-01001",
      invoiceDate: "2026-12-11T10:00:00Z",
      invoiceStatus: "paid",
      order: mockOrder,
      settings: {
        store_name: "SHARAN SILKS",
        tagline: "PURE SILK SAREES",
        gstin: null,
      },
    });

    expect(buf.byteLength).toBeGreaterThan(1000);
    expect(buf.subarray(0, 5).toString("utf8")).toBe("%PDF-");
  });
});

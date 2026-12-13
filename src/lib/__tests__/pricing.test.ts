import { describe, expect, it } from "vitest";
import { calculateOrderTotals, evaluateCouponDiscount } from "@/lib/pricing/calculator";
import type { Coupon } from "@/lib/types/database";

const baseSettings = {
  free_shipping_threshold: 5000,
  standard_shipping_fee: 150,
  express_shipping_fee: 350,
  default_tax_rate: 5,
};

const activeCoupon: Coupon = {
  id: "c1",
  code: "BRIDAL10",
  description: "10% off up to 2500",
  discount_type: "percentage",
  discount_value: 10,
  min_order_amount: 10000,
  max_discount_amount: 2500,
  usage_limit: 50,
  used_count: 5,
  per_user_limit: 1,
  starts_at: "2025-01-01T00:00:00Z",
  expires_at: "2030-12-31T00:00:00Z",
  is_active: true,
};

describe("Order Pricing & Coupon Engine", () => {
  it("applies percentage coupon with max discount cap and free shipping", () => {
    const result = calculateOrderTotals({
      items: [{ productId: "p1", unitPrice: 30000, quantity: 1, gstRate: 5 }],
      deliveryOption: "standard",
      settings: baseSettings,
      coupon: activeCoupon,
      now: new Date("2026-06-01T00:00:00Z"),
    });

    expect(result.subtotal).toBe(30000);
    expect(result.discountAmount).toBe(2500);
    expect(result.shippingAmount).toBe(0);
    expect(result.taxAmount).toBe(1375); // 5% on 27500
    expect(result.totalAmount).toBe(28875);
    expect(result.couponError).toBeUndefined();
  });

  it("charges standard shipping below threshold and express shipping when selected", () => {
    const std = calculateOrderTotals({
      items: [{ productId: "p1", unitPrice: 4000, quantity: 1, gstRate: 5 }],
      deliveryOption: "standard",
      settings: baseSettings,
    });
    expect(std.shippingAmount).toBe(150);

    const exp = calculateOrderTotals({
      items: [{ productId: "p1", unitPrice: 20000, quantity: 1, gstRate: 5 }],
      deliveryOption: "express",
      settings: baseSettings,
    });
    expect(exp.shippingAmount).toBe(350);
  });

  it("rejects expired or below-minimum coupons", () => {
    const belowMin = evaluateCouponDiscount(5000, activeCoupon, new Date("2026-06-01T00:00:00Z"));
    expect(belowMin.discountAmount).toBe(0);
    expect(belowMin.error).toContain("Minimum order");

    const expired = evaluateCouponDiscount(
      20000,
      { ...activeCoupon, expires_at: "2024-01-01T00:00:00Z" },
      new Date("2026-06-01T00:00:00Z")
    );
    expect(expired.discountAmount).toBe(0);
    expect(expired.error).toContain("expired");
  });
});

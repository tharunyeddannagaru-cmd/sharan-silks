import type { Coupon, PublicStoreSettings } from "@/lib/types/database";

export interface PricedLineInput {
  productId: string;
  variantId?: string | null;
  unitPrice: number;
  quantity: number;
  gstRate: number;
}

export interface OrderPricingBreakdown {
  subtotal: number;
  discountAmount: number;
  shippingAmount: number;
  taxAmount: number;
  totalAmount: number;
  couponError?: string;
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function evaluateCouponDiscount(
  subtotal: number,
  coupon: Coupon | null,
  now: Date = new Date()
): { discountAmount: number; error?: string } {
  if (!coupon) {
    return { discountAmount: 0 };
  }
  if (!coupon.is_active) {
    return { discountAmount: 0, error: "This coupon is no longer active." };
  }
  if (coupon.starts_at && new Date(coupon.starts_at) > now) {
    return { discountAmount: 0, error: "This coupon is not active yet." };
  }
  if (coupon.expires_at && new Date(coupon.expires_at) < now) {
    return { discountAmount: 0, error: "This coupon has expired." };
  }
  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
    return { discountAmount: 0, error: "This coupon has reached its maximum usage limit." };
  }
  if (subtotal < Number(coupon.min_order_amount)) {
    return {
      discountAmount: 0,
      error: `Minimum order of ₹${Number(coupon.min_order_amount).toLocaleString("en-IN")} required for ${coupon.code}.`,
    };
  }

  let discount = 0;
  if (coupon.discount_type === "percentage") {
    discount = (subtotal * Number(coupon.discount_value)) / 100;
    if (coupon.max_discount_amount !== null) {
      discount = Math.min(discount, Number(coupon.max_discount_amount));
    }
  } else {
    discount = Number(coupon.discount_value);
  }

  discount = Math.min(roundCurrency(discount), subtotal);
  return { discountAmount: discount };
}

export function calculateOrderTotals(params: {
  items: PricedLineInput[];
  deliveryOption: "standard" | "express" | "boutique_pickup";
  settings: Pick<
    PublicStoreSettings,
    "free_shipping_threshold" | "standard_shipping_fee" | "express_shipping_fee" | "default_tax_rate"
  >;
  coupon?: Coupon | null;
  now?: Date;
}): OrderPricingBreakdown {
  const { items, deliveryOption, settings, coupon = null, now } = params;

  const subtotal = roundCurrency(
    items.reduce((acc, item) => acc + Number(item.unitPrice) * Number(item.quantity), 0)
  );

  const { discountAmount, error: couponError } = evaluateCouponDiscount(subtotal, coupon, now);
  const discountedSubtotal = Math.max(0, roundCurrency(subtotal - discountAmount));

  let shippingAmount = 0;
  if (deliveryOption === "boutique_pickup") {
    shippingAmount = 0;
  } else if (deliveryOption === "express") {
    shippingAmount = Number(settings.express_shipping_fee ?? 350);
  } else {
    shippingAmount =
      discountedSubtotal >= Number(settings.free_shipping_threshold ?? 5000) || discountedSubtotal === 0
        ? 0
        : Number(settings.standard_shipping_fee ?? 150);
  }

  // Proportional tax calculation on discounted item lines
  const discountRatio = subtotal > 0 ? discountedSubtotal / subtotal : 1;
  const taxAmount = roundCurrency(
    items.reduce((acc, item) => {
      const rate = Number(item.gstRate ?? settings.default_tax_rate ?? 5);
      const lineNet = Number(item.unitPrice) * Number(item.quantity) * discountRatio;
      return acc + (lineNet * rate) / 100;
    }, 0)
  );

  const totalAmount = roundCurrency(discountedSubtotal + shippingAmount + taxAmount);

  return {
    subtotal,
    discountAmount,
    shippingAmount: roundCurrency(shippingAmount),
    taxAmount,
    totalAmount,
    ...(couponError ? { couponError } : {}),
  };
}

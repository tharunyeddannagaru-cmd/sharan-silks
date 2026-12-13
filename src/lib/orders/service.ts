import { createServiceRoleClient } from "@/lib/supabase/server";
import { calculateOrderTotals, roundCurrency } from "@/lib/pricing/calculator";
import { dispatchWhatsAppTemplate, notifySellerNewOrder } from "@/lib/whatsapp/client";
import type { Coupon, Product, ProductVariant, PublicStoreSettings } from "@/lib/types/database";

export interface CheckoutItemRequest {
  productId: string;
  variantId?: string | null;
  quantity: number;
}

export interface CreateOrderInput {
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: Record<string, string>;
  billingAddress: Record<string, string>;
  deliveryOption: "standard" | "express" | "boutique_pickup";
  paymentMethod: "razorpay" | "cod";
  couponCode?: string | null;
  notes?: string | null;
  items: CheckoutItemRequest[];
}

export async function createOrderAndInvoice(input: CreateOrderInput) {
  const supabase = createServiceRoleClient();

  if (!input.items.length) {
    throw new Error("Your bag is empty.");
  }

  // Load store settings
  const { data: settingsRow } = await supabase
    .from("store_settings")
    .select("*")
    .eq("singleton_key", "default")
    .single();

  const settings = settingsRow as PublicStoreSettings & {
    cod_enabled: boolean;
    cod_max_order_amount: number | null;
    business_legal_name: string | null;
    business_address: string | null;
    business_city: string | null;
    business_state: string | null;
    business_postal_code: string | null;
    gstin: string | null;
    support_phone: string | null;
    support_email: string | null;
  };

  if (input.paymentMethod === "cod" && !settings.cod_enabled) {
    throw new Error("Cash on Delivery is currently disabled.");
  }

  // Fetch products & inventory
  const productIds = [...new Set(input.items.map((i) => i.productId))];
  const { data: productRows, error: prodErr } = await supabase
    .from("products")
    .select(
      `
      *,
      product_images (image_url, is_primary, display_order),
      product_variants (*),
      inventory (*)
    `
    )
    .in("id", productIds)
    .eq("is_published", true);

  if (prodErr || !productRows || productRows.length === 0) {
    throw new Error("One or more selected sarees are unavailable.");
  }

  const productMap = new Map<string, Product>();
  for (const p of productRows as Product[]) {
    productMap.set(p.id, p);
  }

  const resolvedItems: Array<{
    product: Product;
    variant: ProductVariant | null;
    quantity: number;
    unitPrice: number;
    gstRate: number;
    imageUrl: string | null;
  }> = [];

  for (const reqItem of input.items) {
    const product = productMap.get(reqItem.productId);
    if (!product) {
      throw new Error("A requested saree is no longer available.");
    }

    const inv = Array.isArray(product.inventory) ? product.inventory[0] : product.inventory;
    const available = Math.max(0, Number(inv?.stock_quantity ?? 0) - Number(inv?.reserved_quantity ?? 0));
    if (available < reqItem.quantity) {
      throw new Error(`Insufficient stock for "${product.name}". Available: ${available}.`);
    }

    let variant: ProductVariant | null = null;
    if (reqItem.variantId) {
      variant = (product.product_variants ?? []).find((v) => v.id === reqItem.variantId && v.is_active) ?? null;
      if (!variant) {
        throw new Error(`Selected variant for "${product.name}" is unavailable.`);
      }
      if (variant.stock_quantity < reqItem.quantity) {
        throw new Error(`Insufficient stock for variant "${variant.variant_name}".`);
      }
    }

    const basePrice =
      variant?.price_override !== null && variant?.price_override !== undefined
        ? Number(variant.price_override)
        : Number(product.discounted_price ?? product.original_price);

    const primaryImg =
      product.product_images?.find((i) => i.is_primary)?.image_url ??
      product.product_images?.[0]?.image_url ??
      null;

    resolvedItems.push({
      product,
      variant,
      quantity: reqItem.quantity,
      unitPrice: basePrice,
      gstRate: Number(product.gst_rate ?? settings.default_tax_rate ?? 5),
      imageUrl: primaryImg,
    });
  }

  // Validate coupon if provided
  let coupon: Coupon | null = null;
  if (input.couponCode?.trim()) {
    const code = input.couponCode.trim().toUpperCase();
    const { data: couponRow } = await supabase
      .from("coupons")
      .select("*")
      .eq("code", code)
      .maybeSingle();

    if (!couponRow) {
      throw new Error(`Coupon code "${code}" is invalid.`);
    }
    coupon = couponRow as Coupon;

    // Check per-user usage limit
    const { count: userUsedCount } = await supabase
      .from("coupon_usage")
      .select("id", { count: "exact", head: true })
      .eq("coupon_id", coupon.id)
      .eq("user_id", input.userId);

    if ((userUsedCount ?? 0) >= coupon.per_user_limit) {
      throw new Error(`You have already used coupon "${code}" the maximum allowed times.`);
    }
  }

  const pricing = calculateOrderTotals({
    items: resolvedItems.map((r) => ({
      productId: r.product.id,
      variantId: r.variant?.id ?? null,
      unitPrice: r.unitPrice,
      quantity: r.quantity,
      gstRate: r.gstRate,
    })),
    deliveryOption: input.deliveryOption,
    settings,
    coupon,
  });

  if (pricing.couponError) {
    throw new Error(pricing.couponError);
  }

  if (
    input.paymentMethod === "cod" &&
    settings.cod_max_order_amount !== null &&
    pricing.totalAmount > Number(settings.cod_max_order_amount)
  ) {
    throw new Error(
      `Cash on Delivery is available up to ₹${Number(settings.cod_max_order_amount).toLocaleString("en-IN")}. Please use online payment.`
    );
  }

  // Generate sequential order and invoice numbers
  const { data: orderNumberData, error: ordNumErr } = await supabase.rpc("generate_order_number");
  const { data: invoiceNumberData, error: invNumErr } = await supabase.rpc("generate_invoice_number");
  if (ordNumErr || invNumErr || !orderNumberData || !invoiceNumberData) {
    throw new Error("Failed to generate order/invoice sequence numbers.");
  }

  const orderNumber = String(orderNumberData);
  const invoiceNumber = String(invoiceNumberData);
  const isCod = input.paymentMethod === "cod";

  // Insert order
  const { data: orderRow, error: orderInsertErr } = await supabase
    .from("orders")
    .insert({
      order_number: orderNumber,
      user_id: input.userId,
      customer_name: input.customerName,
      customer_email: input.customerEmail,
      customer_phone: input.customerPhone,
      shipping_address: input.shippingAddress,
      billing_address: input.billingAddress,
      delivery_option: input.deliveryOption,
      payment_method: input.paymentMethod,
      payment_status: isCod ? "cod_pending" : "pending",
      order_status: isCod ? "confirmed" : "pending",
      confirmed_at: isCod ? new Date().toISOString() : null,
      coupon_id: coupon?.id ?? null,
      coupon_code: coupon?.code ?? null,
      subtotal: pricing.subtotal,
      discount_amount: pricing.discountAmount,
      shipping_amount: pricing.shippingAmount,
      tax_amount: pricing.taxAmount,
      total_amount: pricing.totalAmount,
      notes: input.notes ?? null,
    })
    .select("*")
    .single();

  if (orderInsertErr || !orderRow) {
    throw new Error(orderInsertErr?.message || "Failed to create order.");
  }

  // Insert order_items
  const discountRatio = pricing.subtotal > 0 ? (pricing.subtotal - pricing.discountAmount) / pricing.subtotal : 1;
  const orderItemsPayload = resolvedItems.map((item) => {
    const lineNet = roundCurrency(item.unitPrice * item.quantity * discountRatio);
    const lineTax = roundCurrency((lineNet * item.gstRate) / 100);
    return {
      order_id: orderRow.id,
      product_id: item.product.id,
      variant_id: item.variant?.id ?? null,
      product_name: item.product.name,
      product_sku: item.variant?.sku ?? item.product.sku,
      variant_name: item.variant?.variant_name ?? null,
      image_url: item.imageUrl,
      unit_price: item.unitPrice,
      quantity: item.quantity,
      tax_rate: item.gstRate,
      tax_amount: lineTax,
      line_total: roundCurrency(lineNet + lineTax),
    };
  });

  await supabase.from("order_items").insert(orderItemsPayload);

  // Create shipment record
  await supabase.from("shipments").insert({
    order_id: orderRow.id,
    shipment_status: "pending",
  });

  // Create invoice record
  await supabase.from("invoices").insert({
    order_id: orderRow.id,
    user_id: input.userId,
    invoice_number: invoiceNumber,
    subtotal: pricing.subtotal,
    discount_amount: pricing.discountAmount,
    tax_amount: pricing.taxAmount,
    shipping_amount: pricing.shippingAmount,
    grand_total: pricing.totalAmount,
    gst_number_snapshot: settings.gstin || null,
    business_snapshot: {
      store_name: settings.store_name,
      business_legal_name: settings.business_legal_name,
      business_address: settings.business_address,
      business_city: settings.business_city,
      business_state: settings.business_state,
      business_postal_code: settings.business_postal_code,
      support_phone: settings.support_phone,
      support_email: settings.support_email,
    },
    status: "issued",
  });

  // Deduct stock immediately for COD orders; Razorpay orders deduct on verified payment capture
  if (isCod) {
    await finalizeOrderStockAndCoupon({
      orderId: orderRow.id,
      userId: input.userId,
      couponId: coupon?.id ?? null,
      discountAmount: pricing.discountAmount,
    });

    await supabase.from("payments").insert({
      order_id: orderRow.id,
      user_id: input.userId,
      provider: "cod",
      method_detail: "Cash on Delivery",
      amount: pricing.totalAmount,
      currency: "INR",
      status: "cod_pending",
    });

    // Clear customer cart
    const { data: cartRow } = await supabase
      .from("carts")
      .select("id")
      .eq("user_id", input.userId)
      .maybeSingle();
    if (cartRow) {
      await supabase.from("cart_items").delete().eq("cart_id", cartRow.id);
      await supabase.from("carts").update({ applied_coupon_code: null }).eq("id", cartRow.id);
    }

    // Dispatch COD confirmation & seller alert asynchronously (failures logged in notifications)
    const itemsSummary = resolvedItems.map((i) => `${i.product.name} x${i.quantity}`).join(", ");
    const cityState = `${input.shippingAddress.city ?? ""}, ${input.shippingAddress.state ?? ""}`.trim();

    await Promise.allSettled([
      dispatchWhatsAppTemplate({
        orderId: orderRow.id,
        userId: input.userId,
        recipientType: "customer",
        recipientPhone: input.customerPhone,
        eventType: "order_confirmed",
        bodyParameters: [
          input.customerName,
          orderNumber,
          `₹${pricing.totalAmount.toLocaleString("en-IN")}`,
          "Cash on Delivery",
        ],
      }),
      notifySellerNewOrder({
        orderId: orderRow.id,
        orderNumber,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        itemsSummary,
        totalAmount: pricing.totalAmount,
        paymentStatus: "COD PENDING",
        cityState,
      }),
    ]);
  }

  return {
    order: orderRow,
    invoiceNumber,
    pricing,
    resolvedItems,
  };
}

export async function finalizeOrderStockAndCoupon(params: {
  orderId: string;
  userId: string | null;
  couponId: string | null;
  discountAmount: number;
}) {
  const supabase = createServiceRoleClient();

  const { data: items } = await supabase
    .from("order_items")
    .select("product_id, variant_id, quantity")
    .eq("order_id", params.orderId);

  for (const item of items ?? []) {
    if (item.product_id) {
      await supabase.rpc("adjust_inventory_stock", {
        p_product_id: item.product_id,
        p_delta: -Number(item.quantity),
        p_movement_type: "sale",
        p_reference_type: "order",
        p_reference_id: params.orderId,
        p_notes: "Order confirmed stock deduction",
        p_actor_id: params.userId,
      });
    }
    if (item.variant_id) {
      const { data: vRow } = await supabase
        .from("product_variants")
        .select("stock_quantity")
        .eq("id", item.variant_id)
        .maybeSingle();
      if (vRow) {
        await supabase
          .from("product_variants")
          .update({ stock_quantity: Math.max(0, Number(vRow.stock_quantity) - Number(item.quantity)) })
          .eq("id", item.variant_id);
      }
    }
  }

  if (params.couponId) {
    const { data: couponRow } = await supabase
      .from("coupons")
      .select("used_count")
      .eq("id", params.couponId)
      .maybeSingle();

    if (couponRow) {
      await supabase
        .from("coupons")
        .update({ used_count: Number(couponRow.used_count) + 1 })
        .eq("id", params.couponId);
    }

    await supabase.from("coupon_usage").insert({
      coupon_id: params.couponId,
      user_id: params.userId,
      order_id: params.orderId,
      discount_applied: params.discountAmount,
    });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireCustomerSession } from "@/lib/auth/session";
import { createOrderAndInvoice } from "@/lib/orders/service";
import { getRazorpayClient, isRazorpayConfigured } from "@/lib/razorpay/client";
import { createServiceRoleClient } from "@/lib/supabase/server";

const addressSchema = z.object({
  recipient_name: z.string().min(2),
  phone: z.string().min(8),
  address_line1: z.string().min(3),
  address_line2: z.string().optional().default(""),
  city: z.string().min(2),
  state: z.string().min(2),
  postal_code: z.string().min(4),
  country: z.string().default("India"),
});

const checkoutSchema = z.object({
  customerName: z.string().min(2),
  customerEmail: z.string().email(),
  customerPhone: z.string().min(8),
  shippingAddress: addressSchema,
  billingAddress: addressSchema,
  deliveryOption: z.enum(["standard", "express", "boutique_pickup"]).default("standard"),
  paymentMethod: z.enum(["razorpay"]),
  couponCode: z.string().nullable().optional(),
  notes: z.string().max(500).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        variantId: z.string().uuid().nullable().optional(),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1),
});

export async function POST(request: NextRequest) {
  try {
    const session = await requireCustomerSession();
    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please complete all required shipping and payment fields." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    if (!isRazorpayConfigured()) {
      return NextResponse.json(
        { error: "Razorpay payment gateway is not configured yet." },
        { status: 503 }
      );
    }

    const { order, invoiceNumber, pricing } = await createOrderAndInvoice({
      userId: session.userId,
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      customerPhone: input.customerPhone,
      shippingAddress: input.shippingAddress,
      billingAddress: input.billingAddress,
      deliveryOption: input.deliveryOption,
      paymentMethod: input.paymentMethod,
      couponCode: input.couponCode,
      notes: input.notes,
      items: input.items,
    });

    // Create Razorpay order on server (amount in paise)
    const razorpay = getRazorpayClient();
    const rzpOrder = await razorpay.orders.create({
      amount: Math.round(pricing.totalAmount * 100),
      currency: "INR",
      receipt: order.order_number,
      notes: {
        order_id: order.id,
        order_number: order.order_number,
      },
    });

    const supabase = createServiceRoleClient();
    await supabase.from("payments").insert({
      order_id: order.id,
      user_id: session.userId,
      provider: "razorpay",
      razorpay_order_id: rzpOrder.id,
      amount: pricing.totalAmount,
      currency: "INR",
      status: "created",
      raw_payload: rzpOrder as unknown as Record<string, unknown>,
    });

    return NextResponse.json({
      orderId: order.id,
      orderNumber: order.order_number,
      invoiceNumber,
      paymentMethod: "razorpay",
      razorpayOrderId: rzpOrder.id,
      razorpayKeyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      amountPaise: rzpOrder.amount,
      currency: "INR",
      totalAmount: pricing.totalAmount,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Checkout failed";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 400 });
  }
}

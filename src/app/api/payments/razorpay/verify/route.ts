import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireCustomerSession } from "@/lib/auth/session";
import { verifyRazorpayPaymentSignature, getRazorpayClient } from "@/lib/razorpay/client";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { finalizeOrderStockAndCoupon } from "@/lib/orders/service";
import { dispatchWhatsAppTemplate, notifySellerNewOrder } from "@/lib/whatsapp/client";

const verifySchema = z.object({
  orderId: z.string().uuid(),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const session = await requireCustomerSession();
    const body = await request.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid Razorpay verification payload." }, { status: 400 });
    }

    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = parsed.data;

    // 1. Server-side HMAC-SHA256 verification
    const isValid = verifyRazorpayPaymentSignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    const supabase = createServiceRoleClient();
    const { data: order } = await supabase
      .from("orders")
      .select("*, order_items(product_name, quantity)")
      .eq("id", orderId)
      .eq("user_id", session.userId)
      .maybeSingle();

    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    if (!isValid) {
      await supabase
        .from("payments")
        .update({ status: "failed", failure_reason: "Invalid Razorpay signature" })
        .eq("order_id", orderId)
        .eq("razorpay_order_id", razorpayOrderId);

      await supabase
        .from("orders")
        .update({ payment_status: "failed" })
        .eq("id", orderId);

      return NextResponse.json({ error: "Payment signature verification failed." }, { status: 400 });
    }

    // Idempotency guard if webhook already marked paid
    if (order.payment_status === "paid") {
      return NextResponse.json({ ok: true, orderNumber: order.order_number, alreadyVerified: true });
    }

    // Fetch payment method details directly from Razorpay API
    let methodDetail = "online";
    try {
      const rzp = getRazorpayClient();
      const paymentInfo = await rzp.payments.fetch(razorpayPaymentId);
      methodDetail = paymentInfo.method || "online";
    } catch {
      // Non-fatal if Razorpay fetch fails after valid HMAC signature
    }

    // Mark payment captured
    await supabase
      .from("payments")
      .update({
        razorpay_payment_id: razorpayPaymentId,
        razorpay_signature: razorpaySignature,
        method_detail: methodDetail,
        status: "captured",
        paid_at: new Date().toISOString(),
      })
      .eq("order_id", orderId)
      .eq("razorpay_order_id", razorpayOrderId);

    // Mark order & invoice paid
    await supabase
      .from("orders")
      .update({
        payment_status: "paid",
        order_status: "confirmed",
        confirmed_at: new Date().toISOString(),
      })
      .eq("id", orderId);

    await supabase.from("invoices").update({ status: "paid" }).eq("order_id", orderId);

    // Deduct stock & record coupon usage
    await finalizeOrderStockAndCoupon({
      orderId,
      userId: session.userId,
      couponId: order.coupon_id,
      discountAmount: Number(order.discount_amount ?? 0),
    });

    // Clear customer cart
    const { data: cartRow } = await supabase
      .from("carts")
      .select("id")
      .eq("user_id", session.userId)
      .maybeSingle();
    if (cartRow) {
      await supabase.from("cart_items").delete().eq("cart_id", cartRow.id);
      await supabase.from("carts").update({ applied_coupon_code: null }).eq("id", cartRow.id);
    }

    // WhatsApp notifications (Customer order + payment confirmation, Seller alert)
    const itemsList = ((order.order_items as Array<{ product_name: string; quantity: number }>) ?? [])
      .map((i) => `${i.product_name} x${i.quantity}`)
      .join(", ");
    const ship = (order.shipping_address ?? {}) as Record<string, string>;
    const cityState = [ship.city, ship.state].filter(Boolean).join(", ");

    await Promise.allSettled([
      dispatchWhatsAppTemplate({
        orderId,
        userId: session.userId,
        recipientType: "customer",
        recipientPhone: order.customer_phone,
        eventType: "payment_confirmed",
        bodyParameters: [
          order.customer_name,
          order.order_number,
          `₹${Number(order.total_amount).toLocaleString("en-IN")}`,
          razorpayPaymentId,
        ],
      }),
      notifySellerNewOrder({
        orderId,
        orderNumber: order.order_number,
        customerName: order.customer_name,
        customerPhone: order.customer_phone,
        itemsSummary: itemsList,
        totalAmount: Number(order.total_amount),
        paymentStatus: "PAID",
        cityState,
      }),
    ]);

    return NextResponse.json({
      ok: true,
      orderId,
      orderNumber: order.order_number,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Payment verification failed";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 500 });
  }
}

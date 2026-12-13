import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { getRazorpayClient } from "@/lib/razorpay/client";
import { handleAdminApiError, logAdminAction } from "@/lib/admin/audit";
import { dispatchWhatsAppTemplate } from "@/lib/whatsapp/client";

const refundSchema = z.object({
  paymentId: z.string().uuid(),
  amount: z.number().positive(),
  reason: z.string().min(3).max(300),
});

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminSession();
    const body = await request.json();
    const parsed = refundSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid refund request." }, { status: 400 });
    }

    const { paymentId, amount, reason } = parsed.data;
    const supabase = createServiceRoleClient();

    const { data: payment, error: pErr } = await supabase
      .from("payments")
      .select("*, orders(*)")
      .eq("id", paymentId)
      .single();

    if (pErr || !payment) throw new Error("Payment record not found.");
    if (payment.provider !== "razorpay" || !payment.razorpay_payment_id) {
      throw new Error("Only captured Razorpay payments can be refunded via Razorpay.");
    }
    if (amount > Number(payment.amount)) {
      throw new Error("Refund amount exceeds original payment amount.");
    }

    const rzp = getRazorpayClient();
    const rzpRefund = await rzp.payments.refund(payment.razorpay_payment_id, {
      amount: Math.round(amount * 100),
      notes: { reason, order_id: payment.order_id },
    });

    const isFullRefund = amount >= Number(payment.amount);

    await supabase.from("refunds").insert({
      order_id: payment.order_id,
      payment_id: payment.id,
      razorpay_refund_id: rzpRefund.id,
      amount,
      reason,
      status: rzpRefund.status === "processed" ? "processed" : "pending",
      processed_by: admin.userId,
      processed_at: rzpRefund.status === "processed" ? new Date().toISOString() : null,
      raw_payload: rzpRefund as unknown as Record<string, unknown>,
    });

    await supabase
      .from("payments")
      .update({ status: isFullRefund ? "refunded" : "partially_refunded" })
      .eq("id", payment.id);

    await supabase
      .from("orders")
      .update({
        payment_status: isFullRefund ? "refunded" : "partially_refunded",
        ...(isFullRefund ? { order_status: "returned" } : {}),
      })
      .eq("id", payment.order_id);

    if (isFullRefund) {
      await supabase.from("invoices").update({ status: "refunded" }).eq("order_id", payment.order_id);
    }

    const order = payment.orders as unknown as {
      user_id: string | null;
      customer_name: string;
      customer_phone: string;
      order_number: string;
    };

    if (order) {
      await dispatchWhatsAppTemplate({
        orderId: payment.order_id,
        userId: order.user_id,
        recipientType: "customer",
        recipientPhone: order.customer_phone,
        eventType: "refund_updated",
        bodyParameters: [
          order.customer_name,
          order.order_number,
          `₹${amount.toLocaleString("en-IN")}`,
          rzpRefund.status || "initiated",
        ],
      });
    }

    await logAdminAction({
      adminUserId: admin.userId,
      action: "process_refund",
      entityType: "payment",
      entityId: payment.id,
      details: { amount, reason, razorpay_refund_id: rzpRefund.id },
    });

    return NextResponse.json({ ok: true, refund: rzpRefund });
  } catch (err) {
    return handleAdminApiError(err);
  }
}

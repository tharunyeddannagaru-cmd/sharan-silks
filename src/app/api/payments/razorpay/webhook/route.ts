import { NextRequest, NextResponse } from "next/server";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay/client";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { finalizeOrderStockAndCoupon } from "@/lib/orders/service";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature");

    if (!signature) {
      return NextResponse.json({ error: "Missing Razorpay webhook signature" }, { status: 400 });
    }

    const valid = verifyRazorpayWebhookSignature({ rawBody, signature });
    if (!valid) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }

    const event = JSON.parse(rawBody) as {
      event: string;
      payload?: {
        payment?: {
          entity?: {
            id: string;
            order_id: string;
            method?: string;
            error_description?: string;
          };
        };
        refund?: {
          entity?: {
            id: string;
            payment_id: string;
            amount: number;
            status: string;
          };
        };
      };
    };

    const supabase = createServiceRoleClient();

    if (event.event === "payment.captured") {
      const entity = event.payload?.payment?.entity;
      if (entity?.order_id) {
        const { data: paymentRow } = await supabase
          .from("payments")
          .select("id, order_id")
          .eq("razorpay_order_id", entity.order_id)
          .maybeSingle();

        if (paymentRow) {
          const { data: order } = await supabase
            .from("orders")
            .select("id, user_id, coupon_id, discount_amount, payment_status")
            .eq("id", paymentRow.order_id)
            .maybeSingle();

          if (order && order.payment_status !== "paid") {
            await supabase
              .from("payments")
              .update({
                razorpay_payment_id: entity.id,
                method_detail: entity.method ?? "online",
                status: "captured",
                paid_at: new Date().toISOString(),
                raw_payload: event as unknown as Record<string, unknown>,
              })
              .eq("id", paymentRow.id);

            await supabase
              .from("orders")
              .update({
                payment_status: "paid",
                order_status: "confirmed",
                confirmed_at: new Date().toISOString(),
              })
              .eq("id", order.id);

            await supabase.from("invoices").update({ status: "paid" }).eq("order_id", order.id);

            await finalizeOrderStockAndCoupon({
              orderId: order.id,
              userId: order.user_id,
              couponId: order.coupon_id,
              discountAmount: Number(order.discount_amount ?? 0),
            });
          }
        }
      }
    } else if (event.event === "payment.failed") {
      const entity = event.payload?.payment?.entity;
      if (entity?.order_id) {
        const { data: paymentRow } = await supabase
          .from("payments")
          .select("id, order_id")
          .eq("razorpay_order_id", entity.order_id)
          .maybeSingle();

        if (paymentRow) {
          await supabase
            .from("payments")
            .update({
              razorpay_payment_id: entity.id,
              status: "failed",
              failure_reason: entity.error_description ?? "Payment failed",
            })
            .eq("id", paymentRow.id);

          await supabase
            .from("orders")
            .update({ payment_status: "failed" })
            .eq("id", paymentRow.order_id);
        }
      }
    } else if (event.event === "refund.processed") {
      const refundEntity = event.payload?.refund?.entity;
      if (refundEntity?.id) {
        await supabase
          .from("refunds")
          .update({
            status: "processed",
            processed_at: new Date().toISOString(),
          })
          .eq("razorpay_refund_id", refundEntity.id);
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Webhook processing error" },
      { status: 500 }
    );
  }
}

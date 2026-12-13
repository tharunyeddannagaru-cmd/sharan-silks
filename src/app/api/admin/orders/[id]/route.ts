import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { handleAdminApiError, logAdminAction } from "@/lib/admin/audit";
import { dispatchWhatsAppTemplate, type WhatsAppEventType } from "@/lib/whatsapp/client";

const STATUS_TO_WHATSAPP_EVENT: Record<string, WhatsAppEventType> = {
  confirmed: "order_confirmed",
  processing: "order_processing",
  shipped: "order_shipped",
  out_for_delivery: "out_for_delivery",
  delivered: "order_delivered",
};

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminSession("orders");
    const { id } = await context.params;
    const body = (await request.json()) as {
      order_status?: string;
      payment_status?: string;
      courier_name?: string;
      tracking_number?: string;
      tracking_url?: string;
      estimated_delivery?: string | null;
      notify_customer?: boolean;
    };

    const supabase = createServiceRoleClient();
    const { data: existingOrder, error: fetchErr } = await supabase
      .from("orders")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchErr || !existingOrder) throw new Error("Order not found");

    const orderUpdates: Record<string, unknown> = {};
    if (body.order_status) {
      orderUpdates.order_status = body.order_status;
      if (body.order_status === "confirmed" && !existingOrder.confirmed_at) {
        orderUpdates.confirmed_at = new Date().toISOString();
      } else if (body.order_status === "shipped" && !existingOrder.shipped_at) {
        orderUpdates.shipped_at = new Date().toISOString();
      } else if (body.order_status === "delivered" && !existingOrder.delivered_at) {
        orderUpdates.delivered_at = new Date().toISOString();
        if (existingOrder.payment_method === "cod" && existingOrder.payment_status === "cod_pending") {
          orderUpdates.payment_status = "paid";
        }
      } else if (body.order_status === "cancelled" && !existingOrder.cancelled_at) {
        orderUpdates.cancelled_at = new Date().toISOString();
      }
    }

    if (body.payment_status) {
      orderUpdates.payment_status = body.payment_status;
      if (body.payment_status === "paid") {
        await supabase.from("invoices").update({ status: "paid" }).eq("order_id", id);
        if (existingOrder.payment_method === "cod") {
          await supabase
            .from("payments")
            .update({ status: "cod_collected", paid_at: new Date().toISOString() })
            .eq("order_id", id);
        }
      }
    }

    if (Object.keys(orderUpdates).length > 0) {
      const { error } = await supabase.from("orders").update(orderUpdates).eq("id", id);
      if (error) throw new Error(error.message);
    }

    // Update shipment record
    if (
      body.courier_name !== undefined ||
      body.tracking_number !== undefined ||
      body.tracking_url !== undefined ||
      body.estimated_delivery !== undefined ||
      body.order_status
    ) {
      const shipmentStatus =
        body.order_status === "delivered"
          ? "delivered"
          : body.order_status === "out_for_delivery"
            ? "out_for_delivery"
            : body.order_status === "shipped"
              ? "shipped"
              : body.order_status === "packed"
                ? "packed"
                : undefined;

      await supabase.from("shipments").upsert(
        {
          order_id: id,
          ...(body.courier_name !== undefined ? { courier_name: body.courier_name } : {}),
          ...(body.tracking_number !== undefined ? { tracking_number: body.tracking_number } : {}),
          ...(body.tracking_url !== undefined ? { tracking_url: body.tracking_url } : {}),
          ...(body.estimated_delivery !== undefined ? { estimated_delivery: body.estimated_delivery } : {}),
          ...(shipmentStatus ? { shipment_status: shipmentStatus } : {}),
          ...(body.order_status === "shipped" ? { shipped_at: new Date().toISOString() } : {}),
          ...(body.order_status === "delivered" ? { delivered_at: new Date().toISOString() } : {}),
        },
        { onConflict: "order_id" }
      );
    }

    let notificationResult = null;
    if (body.notify_customer !== false && body.order_status) {
      const waEvent = STATUS_TO_WHATSAPP_EVENT[body.order_status];
      if (waEvent) {
        const paramsList =
          waEvent === "order_shipped"
            ? [
                existingOrder.customer_name,
                existingOrder.order_number,
                body.courier_name || "Sharan Courier",
                body.tracking_number || "Pending",
              ]
            : [existingOrder.customer_name, existingOrder.order_number, body.order_status.replace(/_/g, " ")];

        notificationResult = await dispatchWhatsAppTemplate({
          orderId: id,
          userId: existingOrder.user_id,
          recipientType: "customer",
          recipientPhone: existingOrder.customer_phone,
          eventType: waEvent,
          bodyParameters: paramsList,
        });
      }
    }

    await logAdminAction({
      adminUserId: admin.userId,
      action: "update_order",
      entityType: "order",
      entityId: id,
      module: "orders",
      previousValue: {
        order_status: existingOrder.order_status,
        payment_status: existingOrder.payment_status,
      },
      updatedValue: orderUpdates,
      details: orderUpdates,
    });

    return NextResponse.json({ ok: true, notificationResult });
  } catch (err) {
    return handleAdminApiError(err);
  }
}

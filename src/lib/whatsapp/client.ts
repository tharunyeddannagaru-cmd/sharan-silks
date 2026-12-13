import crypto from "crypto";
import { createServiceRoleClient } from "@/lib/supabase/server";

export type WhatsAppEventType =
  | "order_confirmed"
  | "payment_confirmed"
  | "order_processing"
  | "order_shipped"
  | "out_for_delivery"
  | "order_delivered"
  | "refund_updated"
  | "seller_new_order";

const PREFERENCE_KEY_BY_EVENT: Record<WhatsAppEventType, string> = {
  order_confirmed: "customer_order_confirmed",
  payment_confirmed: "customer_payment_confirmed",
  order_processing: "customer_order_processing",
  order_shipped: "customer_order_shipped",
  out_for_delivery: "customer_out_for_delivery",
  order_delivered: "customer_order_delivered",
  refund_updated: "customer_refund_updated",
  seller_new_order: "seller_new_order",
};

export function normalizeIndianPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length === 10) {
    return `91${digits}`;
  }
  return digits;
}

export function verifyMetaWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  const appSecret = process.env.WHATSAPP_APP_SECRET?.trim();
  if (!appSecret) return true; // Optional if Meta App Secret is not set yet
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) return false;

  const expected = "sha256=" + crypto.createHmac("sha256", appSecret).update(rawBody).digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(signatureHeader, "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export async function dispatchWhatsAppTemplate(params: {
  orderId?: string | null;
  userId?: string | null;
  recipientType: "customer" | "seller";
  recipientPhone: string;
  eventType: WhatsAppEventType;
  bodyParameters: string[];
}): Promise<{ ok: boolean; status: string; providerMessageId?: string; error?: string }> {
  const supabase = createServiceRoleClient();

  const { data: settings } = await supabase
    .from("store_settings")
    .select(
      "whatsapp_enabled, whatsapp_phone_number_id, whatsapp_templates, whatsapp_preferences, whatsapp_seller_phone"
    )
    .eq("singleton_key", "default")
    .maybeSingle();

  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const apiVersion = process.env.WHATSAPP_API_VERSION?.trim() || "v21.0";
  const phoneNumberId =
    settings?.whatsapp_phone_number_id?.trim() || process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();

  const prefs = (settings?.whatsapp_preferences ?? {}) as Record<string, boolean>;
  const prefKey = PREFERENCE_KEY_BY_EVENT[params.eventType];
  const isEventEnabled = prefs[prefKey] !== false;

  const templates = (settings?.whatsapp_templates ?? {}) as Record<string, string>;
  const templateName = templates[params.eventType] || `sharan_${params.eventType}`;
  const normalizedPhone = normalizeIndianPhone(params.recipientPhone);

  if (!settings?.whatsapp_enabled || !isEventEnabled || !accessToken || !phoneNumberId || !normalizedPhone) {
    const skipReason = !settings?.whatsapp_enabled
      ? "WhatsApp integration is disabled in admin settings."
      : !isEventEnabled
        ? `Preference ${prefKey} is disabled.`
        : !accessToken || !phoneNumberId
          ? "WhatsApp Cloud API credentials (WHATSAPP_ACCESS_TOKEN / phoneNumberId) are missing."
          : "Invalid recipient phone number.";

    await supabase.from("notifications").insert({
      order_id: params.orderId ?? null,
      user_id: params.userId ?? null,
      channel: "whatsapp",
      recipient_type: params.recipientType,
      recipient_address: normalizedPhone || params.recipientPhone,
      event_type: params.eventType,
      template_name: templateName,
      status: "skipped",
      error_message: skipReason,
      payload: { bodyParameters: params.bodyParameters },
    });

    return { ok: false, status: "skipped", error: skipReason };
  }

  const endpoint = `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`;
  const requestBody = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: normalizedPhone,
    type: "template",
    template: {
      name: templateName,
      language: { code: "en" },
      components:
        params.bodyParameters.length > 0
          ? [
              {
                type: "body",
                parameters: params.bodyParameters.map((text) => ({
                  type: "text",
                  text: String(text).slice(0, 1024),
                })),
              },
            ]
          : [],
    },
  };

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    const json = (await response.json()) as {
      messages?: Array<{ id: string }>;
      error?: { message?: string };
    };

    if (!response.ok) {
      const errMsg = json.error?.message || `Meta Cloud API HTTP ${response.status}`;
      await supabase.from("notifications").insert({
        order_id: params.orderId ?? null,
        user_id: params.userId ?? null,
        channel: "whatsapp",
        recipient_type: params.recipientType,
        recipient_address: normalizedPhone,
        event_type: params.eventType,
        template_name: templateName,
        status: "failed",
        error_message: errMsg,
        payload: requestBody,
      });
      return { ok: false, status: "failed", error: errMsg };
    }

    const messageId = json.messages?.[0]?.id;
    await supabase.from("notifications").insert({
      order_id: params.orderId ?? null,
      user_id: params.userId ?? null,
      channel: "whatsapp",
      recipient_type: params.recipientType,
      recipient_address: normalizedPhone,
      event_type: params.eventType,
      template_name: templateName,
      provider_message_id: messageId ?? null,
      status: "sent",
      sent_at: new Date().toISOString(),
      payload: requestBody,
    });

    return { ok: true, status: "sent", providerMessageId: messageId };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : "Network error calling WhatsApp Cloud API";
    await supabase.from("notifications").insert({
      order_id: params.orderId ?? null,
      user_id: params.userId ?? null,
      channel: "whatsapp",
      recipient_type: params.recipientType,
      recipient_address: normalizedPhone,
      event_type: params.eventType,
      template_name: templateName,
      status: "failed",
      error_message: errMsg,
      payload: requestBody,
    });
    return { ok: false, status: "failed", error: errMsg };
  }
}

export async function notifySellerNewOrder(params: {
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  itemsSummary: string;
  totalAmount: number;
  paymentStatus: string;
  cityState: string;
}) {
  const supabase = createServiceRoleClient();
  const { data: settings } = await supabase
    .from("store_settings")
    .select("whatsapp_seller_phone")
    .eq("singleton_key", "default")
    .maybeSingle();

  const sellerPhone =
    settings?.whatsapp_seller_phone?.trim() || process.env.WHATSAPP_SELLER_ALERT_PHONE?.trim() || "";

  if (!sellerPhone) {
    return { ok: false, status: "skipped", error: "Seller WhatsApp alert phone is not configured." };
  }

  return dispatchWhatsAppTemplate({
    orderId: params.orderId,
    recipientType: "seller",
    recipientPhone: sellerPhone,
    eventType: "seller_new_order",
    bodyParameters: [
      params.orderNumber,
      `${params.customerName} (${params.customerPhone})`,
      params.itemsSummary,
      `₹${params.totalAmount.toLocaleString("en-IN")}`,
      params.paymentStatus.toUpperCase(),
      params.cityState,
    ],
  });
}

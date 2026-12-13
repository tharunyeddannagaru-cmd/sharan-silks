import crypto from "crypto";
import { describe, expect, it } from "vitest";
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "@/lib/razorpay/client";
import { normalizeIndianPhone, verifyMetaWebhookSignature } from "@/lib/whatsapp/client";

describe("Razorpay & WhatsApp Security Helpers", () => {
  it("verifies valid Razorpay payment signature and rejects tampered ones", () => {
    const secret = "test_rzp_secret_123";
    const orderId = "order_ABC123";
    const paymentId = "pay_XYZ789";
    const sig = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: sig,
        secret,
      })
    ).toBe(true);

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: "0".repeat(sig.length),
        secret,
      })
    ).toBe(false);
  });

  it("verifies Razorpay webhook signature", () => {
    const webhookSecret = "whsec_test_999";
    const rawBody = JSON.stringify({ event: "payment.captured" });
    const sig = crypto.createHmac("sha256", webhookSecret).update(rawBody).digest("hex");

    expect(verifyRazorpayWebhookSignature({ rawBody, signature: sig, webhookSecret })).toBe(true);
    expect(verifyRazorpayWebhookSignature({ rawBody, signature: "bad", webhookSecret })).toBe(false);
  });

  it("normalizes Indian phone numbers and validates Meta webhook signature", () => {
    expect(normalizeIndianPhone("98765 43210")).toBe("919876543210");
    expect(normalizeIndianPhone("+91-9876543210")).toBe("919876543210");

    process.env.WHATSAPP_APP_SECRET = "meta_secret_xyz";
    const body = '{"entry":[]}';
    const sig = "sha256=" + crypto.createHmac("sha256", "meta_secret_xyz").update(body).digest("hex");
    expect(verifyMetaWebhookSignature(body, sig)).toBe(true);
    expect(verifyMetaWebhookSignature(body, "sha256=invalid")).toBe(false);
    delete process.env.WHATSAPP_APP_SECRET;
  });
});

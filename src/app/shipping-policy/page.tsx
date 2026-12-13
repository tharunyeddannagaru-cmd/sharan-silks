import React from "react";
import { PolicyPage } from "@/components/storefront/PolicyPage";

export const dynamic = "force-dynamic";

export default function ShippingPolicyPage() {
  return (
    <PolicyPage
      eyebrow="Delivery & Logistics"
      title="Shipping Policy"
      sections={[
        {
          heading: "Pan-India Insured Shipping",
          body: "Orders across India are dispatched in protective heirloom packaging with full transit insurance. Free shipping applies automatically above the store threshold configured at checkout.",
        },
        {
          heading: "Dispatch & Tracking",
          body: "Confirmed orders are inspected, pressed, and dispatched within 1–2 business days. Tracking numbers are visible in My Account and sent via WhatsApp notifications when enabled.",
        },
      ]}
    />
  );
}

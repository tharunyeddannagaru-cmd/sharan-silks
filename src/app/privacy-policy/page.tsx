import React from "react";
import { PolicyPage } from "@/components/storefront/PolicyPage";

export const dynamic = "force-dynamic";

export default function PrivacyPolicyPage() {
  return (
    <PolicyPage
      eyebrow="Data Protection"
      title="Privacy Policy"
      sections={[
        {
          heading: "Customer Information Security",
          body: "Sharan Silks stores account, address, and order data securely using Row Level Security so only you and authorized store administrators can access your order records.",
        },
        {
          heading: "Payment & Messaging Privacy",
          body: "Online payments are processed directly via Razorpay without storing raw card credentials on our servers. Order alerts via WhatsApp Business Cloud API respect your notification preferences.",
        },
      ]}
    />
  );
}

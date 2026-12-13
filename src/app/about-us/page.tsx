import React from "react";
import { PolicyPage } from "@/components/storefront/PolicyPage";

export const dynamic = "force-dynamic";

export default function AboutUsPage() {
  return (
    <PolicyPage
      eyebrow="House of Pure Silk"
      title="About Us"
      sections={[
        {
          heading: "SHARAN SILKS – PURE SILK SAREES",
          body: "Sharan Silks curates heirloom-grade Indian silk sarees crafted for weddings, bridal trousseaus, festive rituals, and meaningful gifting.",
        },
        {
          heading: "Personalised Shopping Experience",
          body: "Whether exploring online through our AI Silk Stylist or consulting with our WhatsApp bridal concierge, every drape comes with insured delivery and authentic invoicing.",
        },
      ]}
    />
  );
}

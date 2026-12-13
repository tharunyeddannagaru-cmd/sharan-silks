import React from "react";
import { PolicyPage } from "@/components/storefront/PolicyPage";

export const dynamic = "force-dynamic";

export default function TermsPage() {
  return (
    <PolicyPage
      eyebrow="Store Guidelines"
      title="Terms & Conditions"
      sections={[
        {
          heading: "Handloom Authenticity",
          body: "Because our sarees are handwoven on traditional looms, minor natural slubs and subtle dye variations are hallmarks of authentic handcrafted silk rather than defects.",
        },
        {
          heading: "Pricing & Taxation",
          body: "All prices, coupon discounts, shipping charges, and applicable GST are calculated transparently on the server prior to payment confirmation.",
        },
      ]}
    />
  );
}

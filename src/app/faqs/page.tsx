import React from "react";
import { PolicyPage } from "@/components/storefront/PolicyPage";

export const dynamic = "force-dynamic";

export default function FaqsPage() {
  return (
    <PolicyPage
      eyebrow="Help Centre"
      title="Frequently Asked Questions"
      sections={[
        {
          heading: "Are all Sharan Silks sarees 100% pure silk?",
          body: "Yes. Every saree is woven with pure mulberry silk yarns and inspected for weave and zari quality prior to dispatch.",
        },
        {
          heading: "How do I care for my handwoven silk saree?",
          body: "Dry clean only. Refold along alternate creases every few months and store wrapped in breathable pure cotton or muslin cloth.",
        },
        {
          heading: "Can I download a GST/Tax Invoice?",
          body: "Yes. Every confirmed order automatically generates a uniquely numbered PDF invoice available in My Account → Orders & Tracking.",
        },
      ]}
    />
  );
}

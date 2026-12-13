import React from "react";
import { PolicyPage } from "@/components/storefront/PolicyPage";

export const dynamic = "force-dynamic";

export default function OurLegacyPage() {
  return (
    <PolicyPage
      eyebrow="Sharan Silks Heritage"
      title="Our Legacy"
      sections={[
        {
          heading: "From Master Looms to Sacred Traditions",
          body: "Sharan Silks was founded to honor India's handloom weaving guilds—bringing uncompromised mulberry silk and real zari weaves directly from artisan looms in Kanchipuram, Varanasi, Dharmavaram, Mysore, Gadwal, and Uppada to discerning patrons.",
        },
        {
          heading: "The Pure Silk Promise",
          body: "Every saree in our vault undergoes multi-stage inspection for warp-weft density, authentic zari craftsmanship, and natural lustre before receiving our quality seal.",
        },
        {
          heading: "Supporting Artisan Guilds",
          body: "We collaborate closely with generational master weavers, sustaining centuries-old korvai, temple border, and kadhua brocade techniques.",
        },
      ]}
    />
  );
}

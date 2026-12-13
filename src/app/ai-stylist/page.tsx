import React from "react";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { AiStylistWidget } from "@/components/storefront/AiStylistWidget";

export const dynamic = "force-dynamic";

export default function AiStylistPage() {
  return (
    <StorefrontShell>
      <div className="bg-[#350B0D] py-10 text-center text-[#F8F2E9]">
        <div className="mx-auto max-w-3xl px-4">
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-[#C69A50]">
            Bespoke Silk Concierge
          </p>
          <h1 className="mt-2 font-heritage text-4xl font-bold text-[#E6C58B] sm:text-5xl">
            Sharan AI Silk Stylist
          </h1>
        </div>
      </div>
      <AiStylistWidget />
    </StorefrontShell>
  );
}

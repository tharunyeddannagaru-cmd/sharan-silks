import React from "react";
import { PolicyPage } from "@/components/storefront/PolicyPage";

export const dynamic = "force-dynamic";

export default function ReturnsRefundsPage() {
  return (
    <PolicyPage
      eyebrow="Patron Assurance"
      title="Returns & Refunds"
      sections={[
        {
          heading: "Return Eligibility",
          body: "Unused, unwashed pure silk sarees with intact tags, blouse piece, and original packaging may be requested for return or exchange within 7 days of delivery.",
        },
        {
          heading: "Refund Processing",
          body: "Approved refunds for online Razorpay payments are processed directly back to your original payment method and tracked in your account.",
        },
      ]}
    />
  );
}

import React from "react";
import { notFound } from "next/navigation";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { ProductDetailClient } from "@/components/storefront/ProductDetailClient";
import { getApprovedVerifiedReviews, getProductBySlug } from "@/lib/store/queries";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    notFound();
  }

  const reviews = await getApprovedVerifiedReviews(20, product.id);

  return (
    <StorefrontShell>
      <ProductDetailClient product={product} reviews={reviews} />
    </StorefrontShell>
  );
}

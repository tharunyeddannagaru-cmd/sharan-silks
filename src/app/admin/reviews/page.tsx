import React from "react";
import { requireAdminPage } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { ReviewsManagerClient } from "@/components/admin/ReviewsManagerClient";
import type { Review } from "@/lib/types/database";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const { session, supabase } = await requireAdminPage();
  const { data } = await supabase
    .from("reviews")
    .select("*, profiles(full_name, avatar_url), products(name, slug)")
    .order("created_at", { ascending: false });

  return (
    <AdminShell adminEmail={session.email} roles={session.roles}>
      <ReviewsManagerClient initialReviews={(data ?? []) as unknown as Review[]} />
    </AdminShell>
  );
}

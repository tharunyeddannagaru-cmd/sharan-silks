import { NextRequest, NextResponse } from "next/server";
import { requireCustomerSession } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function PATCH(request: NextRequest) {
  try {
    const session = await requireCustomerSession();
    const supabase = await createServerSupabaseClient();
    if (!supabase) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

    const { full_name, phone, marketing_opt_in } = (await request.json()) as {
      full_name?: string;
      phone?: string;
      marketing_opt_in?: boolean;
    };

    const { error } = await supabase
      .from("profiles")
      .update({
        ...(full_name !== undefined ? { full_name } : {}),
        ...(phone !== undefined ? { phone } : {}),
        ...(marketing_opt_in !== undefined ? { marketing_opt_in } : {}),
      })
      .eq("id", session.userId);

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update profile";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 500 });
  }
}

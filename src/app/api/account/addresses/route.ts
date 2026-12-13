import { NextRequest, NextResponse } from "next/server";
import { requireCustomerSession } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const session = await requireCustomerSession();
    const supabase = await createServerSupabaseClient();
    if (!supabase) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

    const { data } = await supabase
      .from("addresses")
      .select("*")
      .eq("user_id", session.userId)
      .order("is_default_shipping", { ascending: false });

    return NextResponse.json({ addresses: data ?? [] });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to load addresses";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireCustomerSession();
    const supabase = await createServerSupabaseClient();
    if (!supabase) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

    const body = (await request.json()) as Record<string, unknown>;
    if (body.is_default_shipping) {
      await supabase
        .from("addresses")
        .update({ is_default_shipping: false })
        .eq("user_id", session.userId);
    }

    const { data, error } = await supabase
      .from("addresses")
      .insert({ ...body, user_id: session.userId })
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ address: data }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to save address";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await requireCustomerSession();
    const supabase = await createServerSupabaseClient();
    if (!supabase) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

    const id = request.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Address id required" }, { status: 400 });

    const { error } = await supabase
      .from("addresses")
      .delete()
      .eq("id", id)
      .eq("user_id", session.userId);

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to delete address";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 500 });
  }
}

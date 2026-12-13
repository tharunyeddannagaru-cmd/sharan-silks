import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { handleAdminApiError, logAdminAction } from "@/lib/admin/audit";

export async function GET() {
  try {
    await requireAdminSession();
    const supabase = createServiceRoleClient();
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("category_type")
      .order("display_order", { ascending: true });
    if (error) throw new Error(error.message);
    return NextResponse.json({ categories: data ?? [] });
  } catch (err) {
    return handleAdminApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminSession();
    const body = (await request.json()) as Record<string, unknown>;
    const supabase = createServiceRoleClient();

    const { data, error } = await supabase.from("categories").insert(body).select("*").single();
    if (error) throw new Error(error.message);

    await logAdminAction({
      adminUserId: admin.userId,
      action: "create_category",
      entityType: "category",
      entityId: data.id,
      details: { name: data.name },
    });

    return NextResponse.json({ category: data }, { status: 201 });
  } catch (err) {
    return handleAdminApiError(err);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdminSession();
    const body = (await request.json()) as { id?: string; [key: string]: unknown };
    if (!body.id) throw new Error("Category id is required");
    const { id, ...updates } = body;
    const supabase = createServiceRoleClient();

    const { error } = await supabase.from("categories").update(updates).eq("id", id);
    if (error) throw new Error(error.message);

    await logAdminAction({
      adminUserId: admin.userId,
      action: "update_category",
      entityType: "category",
      entityId: id,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleAdminApiError(err);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await requireAdminSession();
    const id = request.nextUrl.searchParams.get("id");
    if (!id) throw new Error("Category id is required");

    const supabase = createServiceRoleClient();
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) throw new Error(error.message);

    await logAdminAction({
      adminUserId: admin.userId,
      action: "delete_category",
      entityType: "category",
      entityId: id,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleAdminApiError(err);
  }
}

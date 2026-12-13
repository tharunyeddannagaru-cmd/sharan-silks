import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { handleAdminApiError, logAdminAction } from "@/lib/admin/audit";

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminSession();
    const body = (await request.json()) as Record<string, unknown>;
    const supabase = createServiceRoleClient();

    const { data, error } = await supabase.from("homepage_banners").insert(body).select("*").single();
    if (error) throw new Error(error.message);

    await logAdminAction({
      adminUserId: admin.userId,
      action: "create_banner",
      entityType: "homepage_banner",
      entityId: data.id,
    });

    return NextResponse.json({ banner: data }, { status: 201 });
  } catch (err) {
    return handleAdminApiError(err);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdminSession();
    const body = (await request.json()) as {
      id?: string;
      announcement_items?: string[];
      [key: string]: unknown;
    };

    const supabase = createServiceRoleClient();

    if (Array.isArray(body.announcement_items)) {
      const { error } = await supabase
        .from("store_settings")
        .update({ announcement_items: body.announcement_items, updated_by: admin.userId })
        .eq("singleton_key", "default");
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true });
    }

    if (!body.id) throw new Error("Banner id is required");
    const { id, ...updates } = body;
    const { error } = await supabase.from("homepage_banners").update(updates).eq("id", id);
    if (error) throw new Error(error.message);

    await logAdminAction({
      adminUserId: admin.userId,
      action: "update_banner",
      entityType: "homepage_banner",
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
    if (!id) throw new Error("Banner id is required");

    const supabase = createServiceRoleClient();
    const { error } = await supabase.from("homepage_banners").delete().eq("id", id);
    if (error) throw new Error(error.message);

    await logAdminAction({
      adminUserId: admin.userId,
      action: "delete_banner",
      entityType: "homepage_banner",
      entityId: id,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleAdminApiError(err);
  }
}

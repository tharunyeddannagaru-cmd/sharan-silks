import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { handleAdminApiError } from "@/lib/admin/audit";

export async function POST(request: NextRequest) {
  try {
    await requireAdminSession();
    const formData = await request.formData();
    const file = formData.get("file");
    const bucket = String(formData.get("bucket") || "product-images");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }
    if (!["product-images", "banners"].includes(bucket)) {
      return NextResponse.json({ error: "Invalid storage bucket" }, { status: 400 });
    }

    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const storagePath = `uploads/${safeName}`;

    const supabase = createServiceRoleClient();
    const bytes = await file.arrayBuffer();
    const { error } = await supabase.storage.from(bucket).upload(storagePath, bytes, {
      contentType: file.type || "image/jpeg",
      upsert: false,
    });

    if (error) throw new Error(error.message);

    const { data: publicUrlData } = supabase.storage.from(bucket).getPublicUrl(storagePath);

    return NextResponse.json({
      imageUrl: publicUrlData.publicUrl,
      storagePath,
    });
  } catch (err) {
    return handleAdminApiError(err);
  }
}

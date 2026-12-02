import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  const { id } = await context.params;
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("sources")
    .select("id, storage_path")
    .eq("id", id)
    .eq("user_id", ctx.userId)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json(
      { error: "Không tìm thấy tài liệu." },
      { status: 404 }
    );
  }

  if (existing.storage_path) {
    await supabase.storage
      .from("learning-materials")
      .remove([existing.storage_path]);
  }

  const { error } = await supabase
    .from("sources")
    .delete()
    .eq("id", id)
    .eq("user_id", ctx.userId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}

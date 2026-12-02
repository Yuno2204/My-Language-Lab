import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { UserRole } from "@/types/database";

async function verifyAdminCaller() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    return { error: "Chưa đăng nhập.", status: 401 as const };
  }

  const callerEmail = user.email.trim().toLowerCase();
  const admin = createAdminClient();

  const { data: row, error } = await admin
    .from("allowed_emails")
    .select("email, role")
    .eq("email", callerEmail)
    .maybeSingle();

  if (error || !row || row.role !== "admin") {
    return {
      error: "Chỉ tài khoản Admin mới có quyền quản lý Whitelist.",
      status: 403 as const,
    };
  }

  return { admin, callerEmail };
}

export async function GET() {
  const auth = await verifyAdminCaller();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { data: emails, error } = await auth.admin
    .from("allowed_emails")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const { data: profiles } = await auth.admin
    .from("profiles")
    .select("email, display_name, created_at");

  const profileMap = new Map(
    (profiles ?? []).map((p) => [p.email.toLowerCase(), p])
  );

  const items = (emails ?? []).map((item) => {
    const profile = profileMap.get(item.email.toLowerCase());
    return {
      ...item,
      activated: Boolean(profile),
      display_name: profile?.display_name ?? null,
    };
  });

  return NextResponse.json({ items, maxSlots: 5 });
}

export async function POST(request: Request) {
  const auth = await verifyAdminCaller();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const role: UserRole = body?.role === "admin" ? "admin" : "member";
    const note = typeof body?.note === "string" ? body.note.trim() : null;

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Vui lòng nhập email hợp lệ." },
        { status: 400 }
      );
    }

    const { count, error: countErr } = await auth.admin
      .from("allowed_emails")
      .select("id", { count: "exact", head: true });

    if (countErr) {
      return NextResponse.json({ error: countErr.message }, { status: 500 });
    }

    if ((count ?? 0) >= 5) {
      return NextResponse.json(
        { error: "Đã đạt giới hạn tối đa 5 email. Hãy xóa bớt trước khi thêm mới." },
        { status: 400 }
      );
    }

    const { data, error } = await auth.admin
      .from("allowed_emails")
      .insert({ email, role, note: note || null })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { error: "Email này đã có trong danh sách Whitelist." },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ item: data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu gửi lên không hợp lệ." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await verifyAdminCaller();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const id = typeof body?.id === "string" ? body.id : "";
    const role: UserRole | undefined =
      body?.role === "admin" || body?.role === "member" ? body.role : undefined;
    const note =
      typeof body?.note === "string" ? body.note.trim() : undefined;

    if (!id) {
      return NextResponse.json({ error: "Thiếu ID bản ghi." }, { status: 400 });
    }

    const { data: target } = await auth.admin
      .from("allowed_emails")
      .select("email")
      .eq("id", id)
      .maybeSingle();

    if (!target) {
      return NextResponse.json(
        { error: "Không tìm thấy email này trong danh sách." },
        { status: 404 }
      );
    }

    if (
      target.email.toLowerCase() === auth.callerEmail &&
      role &&
      role !== "admin"
    ) {
      return NextResponse.json(
        { error: "Không thể tự hạ quyền Admin của chính bạn." },
        { status: 400 }
      );
    }

    const updates: { role?: UserRole; note?: string | null } = {};
    if (role !== undefined) updates.role = role;
    if (note !== undefined) updates.note = note || null;

    const { data, error } = await auth.admin
      .from("allowed_emails")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ item: data });
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu gửi lên không hợp lệ." },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await verifyAdminCaller();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "Thiếu ID cần xóa." }, { status: 400 });
  }

  const { data: target } = await auth.admin
    .from("allowed_emails")
    .select("email")
    .eq("id", id)
    .maybeSingle();

  if (!target) {
    return NextResponse.json(
      { error: "Không tìm thấy email cần xóa." },
      { status: 404 }
    );
  }

  if (target.email.toLowerCase() === auth.callerEmail) {
    return NextResponse.json(
      { error: "Không thể tự xóa email Admin đang đăng nhập." },
      { status: 400 }
    );
  }

  const { error } = await auth.admin
    .from("allowed_emails")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}

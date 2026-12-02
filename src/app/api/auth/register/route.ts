import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawEmail = typeof body?.email === "string" ? body.email : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const displayName =
      typeof body?.displayName === "string" ? body.displayName.trim() : "";

    const email = rawEmail.trim().toLowerCase();

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Vui lòng nhập địa chỉ email hợp lệ." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Mật khẩu phải có ít nhất 6 ký tự." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    const { data: allowed, error: whitelistError } = await admin
      .from("allowed_emails")
      .select("id, email, role")
      .eq("email", email)
      .maybeSingle();

    if (whitelistError) {
      if (whitelistError.code === "42501") {
        return NextResponse.json(
          {
            error:
              "Database chưa cấp quyền API cho bảng allowed_emails (mã lỗi 42501). Vui lòng chạy đoạn SQL GRANT trong hướng dẫn Bước 1.2.",
          },
          { status: 500 }
        );
      }
      return NextResponse.json(
        { error: `Lỗi kiểm tra Whitelist: ${whitelistError.message}` },
        { status: 500 }
      );
    }

    if (!allowed) {
      return NextResponse.json(
        {
          error:
            "Email này không nằm trong danh sách 5 tài khoản được phép. Hệ thống khóa hoàn toàn đăng ký tự do.",
        },
        { status: 403 }
      );
    }

    const { data, error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        display_name: displayName || email.split("@")[0],
      },
    });

    if (createError) {
      const msg = createError.message.toLowerCase();
      if (msg.includes("already") || msg.includes("registered")) {
        return NextResponse.json(
          {
            error:
              "Email này đã được kích hoạt mật khẩu trước đó. Vui lòng chuyển sang tab Đăng nhập.",
          },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: `Không thể tạo tài khoản: ${createError.message}` },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { ok: true, userId: data.user?.id },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu gửi lên không hợp lệ." },
      { status: 400 }
    );
  }
}

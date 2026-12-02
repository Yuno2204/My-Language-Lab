"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  Shield,
  Trash2,
  Users,
} from "lucide-react";
import type { AllowedEmail, UserRole } from "@/types/database";

export interface WhitelistEntry extends AllowedEmail {
  activated: boolean;
  display_name: string | null;
}

export function WhitelistManager({
  currentEmail,
  initialItems,
  maxSlots = 5,
}: {
  currentEmail: string;
  initialItems: WhitelistEntry[];
  maxSlots?: number;
}) {
  const [items, setItems] = useState<WhitelistEntry[]>(initialItems);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("member");
  const [newNote, setNewNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNote, setEditNote] = useState("");
  const [editRole, setEditRole] = useState<UserRole>("member");

  async function refreshWhitelist() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/whitelist");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể tải danh sách Whitelist.");
      } else {
        setItems(data.items ?? []);
      }
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/admin/whitelist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: newEmail.trim().toLowerCase(),
          role: newRole,
          note: newNote.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể thêm email.");
      } else {
        setNewEmail("");
        setNewRole("member");
        setNewNote("");
        setMessage(
          "Đã thêm email vào Whitelist. Người đó có thể vào mục 'Kích hoạt lần đầu' tại trang đăng nhập để tự đặt mật khẩu."
        );
        await refreshWhitelist();
      }
    } catch {
      setError("Lỗi kết nối khi thêm email.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveEdit(id: string) {
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/whitelist", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, role: editRole, note: editNote }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể cập nhật.");
      } else {
        setEditingId(null);
        setMessage("Đã cập nhật thông tin tài khoản.");
        await refreshWhitelist();
      }
    } catch {
      setError("Lỗi kết nối khi cập nhật.");
    }
  }

  async function handleDelete(item: WhitelistEntry) {
    if (
      !window.confirm(
        `Bạn có chắc muốn xóa ${item.email} khỏi danh sách Whitelist?`
      )
    ) {
      return;
    }

    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/whitelist?id=${item.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể xóa email.");
      } else {
        setMessage(`Đã xóa ${item.email} khỏi Whitelist.`);
        await refreshWhitelist();
      }
    } catch {
      setError("Lỗi kết nối khi xóa.");
    }
  }

  const isFull = items.length >= maxSlots;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-indigo-600" />
              <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                Quản lý Whitelist 5 Tài khoản
              </h1>
            </div>
            <p className="mt-1.5 text-sm text-slate-600">
              Chỉ các email có mặt trong danh sách này mới được kích hoạt mật
              khẩu và đăng nhập vào My Language Lab.
            </p>
          </div>

          <div className="shrink-0 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-center">
            <p className="flex items-center justify-center gap-1.5 text-lg font-bold text-indigo-700">
              <Users className="h-4 w-4" />
              {items.length} / {maxSlots}
            </p>
            <p className="text-[11px] font-medium text-indigo-600">
              Suất đã cấp quyền
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {message}
        </div>
      )}

      {/* Form thêm email mới */}
      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <h2 className="text-sm font-semibold text-slate-900">
          Thêm email mới vào Whitelist
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-12">
          <input
            type="email"
            required
            disabled={isFull || submitting}
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="email-thanh-vien@gmail.com"
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-slate-900 disabled:bg-slate-100 sm:col-span-5"
          />
          <select
            disabled={isFull || submitting}
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as UserRole)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900 disabled:bg-slate-100 sm:col-span-2"
          >
            <option value="member">Thành viên</option>
            <option value="admin">Admin</option>
          </select>
          <input
            type="text"
            disabled={isFull || submitting}
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Ghi chú (VD: Đồng nghiệp, Bạn...)"
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-slate-900 disabled:bg-slate-100 sm:col-span-3"
          />
          <button
            type="submit"
            disabled={isFull || submitting}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2"
          >
            <Plus className="h-4 w-4" />
            {isFull ? "Đã đủ 5" : "Thêm"}
          </button>
        </div>
        {isFull && (
          <p className="mt-2 text-xs text-amber-700">
            Danh sách đã đạt giới hạn cứng 5 tài khoản. Nếu muốn thay người mới,
            hãy xóa bớt một email bên dưới trước.
          </p>
        )}
      </form>

      {/* Danh sách tài khoản hiện tại */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-100 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">
            Danh sách email được phép truy cập
          </h2>
        </div>

        {loading ? (
          <div className="p-6 text-center text-sm text-slate-500">
            Đang tải danh sách...
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {items.map((item) => {
              const isSelf = item.email.toLowerCase() === currentEmail;
              const isEditing = editingId === item.id;

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-medium text-slate-900">
                        {item.email}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          item.role === "admin"
                            ? "bg-indigo-100 text-indigo-700"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {item.role === "admin" ? "Admin" : "Thành viên"}
                      </span>
                      {item.activated ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          Đã kích hoạt
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                          <Clock className="h-3 w-3" />
                          Chờ tạo mật khẩu
                        </span>
                      )}
                      {isSelf && (
                        <span className="text-[11px] font-medium text-slate-400">
                          (Bạn)
                        </span>
                      )}
                    </div>

                    {isEditing ? (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <select
                          disabled={isSelf}
                          value={editRole}
                          onChange={(e) =>
                            setEditRole(e.target.value as UserRole)
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs disabled:bg-slate-100"
                        >
                          <option value="member">Thành viên</option>
                          <option value="admin">Admin</option>
                        </select>
                        <input
                          type="text"
                          value={editNote}
                          onChange={(e) => setEditNote(e.target.value)}
                          placeholder="Ghi chú..."
                          className="min-w-[180px] flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(item.id)}
                          className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Lưu
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600"
                        >
                          Hủy
                        </button>
                      </div>
                    ) : (
                      <p className="mt-1 text-xs text-slate-500">
                        {item.note || "Chưa có ghi chú"}
                        {item.display_name ? ` · Tên: ${item.display_name}` : ""}
                      </p>
                    )}
                  </div>

                  {!isEditing && (
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(item.id);
                          setEditNote(item.note ?? "");
                          setEditRole(item.role);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Sửa
                      </button>
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => handleDelete(item)}
                        title={
                          isSelf
                            ? "Không thể tự xóa tài khoản Admin của bạn"
                            : "Xóa khỏi Whitelist"
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Xóa
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

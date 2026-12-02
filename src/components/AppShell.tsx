"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  BookMarked,
  Briefcase,
  FolderHeart,
  Languages,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  Video,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { UserRole } from "@/types/database";

interface AppShellProps {
  userEmail: string;
  displayName: string;
  role: UserRole;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  {
    href: "/dashboard",
    label: "Tổng quan",
    shortLabel: "Tổng quan",
    icon: LayoutDashboard,
  },
  {
    href: "/video",
    label: "Video Learning",
    shortLabel: "Video",
    icon: Video,
  },
  {
    href: "/hsk",
    label: "HSK & Exam Prep",
    shortLabel: "HSK",
    icon: BookOpen,
  },
  {
    href: "/work",
    label: "Work Chinese",
    shortLabel: "Công việc",
    icon: Briefcase,
  },
  {
    href: "/library",
    label: "Personal Library",
    shortLabel: "Thư viện",
    icon: FolderHeart,
  },
  {
    href: "/vocabulary",
    label: "Kho Từ Vựng Trung Tâm",
    shortLabel: "Từ vựng",
    icon: BookMarked,
  },
];

const MOBILE_BOTTOM_HREFS = [
  "/dashboard",
  "/video",
  "/hsk",
  "/work",
  "/vocabulary",
];

export function AppShell({
  userEmail,
  displayName,
  role,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const allItems =
    role === "admin"
      ? [
          ...NAV_ITEMS,
          {
            href: "/admin",
            label: "Quản lý 5 Tài khoản",
            shortLabel: "Admin",
            icon: Shield,
          },
        ]
      : NAV_ITEMS;

  const mobileBottomItems = NAV_ITEMS.filter((item) =>
    MOBILE_BOTTOM_HREFS.includes(item.href)
  );

  async function handleSignOut() {
    setSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Sidebar cho Máy tính */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
            <Languages className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900">
              My Language Lab
            </p>
            <p className="truncate text-[11px] text-slate-500">
              Tiếng Trung &amp; Tiếng Anh
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {allItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-slate-900 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-3">
          <div className="rounded-xl bg-slate-50 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-xs font-semibold text-slate-900">
                {displayName}
              </p>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  role === "admin"
                    ? "bg-indigo-100 text-indigo-700"
                    : "bg-slate-200 text-slate-700"
                }`}
              >
                {role === "admin" ? "Admin" : "Thành viên"}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[11px] text-slate-500">
              {userEmail}
            </p>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" />
            {signingOut ? "Đang đăng xuất..." : "Đăng xuất"}
          </button>
        </div>
      </aside>

      {/* Khu vực nội dung chính */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header trên Mobile / iPhone */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-sm md:hidden">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
              <Languages className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold text-slate-900">
              My Language Lab
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/library"
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                isActive("/library")
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              Thư viện
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700"
              aria-label="Mở menu"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </header>

        {/* Drawer menu phụ cho iPhone */}
        {mobileMenuOpen && (
          <div className="border-b border-slate-200 bg-white px-4 py-3 md:hidden">
            <div className="mb-3 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-900">
                  {displayName}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {userEmail}
                </p>
              </div>
              <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                {role === "admin" ? "Admin" : "Thành viên"}
              </span>
            </div>

            <div className="space-y-1">
              {allItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium ${
                      active
                        ? "bg-slate-900 text-white"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4" />
                <span>{signingOut ? "Đang đăng xuất..." : "Đăng xuất"}</span>
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 px-4 py-6 pb-24 sm:px-6 md:px-8 md:py-8 md:pb-8">
          <div className="mx-auto max-w-5xl">{children}</div>
        </main>
      </div>

      {/* Bottom Tab Bar cho iPhone */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden">
        <div className="grid grid-cols-5">
          {mobileBottomItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition ${
                  active ? "text-slate-900" : "text-slate-400 hover:text-slate-600"
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${
                    active ? "text-slate-900" : "text-slate-400"
                  }`}
                />
                <span className="truncate">{item.shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

import Link from "next/link";
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  Briefcase,
  FolderHeart,
  Lock,
  Shield,
  Video,
} from "lucide-react";
import { requireAuthenticatedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const ctx = await requireAuthenticatedUser();
  const supabase = await createClient();

  const [sourcesRes, vocabRes, confidentialRes] = await Promise.all([
    supabase
      .from("sources")
      .select("section", { count: "exact" })
      .eq("user_id", ctx.userId),
    supabase
      .from("vocabulary")
      .select("id", { count: "exact", head: true })
      .eq("user_id", ctx.userId),
    supabase
      .from("sources")
      .select("id", { count: "exact", head: true })
      .eq("user_id", ctx.userId)
      .eq("is_confidential", true),
  ]);

  const sectionCounts = new Map<string, number>();
  for (const row of sourcesRes.data ?? []) {
    sectionCounts.set(row.section, (sectionCounts.get(row.section) ?? 0) + 1);
  }

  const cards = [
    {
      href: "/video",
      title: "Video Learning",
      subtitle: "RedNote · Bilibili · YouTube",
      count: sectionCounts.get("video_learning") ?? 0,
      icon: Video,
      color: "bg-rose-50 text-rose-600 border-rose-200",
    },
    {
      href: "/hsk",
      title: "HSK & Exam Prep",
      subtitle: "Giáo trình HSK · Sách Tinh Giản",
      count: sectionCounts.get("hsk_exam") ?? 0,
      icon: BookOpen,
      color: "bg-emerald-50 text-emerald-600 border-emerald-200",
    },
    {
      href: "/work",
      title: "Work Chinese",
      subtitle: "SOP · Quy trình · Tài liệu mật",
      count: sectionCounts.get("work_chinese") ?? 0,
      icon: Briefcase,
      color: "bg-amber-50 text-amber-700 border-amber-200",
    },
    {
      href: "/library",
      title: "Personal Library",
      subtitle: "Tài liệu & Sổ tay cá nhân",
      count: sectionCounts.get("personal_library") ?? 0,
      icon: FolderHeart,
      color: "bg-indigo-50 text-indigo-600 border-indigo-200",
    },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Xin chào, {ctx.displayName}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Không gian học tập My Language Lab
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Đăng nhập thành công với tài khoản Whitelist ({ctx.email}).
            </p>
          </div>

          {ctx.role === "admin" && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 self-start rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              <Shield className="h-4 w-4" />
              Quản lý 5 Tài khoản
            </Link>
          )}
        </div>

        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
            <p className="text-xs text-slate-500">Tổng tài liệu</p>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {sourcesRes.count ?? 0}
            </p>
          </div>
          <Link
            href="/vocabulary"
            className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 transition hover:border-slate-300"
          >
            <p className="flex items-center gap-1 text-xs text-slate-500">
              <BookMarked className="h-3.5 w-3.5" />
              Kho từ vựng
            </p>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {vocabRes.count ?? 0}
            </p>
          </Link>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
            <p className="flex items-center gap-1 text-xs text-slate-500">
              <Lock className="h-3.5 w-3.5" />
              Tài liệu mật
            </p>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {confidentialRes.count ?? 0}
            </p>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500">
          4 Phân khu học tập
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300"
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${card.color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {card.title}
                    </h3>
                    <p className="text-xs text-slate-500">{card.subtitle}</p>
                    <p className="mt-1 text-xs font-medium text-slate-700">
                      {card.count} tài liệu
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-slate-700" />
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}

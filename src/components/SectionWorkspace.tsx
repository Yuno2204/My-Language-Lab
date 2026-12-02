import Link from "next/link";
import { ArrowRight, Lock, PlusCircle, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireAuthenticatedUser } from "@/lib/auth";
import { ImportMaterialForm } from "@/components/ImportMaterialForm";
import type { SectionType } from "@/types/database";

interface SectionWorkspaceProps {
  section: SectionType;
  title: string;
  subtitle: string;
  description: string;
  phaseNote: string;
  isWorkSection?: boolean;
  allowTextImport?: boolean;
}

export async function SectionWorkspace({
  section,
  title,
  subtitle,
  description,
  phaseNote,
  isWorkSection = false,
  allowTextImport = true,
}: SectionWorkspaceProps) {
  const ctx = await requireAuthenticatedUser();
  const supabase = await createClient();

  const { data: sources, count } = await supabase
    .from("sources")
    .select(
      "id, title, source_type, language, is_confidential, summary, processing_status, created_at",
      { count: "exact" }
    )
    .eq("user_id", ctx.userId)
    .eq("section", section)
    .order("created_at", { ascending: false })
    .limit(30);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              {title}
            </h1>
            {isWorkSection && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                <Lock className="h-3 w-3" />
                Tách biệt bảo mật Công ty
              </span>
            )}
          </div>
          <p className="mt-1 text-xs font-medium text-slate-500">{subtitle}</p>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            {description}
          </p>
        </div>

        <div className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center">
          <p className="text-2xl font-bold text-slate-900">{count ?? 0}</p>
          <p className="text-xs text-slate-500">Tài liệu đã lưu</p>
        </div>
      </div>

      {allowTextImport && (
        <ImportMaterialForm defaultSection={section} lockSection />
      )}

      {!sources || sources.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <PlusCircle className="mx-auto h-8 w-8 text-slate-400" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            Chưa có tài liệu nào trong phân khu này
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
            {phaseNote}
          </p>
          <Link
            href="/dashboard"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            Về Tổng quan
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {sources.map((src) => (
            <Link
              key={src.id}
              href={`/sources/${src.id}`}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-slate-900 group-hover:text-indigo-700">
                    {src.title}
                  </h3>
                  {src.is_confidential ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                      <Lock className="h-3 w-3" />
                      Mật
                    </span>
                  ) : src.processing_status === "completed" ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                      <Sparkles className="h-3 w-3" />
                      AI
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Loại: {src.source_type} · Ngôn ngữ: {src.language}
                </p>
                {src.summary && (
                  <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-600">
                    {src.summary}
                  </p>
                )}
              </div>
              <p className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-slate-700 group-hover:text-indigo-700">
                Xem chi tiết &amp; từ vựng
                <ArrowRight className="h-3.5 w-3.5" />
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

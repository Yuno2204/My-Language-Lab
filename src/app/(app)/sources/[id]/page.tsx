import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookMarked,
  FileText,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { requireAuthenticatedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SpeakButton } from "@/components/SpeakButton";
import { ManualVocabForm } from "@/components/ManualVocabForm";
import { DeleteSourceButton } from "@/components/DeleteSourceButton";
import type { SectionType, VocabLanguage } from "@/types/database";

const SECTION_ROUTES: Record<SectionType, { href: string; label: string }> = {
  video_learning: { href: "/video", label: "Video Learning" },
  hsk_exam: { href: "/hsk", label: "HSK & Exam Prep" },
  work_chinese: { href: "/work", label: "Work Chinese" },
  personal_library: { href: "/library", label: "Personal Library" },
};

export default async function SourceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requireAuthenticatedUser();
  const { id } = await params;
  const supabase = await createClient();

  const { data: source } = await supabase
    .from("sources")
    .select("*")
    .eq("id", id)
    .eq("user_id", ctx.userId)
    .maybeSingle();

  if (!source) {
    notFound();
  }

  const [occurrencesRes, extractsRes, grammarRes] = await Promise.all([
    supabase
      .from("word_occurrences")
      .select(
        "id, example_sentence, example_pinyin, example_meaning_vi, vocabulary ( id, term, language, pinyin, meaning_vi, part_of_speech )"
      )
      .eq("source_id", source.id)
      .eq("user_id", ctx.userId),
    supabase
      .from("source_extracts")
      .select("*")
      .eq("source_id", source.id)
      .eq("user_id", ctx.userId),
    supabase
      .from("grammar_notes")
      .select("*")
      .eq("source_id", source.id)
      .eq("user_id", ctx.userId),
  ]);

  const sectionInfo =
    SECTION_ROUTES[source.section as SectionType] ??
    SECTION_ROUTES.personal_library;

  const defaultVocabLang: VocabLanguage =
    source.language === "en" ? "en" : "zh";

  const occurrences = occurrencesRes.data ?? [];
  const extracts = extractsRes.data ?? [];
  const grammarList = grammarRes.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={sectionInfo.href}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại {sectionInfo.label}
        </Link>

        <DeleteSourceButton
          sourceId={source.id}
          redirectTo={sectionInfo.href}
        />
      </div>

      {/* Header tài liệu */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
            {sectionInfo.label}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium uppercase text-slate-600">
            {source.language}
          </span>
          {source.hsk_level && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
              {source.hsk_level}
            </span>
          )}
          {source.is_confidential ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
              <Lock className="h-3 w-3" />
              Tài liệu mật công ty
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
              <Sparkles className="h-3 w-3" />
              {source.processing_status === "completed"
                ? "AI đã bóc tách"
                : "Đã lưu thô"}
            </span>
          )}
        </div>

        <h1 className="mt-3 text-xl font-bold text-slate-900 sm:text-2xl">
          {source.title}
        </h1>

        {source.is_confidential ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-900">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <p className="font-semibold">
                Bảo vệ nội bộ đang kích hoạt (is_confidential = true)
              </p>
              <p className="mt-0.5">
                Tài liệu này không được gửi lên Gemini hay bất kỳ AI đám mây
                nào. Bạn có thể tự thêm thuật ngữ và từ vựng thủ công ở khung
                bên dưới để đưa vào Kho Từ Vựng Trung Tâm.
              </p>
            </div>
          </div>
        ) : source.summary ? (
          <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
              Tóm tắt nội dung
            </p>
            <p className="mt-1 text-sm leading-6 text-slate-800">
              {source.summary}
            </p>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
            Tài liệu đã được lưu nội dung gốc. Nếu bạn chưa điền{" "}
            <code className="font-mono">GEMINI_API_KEY</code> trong{" "}
            <code className="font-mono">.env.local</code>, hệ thống vẫn cho
            phép bạn thêm từ vựng thủ công bên dưới.
          </div>
        )}
      </section>

      {/* Từ vựng liên kết với tài liệu này */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookMarked className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              Từ vựng từ tài liệu này ({occurrences.length})
            </h2>
          </div>
          <Link
            href="/vocabulary"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
          >
            Mở Kho Từ Vựng Trung Tâm →
          </Link>
        </div>

        {occurrences.length > 0 ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {occurrences.map((occ) => {
              const vocab = Array.isArray(occ.vocabulary)
                ? occ.vocabulary[0]
                : occ.vocabulary;
              if (!vocab) return null;
              const lang: VocabLanguage =
                vocab.language === "en" ? "en" : "zh";
              return (
                <div
                  key={occ.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-base font-bold text-slate-900">
                          {vocab.term}
                        </span>
                        {vocab.pinyin && (
                          <span className="font-mono text-xs text-indigo-600">
                            {vocab.pinyin}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-slate-700">
                        {vocab.meaning_vi}
                      </p>
                    </div>
                    <SpeakButton text={vocab.term} language={lang} />
                  </div>
                  {occ.example_sentence && (
                    <p className="mt-2 border-t border-slate-200/80 pt-2 text-xs text-slate-500">
                      VD: {occ.example_sentence}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-500">
            Chưa có từ vựng nào gắn với tài liệu này. Hãy dùng form bên dưới để
            thêm từ mới.
          </p>
        )}

        <div className="mt-6 border-t border-slate-100 pt-5">
          <h3 className="mb-3 text-sm font-semibold text-slate-900">
            Thêm từ vựng thủ công từ bài này
          </h3>
          <ManualVocabForm
            sourceId={source.id}
            defaultLanguage={defaultVocabLang}
          />
        </div>
      </section>

      {/* Cụm từ, Thuật ngữ & Ngữ pháp (nếu có) */}
      {(extracts.length > 0 || grammarList.length > 0) && (
        <section className="grid gap-4 sm:grid-cols-2">
          {extracts.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-sm font-bold text-slate-900">
                Cụm từ &amp; Thuật ngữ cốt lõi ({extracts.length})
              </h2>
              <div className="mt-3 space-y-2.5">
                {extracts.map((ex) => (
                  <div
                    key={ex.id}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                  >
                    <p className="font-semibold text-slate-900">{ex.content}</p>
                    {ex.pinyin && (
                      <p className="mt-0.5 font-mono text-indigo-600">
                        {ex.pinyin}
                      </p>
                    )}
                    <p className="mt-1 text-slate-600">{ex.meaning_vi}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {grammarList.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-sm font-bold text-slate-900">
                Ngữ pháp nổi bật ({grammarList.length})
              </h2>
              <div className="mt-3 space-y-2.5">
                {grammarList.map((g) => (
                  <div
                    key={g.id}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                  >
                    <p className="font-semibold text-slate-900">{g.pattern}</p>
                    <p className="mt-1 leading-5 text-slate-600">
                      {g.explanation_vi}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Nội dung văn bản gốc */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-bold text-slate-900">
            Nội dung văn bản gốc
          </h2>
        </div>
        <pre className="mt-3 max-h-96 overflow-y-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-4 font-sans text-sm leading-6 text-slate-800">
          {source.raw_content || "(Không có văn bản)"}
        </pre>
      </section>
    </div>
  );
}

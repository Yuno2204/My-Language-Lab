"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookMarked,
  ExternalLink,
  Lock,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { SpeakButton } from "@/components/SpeakButton";
import { ManualVocabForm } from "@/components/ManualVocabForm";
import type { SectionType, VocabLanguage } from "@/types/database";

export interface VocabOccurrenceView {
  id: string;
  example_sentence: string;
  example_pinyin: string | null;
  example_meaning_vi: string | null;
  context_note: string | null;
  source: {
    id: string;
    title: string;
    section: SectionType;
    is_confidential: boolean;
  } | null;
}

export interface VocabCardView {
  id: string;
  term: string;
  language: VocabLanguage;
  pinyin: string | null;
  meaning_vi: string;
  meaning_en: string | null;
  part_of_speech: string | null;
  usage_note: string | null;
  related_words: string[];
  hsk_level: string | null;
  has_confidential_source: boolean;
  occurrences: VocabOccurrenceView[];
}

const SECTION_BADGES: Record<SectionType, string> = {
  video_learning: "Video",
  hsk_exam: "HSK",
  work_chinese: "Công ty",
  personal_library: "Thư viện",
};

export function VocabularyHub({
  initialItems,
}: {
  initialItems: VocabCardView[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [langFilter, setLangFilter] = useState<"all" | VocabLanguage>("all");
  const [showManualForm, setShowManualForm] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialItems[0]?.id ?? null
  );
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialItems.filter((item) => {
      if (langFilter !== "all" && item.language !== langFilter) return false;
      if (!q) return true;
      return (
        item.term.toLowerCase().includes(q) ||
        (item.pinyin ?? "").toLowerCase().includes(q) ||
        item.meaning_vi.toLowerCase().includes(q) ||
        (item.meaning_en ?? "").toLowerCase().includes(q)
      );
    });
  }, [initialItems, query, langFilter]);

  const selectedItem =
    filtered.find((item) => item.id === selectedId) ?? filtered[0] ?? null;

  async function handleDeleteVocab(id: string) {
    if (!window.confirm("Bạn muốn xóa từ này khỏi Kho Từ Vựng Trung Tâm?")) {
      return;
    }
    setDeletingId(id);
    try {
      const res = await fetch(`/api/vocabulary/${id}`, { method: "DELETE" });
      if (res.ok) {
        if (selectedId === id) setSelectedId(null);
        router.refresh();
      }
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Thanh công cụ */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              Kho Từ Vựng Trung Tâm
            </h1>
            <p className="mt-1 text-xs font-medium text-slate-500">
              Tiếng Trung (Pinyin) &amp; Tiếng Anh (IPA) · Liên kết đa nguồn (Cross-source Learning)
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowManualForm((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-1.5 self-start rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            {showManualForm ? (
              <>
                <X className="h-3.5 w-3.5" />
                Đóng form
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                Thêm từ thủ công
              </>
            )}
          </button>
        </div>

        {showManualForm && (
          <div className="mt-5 border-t border-slate-100 pt-5">
            <ManualVocabForm onSaved={() => setShowManualForm(false)} />
          </div>
        )}

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm từ vựng, Pinyin/IPA hoặc nghĩa tiếng Việt..."
              className="w-full rounded-xl border border-slate-300 py-2 pr-3.5 pl-10 text-sm outline-none focus:border-slate-900"
            />
          </div>

          <div className="flex gap-1.5">
            {(
              [
                { value: "all", label: `Tất cả (${initialItems.length})` },
                { value: "zh", label: "Tiếng Trung" },
                { value: "en", label: "Tiếng Anh" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setLangFilter(tab.value)}
                className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  langFilter === tab.value
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <BookMarked className="mx-auto h-8 w-8 text-slate-400" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            {initialItems.length === 0
              ? "Kho từ vựng hiện đang trống"
              : "Không tìm thấy từ vựng phù hợp"}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
            {initialItems.length === 0
              ? "Hãy vào phân khu HSK, Công việc hoặc Thư viện cá nhân để nhập bài học mới, hoặc bấm 'Thêm từ thủ công' phía trên."
              : "Thử xóa bớt từ khóa tìm kiếm hoặc chuyển bộ lọc ngôn ngữ."}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Danh sách thẻ từ vựng */}
          <div className="space-y-2.5 lg:col-span-6">
            {filtered.map((item) => {
              const isSelected = selectedItem?.id === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    setSelectedId(item.id);
                    setMobileDetailOpen(true);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      setSelectedId(item.id);
                      setMobileDetailOpen(true);
                    }
                  }}
                  className={`cursor-pointer rounded-2xl border p-4 transition ${
                    isSelected
                      ? "border-slate-900 bg-white shadow-sm ring-1 ring-slate-900/10"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-lg font-bold text-slate-900">
                          {item.term}
                        </span>
                        {item.pinyin && (
                          <span className="font-mono text-xs text-indigo-600">
                            {item.pinyin}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-slate-700">
                        {item.meaning_vi}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {item.has_confidential_source && (
                        <span
                          title="Có xuất hiện trong tài liệu mật công ty"
                          className="rounded-full bg-amber-100 p-1 text-amber-700"
                        >
                          <Lock className="h-3 w-3" />
                        </span>
                      )}
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-600">
                        {item.language}
                      </span>
                      <SpeakButton text={item.term} language={item.language} />
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                    {item.part_of_speech && (
                      <span className="rounded-md bg-slate-100 px-2 py-0.5">
                        {item.part_of_speech}
                      </span>
                    )}
                    {item.hsk_level && (
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-700">
                        {item.hsk_level}
                      </span>
                    )}
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700">
                      {item.occurrences.length} nguồn liên kết
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Chi tiết thẻ từ vựng & Cross-source Learning */}
          {selectedItem && (
            <div
              className={`${
                mobileDetailOpen
                  ? "fixed inset-0 z-50 flex items-end bg-slate-900/50 p-3 lg:static lg:block lg:bg-transparent lg:p-0"
                  : "hidden lg:block"
              } lg:col-span-6`}
              onClick={() => setMobileDetailOpen(false)}
            >
              <div
                className="max-h-[85vh] w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-lg lg:sticky lg:top-6 lg:max-h-none lg:shadow-xs"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="mb-3 flex justify-end lg:hidden">
                  <button
                    type="button"
                    onClick={() => setMobileDetailOpen(false)}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                    Đóng
                  </button>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold uppercase text-slate-700">
                        {selectedItem.language === "zh"
                          ? "Tiếng Trung"
                          : "Tiếng Anh"}
                      </span>
                      {selectedItem.part_of_speech && (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
                          {selectedItem.part_of_speech}
                        </span>
                      )}
                      {selectedItem.hsk_level && (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                          {selectedItem.hsk_level}
                        </span>
                      )}
                    </div>

                    <h2 className="mt-3 text-3xl font-bold text-slate-900">
                      {selectedItem.term}
                    </h2>
                    {selectedItem.pinyin && (
                      <p className="mt-1 font-mono text-sm text-indigo-600">
                        {selectedItem.pinyin}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <SpeakButton
                      text={selectedItem.term}
                      language={selectedItem.language}
                      size="md"
                    />
                    <button
                      type="button"
                      disabled={deletingId === selectedItem.id}
                      onClick={() => handleDeleteVocab(selectedItem.id)}
                      title="Xóa từ này"
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Nghĩa tiếng Việt
                    </p>
                    <p className="mt-0.5 font-medium text-slate-900">
                      {selectedItem.meaning_vi}
                    </p>
                  </div>

                  {selectedItem.meaning_en && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Nghĩa tiếng Anh
                      </p>
                      <p className="mt-0.5 text-slate-700">
                        {selectedItem.meaning_en}
                      </p>
                    </div>
                  )}

                  {selectedItem.usage_note && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Cách dùng &amp; Ngữ cảnh
                      </p>
                      <p className="mt-0.5 leading-6 text-slate-700">
                        {selectedItem.usage_note}
                      </p>
                    </div>
                  )}

                  {selectedItem.related_words.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Từ liên quan
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {selectedItem.related_words.map((w) => (
                          <span
                            key={w}
                            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                          >
                            {w}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Cross-source Learning: Ngữ cảnh từ mọi nguồn */}
                <div className="mt-6 border-t border-slate-100 pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                    Xuất hiện trong các nguồn tài liệu (
                    {selectedItem.occurrences.length})
                  </p>

                  {selectedItem.occurrences.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-500">
                      Từ này được thêm thủ công độc lập, chưa gắn với bài đọc cụ
                      thể nào.
                    </p>
                  ) : (
                    <div className="mt-3 space-y-2.5">
                      {selectedItem.occurrences.map((occ) => (
                        <div
                          key={occ.id}
                          className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {occ.source && (
                                <span className="rounded-md bg-white px-2 py-0.5 font-semibold text-slate-700 shadow-2xs">
                                  {SECTION_BADGES[occ.source.section]}
                                </span>
                              )}
                              {occ.source?.is_confidential && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 font-medium text-amber-800">
                                  <Lock className="h-3 w-3" />
                                  Mật
                                </span>
                              )}
                              <span className="font-medium text-slate-700">
                                {occ.source?.title || occ.context_note || "Nguồn"}
                              </span>
                            </div>

                            {occ.source && (
                              <Link
                                href={`/sources/${occ.source.id}`}
                                className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-800"
                              >
                                Mở bài
                                <ExternalLink className="h-3 w-3" />
                              </Link>
                            )}
                          </div>

                          <p className="mt-2 text-sm font-medium text-slate-900">
                            {occ.example_sentence}
                          </p>
                          {occ.example_pinyin && (
                            <p className="mt-0.5 font-mono text-indigo-600">
                              {occ.example_pinyin}
                            </p>
                          )}
                          {occ.example_meaning_vi && (
                            <p className="mt-1 text-slate-600">
                              {occ.example_meaning_vi}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

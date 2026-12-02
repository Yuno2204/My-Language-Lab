"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import type { VocabLanguage } from "@/types/database";

export function ManualVocabForm({
  sourceId,
  defaultLanguage = "zh",
  onSaved,
}: {
  sourceId?: string;
  defaultLanguage?: VocabLanguage;
  onSaved?: () => void;
}) {
  const router = useRouter();
  const [term, setTerm] = useState("");
  const [language, setLanguage] = useState<VocabLanguage>(defaultLanguage);
  const [pinyin, setPinyin] = useState("");
  const [meaningVi, setMeaningVi] = useState("");
  const [partOfSpeech, setPartOfSpeech] = useState("");
  const [exampleSentence, setExampleSentence] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const res = await fetch("/api/vocabulary/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          term: term.trim(),
          language,
          pinyin: pinyin.trim() || null,
          meaningVi: meaningVi.trim(),
          partOfSpeech: partOfSpeech.trim() || null,
          sourceId: sourceId || null,
          exampleSentence: exampleSentence.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể lưu từ vựng.");
      } else {
        setSuccess(
          data.isNew
            ? `Đã thêm từ "${term.trim()}" vào Kho Từ Vựng Trung Tâm.`
            : `Đã cập nhật và liên kết nguồn cho từ "${term.trim()}".`
        );
        setTerm("");
        setPinyin("");
        setMeaningVi("");
        setPartOfSpeech("");
        setExampleSentence("");
        router.refresh();
        onSaved?.();
      }
    } catch {
      setError("Lỗi kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-12">
        <div className="sm:col-span-4">
          <label className="block text-xs font-medium text-slate-600">
            Từ / Thuật ngữ *
          </label>
          <input
            type="text"
            required
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder={language === "zh" ? "VD: 检查" : "VD: Calibration"}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-600">
            Ngôn ngữ
          </label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as VocabLanguage)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm outline-none focus:border-slate-900"
          >
            <option value="zh">Trung (ZH)</option>
            <option value="en">Anh (EN)</option>
          </select>
        </div>
        <div className="sm:col-span-3">
          <label className="block text-xs font-medium text-slate-600">
            {language === "zh" ? "Pinyin (tùy chọn)" : "Phiên âm IPA (tùy chọn)"}
          </label>
          <input
            type="text"
            value={pinyin}
            onChange={(e) => setPinyin(e.target.value)}
            placeholder={language === "zh" ? "jiǎnchá" : "/ˌkælɪˈbreɪʃn/"}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
          />
        </div>
        <div className="sm:col-span-3">
          <label className="block text-xs font-medium text-slate-600">
            Từ loại (tùy chọn)
          </label>
          <input
            type="text"
            value={partOfSpeech}
            onChange={(e) => setPartOfSpeech(e.target.value)}
            placeholder="Động từ / Danh từ..."
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-600">
            Nghĩa tiếng Việt *
          </label>
          <input
            type="text"
            required
            value={meaningVi}
            onChange={(e) => setMeaningVi(e.target.value)}
            placeholder="VD: Kiểm tra, rà soát"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600">
            Câu ví dụ trong bài (tùy chọn)
          </label>
          <input
            type="text"
            value={exampleSentence}
            onChange={(e) => setExampleSentence(e.target.value)}
            placeholder="Trích câu chứa từ này..."
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
          />
        </div>
      </div>

      {error && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </p>
      )}
      {success && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          {success}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
      >
        <Plus className="h-3.5 w-3.5" />
        {loading ? "Đang lưu..." : "Lưu vào Kho Từ Vựng"}
      </button>
    </form>
  );
}

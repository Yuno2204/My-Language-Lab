"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  FileUp,
  Lock,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import type { LanguageCode, SectionType } from "@/types/database";

export function ImportMaterialForm({
  defaultSection = "personal_library",
  lockSection = false,
}: {
  defaultSection?: SectionType;
  lockSection?: boolean;
}) {
  const router = useRouter();
  const [section, setSection] = useState<SectionType>(defaultSection);
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState<LanguageCode>("zh");
  const [hskLevel, setHskLevel] = useState("");
  const [isConfidential, setIsConfidential] = useState(
    defaultSection === "work_chinese"
  );
  const [inputMode, setInputMode] = useState<"text" | "file">("text");
  const [rawText, setRawText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleSectionChange(next: SectionType) {
    setSection(next);
    if (next === "work_chinese") {
      setIsConfidential(true);
    } else if (section === "work_chinese") {
      setIsConfidential(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("section", section);
      formData.append("title", title.trim());
      formData.append("language", language);
      formData.append("hskLevel", hskLevel.trim());
      formData.append("isConfidential", String(isConfidential));
      formData.append("rawText", rawText.trim());
      if (inputMode === "file" && file) {
        formData.append("file", file);
      }

      const res = await fetch("/api/sources/import", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể lưu tài liệu.");
        setLoading(false);
        return;
      }

      router.push(`/sources/${data.sourceId}`);
      router.refresh();
    } catch {
      setError("Lỗi kết nối khi tải lên tài liệu.");
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-slate-900">
          Nhập tài liệu &amp; Bóc tách bài học
        </h2>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
            isConfidential
              ? "bg-amber-100 text-amber-800"
              : "bg-indigo-50 text-indigo-700"
          }`}
        >
          {isConfidential ? (
            <>
              <Lock className="h-3 w-3" />
              Chế độ Mật (Chặn AI đám mây)
            </>
          ) : (
            <>
              <Sparkles className="h-3 w-3" />
              Tự động bóc tách bằng AI
            </>
          )}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-12">
        <div className="sm:col-span-5">
          <label className="block text-xs font-medium text-slate-600">
            Tiêu đề bài học / tài liệu *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="VD: HSK 4 Bài 3 / SOP Kiểm tra mẫu phòng Lab"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
          />
        </div>

        {!lockSection && (
          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-600">
              Phân khu
            </label>
            <select
              value={section}
              onChange={(e) =>
                handleSectionChange(e.target.value as SectionType)
              }
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
            >
              <option value="hsk_exam">HSK &amp; Exam Prep</option>
              <option value="work_chinese">Work Chinese (Công ty)</option>
              <option value="personal_library">Personal Library</option>
            </select>
          </div>
        )}

        <div className={lockSection ? "sm:col-span-4" : "sm:col-span-2"}>
          <label className="block text-xs font-medium text-slate-600">
            Ngôn ngữ
          </label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as LanguageCode)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
          >
            <option value="zh">Tiếng Trung</option>
            <option value="en">Tiếng Anh</option>
            <option value="mixed">Song ngữ</option>
          </select>
        </div>

        <div className={lockSection ? "sm:col-span-3" : "sm:col-span-2"}>
          <label className="block text-xs font-medium text-slate-600">
            Cấp độ (tùy chọn)
          </label>
          <input
            type="text"
            value={hskLevel}
            onChange={(e) => setHskLevel(e.target.value)}
            placeholder="HSK4, TinhGian..."
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
          />
        </div>
      </div>

      {/* Công tắc bảo mật Công ty */}
      <label
        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
          isConfidential
            ? "border-amber-300 bg-amber-50/80"
            : "border-slate-200 bg-slate-50"
        }`}
      >
        <input
          type="checkbox"
          checked={isConfidential}
          onChange={(e) => setIsConfidential(e.target.checked)}
          className="mt-1 h-4 w-4 rounded border-slate-300 accent-amber-600"
        />
        <div className="text-xs leading-5">
          <p className="font-semibold text-slate-900">
            Đánh dấu Tài liệu mật công ty (is_confidential)
          </p>
          <p className="text-slate-600">
            {isConfidential
              ? "BẢO MẬT ĐANG BẬT: Chặn tuyệt đối việc gửi văn bản lên Gemini / AI bên ngoài. Hệ thống chỉ lưu văn bản thô để bạn tự thêm từ vựng thủ công."
              : "Khi tắt: Tài liệu sẽ được gửi qua AI Abstraction Layer (Gemini) để tự động tóm tắt và bóc tách từ vựng."}
          </p>
        </div>
      </label>

      {/* Chọn cách nhập */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setInputMode("text")}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
            inputMode === "text"
              ? "bg-slate-900 text-white"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          Dán văn bản
        </button>
        <button
          type="button"
          onClick={() => setInputMode("file")}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
            inputMode === "file"
              ? "bg-slate-900 text-white"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          <FileUp className="h-3.5 w-3.5" />
          Tải file (.txt, .docx, .pdf)
        </button>
      </div>

      {inputMode === "file" ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
          <input
            type="file"
            accept=".txt,.docx,.pdf,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="block w-full text-xs text-slate-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-800"
          />
          <p className="mt-2 text-[11px] text-slate-500">
            Hỗ trợ file `.txt`, `.docx`, và `.pdf` (dạng text). File PDF scan dạng
            ảnh sẽ dùng OCR ở Giai đoạn 4.
          </p>
        </div>
      ) : (
        <div>
          <textarea
            rows={6}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Dán đoạn hội thoại, bài đọc HSK, đoạn SOP hoặc văn bản Tiếng Trung / Tiếng Anh vào đây..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm leading-6 outline-none focus:border-slate-900"
          />
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isConfidential ? (
          <Lock className="h-4 w-4" />
        ) : (
          <Sparkles className="h-4 w-4" />
        )}
        {loading
          ? isConfidential
            ? "Đang lưu tài liệu mật..."
            : "Đang lưu & AI phân tích..."
          : isConfidential
            ? "Lưu tài liệu mật (Không gửi AI)"
            : "Lưu & AI bóc tách từ vựng"}
      </button>
    </form>
  );
}

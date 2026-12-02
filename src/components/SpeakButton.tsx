"use client";

import { useState } from "react";
import { Volume2 } from "lucide-react";
import type { VocabLanguage } from "@/types/database";

export function SpeakButton({
  text,
  language,
  size = "sm",
}: {
  text: string;
  language: VocabLanguage;
  size?: "sm" | "md";
}) {
  const [speaking, setSpeaking] = useState(false);

  function handleSpeak(e: React.MouseEvent) {
    e.stopPropagation();
    if (
      typeof window === "undefined" ||
      typeof window.speechSynthesis === "undefined"
    ) {
      globalThis.alert("Trình duyệt của bạn chưa hỗ trợ phát âm Web Speech API.");
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === "en" ? "en-US" : "zh-CN";
    utterance.rate = 0.9;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }

  return (
    <button
      type="button"
      onClick={handleSpeak}
      title={language === "en" ? "Nghe phát âm tiếng Anh" : "Nghe phát âm tiếng Trung"}
      className={`inline-flex cursor-pointer items-center justify-center rounded-lg border transition ${
        speaking
          ? "border-indigo-300 bg-indigo-50 text-indigo-700"
          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900"
      } ${size === "md" ? "h-9 px-3 gap-1.5 text-xs font-medium" : "h-7 w-7"}`}
    >
      <Volume2 className="h-3.5 w-3.5" />
      {size === "md" && <span>{speaking ? "Đang đọc..." : "Nghe"}</span>}
    </button>
  );
}

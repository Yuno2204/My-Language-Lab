import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { upsertVocabularyAndOccurrence } from "@/lib/vocabulary-service";
import type { VocabLanguage } from "@/types/database";

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const term = typeof body?.term === "string" ? body.term.trim() : "";
    const language: VocabLanguage = body?.language === "en" ? "en" : "zh";
    const pinyin =
      typeof body?.pinyin === "string" ? body.pinyin.trim() || null : null;
    const meaningVi =
      typeof body?.meaningVi === "string" ? body.meaningVi.trim() : "";
    const meaningEn =
      typeof body?.meaningEn === "string"
        ? body.meaningEn.trim() || null
        : null;
    const partOfSpeech =
      typeof body?.partOfSpeech === "string"
        ? body.partOfSpeech.trim() || null
        : null;
    const usageNote =
      typeof body?.usageNote === "string"
        ? body.usageNote.trim() || null
        : null;
    const hskLevel =
      typeof body?.hskLevel === "string" ? body.hskLevel.trim() || null : null;
    const sourceId =
      typeof body?.sourceId === "string" && body.sourceId.trim()
        ? body.sourceId.trim()
        : null;
    const exampleSentence =
      typeof body?.exampleSentence === "string"
        ? body.exampleSentence.trim()
        : "";
    const examplePinyin =
      typeof body?.examplePinyin === "string"
        ? body.examplePinyin.trim() || null
        : null;
    const exampleMeaningVi =
      typeof body?.exampleMeaningVi === "string"
        ? body.exampleMeaningVi.trim() || null
        : null;

    if (!term || !meaningVi) {
      return NextResponse.json(
        { error: "Vui lòng nhập từ vựng và nghĩa tiếng Việt." },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    let isConfidentialSource = false;
    let contextNote: string | null = null;

    if (sourceId) {
      const { data: src } = await supabase
        .from("sources")
        .select("id, title, section, is_confidential")
        .eq("id", sourceId)
        .eq("user_id", ctx.userId)
        .maybeSingle();

      if (!src) {
        return NextResponse.json(
          { error: "Không tìm thấy tài liệu nguồn liên kết." },
          { status: 404 }
        );
      }

      isConfidentialSource = Boolean(src.is_confidential);
      contextNote = `${src.title}`;
    }

    const result = await upsertVocabularyAndOccurrence({
      supabase,
      userId: ctx.userId,
      sourceId,
      contextNote,
      isConfidentialSource,
      item: {
        term,
        language,
        pinyin,
        meaning_vi: meaningVi,
        meaning_en: meaningEn,
        part_of_speech: partOfSpeech,
        usage_note: usageNote,
        hsk_level: hskLevel,
        example_sentence: exampleSentence || term,
        example_pinyin: examplePinyin,
        example_meaning_vi: exampleMeaningVi,
      },
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Không thể lưu từ vựng thủ công.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

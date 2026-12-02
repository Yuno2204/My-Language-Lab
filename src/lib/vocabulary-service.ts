import type { SupabaseClient } from "@supabase/supabase-js";
import type { VocabLanguage } from "@/types/database";

export interface UpsertVocabPayload {
  term: string;
  language: VocabLanguage;
  pinyin?: string | null;
  meaning_vi: string;
  meaning_en?: string | null;
  part_of_speech?: string | null;
  usage_note?: string | null;
  related_words?: string[];
  hsk_level?: string | null;
  example_sentence?: string | null;
  example_pinyin?: string | null;
  example_meaning_vi?: string | null;
}

export async function upsertVocabularyAndOccurrence(params: {
  supabase: SupabaseClient;
  userId: string;
  sourceId?: string | null;
  contextNote?: string | null;
  isConfidentialSource?: boolean;
  item: UpsertVocabPayload;
}): Promise<{ vocabularyId: string; isNew: boolean }> {
  const {
    supabase,
    userId,
    sourceId = null,
    contextNote = null,
    isConfidentialSource = false,
    item,
  } = params;

  const cleanTerm = item.term.trim();
  const language: VocabLanguage = item.language === "en" ? "en" : "zh";

  const { data: existing, error: fetchErr } = await supabase
    .from("vocabulary")
    .select("*")
    .eq("user_id", userId)
    .eq("term", cleanTerm)
    .eq("language", language)
    .maybeSingle();

  if (fetchErr) {
    throw new Error(`Lỗi tra cứu từ vựng '${cleanTerm}': ${fetchErr.message}`);
  }

  let vocabularyId: string;
  let isNew = false;

  if (existing) {
    vocabularyId = existing.id;
    const mergedRelated = Array.from(
      new Set([
        ...(Array.isArray(existing.related_words)
          ? (existing.related_words as string[])
          : []),
        ...(item.related_words ?? []),
      ])
    );

    await supabase
      .from("vocabulary")
      .update({
        pinyin: existing.pinyin || item.pinyin || null,
        meaning_vi: existing.meaning_vi || item.meaning_vi.trim(),
        meaning_en: existing.meaning_en || item.meaning_en || null,
        part_of_speech:
          existing.part_of_speech || item.part_of_speech || null,
        usage_note: existing.usage_note || item.usage_note || null,
        related_words: mergedRelated,
        hsk_level: existing.hsk_level || item.hsk_level || null,
        has_confidential_source:
          Boolean(existing.has_confidential_source) || isConfidentialSource,
      })
      .eq("id", existing.id);
  } else {
    const { data: inserted, error: insertErr } = await supabase
      .from("vocabulary")
      .insert({
        user_id: userId,
        term: cleanTerm,
        language,
        pinyin: item.pinyin?.trim() || null,
        meaning_vi: item.meaning_vi.trim(),
        meaning_en: item.meaning_en?.trim() || null,
        part_of_speech: item.part_of_speech?.trim() || null,
        usage_note: item.usage_note?.trim() || null,
        related_words: item.related_words ?? [],
        hsk_level: item.hsk_level?.trim() || null,
        has_confidential_source: isConfidentialSource,
      })
      .select("id")
      .single();

    if (insertErr || !inserted) {
      throw new Error(
        `Lỗi lưu từ vựng '${cleanTerm}': ${insertErr?.message || "Unknown"}`
      );
    }

    vocabularyId = inserted.id;
    isNew = true;
  }

  if (sourceId) {
    const sentence =
      item.example_sentence?.trim() || cleanTerm;

    await supabase.from("word_occurrences").insert({
      user_id: userId,
      vocabulary_id: vocabularyId,
      source_id: sourceId,
      example_sentence: sentence,
      example_pinyin: item.example_pinyin?.trim() || null,
      example_meaning_vi: item.example_meaning_vi?.trim() || null,
      context_note: contextNote || null,
    });
  }

  return { vocabularyId, isNew };
}

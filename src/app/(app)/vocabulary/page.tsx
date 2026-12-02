import { requireAuthenticatedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  VocabularyHub,
  type VocabCardView,
} from "@/components/VocabularyHub";
import type { SectionType, VocabLanguage } from "@/types/database";

export default async function VocabularyPage() {
  const ctx = await requireAuthenticatedUser();
  const supabase = await createClient();

  const { data: vocabRows } = await supabase
    .from("vocabulary")
    .select(
      `
      id,
      term,
      language,
      pinyin,
      meaning_vi,
      meaning_en,
      part_of_speech,
      usage_note,
      related_words,
      hsk_level,
      has_confidential_source,
      word_occurrences (
        id,
        example_sentence,
        example_pinyin,
        example_meaning_vi,
        context_note,
        sources (
          id,
          title,
          section,
          is_confidential
        )
      )
    `
    )
    .eq("user_id", ctx.userId)
    .order("updated_at", { ascending: false })
    .limit(200);

  const items: VocabCardView[] = (vocabRows ?? []).map((row) => {
    const rawOccs = Array.isArray(row.word_occurrences)
      ? row.word_occurrences
      : [];

    return {
      id: row.id,
      term: row.term,
      language: (row.language === "en" ? "en" : "zh") as VocabLanguage,
      pinyin: row.pinyin,
      meaning_vi: row.meaning_vi,
      meaning_en: row.meaning_en,
      part_of_speech: row.part_of_speech,
      usage_note: row.usage_note,
      related_words: Array.isArray(row.related_words)
        ? row.related_words.filter((w): w is string => typeof w === "string")
        : [],
      hsk_level: row.hsk_level,
      has_confidential_source: Boolean(row.has_confidential_source),
      occurrences: rawOccs.map((occ) => {
        const src = Array.isArray(occ.sources) ? occ.sources[0] : occ.sources;
        return {
          id: occ.id,
          example_sentence: occ.example_sentence,
          example_pinyin: occ.example_pinyin,
          example_meaning_vi: occ.example_meaning_vi,
          context_note: occ.context_note,
          source: src
            ? {
                id: src.id,
                title: src.title,
                section: src.section as SectionType,
                is_confidential: Boolean(src.is_confidential),
              }
            : null,
        };
      }),
    };
  });

  return <VocabularyHub initialItems={items} />;
}

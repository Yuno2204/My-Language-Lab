import type { AIProviderType, LanguageCode, VocabLanguage } from "@/types/database";

export interface ExtractedVocabItem {
  term: string;
  language: VocabLanguage;
  pinyin: string | null; // Pinyin cho tiếng Trung hoặc IPA cho tiếng Anh
  meaning_vi: string;
  meaning_en: string | null;
  part_of_speech: string | null;
  usage_note: string | null;
  related_words: string[];
  hsk_level: string | null;
  example_sentence: string;
  example_pinyin: string | null;
  example_meaning_vi: string | null;
}

export interface ExtractedPhraseOrSentence {
  extract_type: "phrase" | "sentence" | "terminology" | "core_knowledge";
  content: string;
  pinyin: string | null;
  meaning_vi: string;
  note: string | null;
}

export interface ExtractedGrammarPoint {
  pattern: string;
  explanation_vi: string;
  examples: Array<{
    sentence: string;
    pinyin?: string;
    meaning_vi: string;
  }>;
}

export interface AnalyzeDocumentInput {
  title: string;
  content: string;
  language: LanguageCode;
  hskLevel?: string | null;
  sectionContext?: string;
}

export interface AnalyzeDocumentOutput {
  summary: string;
  vocabulary: ExtractedVocabItem[];
  extracts: ExtractedPhraseOrSentence[];
  grammar: ExtractedGrammarPoint[];
}

export interface AIProvider {
  readonly name: AIProviderType;
  isConfigured(): boolean;
  analyzeDocument(input: AnalyzeDocumentInput): Promise<AnalyzeDocumentOutput>;
}

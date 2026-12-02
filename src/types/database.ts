export type LanguageCode = "zh" | "en" | "mixed";
export type VocabLanguage = "zh" | "en";

export type SectionType =
  | "video_learning"
  | "hsk_exam"
  | "work_chinese"
  | "personal_library";

export type WorkspaceType = "personal" | "work";

export type SourceType =
  | "text"
  | "pdf"
  | "docx"
  | "xlsx"
  | "pptx"
  | "image"
  | "video_link"
  | "video_file"
  | "audio_file";

export type ProcessingStatus =
  | "draft"
  | "processing"
  | "subtitle_review"
  | "confirmed"
  | "completed"
  | "error";

export type UserRole = "admin" | "member";

export type AIProviderType = "gemini" | "openai" | "claude" | "local";

export interface AllowedEmail {
  id: string;
  email: string;
  role: UserRole;
  note: string | null;
  created_at: string;
}

export interface Profile {
  id: string;
  email: string;
  display_name: string | null;
  preferred_ai_provider: AIProviderType;
  local_llm_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface LearningSource {
  id: string;
  user_id: string;
  section: SectionType;
  workspace_type: WorkspaceType;
  is_confidential: boolean;
  source_type: SourceType;
  title: string;
  description: string | null;
  original_url: string | null;
  storage_path: string | null;
  raw_content: string | null;
  summary: string | null;
  language: LanguageCode;
  hsk_level: string | null;
  processing_status: ProcessingStatus;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface VocabularyItem {
  id: string;
  user_id: string;
  term: string;
  language: VocabLanguage;
  pinyin: string | null; // Pinyin cho tiếng Trung hoặc IPA cho tiếng Anh
  meaning_vi: string;
  meaning_en: string | null;
  part_of_speech: string | null;
  usage_note: string | null;
  related_words: string[];
  hsk_level: string | null;
  audio_url: string | null;
  has_confidential_source: boolean;
  created_at: string;
  updated_at: string;
}

export interface WordOccurrence {
  id: string;
  vocabulary_id: string;
  source_id: string;
  subtitle_id: string | null;
  chunk_id: string | null;
  example_sentence: string;
  example_pinyin: string | null;
  example_meaning_vi: string | null;
  context_note: string | null;
  created_at: string;
}

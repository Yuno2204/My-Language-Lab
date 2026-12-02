import type { AnalyzeDocumentInput, AnalyzeDocumentOutput } from "@/lib/ai/types";

export function buildDocumentAnalysisPrompt(input: AnalyzeDocumentInput): string {
  const langLabel =
    input.language === "zh"
      ? "Tiếng Trung (trọng tâm)"
      : input.language === "en"
        ? "Tiếng Anh"
        : "Song ngữ Trung - Anh";

  return `Bạn là chuyên gia ngôn ngữ học Tiếng Trung và Tiếng Anh cho người Việt.
Hãy phân tích tài liệu dưới đây và trả về DUY NHẤT một JSON hợp lệ (không bọc markdown, không giải thích thừa) theo đúng cấu trúc:

{
  "summary": "Tóm tắt ngắn gọn nội dung chính của tài liệu bằng tiếng Việt (2-4 câu).",
  "vocabulary": [
    {
      "term": "từ hoặc cụm từ cốt lõi (chữ Hán giản thể hoặc từ tiếng Anh)",
      "language": "zh hoặc en",
      "pinyin": "Pinyin có dấu thanh nếu là tiếng Trung (VD: jiǎnchá), hoặc phiên âm IPA nếu là tiếng Anh (VD: /ɪnˈspekt/)",
      "meaning_vi": "nghĩa tiếng Việt chính xác, tự nhiên",
      "meaning_en": "nghĩa tiếng Anh ngắn gọn",
      "part_of_speech": "danh từ / động từ / tính từ / phó từ / cụm từ / ...",
      "usage_note": "ghi chú ngắn cách dùng hoặc ngữ cảnh hay gặp",
      "related_words": ["từ liên quan 1", "từ liên quan 2"],
      "hsk_level": "HSK1..HSK6 hoặc null nếu không rõ",
      "example_sentence": "câu ví dụ nguyên văn trích từ tài liệu có chứa từ này",
      "example_pinyin": "pinyin của câu ví dụ (hoặc null nếu là tiếng Anh)",
      "example_meaning_vi": "nghĩa tiếng Việt của câu ví dụ"
    }
  ],
  "extracts": [
    {
      "extract_type": "phrase | sentence | terminology | core_knowledge",
      "content": "cụm từ, câu hay hoặc thuật ngữ quan trọng trong bài",
      "pinyin": "pinyin nếu là tiếng Trung, hoặc null",
      "meaning_vi": "nghĩa tiếng Việt",
      "note": "giải thích ngắn nếu cần"
    }
  ],
  "grammar": [
    {
      "pattern": "cấu trúc ngữ pháp nổi bật (VD: 一边...一边... hoặc Not only... but also...)",
      "explanation_vi": "giải thích cách dùng bằng tiếng Việt",
      "examples": [
        {
          "sentence": "câu ví dụ",
          "pinyin": "pinyin nếu là tiếng Trung",
          "meaning_vi": "nghĩa tiếng Việt"
        }
      ]
    }
  ]
}

Yêu cầu chất lượng:
- Chọn tối đa 20 từ vựng giá trị nhất trong văn bản (ưu tiên từ chuyên ngành, từ HSK quan trọng, cụm động từ/danh từ cốt lõi; tránh các hư từ quá đơn giản trừ khi nằm trong mẫu ngữ pháp).
- Với tiếng Trung luôn cung cấp Pinyin đầy đủ dấu thanh. Với tiếng Anh luôn cung cấp phiên âm IPA chuẩn.
- Câu ví dụ (example_sentence) phải lấy nguyên văn từ tài liệu đầu vào nếu có.

Thông tin tài liệu:
- Tiêu đề: ${input.title}
- Ngôn ngữ chủ đạo: ${langLabel}
- Phân khu/Ngữ cảnh: ${input.sectionContext || "Học tập cá nhân"}${input.hskLevel ? `\n- Cấp độ: ${input.hskLevel}` : ""}

Nội dung tài liệu:
"""
${input.content}
"""`;
}

export function parseAIAnalysisJson(rawText: string): AnalyzeDocumentOutput {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const parsed = JSON.parse(cleaned) as Partial<AnalyzeDocumentOutput>;

  return {
    summary: typeof parsed.summary === "string" ? parsed.summary.trim() : "",
    vocabulary: Array.isArray(parsed.vocabulary)
      ? parsed.vocabulary
          .filter(
            (v) =>
              v &&
              typeof v.term === "string" &&
              v.term.trim().length > 0 &&
              typeof v.meaning_vi === "string" &&
              v.meaning_vi.trim().length > 0
          )
          .map((v) => ({
            term: v.term.trim(),
            language: v.language === "en" ? "en" : "zh",
            pinyin: typeof v.pinyin === "string" ? v.pinyin.trim() || null : null,
            meaning_vi: v.meaning_vi.trim(),
            meaning_en:
              typeof v.meaning_en === "string" ? v.meaning_en.trim() || null : null,
            part_of_speech:
              typeof v.part_of_speech === "string"
                ? v.part_of_speech.trim() || null
                : null,
            usage_note:
              typeof v.usage_note === "string" ? v.usage_note.trim() || null : null,
            related_words: Array.isArray(v.related_words)
              ? v.related_words.filter((w): w is string => typeof w === "string")
              : [],
            hsk_level:
              typeof v.hsk_level === "string" ? v.hsk_level.trim() || null : null,
            example_sentence:
              typeof v.example_sentence === "string" && v.example_sentence.trim()
                ? v.example_sentence.trim()
                : v.term.trim(),
            example_pinyin:
              typeof v.example_pinyin === "string"
                ? v.example_pinyin.trim() || null
                : null,
            example_meaning_vi:
              typeof v.example_meaning_vi === "string"
                ? v.example_meaning_vi.trim() || null
                : null,
          }))
      : [],
    extracts: Array.isArray(parsed.extracts)
      ? parsed.extracts
          .filter((ex) => ex && typeof ex.content === "string" && ex.content.trim())
          .map((ex) => ({
            extract_type:
              ex.extract_type === "sentence" ||
              ex.extract_type === "terminology" ||
              ex.extract_type === "core_knowledge"
                ? ex.extract_type
                : "phrase",
            content: ex.content.trim(),
            pinyin: typeof ex.pinyin === "string" ? ex.pinyin.trim() || null : null,
            meaning_vi:
              typeof ex.meaning_vi === "string" ? ex.meaning_vi.trim() : "",
            note: typeof ex.note === "string" ? ex.note.trim() || null : null,
          }))
      : [],
    grammar: Array.isArray(parsed.grammar)
      ? parsed.grammar
          .filter(
            (g) =>
              g &&
              typeof g.pattern === "string" &&
              g.pattern.trim() &&
              typeof g.explanation_vi === "string"
          )
          .map((g) => ({
            pattern: g.pattern.trim(),
            explanation_vi: g.explanation_vi.trim(),
            examples: Array.isArray(g.examples) ? g.examples : [],
          }))
      : [],
  };
}

import {
  buildDocumentAnalysisPrompt,
  parseAIAnalysisJson,
} from "@/lib/ai/prompt";
import type {
  AIProvider,
  AnalyzeDocumentInput,
  AnalyzeDocumentOutput,
} from "@/lib/ai/types";

export class GeminiProvider implements AIProvider {
  readonly name = "gemini" as const;

  isConfigured(): boolean {
    return Boolean(process.env.GEMINI_API_KEY?.trim());
  }

  async analyzeDocument(
    input: AnalyzeDocumentInput
  ): Promise<AnalyzeDocumentOutput> {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      throw new Error(
        "Chưa cấu hình GEMINI_API_KEY trong file .env.local. Vui lòng lấy khóa miễn phí từ Google AI Studio."
      );
    }

    const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const prompt = buildDocumentAnalysisPrompt(input);

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Lỗi Gemini API (${response.status}): ${errText}`);
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error("Gemini không trả về nội dung phân tích.");
    }

    return parseAIAnalysisJson(text);
  }
}

import {
  buildDocumentAnalysisPrompt,
  parseAIAnalysisJson,
} from "@/lib/ai/prompt";
import type {
  AIProvider,
  AnalyzeDocumentInput,
  AnalyzeDocumentOutput,
} from "@/lib/ai/types";

export class OpenAIProvider implements AIProvider {
  readonly name = "openai" as const;

  isConfigured(): boolean {
    return Boolean(process.env.OPENAI_API_KEY?.trim());
  }

  async analyzeDocument(
    input: AnalyzeDocumentInput
  ): Promise<AnalyzeDocumentOutput> {
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    if (!apiKey) {
      throw new Error("Chưa cấu hình OPENAI_API_KEY trong .env.local.");
    }

    const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "user", content: buildDocumentAnalysisPrompt(input) },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Lỗi OpenAI API (${response.status}): ${errText}`);
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content;
    if (!text) {
      throw new Error("OpenAI không trả về nội dung phân tích.");
    }

    return parseAIAnalysisJson(text);
  }
}

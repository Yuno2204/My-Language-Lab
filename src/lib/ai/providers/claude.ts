import {
  buildDocumentAnalysisPrompt,
  parseAIAnalysisJson,
} from "@/lib/ai/prompt";
import type {
  AIProvider,
  AnalyzeDocumentInput,
  AnalyzeDocumentOutput,
} from "@/lib/ai/types";

export class ClaudeProvider implements AIProvider {
  readonly name = "claude" as const;

  isConfigured(): boolean {
    return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
  }

  async analyzeDocument(
    input: AnalyzeDocumentInput
  ): Promise<AnalyzeDocumentOutput> {
    const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
    if (!apiKey) {
      throw new Error("Chưa cấu hình ANTHROPIC_API_KEY trong .env.local.");
    }

    const model = process.env.ANTHROPIC_MODEL?.trim() || "claude-3-5-sonnet-latest";
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        temperature: 0.2,
        messages: [
          { role: "user", content: buildDocumentAnalysisPrompt(input) },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Lỗi Claude API (${response.status}): ${errText}`);
    }

    const data = (await response.json()) as {
      content?: Array<{ type: string; text?: string }>;
    };
    const text = data.content?.find((c) => c.type === "text")?.text;
    if (!text) {
      throw new Error("Claude không trả về nội dung phân tích.");
    }

    return parseAIAnalysisJson(text);
  }
}

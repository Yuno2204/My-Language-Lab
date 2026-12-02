import type {
  AIProvider,
  AnalyzeDocumentInput,
  AnalyzeDocumentOutput,
} from "@/lib/ai/types";

export class LocalLLMProvider implements AIProvider {
  readonly name = "local" as const;

  isConfigured(): boolean {
    return Boolean(process.env.LOCAL_LLM_URL?.trim());
  }

  async analyzeDocument(
    _input: AnalyzeDocumentInput
  ): Promise<AnalyzeDocumentOutput> {
    void _input;
    throw new Error(
      "Local LLM (dành cho tài liệu mật nội bộ) sẽ được kích hoạt ở Giai đoạn 4."
    );
  }
}

import type { AIProviderType } from "@/types/database";
import type {
  AIProvider,
  AnalyzeDocumentInput,
  AnalyzeDocumentOutput,
} from "@/lib/ai/types";
import { GeminiProvider } from "@/lib/ai/providers/gemini";
import { OpenAIProvider } from "@/lib/ai/providers/openai";
import { ClaudeProvider } from "@/lib/ai/providers/claude";
import { LocalLLMProvider } from "@/lib/ai/providers/local";

export function getAIProvider(preferred?: AIProviderType): AIProvider {
  const envProvider = (process.env.AI_PROVIDER?.trim().toLowerCase() ||
    "gemini") as AIProviderType;
  const chosen = preferred || envProvider;

  switch (chosen) {
    case "openai":
      return new OpenAIProvider();
    case "claude":
      return new ClaudeProvider();
    case "local":
      return new LocalLLMProvider();
    case "gemini":
    default:
      return new GeminiProvider();
  }
}

/**
 * Cổng bảo mật bắt buộc của AI Abstraction Layer:
 * Mọi tài liệu gắn cờ isConfidential = true sẽ bị chặn tuyệt đối,
 * không bao giờ được phép gửi ra bất kỳ Cloud AI Provider nào.
 */
export async function analyzeDocumentSafely(
  input: AnalyzeDocumentInput & {
    isConfidential: boolean;
    preferredProvider?: AIProviderType;
  }
): Promise<AnalyzeDocumentOutput> {
  if (input.isConfidential) {
    throw new Error(
      "SECURITY_BLOCK: Tài liệu mật công ty bị chặn gửi lên API AI bên ngoài."
    );
  }

  const provider = getAIProvider(input.preferredProvider);
  if (provider.name === "local") {
    throw new Error("Local LLM chưa được bật ở giai đoạn này.");
  }

  if (!provider.isConfigured()) {
    throw new Error(
      `AI Provider (${provider.name}) chưa có API Key trong .env.local. Vui lòng thêm GEMINI_API_KEY (hoặc chuyển sang lưu thủ công).`
    );
  }

  return provider.analyzeDocument(input);
}

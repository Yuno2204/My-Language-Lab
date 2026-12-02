import mammoth from "mammoth";
import { extractText } from "unpdf";
import type { SourceType } from "@/types/database";

export interface ExtractedFileResult {
  sourceType: SourceType;
  text: string;
}

export async function extractTextFromUploadedFile(
  file: File
): Promise<ExtractedFileResult> {
  const lowerName = file.name.toLowerCase();
  const arrayBuffer = await file.arrayBuffer();

  if (lowerName.endsWith(".txt") || file.type === "text/plain") {
    const text = new TextDecoder("utf-8").decode(arrayBuffer).trim();
    if (!text) {
      throw new Error("File .txt này đang trống.");
    }
    return { sourceType: "text", text };
  }

  if (
    lowerName.endsWith(".docx") ||
    file.type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const buffer = Buffer.from(arrayBuffer);
    const result = await mammoth.extractRawText({ buffer });
    const text = result.value.trim();
    if (!text) {
      throw new Error("Không trích xuất được chữ từ file Word (.docx) này.");
    }
    return { sourceType: "docx", text };
  }

  if (lowerName.endsWith(".pdf") || file.type === "application/pdf") {
    const { text } = await extractText(new Uint8Array(arrayBuffer), {
      mergePages: true,
    });
    const cleaned = text.trim();
    if (cleaned.length < 15) {
      throw new Error(
        "File PDF này có thể là bản scan dạng ảnh (chưa có lớp chữ). Tính năng OCR cho PDF scan sẽ được bổ sung ở Giai đoạn 4, hoặc bạn hãy dán trực tiếp văn bản vào ô bên dưới."
      );
    }
    return { sourceType: "pdf", text: cleaned };
  }

  throw new Error(
    "Ở Bước 1.5 hiện hỗ trợ file .txt, .docx và .pdf (dạng text). Các định dạng Excel, PowerPoint, ảnh scan OCR sẽ được mở ở Giai đoạn 4."
  );
}

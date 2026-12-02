import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { analyzeDocumentSafely } from "@/lib/ai";
import { extractTextFromUploadedFile } from "@/lib/parsers/extract-text";
import { chunkText } from "@/lib/text-chunker";
import { upsertVocabularyAndOccurrence } from "@/lib/vocabulary-service";
import type { LanguageCode, SectionType, SourceType } from "@/types/database";

const VALID_SECTIONS: SectionType[] = [
  "video_learning",
  "hsk_exam",
  "work_chinese",
  "personal_library",
];

const SECTION_LABELS: Record<SectionType, string> = {
  video_learning: "Video Learning",
  hsk_exam: "HSK & Exam Prep",
  work_chinese: "Work Chinese (Công ty)",
  personal_library: "Personal Library",
};

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const rawSection = String(formData.get("section") || "personal_library");
    const section: SectionType = VALID_SECTIONS.includes(
      rawSection as SectionType
    )
      ? (rawSection as SectionType)
      : "personal_library";

    const title = String(formData.get("title") || "").trim();
    const rawLang = String(formData.get("language") || "zh");
    const language: LanguageCode =
      rawLang === "en" || rawLang === "mixed" ? rawLang : "zh";
    const hskLevel = String(formData.get("hskLevel") || "").trim() || null;
    const isConfidential = String(formData.get("isConfidential")) === "true";
    const pastedText = String(formData.get("rawText") || "").trim();
    const uploadedFile = formData.get("file");

    let sourceType: SourceType = "text";
    let contentText = pastedText;
    let fileToUpload: File | null = null;

    if (uploadedFile instanceof File && uploadedFile.size > 0) {
      fileToUpload = uploadedFile;
      const extracted = await extractTextFromUploadedFile(uploadedFile);
      sourceType = extracted.sourceType;
      contentText = pastedText
        ? `${pastedText}\n\n${extracted.text}`
        : extracted.text;
    }

    if (!title) {
      return NextResponse.json(
        { error: "Vui lòng nhập tiêu đề tài liệu." },
        { status: 400 }
      );
    }

    if (!contentText) {
      return NextResponse.json(
        { error: "Vui lòng dán nội dung văn bản hoặc chọn file hợp lệ." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const workspaceType = section === "work_chinese" ? "work" : "personal";

    const { data: source, error: insertSourceErr } = await supabase
      .from("sources")
      .insert({
        user_id: ctx.userId,
        section,
        workspace_type: workspaceType,
        is_confidential: isConfidential,
        source_type: sourceType,
        title,
        raw_content: contentText,
        language,
        hsk_level: hskLevel,
        processing_status: isConfidential ? "confirmed" : "processing",
        metadata: {
          original_filename: fileToUpload?.name ?? null,
          char_count: contentText.length,
        },
      })
      .select()
      .single();

    if (insertSourceErr || !source) {
      return NextResponse.json(
        { error: insertSourceErr?.message || "Không thể lưu tài liệu." },
        { status: 500 }
      );
    }

    // Lưu file gốc lên Supabase Storage (nếu có upload file)
    if (fileToUpload) {
      const safeFileName = fileToUpload.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const storagePath = `${ctx.userId}/${source.id}/${safeFileName}`;
      const buffer = Buffer.from(await fileToUpload.arrayBuffer());
      const { error: uploadErr } = await supabase.storage
        .from("learning-materials")
        .upload(storagePath, buffer, {
          contentType: fileToUpload.type || "application/octet-stream",
          upsert: true,
        });

      if (!uploadErr) {
        await supabase
          .from("sources")
          .update({ storage_path: storagePath })
          .eq("id", source.id);
      }
    }

    // Chia đoạn (Chunking)
    const chunks = chunkText(contentText, 4000);
    if (chunks.length > 0) {
      await supabase.from("source_chunks").insert(
        chunks.map((chunk, idx) => ({
          user_id: ctx.userId,
          source_id: source.id,
          chunk_index: idx,
          content: chunk,
        }))
      );
    }

    // CỔNG BẢO MẬT TUYỆT ĐỐI CHO TÀI LIỆU MẬT CÔNG TY
    if (isConfidential) {
      return NextResponse.json(
        {
          sourceId: source.id,
          aiSkippedBecauseConfidential: true,
          vocabAdded: 0,
          message:
            "Đã lưu tài liệu mật an toàn. Hệ thống đã chặn tuyệt đối việc gửi nội dung lên AI đám mây — bạn có thể thêm từ vựng thủ công ngay bên trong bài học.",
        },
        { status: 201 }
      );
    }

    // Nếu không phải tài liệu mật -> Gửi AI Abstraction Layer bóc tách
    try {
      const textForAI =
        contentText.length > 12000
          ? `${contentText.slice(0, 12000)}\n\n[...tài liệu đã được rút gọn phần đầu để phân tích nhanh]`
          : contentText;

      const aiResult = await analyzeDocumentSafely({
        title,
        content: textForAI,
        language,
        hskLevel,
        sectionContext: SECTION_LABELS[section],
        isConfidential: false,
        preferredProvider: ctx.profile?.preferred_ai_provider,
      });

      await supabase
        .from("sources")
        .update({
          summary: aiResult.summary || null,
          processing_status: "completed",
        })
        .eq("id", source.id);

      if (aiResult.extracts.length > 0) {
        await supabase.from("source_extracts").insert(
          aiResult.extracts.map((ex) => ({
            user_id: ctx.userId,
            source_id: source.id,
            extract_type: ex.extract_type,
            content: ex.content,
            pinyin: ex.pinyin,
            meaning_vi: ex.meaning_vi,
            note: ex.note,
          }))
        );
      }

      if (aiResult.grammar.length > 0) {
        await supabase.from("grammar_notes").insert(
          aiResult.grammar.map((g) => ({
            user_id: ctx.userId,
            source_id: source.id,
            workspace_type: workspaceType,
            pattern: g.pattern,
            explanation_vi: g.explanation_vi,
            examples: g.examples,
          }))
        );
      }

      let vocabAdded = 0;
      const contextNote = `${SECTION_LABELS[section]} · ${title}`;

      for (const vocab of aiResult.vocabulary) {
        await upsertVocabularyAndOccurrence({
          supabase,
          userId: ctx.userId,
          sourceId: source.id,
          contextNote,
          isConfidentialSource: false,
          item: vocab,
        });
        vocabAdded += 1;
      }

      return NextResponse.json(
        {
          sourceId: source.id,
          aiSkippedBecauseConfidential: false,
          vocabAdded,
          message: `Đã lưu tài liệu và AI bóc tách thành công ${vocabAdded} từ vựng vào Kho Trung Tâm.`,
        },
        { status: 201 }
      );
    } catch (aiErr) {
      await supabase
        .from("sources")
        .update({ processing_status: "draft" })
        .eq("id", source.id);

      const errMessage =
        aiErr instanceof Error ? aiErr.message : "Lỗi phân tích AI.";

      return NextResponse.json(
        {
          sourceId: source.id,
          aiSkippedBecauseConfidential: false,
          vocabAdded: 0,
          warning: errMessage,
          message:
            "Đã lưu tài liệu vào hệ thống, nhưng AI chưa phân tích được (bạn vẫn có thể thêm từ vựng thủ công hoặc kiểm tra GEMINI_API_KEY).",
        },
        { status: 201 }
      );
    }
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Không thể xử lý tài liệu.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

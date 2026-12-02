import { SectionWorkspace } from "@/components/SectionWorkspace";

export default function VideoSectionPage() {
  return (
    <SectionWorkspace
      section="video_learning"
      title="Video Learning"
      subtitle="RedNote (Xiaohongshu) · Bilibili · YouTube · File Video/Audio"
      description="Phân khu học qua video thực tế với phụ đề tương tác, bấm câu phát đúng mốc thời gian và từ điển chuyên ngành."
      phaseNote="Tính năng nạp link/file video và Subtitle Editor sẽ được xây dựng hoàn chỉnh ở Giai đoạn 2."
      allowTextImport={false}
    />
  );
}

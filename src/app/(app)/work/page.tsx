import { SectionWorkspace } from "@/components/SectionWorkspace";

export default function WorkSectionPage() {
  return (
    <SectionWorkspace
      section="work_chinese"
      title="Work Chinese"
      subtitle="SOP · Quy trình kiểm tra · Tiêu chuẩn kỹ thuật · Phòng thí nghiệm"
      description="Không gian tách biệt hoàn toàn cho tài liệu công việc. Khi bật cờ Bảo mật (is_confidential), hệ thống chặn tuyệt đối việc gửi nội dung lên API AI bên ngoài."
      phaseNote="Ở Bước 1.5, bạn sẽ có thể nhập tài liệu công ty với công tắc Bảo mật nội bộ và tự thêm từ vựng thủ công an toàn."
      isWorkSection
    />
  );
}

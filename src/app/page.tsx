import {
  BookOpen,
  Briefcase,
  FolderHeart,
  Languages,
  ShieldCheck,
  Video,
} from "lucide-react";

const SECTIONS = [
  {
    title: "Video Learning",
    subtitle: "RedNote · Bilibili · YouTube",
    description:
      "Học qua video thực tế với phụ đề tương tác, bấm câu phát chuẩn mốc thời gian.",
    icon: Video,
    badge: "Giai đoạn 2",
    accent: "bg-rose-50 text-rose-600 border-rose-200",
  },
  {
    title: "HSK & Exam Prep",
    subtitle: "Giáo trình HSK · Sách Tinh Giản · Đề thi",
    description:
      "Quản lý bài học theo cấp độ HSK, bóc tách từ vựng và ngữ pháp trọng tâm.",
    icon: BookOpen,
    badge: "Giai đoạn 1",
    accent: "bg-emerald-50 text-emerald-600 border-emerald-200",
  },
  {
    title: "Work Chinese",
    subtitle: "SOP · Quy trình · Tài liệu nội bộ",
    description:
      "Không gian tách biệt có cờ bảo mật chặn gửi tài liệu mật lên AI bên ngoài.",
    icon: Briefcase,
    badge: "Bảo mật cao",
    accent: "bg-amber-50 text-amber-700 border-amber-200",
  },
  {
    title: "Personal Library",
    subtitle: "Kho Từ Vựng Trung Tâm · Sổ tay cá nhân",
    description:
      "Gom mọi từ vựng Tiếng Trung & Tiếng Anh về 1 kho duy nhất liên kết đa nguồn.",
    icon: FolderHeart,
    badge: "Giai đoạn 1",
    accent: "bg-indigo-50 text-indigo-600 border-indigo-200",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
              <Languages className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                My Language Lab
              </h1>
              <p className="text-xs text-slate-500">
                Tiếng Trung trọng tâm · Hỗ trợ Tiếng Anh
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Bước 1.1 Sẵn sàng
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Giai đoạn 1 · Nền móng dự án
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Khung ứng dụng Next.js đã khởi tạo thành công
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
            Hệ thống đã sẵn sàng với Next.js App Router, TypeScript, Tailwind CSS
            và bộ kiểu dữ liệu chuẩn cho cả Tiếng Trung (Pinyin) lẫn Tiếng Anh
            (IPA). Bước tiếp theo chúng ta sẽ kết nối Supabase để bật đăng nhập
            Whitelist 5 tài khoản.
          </p>
        </section>

        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          {SECTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${item.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                      {item.badge}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-slate-500">
                    {item.subtitle}
                  </p>
                  <p className="mt-2.5 text-sm leading-6 text-slate-600">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}

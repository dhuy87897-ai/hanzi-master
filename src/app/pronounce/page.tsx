import { Mic, Info } from "lucide-react";

import { PronunciationLab } from "@/components/pronounce/PronunciationLab";
import { Surface } from "@/components/ui/Surface";

export const metadata = { title: "Luyện phát âm · Hanzi Master" };

export default function PronouncePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 lg:py-12">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-ink-900">Luyện phát âm</h1>
        <p className="mt-1 max-w-2xl text-ink-500">
          Ghi âm câu tiếng Trung (zh-CN). Hệ thống đo cao độ theo thời gian thực bằng Web Audio API,
          nhận dạng giọng nói, đối chiếu từng âm tiết và chấm 4 thanh điệu.
        </p>
      </header>

      <Surface className="mb-5 border-brand-200 bg-brand-50/40">
        <p className="flex items-start gap-2 text-sm text-ink-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
          <span>
            <strong className="font-semibold text-ink-800">Cách dùng:</strong> chọn cấp HSK → nhấn mic → đọc câu
            một lần tự nhiên → nhấn dừng. Âm thanh được phân tích ngay trên máy của bạn; chỉ khi trình
            duyệt không hỗ trợ Web Speech API thì bản ghi mới được gửi lên máy chủ để chuyển đổi
            (Whisper/Azure). Hãy tránh nói ồn và đặt micro cách miệng khoảng 15 cm.
          </span>
        </p>
      </Surface>

      <PronunciationLab />

      <p className="mt-8 flex items-center justify-center gap-1.5 text-xs text-ink-400">
        <Mic className="h-3.5 w-3.5" />
        Dùng được trên Chrome/Edge (bật mic) và Safari iOS 14.5+.
      </p>
    </div>
  );
}

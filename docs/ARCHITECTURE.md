# Kiến trúc Hanzi Master

> Ứng dụng học tiếng Trung giao tiếp kết hợp ôn thi HSK 1–4, có nhận diện giọng nói và phát hiện lỗi phát âm theo thời gian thực.

---

## 1. Nguyên tắc thiết kế

| Nguyên tắc | Hệ quả trong code |
|---|---|
| **Chạy được ngay, không cần API key** | Toàn bộ tính năng cốt lõi dùng Web Speech API + Web Audio API ở client. Whisper/Azure chỉ là *adapter thay thế* (optional), qua interface chung. |
| **Phân tầng nghiệp vụ tách khỏi UI** | `src/core/` không import React. UI chỉ đọc dữ liệu qua `src/core/data/index.ts`. Đổi nguồn dữ liệu không phải sửa component. |
| **Tiếng Trung là mục tiêu, không phải phụ lệ** | Mọi màn hình hiển thị chữ Hán + pinyin + nghĩa, và cho phép **tắt pinyin/nghĩa** để luyện phản xạ nghe–đọc. |
| **Phản hồi tức thời, không chờ server** | Phân tích thanh điệu chạy trên máy người dùng → độ trễ dưới 100 ms, hoạt động cả offline. |
| **Tiếng Việt là ngôn ngữ giao diện** | Toàn bộ UI, chú thích code và thông báo lỗi viết bằng tiếng Việt. |

---

## 2. Công nghệ đề xuất & lý do chọn

| Lớp | Công nghệ | Lý do |
|---|---|---|
| Framework | **Next.js 15 (App Router)** + React 19 | SSR/SSG cho trang nội dung tĩnh, route API cho proxy tới Whisper/Azure, hỗ trợ PWA dễ dàng, chạy được trên Vercel/Node/Docker. |
| Ngôn ngữ | **TypeScript 5.7** (strict) | Ràng buộc chặt kiểu dữ liệu cho `HSKWord`, `Scenario`, `PronunciationResult` — tránh lỗi khi mở rộng dữ liệu. |
| Styling | **Tailwind CSS 3.4** + design token | Nhanh, responsive-first (mobile-first), dễ tạo design system nhất quán. |
| State client | **Zustand + persist** | Nhẹ, không cần Provider, persist vào `localStorage` làm sẵn tiến độ. |
| State offline (mở rộng) | **Dexie (IndexedDB)** | Lưu bản ghi âm, cache từ vựng lớn, hàng nghìn thẻ SRS mà không lo quota `localStorage`. |
| ASR (mặc định) | **Web Speech API** (`SpeechRecognition`, `lang=zh-CN`) | Có sẵn, miễn phí, hoạt động offline trên Chrome/Edge Android; đủ để đối chiếu văn bản. |
| ASR (nâng cao) | **Whisper API** qua route `/api/transcribe` | Chính xác hơn nhiều, đặc biệt với giọng Việt học tiếng Trung; chạy server-side nên không lộ key. |
| Chấm phát âm (mặc định) | **Web Audio API + YIN** | Tự tính F0 (tần số cơ bản) theo thời gian thực → suy ra 4 thanh điệu, không tốn phí, offline. |
| Chấm phát âm (nâng cao) | **Azure Pronunciation Assessment** | Điểm chính xác âm tiết ở mức thương mại; dùng qua adapter cùng interface. |
| TTS | **SpeechSynthesis** (`zh-CN`, `rate` 0.5–1.0) | Miễn phí, có giọng chuẩn; hỗ trợ phát chậm để người học nghe rõ. |
| Trực quan hoá | **SVG thuần** (không thư viện chart) | Bảng đường cong cao độ và sóng âm thanh đơn giản, nhẹ, tự kiểm soát hoàn toàn. |
| Kiểm thử dữ liệu | **tsx + script validate** | CI kiểm tra trùng ID, thiếu pinyin, sai cấp HSK, sai số thanh. |

**Quyết định quan trọng:** không phụ thuộc framework audio nào. Toàn bộ chuỗi xử lý tín hiệu viết tay bằng `Float32Array` + `OfflineAudioContext` để kiểm soát độ trễ và chạy được trên mọi trình duyệt hiện đại.

---

## 3. Kiến trúc tầng

`@
┌──────────────────────────────────────────────────────────────┐
│  TẦNG TRÌNH BÀY (src/app, src/components)                    │
│  Next.js App Router · Tailwind · không chứa logic nghiệp vụ  │
└───────────────▲──────────────────────────────────────────────┘
                │ chỉ đọc dữ liệu & gọi hàm thuần
┌───────────────┴──────────────────────────────────────────────┐
│  TẦNG NGHIỆP VỤ (src/core)                                   │
│  ┌──────────────┐ ┌──────────────┐ ┌───────────────────────┐ │
│  │ data/        │ │ srs/         │ │ audio/ · speech/      │ │
│  │ HSK 1–4      │ │ lặp lại ngắt │ │ scoring/             │ │
│  │ hội thoại    │ │ quãng (SM-2) │ │ hooks/               │ │
│  └──────────────┘ └──────────────┘ └───────────────────────┘ │
│  ┌──────────────┐ ┌──────────────┐ ┌───────────────────────┐ │
│  │ types/       │ │ store/       │ │ utils (pinyin, hsk)   │ │
│  └──────────────┘ └──────────────┘ └───────────────────────┘ │
└───────────────▲──────────────────────────────────────────────┘
                │ gọi HTTP
┌───────────────┴──────────────────────────────────────────────┐
│  TẦNG DỊCH VỤ (src/app/api) — tùy chọn                      │
│  /api/transcribe (Whisper) · /api/pronounce (Azure)          │
│  /api/roleplay (LLM) — tu fallback ve kich ban co san         │
│  Route handler chỉ làm proxy + chuẩn hoá lỗi, không chứa    │
│  logic học thuật.                                             │
└──────────────────────────────────────────────────────────────┘
`@

Quy tắc phụ thuộc: `app → core` (một chiều). `core` **không** import từ `app` hay `components`.

---

## 4. Cấu trúc thư mục

`@
hanzi-master/
├── docs/
│   ├── ARCHITECTURE.md          ← tài liệu này
│   └── screenshots/              ← ảnh kiểm thử giao diện
├── scripts/
│   ├── validate-data.ts          ← kiểm tra chất lượng dữ liệu HSK
│   ├── dedupe-data.py            ← loại trùng từ trong bộ dữ liệu
│   ├── fill-examples.py          ← bổ sung ví dụ cho từ còn thiếu
│   ├── screenshot.py             ← chụp ảnh UI tự động (Playwright)
│   └── e2e-pronunciation.py      ← kiểm thử E2E ghi âm & chấm điểm
├── src/
│   ├── app/
│   │   ├── layout.tsx            ← root layout + AppShell
│   │   ├── globals.css           ← token màu, font Hán, animation
│   │   ├── page.tsx              ← trang chủ / dashboard
│   │   ├── chat/
│   │   │   ├── page.tsx          ← danh sách kịch bản
│   │   │   └── [id]/page.tsx     ← khung chat roleplay
│   │   ├── manifest.ts         ← manifest PWA (cài đặt, offline)
│   │   ├── apple-icon.png      ← icon iOS
│   │   ├── hsk/
│   │   │   ├── page.tsx          ← 4 cấp HSK
│   │   │   └── [level]/
│   │   │       ├── page.tsx      ← duyệt từ + ngữ pháp cấp đó
│   │   │       ├── flashcards/   ← phiên ôn SRS
│   │   │       └── quiz/         ← bài luyện trắc nghiệm
│   │   ├── pronounce/page.tsx    ← phòng lab luyện phát âm
│   │   ├── progress/page.tsx     ← thống kê tiến độ
│   │   └── api/
│   │       ├── transcribe/route.ts  ← proxy Whisper
│   │       ├── pronounce/route.ts   ← proxy Azure Pronunciation Assessment
│   │       └── roleplay/route.ts    ← proxy LLM cho AI roleplay
│   ├── components/
│   │   ├── layout/AppShell.tsx   ← nav desktop + tab bar mobile
│   │   ├── hanzi/HanziText.tsx   ← chữ Hán + pinyin + nghĩa (bật/tắt)
│   │   ├── hsk/WordBrowser.tsx   ← duyệt từ, lọc, đánh dấu đã học
│   │   ├── hsk/FlashcardSrs.tsx  ← phiên ôn SRS (4 mức chấm)
│   │   ├── hsk/QuizEngine.tsx    ← 5 dạng câu hỏi ngẫu nhiên
│   │   ├── chat/ScenarioPlayer.tsx ← khung chat + TTS + trả lời bằng giọng nói
│   │   ├── chat/VoiceReply.tsx   ← ghi âm trong chat, chấm điểm phát âm
│   │   ├── chat/AiChat.tsx      ← chế độ hội thoại AI (nhập liệu + giọng nói)
│   │   ├── pronounce/PronunciationLab.tsx ← phòng lab phát âm
│   │   ├── pronounce/RecordingPanel.tsx   ← nút mic, đồng hồ, mức âm
│   │   ├── pronounce/ToneContourChart.tsx ← biểu đồ đường cong cao độ (SVG)
│   │   ├── pronounce/SyllableScoreGrid.tsx ← lưới điểm từng âm tiết
│   │   ├── pronounce/FeedbackPanel.tsx    ← lỗi phát hiện + gợi ý sửa
│   │   ├── progress/PronunciationHistory.tsx ← sparkline điểm phát âm
│   │   └── ui/Surface.tsx        ← Card, StatTile, ProgressBar, SectionTitle
│   ├── core/
│   │   ├── types/                ← HSK, conversation, pronunciation, progress
│   │   ├── data/
│   │   │   ├── hsk/
│   │   │   │   ├── schema.ts     ← defineLevel(): tuple → HSKWord
│   │   │   │   ├── level1..4.ts  ← 628 từ vựng
│   │   │   │   ├── sentences.ts  ← 67 câu mẫu
│   │   │   │   └── grammar.ts    ← 32 điểm ngữ pháp
│   │   │   ├── conversations/
│   │   │   │   ├── beginner.ts   ← 6 kịch bản HSK 1–2
│   │   │   │   ├── advanced.ts   ← 5 kịch bản HSK 3–4
│   │   │   │   └── index.ts
│   │   │   └── index.ts          ← điểm truy cập duy nhất
│   │   ├── srs/spaced-repetition.ts  ← SM-2 biến thể
│   │   ├── store/progress.ts        ← Zustand + persist
│   │   ├── hooks/usePronunciation.ts ← điều phối toàn bộ chuỗi ghi âm → chấm điểm
│   │   ├── audio/
│   │   │   ├── recorder.ts          ← MediaRecorder + AudioWorklet/ScriptProcessor
│   │   │   ├── resample.ts          ← resample 16 kHz, PCM16 ↔ Float32
│   │   │   ├── wav.ts               ← đóng gói WAV cho API server
│   │   │   ├── pitch.ts             ← YIN + đường cong F0 + lọc median
│   │   │   ├── segment.ts           ← VAD + tách âm tiết + chuẩn hoá số âm tiết
│   │   │   └── tone.ts              ← phân loại thanh 1/2/3/4 + thanh nhẹ
│   │   ├── speech/
│   │   │   ├── asr.ts               ← Web Speech (live) + Whisper (batch)
│   │   │   └── tts.ts               ← SpeechSynthesis, chọn giọng zh-CN, tốc độ chậm
│   │   ├── chat/roleplay.ts        ← client AI roleplay + prompt hệ thống
│   │   └── scoring/
│   │       ├── alignment.ts         ← căn chỉnh âm tiết 1-1 (Needleman–Wunsch)
│   │       ├── score.ts             ← chấm điểm + sinh lỗi/gợi ý tiếng Việt
│   │       └── target.ts            ← dựng âm tiết chuẩn từ chữ Hán + pinyin
│   └── lib/
│       ├── pinyin.ts              ← stripTones, detectTone, similarity, Levenshtein
│       └── utils.ts               ← cn(), clamp, formatPercent
├── package.json · tsconfig.json · tailwind.config.ts · next.config.ts
└── .env.example
`@

---

## 5. Mô hình dữ liệu chính

### 5.1. Từ vựng (HSK 1–4)

Dữ liệu được viết dạng **tuple** cho gọn, rồi chuẩn hoá tự động:

`@ts
// src/core/data/hsk/schema.ts
type WordTuple = [zh, py, vi, pos, exZh?, exPy?, exVi?];

defineLevel(2, rows)  // → HSKWord[] với id, pyPlain, tone được sinh tự động
`@

`HSKWord` mang các trường phục vụ **phát âm** ngay từ đầu:
- `pyPlain`: pinyin bỏ dấu — dùng để so khớp với kết quả ASR (Web Speech trả về pinyin không dấu hoặc chữ Hán).
- `tone`: số thanh 1/2/3/4 hoặc 0 (thanh nhẹ) — dùng làm *ground truth* khi chấm thanh điệu.

### 5.2. Kịch bản hội thoại

`Scenario` gồm: `opening` (lời mở đầu của AI), `lines[]` (lượt thoại mẫu), `suggestedReplies[]` (câu trả lời gợi ý kèm phân loại *grammar/vocab/culture/strategy*), và `keyWords[]`.
Mỗi `DialogueLine` có thể kèm `grammarNote` / `vocabNote` hiển thị inline trong chat.

### 5.3. Kết quả chấm phát âm

`@ts
interface PronunciationResult {
  target: string;
  transcript: string;
  overallScore: number;    // 0–100
  accuracyScore: number;   // độ đúng âm tiết
  fluencyScore: number;    // độ trôi chảy
  toneScore: number;       // độ đúng thanh điệu
  syllables: SyllableScore[];  // verdicts: correct | close | wrong | missed | extra
  issues: string[];
  tips: string[];
  notes?: string[];        // ghi chú phương pháp chấm (vd: thiếu ASR)
  pitchContour: PitchPoint[];  // đường cong F0 để vẽ biểu đồ
  engine: "web-speech" | "whisper" | "azure";
}
`@

---

## 6. Module nhận diện giọng nói & phát âm

### 6.1. Pipeline

`@
🎙 getUserMedia(16kHz mono)
   └─▶ AudioWorklet / ScriptProcessor  ──▶ bộ đệm Float32
        └─▶ [A] Phân tích cao độ (YIN)  ──▶ mảng F0 theo thời gian
        └─▶ [B] Tách âm tiết           ──▶ mốc thời gian từng âm tiết
        └─▶ [C] ASR                     ──▶ "你好" hoặc "ni hao"
        └─▶ [D] Căn chỉnh âm tiết       ──▶ ghép âm tiết nguồn ↔ âm tiết đích
             └─▶ [E] Chấm điểm          ──▶ PronunciationResult
`@

### 6.2. [A] Trích cao độ — thuật toán YIN

YIN (de Cheveigné & Kawahara, 2002) cho độ chính xác cao hơn autocorrelation ở vùng tần số thấp, rẻ hơn và ổn định với giọng nữ (F0 cao) và giọng nam (F0 thấp).

1. Tính autocorrelation rỗng `r(tau)` cho từng frame (1024 mẫu, cửa sổ Hann, bước 160 mẫu = 10 ms).
2. Hàm khác biệt `d(tau) = r(tau) - (1/tau) * sum(r(j), j=1..tau)`.
3. Chọn `tau` đầu tiên có `d(tau) < threshold` (0.15) và đạt cực đại cục bộ → `F0 = sampleRate / tau`.
4. Nội suy bằng parabolic peak, lọc median 5 điểm để lo nhiễu.
5. Chỉ giữ frame có năng lượng vượt ngưỡng → loại đoạn im lặng.

### 6.3. [B] Tách âm tiết

Mỗi chữ Hán = 1 âm tiết. Dùng kết hợp:
1. **Khoảng lặng năng lượng**: ngưỡng năng lượng tương đối, tìm đoạn có `F0 = null` hoặc năng lượng thấp kéo dài ≥ 55 ms.
2. **Đỉnh F0 cục bộ**: mỗi âm tiết có ít nhất một đỉnh F0.
3. **Đối chiếu với chuỗi mục tiêu**: nếu số âm tiết tách ra khác số âm tiết chuẩn, dùng **DTW** để cắt lại theo tỷ lệ thời lượng của pinyin mục tiêu.

### 6.4. [C] Nhận dạng giọng nói — chiến lược 3 tầng

| Tầng | Công nghệ | Khi nào dùng | Chi phí |
|---|---|---|---|
| 1 | **Web Speech API** (`zh-CN`) | Mặc định, real-time, kết quả hiển thị ngay | 0 |
| 2 | **Whisper API** qua `/api/transcribe` | Khi Web Speech không có (iOS Safari, Firefox) hoặc cần độ chính xác cao | theo quota |
| 3 | **Azure Pronunciation Assessment** | Khi cần điểm chuẩn hoá theo chuẩn công nghiệp | theo quota |

Cả 3 đi qua **interface chung**, nên UI không bao giờ biết đang dùng engine nào:

`@ts
interface SpeechRecognizer {
  recognize(audio: Blob, opts: { target: string }): Promise<{ transcript: string; engine: string }>;
}
`@

### 6.5. [D] Căn chỉnh âm tiết (nơi quyết định độ chính xác)

Kết quả ASR có thể bỏ sót, thêm hoặc nhầm âm tiết. Dùng **căn chỉnh âm tiết 1-1 bằng dynamic programming** (Needleman–Wunsch, cùng họ với DTW nhưng có phạt bỏ sót rõ ràng), với chi phí giữa hai âm tiết:

`@
cost(a, b) = 1 - pinyinSimilarity(a.py, b.py)
`@

`pinyinSimilarity`: 1 - editDistance(không dấu) / max(len) (đã có sẵn trong `src/lib/pinyin.ts`).

Kết quả căn chỉnh cho biết âm tiết nào **đúng**, **gần đúng**, **sai**, **bỏ sót**, **thừa**. Mỗi âm tiết chuẩn chỉ ghep với **một** âm tiết nhận diện và ngược lại; âm tiết bị bỏ qua giữ giá trị `-1` để báo lỗi *bỏ sót* / *thừa* một cách chính xác (chi tiết ở mục 15.4).

### 6.6. [E] Chấm thanh điệu

Với mỗi âm tiết đã căn chỉnh, lấy chuỗi F0 trong khoảng thời gian của âm tiết, chuẩn hoá theo cao độ trung vị của cả câu (`z-score`), rồi phân loại:

| Thanh | Dấu hiệu trên đường cong F0 chuẩn hoá | Quy tắc phân loại |
|---|---|---|
| 1 — ngang | cao, phẳng | F0 cao và độ dốc xấp xỉ 0 |
| 2 — lên | thấp → cao | F0 cuối > F0 đầu + ngưỡng, và F0 đầu thấp |
| 3 — trầm | cao → thấp → cao | Có điểm lõm giữa, F0 cuối xấp xỉ F0 đầu |
| 4 — hạ | cao → thấp | F0 cuối < F0 đầu - ngưỡng |
| 0 — nhẹ | thấp, ngắn, biên độ nhỏ | Biên độ năng lượng dưới ngưỡng + thời lượng ngắn |

Cách thực hiện: resample đường cong về 5 điểm, bỏ xu hướng, rồi so RMSE với 5 mẫu hình thanh điệu; thêm điểm cho cao độ trung bình (thanh 3 thường thấp) và độ dài (thanh nhẹ ngắn).

### 6.7. Gợi ý sửa (tiếng Việt)

Sinh tự động từ loại lỗi phát hiện được, ví dụ:
- Sai thanh: “Bạn đọc 走 (zǒu) bằng thanh 3, hãy đọc thanh 4: zòu.”
- Bỏ sót âm tiết: “Bạn đã bỏ sót âm tiết 买 mǎi.”
- Thêm âm tiết: “Có một âm tiết thừa ở cuối.”
- Sai phụ âm đầu: “Phụ âm đầu nên là zh-, không phải z-.”

---

## 7. Hệ thống ôn tập lặp lại ngắt quãng (SRS)

Biến thể SM-2 trong `src/core/srs/spaced-repetition.ts`:
- **4 mức đánh giá**: 0 = quên hẳn, 1 = khó, 2 = đúng, 3 = dễ.
- **Ease factor** dao động trong `[1.3, 3.0]`; quên → giảm mạnh, “dễ” → tăng nhẹ.
- **Khoảng cách**: 1 → 3 → 7 → 14 → 30 → … ngày, nhân với ease, ghim trần 180 ngày.
- **Trạng thái học lại**: quên → xuất hiện lại sau 10 phút.
- Thẻ đạt ≥ 21 ngày → tính là **mature** (đã thuộc).

---

## 8. API routes

| Route | Method | Nhiệm vụ | Bảo mật |
|---|---|---|---|
| `/api/transcribe` | GET | Báo cho client biết máy chủ có chuyển đổi giọng nói (Whisper) hay không (không lộ key) | — |
| `/api/transcribe` | POST | Nhận audio (multipart) → trả transcript tiếng Trung qua Whisper | API key chỉ nằm ở server |
| `/api/pronounce` | POST | Chấm phát âm chuyên sâu qua Azure (file WAV + reference text) | API key chỉ nằm ở server |
| `/api/roleplay` | GET | Báo cho client biết AI roleplay có dùng được không (không lộ key) | — |
| `/api/roleplay` | POST | Sinh lượt nói tiếp theo của nhân viên AI (OpenAI-compatible) | API key chỉ nằm ở server |
| `/api/tts` | GET | Báo cho client biết máy chủ có phát âm (TTS) hay không (không lộ key) | — |
| `/api/tts` | POST | Sinh file audio tiếng Trung (mp3/wav) từ văn bản | API key chỉ nằm ở server |

Mọi route: validate input, giới hạn kích thước file (≤ 10 MB), trả lỗi có mã rõ ràng (400/413/502/503).

---

## 9. Chiến lược dữ liệu & mở rộng

- **Tách riêng định dạng và logic**: `defineLevel()` sinh `id`, `pyPlain`, `tone`. Thêm 10.000 từ chỉ cần thêm tuple, không sửa logic.
- **Bộ dữ liệu mẫu hiện có**: 734 từ (HSK1 190 · HSK2 167 · HSK3 181 · HSK4 196) · 67 câu · 32 điểm ngữ pháp · 11 kịch bản.
- **Kiểm tra chất lượng tự động**: `npm run data:validate` — bắt trùng ID, từ trùng cấp, thiếu pinyin/nghĩa, sai số thanh, kịch bản thiếu lượt thoại.
- **Mở rộng theo hướng**: nhập từ vựng từ file JSON/CSV bên ngoài qua `src/core/data/import/` (không commit dữ liệu bản quyền vào repo).

---

## 10. Hiệu năng, mobile & khả năng tiếp cận

- **Responsive-first**: duyệt 1 cột trên mobile, 2–3 cột trên desktop; thanh tab dưới (mobile) ↔ sidebar (desktop).
- **PWA**: manifest + service worker cache tài nguyên tĩnh → dùng được khi offline.
- **An toàn về riêng tư**: chỉ xin quyền microphone khi bấm nút ghi âm; audio mặc định **không** gửi lên server.
- **Khả năng tiếp cận**: tương phản ≥ 4.5:1, nhãn `aria-label` cho nút icon, kích thước chạm ≥ 44 px, hỗ trợ `prefers-reduced-motion`.
- **Hiệu năng**: dữ liệu tĩnh được prerender, First Load JS khoảng 103 kB; module âm thanh chỉ nạp khi vào màn hình phát âm.

---

## 11. Lộ trình triển khai 4 phần

| Phần | Nội dung | Trạng thái |
|---|---|---|
| **1. Kiến trúc & cấu trúc** | Công nghệ, tầng, thư mục, pipeline âm thanh, model dữ liệu | Hoàn tất |
| **2. Dữ liệu HSK & hội thoại** | 628 từ, 67 câu, 32 điểm ngữ pháp, 11 kịch bản + validator | Hoàn tất |
| **3. Module phát âm** | Recorder, YIN, tách âm tiết, căn chỉnh 1-1, chấm 4 thanh, ASR adapter, TTS | Hoàn tất |
| **4. Giao diện hoàn chỉnh** | Flashcard SRS, bài tập trắc nghiệm/nghe, roleplay có mic, biểu đồ thanh điệu, XP/streak | Hoàn tất |

---

## 12. Kiểm thử & QA

| Loại | Công cụ | Quy ước |
|---|---|---|
| Kiểu dữ liệu | `tsc --noEmit` | Không lỗi |
| Lint | `next lint` (eslint-config-next) | Không lỗi |
| Chất lượng dữ liệu | `npm run data:validate` | 0 lỗi, 0 cảnh báo |
| Build | `npm run build` | 31 route sinh thành công |
| Smoke test | `next start` + `curl` | Tất cả route trả 200 |
| Ảnh giao diện | `scripts/screenshot.py` (Playwright) | Desktop 1280px + mobile 390px |
| Kiểm thử E2E | `scripts/e2e-pronunciation.py` | Ghi âm → phân tích → chấm điểm với mic giả |

---

## 13. Phần 3 & Phần 4 đã hiện thực (chi tiết kỹ thuật)

### 13.1. Chuỗi xử lý thực tế

`@
Bấm mic
  └─ getUserMedia(audio: { channelCount: 1, echoCancellation, noiseSuppression, autoGainControl: false })
      ├─ MediaRecorder  → Blob (phát lại / gửi server nếu cần)
      └─ AudioWorklet "pcm-capture" (fallback ScriptProcessorNode) → mảng Float32

Dừng ghi
  └─ Float32 → Int16 → Float32 (16 kHz)
      ├─ analyzePitchTrack()  → YIN theo khung 1024 mẫu, bước 160 mẫu (10 ms)
      ├─ segmentSyllables()   → VAD năng lượng + đỉnh F0 + chuẩn hoá số âm tiết
      ├─ classifyTone()       → 5 mẫu hình thanh điệu (1/2/3/4 + nhẹ)
      └─ ASR song song: Web Speech (live) → Whisper (nếu Web Speech không có)

Chấm điểm
  └─ dtwAlign()  (pinyin không dấu) → scorePronunciation()
      ├─ accuracyScore : độ tương đồng pinyin
      ├─ toneScore    : độ đúng thanh điệu
      ├─ fluencyScore : tốc độ nói + độ đầy đủ
      └─ issues[] / tips[] sinh bằng tiếng Việt
`@

### 13.2. Các quyết định kỹ thuật đáng lưu ý

| Vấn đề | Cách xử lý |
|---|---|
| **ASR không khả dụng** (Safari/Firefox, hoặc chưa cấu hình Whisper) | Chuyển sang chấm **chỉ theo thanh điệu**: ghep âm tiết theo thứ tự, sinh `notes` giải thích rõ cho người học. |
| **AudioWorklet không chạy** (Safari cũ) | Tự động fallback sang `ScriptProcessorNode`. |
| **Số âm tiết tách ra ≠ số âm tiết chuẩn** | `normalizeSyllableCount()` tách những đoạn dài / gộp đoạn ngắn cho khớp số âm tiết chuẩn. |
| **Web Speech trả về pinyin không dấu** hoặc chữ Hán | `splitTranscriptIntoSyllables()` nhận diện cả hai định dạng; đối chiếu dùng `similarity()` trên pinyin bỏ dấu. |
| **Lớp phủ animation chặn thao tác** | Vòng tròn “đang ghi” có `pointer-events-none` để nút Dừng vẫn bấm được (phát hiện qua kiểm thử E2E). |
| **Người học không có giọng `zh-CN`** | TTS tự fallback về giọng mặc định của hệ thống; có thể thêm route `/api/tts` nếu cần. |

### 13.3. Kiểm thử đã chạy

`@
npm run typecheck        → 0 lỗi
npm run build           → 31 route (trang tĩnh + 2 API route động)
npm run data:validate   → 0 lỗi, 0 cảnh báo
scripts/e2e-pronunciation.py (Playwright + mic giả)
  → ghi âm 3 s với thiết bị âm thanh giả của Chromium
  → dừng ghi → phân tích → chấm điểm → hiển thị điểm, lưới âm tiết, đường cong cao độ
  → phát hiện đúng: "Sai thanh điệu ở 你: cần thanh 3, bạn đọc thanh 1"
`@


---

## 14. AI Roleplay, PWA và mở rộng dữ liệu (vòng mở rộng)

### 14.1. AI Roleplay — nhân viên nói đưa theo tình huống

Tính năng này là **tu chọn**: toàn bộ sản phẩm vẫn chạy đầy đủ mà **không cần bất kỳ API key nào**. Người học chỉ được bật nút chuyển chế độ khi máy chủ xác nhận có AI.

| Chế độ | Nguồn lời nói | Cần key | Đặc điểm |
|---|---|---|---|
| **Kịch bản** (`scripted`) | `core/data/conversations/*` | Không | 11 tình huống soạn sẵn, có `suggestedReplies`, `grammarNote`, `vocabNote`; offline 100% |
| **AI** (`ai`) | `POST /api/roleplay` → API OpenAI-compatible | Có (`OPENAI_API_KEY`) | Nhân viên AI đóng vai theo tình huống, tự sinh lượt mới |

**Luồng xử lý:**

```
ScenarioPlayer
  └─ người học chọn chế độ (nút AI chỉ bật khi GET /api/roleplay báo available = true)
      └─ AiChat → requestAiReply(scenarioId, turns, userText)
          └─ POST /api/roleplay  (body: { scenarioId, userText, turns: 12 lượt gần nhất })
              └─ buildSystemPrompt(scenario) → system prompt ràng buộc ngôn ngữ + cấp HSK
                  └─ proxy tới { WHISPER_API_BASE | https://api.openai.com/v1 }/chat/completions
                      └─ ép trả JSON { zh, py, vi, note } (response_format: json_object)
                          └─ lỗi JSON → fallback: lấy dòng đầu làm `zh`
                              └─ 503 khi thiếu key → client tự quay lại kịch bản
```

**Bảo mật & an toàn:**

- Khóa API **chỉ tồn tại ở server** (`OPENAI_API_KEY` trong `.env.local`); client chỉ nhận boolean `available` từ `GET /api/roleplay`, không bao giờ thấy giá trị key.
- Endpoint `GET` không gọi ra ngoài; `POST` là route động (`force-dynamic`) nên không bị cache tĩnh.
- Ràng buộc đầu vào: `userText` cắt còn 300 ký tự, chỉ giữ tối đa 12 lượt, chỉ nhận `role` + `zh` từ client (server tự dựng lại lịch sử hội thoại).
- Đầu ra của mô hình bị làm sạch ký tự lạ và cắt còn 120 ký tự trước khi hiển thị; lỗi mạng trả `502` kèm thông báo tiếng Việt.
- Prompt ép mô hình trả **đúng JSON**, không thêm văn bản ngoài JSON; UI vẫn hiển thị đủ pinyin / nghĩa / góp ý như chế độ kịch bản.

**Cấu hình môi trường (tùy chọn):**

```bash
# .env.local — bỏ trống nếu chỉ dùng kịch bản có sẵn
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
WHISPER_API_BASE=https://api.openai.com/v1   # dùng chung cho Whisper và LLM
```

### 14.2. PWA — cài đặt và dùng offline

| Thành phần | Đường dẫn | Vai trò |
|---|---|---|
| Manifest | `src/app/manifest.ts` → `/manifest.webmanifest` | Tên app, màu thương hiệu, chế độ `standalone`, khung dọc, 3 biểu tượng PNG |
| Service worker | `public/sw.js` | Cache shell để mở app khi mất mạng |
| Đăng ký SW | `components/layout/ServiceWorkerRegistrar.tsx` | Đăng ký sau khi trang tải xong, chỉ ở production |
| Biểu tượng | `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `src/app/apple-icon.png` | Sinh bằng `scripts/make-icons.py` (không cần asset ngoài) |

**Chiến lược cache:**

- `navigate` (điều hướng trang): **network-first** → lỗi mạng thì rơi về cache → không có thì trả trang chủ đã cache.
- Tài nguyên tĩnh (JS/CSS/ảnh): **cache-first**, chỉ ghi cache khi response `ok` và `type` là `basic`.
- Request có query string bị bỏ qua để không cache nhầm các lời gọi API (`/api/transcribe`, `/api/pronounce`, `/api/roleplay`).
- Phiên bản cache `hanzi-master-v1`; khi kích hoạt, mọi cache cũ khác bị xoá để tránh tệp rác.
- `install` pre-cache shell: `/`, `/chat`, `/hsk`, `/pronounce`, `/progress`, biểu tượng.

Lưu ý: service worker **không** cache kết quả chấm điểm hay dữ liệu API — mọi tính năng cần mạng (AI roleplay, Whisper) vẫn báo lỗi rõ ràng thay vì hiển thị dữ liệu cũ.

### 14.3. Cân bằng và mở rộng dữ liệu

| Bộ dữ liệu | Số lượng | Ghi chú |
|---|---|---|
| Từ vựng HSK 1–4 | **734 từ** (190 / 167 / 181 / 196) | Mỗi từ đều có pinyin có dấu, nghĩa, ví dụ |
| Câu mẫu | 67 câu | Dùng cho dựng bài nói và đối chiếu |
| Điểm ngữ pháp | 32 điểm | Kèm ví dụ và ghi chú tiếng Việt |
| Kịch bản hội thoại | 11 kịch bản (6 sơ cấp + 5 nâng cao) | `grammarNote`, `vocabNote`, `suggestedReplies` |

Các script hỗ trợ trong `scripts/`: `dedupe-data.py` (loại trùng lặp), `fill-examples.py` (bổ sung ví dụ còn thiếu), `expand-hsk4.py` (mở rộng HSK 4 lên 196 từ). Mọi thay đổi dữ liệu đều phải qua `npm run data:validate` — hiện tại **0 lỗi, 0 cảnh báo**.

### 14.4. Kiểm thử vòng mở rộng

```
npm run typecheck        → 0 lỗi
npm run build           → 31 route + /manifest.webmanifest
npm run data:validate   → 0 lỗi, 0 cảnh báo (734 từ · 67 câu · 32 điểm · 11 kịch bản)
scripts/screenshot.py               → 10 ảnh (desktop + mobile) trong docs/screenshots/
scripts/e2e-pronunciation.py       → ghi âm → chấm điểm → đúng lỗi thanh điệu
scripts/e2e-ai-roleplay.py          → mock OpenAI-compatible: AI_REPLY_SHOWN=True, NOTE_SHOWN=True, 0 lỗi console
scripts/e2e-pwa.py                 → manifest hợp lệ, service worker active, 7 tài nguyên shell đã cache
```

Kịch bản kiểm thử AI **không cần key thật**: `scripts/mock-llm.js` dựng server OpenAI-compatible giả, sau đó chạy app với `OPENAI_API_KEY=test-key` và `WHISPER_API_BASE=http://127.0.0.1:3999/v1`.

Khi **không** có key, hành vi đã được kiểm chứng là: `GET /api/roleplay` báo `available` là `false` và `POST /api/roleplay` trả `503`, giao diện tự hiện thông báo và giữ nguyên chế độ kịch bản.

### 14.5. Cấu hình môi trường đầy đủ

```bash
# .env.local — TẤT CẢ đều tu chọn, app chạy được khi file này rỗng
OPENAI_API_KEY=        # bật AI roleplay + chấm bằng Whisper
OPENAI_MODEL=gpt-4o-mini
WHISPER_API_BASE=https://api.openai.com/v1
```

Không có biến nào ở trên, ứng dụng vẫn chạy đầy đủ tính năng: giao tiếp theo kịch bản, ôn HSK 1–4, chấm phát âm bằng Web Speech + Web Audio hoàn toàn trong trình duyệt.


---

## 15. Vòng mở rộng 2: kiểm thử tự động, TTS máy chủ và sổ từ vựng

### 15.1. Kiểm thử tự động cho lõi thuật toán

Trước đây phần cốt lõi (YIN · thanh điệu · căn chỉnh · SM-2) chỉ được kiểm chứng gián tiếp bằng E2E. Vòng này bổ sung **unit test** cho toàn bộ hàm thuần trong `src/core` và `src/lib`, chạy trong Node nên không cần trình duyệt.

| File test | Hàm được cover |
|---|---|
| `tests/pinyin.test.ts` | `stripTones`, `splitSyllable`, `levenshtein`, `similarity`, `detectTone` (4 thanh + thanh nhẹ) |
| `tests/tone.test.ts` | `classifyTone` (đường cong F0 tổng hợp cho 4 thanh + thanh nhẹ), `classifyToneForWord` |
| `tests/alignment.test.ts` | `alignSyllables` (khớp 1-1, bỏ sót, thừa), `syllableCost`, `parseTargetSyllables` |
| `tests/spaced-repetition.test.ts` | `createCard`, `scheduleCard` (SM-2), `isDue`, `getDueCards`, `summarizeDeck`, `buryCard` |
| `tests/data.test.ts` | `defineLevel`, tính toàn vẹn bộ dữ liệu HSK (số lượng, id, trùng lặp, `pyPlain`/`tone`), `searchWords` |

```bash
npm test          # vitest run  → 51 test / 5 file, chạy < 3 giây
npm run test:watch
```

Nguyên tắc: test chỉ phụ thuộc hàm thuần nên chạy được ở mọi môi trường; mọi thay đổi thuật toán đều phải giữ bộ test xanh.

### 15.2. TTS phía máy chủ (`/api/tts`)

Nhiều thiết bị không có giọng `zh-CN` trong Web Speech API, khiến nút “Nghe” im lặng. Route mới sinh audio từ máy chủ, client tự ưu tiên dùng và fallback tự động.

```
speakAsync(text, { rate })            (core/speech/tts.ts)
  └─ GET /api/tts  → { available, provider }   (kết quả cache trong phiên)
      ├─ available = true
      │   └─ POST /api/tts { text, speed } → audio/mpeg | audio/wav
      │       └─ new Audio(objectURL) → phát trong trình duyệt
      └─ available = false (hoặc lỗi mạng)
          └─ fallback: speak() dùng Web Speech API
```

| Nhà cung cấp | Điều kiện | Ghi chú |
|---|---|---|
| Azure Speech | `AZURE_SPEECH_KEY` (+ `AZURE_SPEECH_REGION`) | SSML + `X-Microsoft-OutputFormat`, ưu tiên cao nhất |
| OpenAI-compatible | `OPENAI_API_KEY` | `POST {base}/audio/speech`, model `gpt-4o-mini-tts` |
| Web Speech (client) | luôn luôn | fallback offline, không cần mạng |

Ràng buộc đầu vào: văn bản 1–500 ký tự, tốc độ 0.5–1.5, định dạng `mp3`/`wav`; thiếu key trả `503` kèm thông báo tiếng Việt; lỗi dịch vụ trả `502`.
### 15.3. Sổ từ vựng

Tính năng lưu từ để ôn lại — nối liền học từ và ôn tập SRS.

- **Store**: `savedWordIds: string[]` + `toggleSavedWord(id)` trong `core/store/progress.ts` (lưu cục bộ cùng tiến độ).
- **Nút sao**: mỗi thẻ từ trong `WordBrowser` có nút ★ để lưu/nhảy khỏi sổ.
- **Trang `/notebook`**: hai chế độ —
  - *Danh sách*: tìm kiếm, lọc theo cấp HSK, nghe / nghe chậm, đánh dấu đã học, xoá khỏi sổ.
  - *Ôn tập nhanh*: thẻ ghi nhớ (chữ Hán → bấm “Xem đáp án” → pinyin + nghĩa), đánh giá **Đã biết / Chưa biết**.
- **Gắn với SRS**: kết quả đánh giá trong chế độ ôn tập được ghi thẳng vào bộ `srsCards` (điểm 3 cho “Đã biết”, 0 cho “Chưa biết”), nên từ trong sổ vẫn được nhắc đúng lịch.

### 15.4. Ba lỗi thuật toán phát hiện nhờ bộ kiểm thử

Bộ unit test không chỉ bảo vệ code cũ mà còn chỉ ra ba lỗi thật, đã sửa ở lõi (không nới lỏng test):

| Lỗi | Nguyên nhân | Đã sửa |
|---|---|---|
| Căn chỉnh âm tiết gán trùng: một âm tiết nhận diện bị gán cho nhiều âm tiết chuẩn, làm lỗi *bỏ sót* và *thừa âm tiết* không bao giờ hiện ra | DTW thuần cho phép bước dọc/ngang nên không bảo đảm quan hệ 1-1 | Chuyển sang Needleman–Wunsch với `GAP_PENALTY = 0.9` (`alignSyllables`), giữ `dtwAlign` làm alias |
| Tìm kiếm pinyin không dấu có khoảng trắng (“ni hao”) không ra kết quả | `pyPlain` đã bỏ khoảng trắng nhưng truy vấn thì chưa | `searchWords` bỏ khoảng trắng ở cả hai vế |
| Tài liệu `stripTones` ghi sai hành vi (hàm bỏ cả khoảng trắng) | Chú thích cũ không khớp code | Sửa chú thích và bổ sung test khoá hành vi |

Ngoài ra `summarizeDeck` nhận thêm tham số `now` để kiểm thử được với thời điểm cố định.

### 15.5. Kiểm chứng vòng này

```
npm run typecheck        → 0 lỗi
npm run lint             → 0 cảnh báo
npm test                 → 51 test / 5 file, tất cả xanh
npm run data:validate    → 0 lỗi, 0 cảnh báo
npm run build            → 32 route (thêm /notebook) + /manifest.webmanifest

scripts/e2e-notebook.py  → lưu từ → hiện trong sổ → ôn tập → xoá (0 lỗi console)
scripts/e2e-tts.py       → GET/POST /api/tts, nút "Nghe" gọi đúng route (0 lỗi console)
scripts/e2e-pronunciation.py / e2e-ai-roleplay.py / e2e-pwa.py → vẫn xanh
```


---

## 16. Vòng sửa lỗi: căn chỉnh âm tiết, dữ liệu và trải nghiệm

Vòng này chạy toàn bộ ứng dụng thật (quét mọi trang + thao tác tương tác) để săn lỗi. Kết quả: **9 lỗi thật** được phát hiện và sửa tận gốc.

### 16.1. Lỗi lớn nhất: pinyin viết kiểu từ điển làm lệch âm tiết

Dữ liệu HSK viết pinyin theo kiểu từ điển: `wǒmen`, `xuéshēng`, `míngzi`, `duōshaoqián`. Đếm âm tiết theo dấu cách sẽ cho **4 âm tiết cho 6 chữ Hán**, khiến phòng lab phát âm ghep sai chữ và chấm sai thanh điệu (65/67 câu mẫu bị ảnh hưởng).

Không sửa tay 65 câu, mà thêm **bộ tách âm tiết pinyin** theo luat tiếng Trung:

```
src/lib/pinyin_syllables.ts
  ├── SYLLABLE_SET      403 âm tiết hợp lệ (+ dạng ü viết tắt: lv, nve, jv …)
  ├── splitRuns()       tách chuỗi thành các đoạn chữ cái liên tiếp (bỏ dấu câu)
  ├── segmentRun()      DP tìm cách chia đoạn thành N âm tiết
  └── splitPinyinSyllables(pinyin, expectedCount?)
```

Cơ chế: nếu biết trước số chữ Hán, hàm dùng **dynamic programming** để tìm cách chia mà số âm tiết khớp đúng; nếu không, dùng cách ghep dài nhất (ít âm tiết nhất).

Kết quả sau khi nối vào `buildTargetSyllables()` / `parseTargetSyllables()`: **154/154 câu mẫu và lượt thoại** khớp chính xác số âm tiết với số chữ Hán.
### 16.2. 11 lỗi dữ liệu phát hiện được nhờ kiểm tra âm tiết

Bộ kiểm tra mới phát hiện 11 lỗi thật trong dữ liệu — đều là lỗi làm người học đọc sai hoặc bị chấm sai:

| Lỗi | Ví dụ | Sửa |
|---|---|---|
| Thiếu âm tiết trong pinyin | `nán yùliào` (thiếu `yǐ` của 难以预料) | `nán yǐ yùliào` |
| Thừa âm tiết | `fēijīpiào` cho 机票 (thừa 飞) | `jīpiào` |
| Sai âm tiết | `késo` → 咳嗽, `gōnggòngqìchē` → 公交车 | `késou`, `gōngjiāochē` |
| Nhầm 美元 / 美国 | `Měiguó yuán` cho 美元 | `Měiyuán` |
| Thiếu âm tiết | `bù hěn cuò` (thiếu `hěn` của 很不错) | `bú hěn cuò` |
| Thiếu âm tiết | `néng shìyìng` (thiếu `gòu` của 能够) | `néng gòu shìyìng` |
| Số + chữ Hán lẫn lộn | `15路`, `888888`, `HN2048` | `十五路`, `八八八八八八`, `二零四八` |
| Thiếu dấu thanh | `shǎo`, `xiè`, `tóng`… (hơn 80 âm tiết) | bổ sung dấu thanh đúng |

### 16.3. Quy ước thanh điệu: pinyin không dấu = thanh nhẹ

`detectTone()` trước đây trả về thanh 1 cho âm tiết không dấu (`a/e/o`) và thanh 4 (`i/u/ü`). Trong bộ dữ liệu này, pinyin **luôn** ghi dấu cho âm tiết có thanh, nên âm tiết không dấu chính là **thanh nhẹ** (`de`, `le`, `ma`, `me`, `men`, `ge`…).

Đổi quy ước: âm tiết không dấu → **0 (thanh nhẹ)**. Nhờ vậy phòng lab không còn báo nhầm “sai thanh điệu” cho các trợ từ trung tính như 的/了/吗.

### 16.4. Bốn lỗi giao diện và trạng thái

| Lỗi | Nguyên nhân | Sửa |
|---|---|---|
| Tìm “ni hao” trong danh sách từ không ra kết quả | `WordBrowser` tự lọc bằng `py` có dấu, bỏ qua `pyPlain` | dùng chung `searchWords()` như phần tìm kiếm dữ liệu |
| Đánh giá “Quên” vẫn bị tính là “đã học” | `FlashcardSrs.rate()` gọi `learnWord()` cho mọi điểm | chỉ đánh dấu đã học khi `grade >= 2` (khớp luật SM-2: điểm 0–1 là quên) |
| Người dùng cũ bị lỗi sau khi cập nhật | `localStorage` phiên bản 1 không có `savedWordIds` | thêm `migrate()` cho Zustand persist (version 2) + đọc an toàn |
| Gọi `/api/transcribe` khi không có key → lỗi 503 trong console | client không biết server có sẵn sàng không | `GET /api/transcribe` báo sẵn sàng, client hỏi trước khi gửi file |
### 16.5. Bộ kiểm thử mới

Ngoài unit test, vòng này thêm 5 kịch bản E2E chạy trên Chromium thật:

| Script | Phạm vi |
|---|---|
| `scripts/e2e-sweep.py` | Mở 10 trang, thu thập lỗi console / lỗi trang / HTTP ≥ 400 |
| `scripts/e2e-interact.py` | Trả lời đủ 10 câu quiz (5 dạng), lật flashcard, tìm kiếm, gửi tin nhắn, đổi câu, đổi cấp HSK |
| `scripts/e2e-voice-chat.py` | Ghi âm trong khung chat → chấm điểm → gửi; kiểm tra tràn ngang ở 10 trang trên màn 390px |
| `scripts/e2e-notebook.py` | Lưu từ → sổ từ vựng → ôn tập → xoá |
| `scripts/e2e-legacy-state.py` | Nạp `localStorage` phiên bản cũ → app không được crash, dữ liệu cũ được giữ |

Validator dữ liệu cũng được nâng cấp: ngoài kiểm tra trùng/thiếu, nay còn kiểm tra **số âm tiết pinyin khớp số chữ Hán** và **cách tách phải tự nhiên** — chặn tái phát lỗi lệch âm tiết.

### 16.6. Kết quả kiểm chứng

```
npm run typecheck        → 0 lỗi
npm run lint             → 0 cảnh báo
npm test                 → 58 test / 6 file, tất cả xanh
npm run data:validate    → 0 lỗi, 0 cảnh báo
npm run build            → 32 route

8 bộ E2E Playwright     → tất cả xanh, 0 lỗi console
  sweep (10 trang) · interact (quiz 5 dạng + ôn tập) · voice-chat + mobile
  notebook · legacy-state · pwa · ai-roleplay · tts
```

---

## 17. Vòng sửa lỗi 2: offline thật sự, trang lỗi tiếng Việt và tìm kiếm không dấu

Ba bộ kiểm thử mới (bấm mọi nút · route biên · offline) phát hiện thêm 4 lỗi thật. Tất cả đều được sửa **ở lõi / dữ liệu**, không nới lỏng tiêu chuẩn kiểm thử.

### 17.1. Lỗi lớn nhất: offline chỉ "chạy được một nửa"

Khi tắt mạng, mở `/chat` hoặc `/hsk` lại hiện **"Application error: a client-side exception has occurred"** (tiếng Anh) thay vì nội dung trang. Các trang khác (`/`, `/notebook`, `/progress`, `/pronounce`) vẫn bình thường.

**Nguyên nhân**: service worker chỉ nạp sẵn HTML của các trang nằm trong `SHELL`, còn mã JS của từng route (`/_next/static/chunks/app/<route>/page-*.js`) chỉ được cache *sau khi* người dùng đã vào route đó. Mở một route chưa từng vào khi offline → script không tải được → React không hydrate được → Next.js hiện trang lỗi mặc định. Đây đúng là loại lỗi mà bài test "mở trang rồi đóng mạng" không bắt được.

**Sửa**: `public/sw.js` nay được **sinh ra từ template** (`scripts/sw-template.js`) bởi `scripts/generate-sw.mjs`, chạy tự động ở bước `postbuild` của `npm run build`.

| Việc | Cách làm |
|---|---|
| Nạp sẵn mọi file tĩnh | Nhúng danh sách 39 file `/_next/static/**` (~1,2 MB) và nạp khi `install` → mọi route đều hydrate được khi offline |
| Không dùng chunk cũ | `BUILD_ID` = hash danh sách file → mỗi bản build có cache riêng `hanzi-master-<build>`, cache cũ bị xoá khi `activate` |
| Điều hướng client-side khi offline | Cache thêm RSC payload (`?_rsc=`) theo cơ chế network-first, fallback về bản đã cache |
| Luôn nhận service worker mới | Đăng ký với `updateViaCache: "none"` |

Kết quả đo được trước / sau khi sửa (số ký tự render được khi tắt mạng):

| Trang | Trước | Sau |
|---|---|---|
| `/chat` | 127 (trang lỗi) | **1689** |
| `/hsk` | 127 (trang lỗi) | **978** |
| `/`, `/notebook`, `/progress`, `/pronounce` | 989 / 331 / 802 / 843 | không đổi |

### 17.2. Trang 404 và trang lỗi phải bằng tiếng Việt

Next.js mặc định trả trang 404 và trang lỗi runtime bằng tiếng Anh — không nhất quán với giao diện. Nay đã có:

- `src/app/not-found.tsx` — trang 404 tiếng Việt, có lối về trang chủ / tra cứu HSK / luyện giao tiếp.
- `src/app/error.tsx` — error boundary phía client: thông điệp tiếng Việt, nút **Thử lại** (`reset()`) và mã lỗi `digest` để đối chiếu.

### 17.3. Tìm nghĩa tiếng Việt không bỏ dấu

`searchWords()` chỉ so khớp pinyin không dấu (`pyPlain`); nghĩa tiếng Việt thì so nguyên văn → gõ `hoc` không ra `học`, gõ `duong` không ra `đường`. Sổ từ vựng còn có **một bản sao riêng** của logic tìm kiếm nên cũng dính lỗi này.

Sửa:

- Thêm `src/lib/vietnamese.ts` với `stripVietnamese()` / `flattenVietnamese()` (bỏ dấu theo Unicode NFD, xử lý riêng chữ `đ`).
- Thêm trường `viPlain` vào `HSKWord`, sinh tự động trong `defineLevel()`.
- `searchWords()` so khớp cả `viPlain`; sổ từ vựng dùng chung `searchWords()` — xoá bản sao.

### 17.4. Ba bộ kiểm thử mới

| Script | Phạm vi |
|---|---|
| `scripts/e2e-click-all.py` | Bấm **mọi** nút/link trên 13 trang (115 lần bấm) và bắt lỗi console — bắt được lỗi mà "chỉ mở trang" không thấy |
| `scripts/e2e-edge-routes.py` | 7 route sai (HTTP 404), 10 truy vấn tìm kiếm (có/không dấu, khoảng trắng thừa, ký tự đặc biệt, chuỗi rất dài), 6 trang không bị trống |
| `scripts/e2e-offline.py` | Tắt mạng thật rồi tải lại từng trang — bảo đảm app chạy được offline |

### 17.5. Kết quả kiểm chứng

```
npm run typecheck        → 0 lỗi
npm run lint             → 0 cảnh báo
npm test                 → 67 test / 7 file, tất cả xanh
npm run data:validate    → 0 lỗi, 0 cảnh báo
npm run build            → 34 route (thêm not-found + error)

11 bộ E2E Playwright    → tất cả xanh, 0 lỗi console
  sweep (10 trang) · interact (quiz 5 dạng + ôn tập) · voice-chat + mobile 390px
  notebook · legacy-state · pwa (precache 45 mục) · a11y (24 phần tử Tab)
  quiz-quality · pronunciation · click-all (115 nút) · edge-routes · offline
  ai-roleplay + tts (mock server, không cần khoá thật)
```

---

## 18. Vòng mở rộng dữ liệu: câu nghe, kịch bản và điểm ngữ pháp

### 18.1. Khoảng trống được phát hiện

Phân tích bộ dữ liệu cũ cho thấy nội dung học tập quá mỏng và thiếu cân bằng:

| Hạng mục | Trước | Vấn đề |
|---|---|---|
| Câu nghe | 67 câu | 55 câu trần định, 12 câu hỏi, **0 câu mệnh lệnh, 0 câu hội thoại** |
| Câu nghe theo cấp | HSK3 và HSK4 | 31 câu nhưng **100% là câu trần định** — không có câu hỏi nào |
| Kịch bản | 11 kịch bản | Chỉ phủ 8/10 chủ đề, thiếu hẳn `family` và `study` |
| Điểm ngữ pháp | 32 điểm | 8 điểm mỗi cấp, thiếu chủ đề thời gian, xưng hô, điều kiện ưu tiên |

### 18.2. Câu nghe: 67 → 121 câu

Bổ sung **54 câu** theo các chủ đề thiết thực: gia đình và bữa cơm, đặt lịch qua điện thoại, đăng ký khóa học, đặt đồ ăn mang đi, chuyển nhà, mua thuốc, phản hồi trong công việc.

Phân bố kiểu câu sau khi mở rộng:

| Kiểu | Trước | Sau |
|---|---|---|
| statement (trần định) | 55 | 69 |
| question (câu hỏi) | 12 | **35** |
| imperative (mệnh lệnh) | 0 | **13** |
| dialogue (hội thoại) | 0 | **4** |

HSK 3 và HSK 4 nay có câu hỏi, câu mệnh lệnh và câu điều kiện — đúng những dạng người học cần luyện phản xạ.

### 18.3. Kịch bản: 11 → 17, phủ đủ 10 chủ đề

| Kịch bản mới | Chủ đề | Cấp | Nội dung |
|---|---|---|---|
| `sc-family-h2` | family | 2 | Gia đình, rủ ăn tối cuối tuần |
| `sc-study-h2` | study | 2 | Đăng ký khóa hội thoại ở trung tâm |
| `sc-phone-booking-h2` | phone | 2 | Đặt lịch khám bệnh qua điện thoại |
| `sc-takeaway-h3` | food | 3 | Đặt đồ ăn mang đi, hỏi phí giao hàng |
| `sc-moving-h3` | city | 3 | Chuyển nhà, thuê thợ vệ sinh, bàn giá |
| `sc-pharmacy-h3` | health | 3 | Mô tả triệu chứng, dị ứng thuốc, cách dùng thuốc |

Nhờ đó `ScenarioTheme` (10 giá trị trong kiểu dữ liệu) **đều có kịch bản** — trước đây `family` và `study` không có gì.

### 18.4. Ngữ pháp: 32 → 40 điểm

| Cấp | Điểm mới |
|---|---|
| HSK 1 | Xưng hô lịch sự (老师 / 同学 / 先生 / 女士) · Hỏi và nói thời gian (几点 / 星期几 / 点半) |
| HSK 2 | 也 / 还有 / 也…也… · Cấu trúc 一…就… |
| HSK 3 | 无论…都… · V + 一下 / 一点 |
| HSK 4 | 与其…不如… · 哪怕…也… / 无论多么…也… |

### 18.5. Validator được nâng cấp thành “bộ kiểm tra chất lượng nội dung”

`npm run data:validate` giờ kiểm tra 6 nhóm quy tắc mới, tất cả đều **báo lỗi** chứ không chỉ cảnh báo:

| Kiểm tra | Quy tắc |
|---|---|
| Trùng câu | Không được có hai câu trùng nhau trong toàn bộ ngân hàng |
| Phân bố kiểu câu | Mỗi cấp HSK phải có ít nhất câu hỏi và câu mệnh lệnh; cả ngân hàng phải có đủ 4 loại |
| Phủ chủ đề | Cả 10 `ScenarioTheme` đều phải có ít nhất một kịch bản |
| Từ khoá khớp thoại | Mỗi từ khoá trong `keyWords` phải xuất hiện thật trong lời thoại của kịch bản |
| Âm tiết ví dụ | Ví dụ ngữ pháp và gợi ý trả lời cũng phải đúng số âm tiết (trước đây chỉ kiểm tra câu mẫu và lượt thoại) |
| Mật độ ngữ pháp | Mỗi cấp phải có ít nhất 10 điểm ngữ pháp |

### 18.6. Lỗi cũ bị phát hiện nhờ bộ kiểm tra mới

Bộ kiểm tra mới không chỉ bảo vệ dữ liệu mới — nó cũng phát hiện ngay lỗi trong dữ liệu cũ:

| Lỗi | Sửa |
|---|---|
| Ví dụ ngữ pháp `hsk1-g05`: “你在哪儿呢？” (nǎr = 1 âm tiết nhưng 2 chữ Hán) | đổi thành “你在哪里呢？” |
| Ví dụ ngữ pháp `hsk3-g01`: pinyin thiếu âm tiết so với chữ Hán | sửa lại cả chữ và pinyin |
| Gợi ý trả lời `sc-negotiation-h4`: pinyin thừa âm tiết (dànshì) | bỏ âm tiết thừa |
| 25 từ khoá trong kịch bản không có trong lời thoại (ví dụ “押金”, “投诉”, “折扣”) | bổ sung từ vựng vào đúng lời thoại, đổi các từ khóa còn lại cho khớp |
| Điểm ngữ pháp đầu tiên viết tiếng Việt không dấu | sửa lại “Câu từ kinh điển: 主语 + 谓语 + 宾语” |

### 18.7. Bài học rút ra: tránh biến thể 儿 (儿化)

“哪儿” (nǎr) là **một âm tiết nhưng hai chữ Hán**, phá vỡ quy tắc “1 chữ Hán = 1 âm tiết” mà phòng lab phát âm dùng để căn chỉnh từng âm tiết. Vì vậy nội dung trong app phải viết “哪里” (nǎlǐ). Quy tắc này đã được ghi rõ trong `scripts/validate-data.ts` để tránh tái phát.

### 18.8. Kết quả kiểm chứng

```
npm run typecheck        → 0 lỗi
npm run lint             → 0 cảnh báo
npm test                 → 80 test / 8 file (thêm tests/content.test.ts với 13 test)
npm run data:validate    → 0 lỗi, 0 cảnh báo
npm run build            → 34 route

11 bộ E2E Playwright    → tất cả xanh, 0 lỗi console
  sweep (10 trang) · interact (quiz đủ 5 dạng) · voice-chat + mobile 390px
  notebook · legacy-state · pwa (precache 46 mục) · a11y (24 phần tử Tab)
  quiz-quality · pronunciation · click-all (115 nút) · edge-routes · offline
  ai-roleplay + tts (mock server, không cần khoá thật)

Đặc biệt: bài quiz HSK1 nay sinh đủ 5 dạng câu hỏi (fill · listen · meaning · order · translate)
thay vì 4 dạng như trước — nhờ ngân hàng câu mẫu phong phú hơn.
```

---

## 19. Bản build tĩnh để đưa lên link web

Yêu cầu: ứng dụng phải chạy được bằng **một đường link**, không cần máy chủ riêng và không cần API key. Đây là bản build tĩnh (static export) của Next.js.

### 19.1. Vì sao không dùng thẳng `next build`

Next.js mặc định cần một máy chủ Node để phục vụ trang **và** các API route (`/api/tts`, `/api/roleplay`, `/api/transcribe`, `/api/pronounce`). Host tĩnh (CDN, GitHub Pages, Netlify…) chỉ phục vụ file ⇒ phải xuất HTML/JS/CSS tĩnh.

| | Bản máy chủ (mặc định) | Bản tĩnh (`npm run build:static`) |
|---|---|---|
| Lệnh | `npm run build` + `npm start` | `npm run build:static` → thư mục `out/` |
| Máy chủ | Cần Node server | **Không** — chỉ file tĩnh |
| TTS phát âm | TTS máy chủ (OpenAI/Azure) → fallback Web Speech | **Web Speech API** |
| Nhận dạng giọng nói | Whisper/Azure → fallback Web Audio | **Web Audio API** |
| AI roleplay | Cần `OPENAI_API_KEY` | Tự ẩn nút AI, dùng kịch bản có sẵn |
| Dùng để | Chạy nội bộ / có key | **Link web chia sẻ cho người học** |

### 19.2. Cách làm

`scripts/build-static.mjs` tạo một bản sao tạm của dự án, **xoá thư mục `src/app/api`** (vì bản tĩnh không có máy chủ), rồi chạy `next build` với `NEXT_OUTPUT=export`. Kết quả nằm trong `out/`.

Mấu chốt để bản tĩnh không sinh lỗi console:

| Việc | Cách làm |
|---|---|
| Biết trước là không có máy chủ | `NEXT_PUBLIC_STATIC_ONLY=1` khi build → client bỏ qua việc gọi `/api/*` (không còn 404 trong console) |
| Service worker không chặn API | SW sinh theo chế độ build: `STATIC_ONLY = true` → trả `{"available":false}` cho `/api/*` |
| Đường dẫn đúng kiểu host tĩnh | `trailingSlash: true` → `/chat/` thành `/chat/index.html` |
| Manifest xuất tĩnh được | Thêm `export const dynamic = "force-static"` trong `src/app/manifest.ts` |
| Offline vẫn chạy | SW thử lần lượt `/chat`, `/chat/`, `/` khi không có mạng |

### 19.3. Kiểm chứng bản tĩnh

Thêm `scripts/serve-static.mjs` — máy chủ tĩnh tối giản (đúng MIME type, `/tên/` → `index.html`, 404.html) để chạy thử như host thật.

```bash
npm run build:static
node scripts/serve-static.mjs 4180     # http://127.0.0.1:4180
```

Kết quả chạy E2E trên bản tĩnh:

```
e2e-sweep (10 trang)        → 0 lỗi console, 0 lỗi trang, 0 HTTP ≥ 400
e2e-interact (quiz 4 dạng)  → xanh
e2e-offline (tắt mạng)      → 6/6 trang vẫn hiện đủ nội dung
e2e-pwa                     → SW active, precache 42 mục, shell đủ
e2e-a11y                    → 24 phần tử Tab, 0 lỗi
e2e-voice-chat (+ mobile)   → xanh
```

### 19.4. Git

Dự án nay đã có lịch sử git (`git init` + commit đầu tiên, 134 file được theo dõi) để có thể triển khai tiếp bằng Vercel/Netlify hoặc CI mà không sợ mất thay đổi.
```

---

## 20. Tài khoản và đồng bộ tiến độ qua tài khoản

### 20.1. Vấn đề cần giải

Trước đây tiến độ chỉ nằm trong `localStorage` của từng trình duyệt: xoá bộ nhớ là mất sạch, đổi máy là mất, xem trên điện thoại rồi sang máy tính thì phải học lại từ đầu.

Nay đã có tài khoản: đăng nhập bằng email + mật khẩu, tiến độ được lưu trên máy chủ và **tự gộp** giữa các thiết bị.

### 20.2. Kiến trúc

| Phần | Công nghệ | Ghi chú |
|---|---|---|
| Cơ sở dữ liệu | SQLite nhúng (`better-sqlite3`) | File `./data/app.db`, không cần dịch vụ ngoài; đổi đường dẫn bằng `DATABASE_PATH` |
| Mật khẩu | `scrypt` của `node:crypto` | Không cần thư viện ngoài, không lưu mật khẩu gốc |
| Phiên | Cookie `httpOnly` + `SameSite=Lax` | Token 32 byte, hạn 30 ngày |
| API | 4 route xác thực + 1 route đồng bộ | `/api/auth/{signup,login,logout,me}` và `/api/sync` |
| Gộp dữ liệu | `src/core/sync/merge.ts` | Hàm thuần dùng chung cho cả client và server, có unit test |

Bảng trong SQLite: `users`, `sessions`, `progress`.

### 20.3. Nguyên tắc gộp — không bao giờ mất tiến độ

Khi hai thiết bị cùng học (kể cả khi một máy đang offline), dữ liệu được **gộp** chứ không ghi đè:

| Nhóm trường | Cách gộp |
|---|---|
| XP, tổng phút, số lần luyện, số phiên hội thoại | lấy giá trị **lớn hơn** |
| Từ đã học, từ đã lưu | **hợp nhất** (không trùng) |
| Chuỗi ngày | lấy ngày **mới nhất** |
| Thẻ SRS | lấy thẻ đã **review nhiều hơn**, hoà thì lấy lịch đến gần hơn |
| Điểm phát âm | lấy danh sách **dài hơn** (không nối hai bên để tránh trùng) |

Phía máy chủ cũng gộp khi ghi, nên đẩy một bản cũ lên không làm mất dữ liệu mới hơn.

### 20.4. Ba lỗi thật phát hiện khi kiểm thử tính năng này

| Lỗi | Nguyên nhân | Sửa |
|---|---|---|
| Cookie phiên không được giữ khi chạy HTTP local | Cookie đặt `Secure` cứng theo `NODE_ENV=production` → trình duyệt loại bỏ | Chỉ đặt `Secure` khi request thực sự qua HTTPS (`isSecure()`) |
| Trang đọc **dữ liệu cũ** sau khi vừa đồng bộ | **Service worker cache luôn cả `/api/*`** → lần GET sau trả bản cache cũ | SW bỏ qua `/api/` hoàn toàn (bản tĩnh trả `{"available":false}`) |
| Máy mới đăng nhập không có tiến độ | Điều kiện áp dụng dữ liệu so với bản *máy chủ* nên khi máy chủ có dữ liệu mà máy cục bộ trống thì bỏ qua | So với bản **cục bộ** (thu chung nhận) |

Ngoài ra `/api/auth/me` trả `200` kèm `user: null` thay vì `401` để trình duyệt không báo lỗi console khi người dùng chưa đăng nhập.

### 20.5. Giao diện

- Trang mới `/account`: đăng ký / đăng nhập, thông tin tài khoản, trạng thái đồng bộ, nút **Đồng bộ ngay** và **Đăng xuất**.
- Thanh bên (desktop) hiện email tài khoản; đầu trang (mobile) có nút tài khoản — không phá thanh tab 5 mục.
- Tự đồng bộ: kiểm tra phiên khi mở app, đẩy tiến độ lên máy chủ sau 4 giây ngừng thay đổi.
- Trong **bản tĩnh** (không máy chủ) trang `/account` hiển thị hướng dẫn thay vì form, và mọi lời gọi API được bỏ qua.

### 20.6. Kiểm chứng

`scripts/e2e-account.py` mô phỏng hai thiết bị: đăng ký → học 1 từ + lưu 1 từ → đợi đồng bộ → **đăng nhập lại ở trình duyệt khác** → kiểm tra tiến độ được khôi phục, và kiểm tra sai mật khẩu bị từ chối.

```
Đăng ký thành công          OK
Tiến độ lưu cục bộ          OK  (xp=5, learned=1, saved=1)
Máy chủ nhận tiến độ        OK  (xp=5, learned=1, saved=1)
Đăng nhập lại được         OK
Tiến độ khôi phục trên máy mới  OK  (xp=5, learned=1, saved=1)
Sai mật khẩu bị từ chối     OK
Không có lỗi trang          OK
```

`scripts/e2e-account-ui.py` kiểm tra **giao diện** trang `/account` ở cả hai chế độ: bản máy chủ phải có form đăng ký / đăng nhập và đăng ký được từ trình duyệt; bản tĩnh phải **không** có ô mật khẩu mà hiện hướng dẫn chạy máy chủ.
```

## 21. Nghe đọc từ vựng (vòng bổ sung)

### 21.1. Vấn đề

Phần từ vựng (`/hsk/1` … `/hsk/4`) chỉ cho **đọc** chữ Hán, pinyin và nghĩa. Người học không biết cách phát âm đúng mà phải tạm mở app khác tra từ điển. Trong khi đó ở `/notebook`, `/hsk/[level]/quiz` và khung chat đã có nút đọc.

### 21.2. Thay đổi

| Nơi | Thay đổi |
|---|---|
| `src/components/hsk/WordBrowser.tsx` | Nút loa trên **từng thẻ từ** (đọc `w.zh`) + nút loa nhỏ cạnh **câu ví dụ** (đọc `w.example.zh`) |
| `src/components/hsk/FlashcardSrs.tsx` | Nút **Nghe** và **Chậm** (tốc độ 0.5) trên thẻ đang học |
| `src/core/speech/tts.ts` | Thêm `onStart` / `onEnd` vào `SpeakOptions` để giao diện biết lúc nào đang đọc (nút loa sáng lên rồi tắt) |

Không thêm thư viện mới: dùng đúng `speakAsync()` sẵn có, nên giữ nguyên thứ tự ưu tiên **TTS máy chủ → Web Speech API**. Bản tĩnh (không máy chủ) vẫn đọc được bằng giọng sẵn có của trình duyệt.

### 21.3. Chi tiết kỹ thuật cần chú ý

- `speak()` đăng ký `utterance.onstart / onend / onerror`. Khi người học bấm từ khác, `speechSynthesis.cancel()` làm `onend` của lượt trước chạy → nút cũ tự tắt đèn.
- Đường TTS máy chủ gắn `onEnd` vào sự kiện `ended` và `error` của thẻ `<audio>`; `stopSpeaking()` cũng gọi `onEnd` để không sót trạng thái "đang đọc".
- Nút loa được gắn `aria-label` tiếng Việt (`Nghe đọc từ 我`, `Nghe câu ví dụ`) để trình đọc màn hình đọc được.

### 21.4. Kiểm chứng

`scripts/e2e-tts-wordlist.py` chặn **cả hai** đường phát âm rồi đối chiếu nội dung thực sự được đọc:

- chặn `window.speechSynthesis.speak` (đường Web Speech)
- bắt request `POST /api/tts` và đọc `text` trong body (đường TTS máy chủ)

Kết quả trên cả 3 cấu hình: **bản máy chủ có khoá API** (đường máy chủ), **bản máy chủ không khoá** và **bản tĩnh** (đường Web Speech) — đều `KHONG CO VAN DE`.

```
Moi the tu co nut loa -> 190 the
Bam nut loa -> phat dung tu -> [{"text": "我", "lang": "zh-CN", "rate": 1}]
Nut loa tat danh dau sau khi doc xong
Phat dung cau vi du -> [{"text": "我是学生。", "lang": "zh-CN", "rate": 1}]
Flashcard phat tieng -> [{"text": "我", "lang": "zh-CN", "rate": 1}]
Nut cham phat o toc do cham -> [{"text": "我", "lang": "zh-CN", "rate": 0.5}]
```

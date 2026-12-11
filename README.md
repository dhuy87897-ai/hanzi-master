# Hanzi Master 🇨🇳

Ứng dụng học **tiếng Trung giao tiếp** kết hợp **ôn thi HSK 1–4**, có **nhận diện giọng nói** và **phát hiện lỗi phát âm theo thời gian thực**.
Giao diện tiếng Việt, chạy mượt trên web lẫn điện thoại, hoạt động offline.

> **Trạng thái:** đã hoàn tất cả **4 phần** — kiến trúc, dữ liệu HSK 1–4, module nhận diện giọng nói & phát âm, và giao diện hoàn chỉnh.
>
> 🔗 **Bản web:** https://7y2jp9scb2ak3.space.mcode.io (host CDN) hoặc https://dhuy87897-ai.github.io/hanzi-master/ (GitHub Pages) — bản tĩnh, chạy được ngay trên trình duyệt, không cần API key.
> 📦 **Mã nguồn:** https://github.com/dhuy87897-ai/hanzi-master
> Bản tĩnh có: ôn từ HSK 1–4 (có nút nghe đọc), 17 kịch bản luyện giao tiếp, phòng lab phát âm & chấm thanh điệu, sổ từ vựng, chạy offline.
> Không có trong bản tĩnh (cần máy chủ): AI roleplay và đồng bộ tiến độ qua tài khoản.

---

## ✨ Tính năng hiện có

| Phân hệ | Trạng thái |
|---|---|
| 🗣️ **Luyện giao tiếp theo tình huống** | 17 kịch bản đời sống phủ đủ 10 chủ đề (gặp gỡ, chợ, nhà hàng, hỏi đường, khách sạn, khám bệnh, gia đình, học tập, điện thoại, đặt đồ ăn, chuyển nhà, mua thuốc, họp phòng ban, đi lịch, phỏng vấn, đàm phán, khiếu nại). Có gợi ý trả lời mẫu và giải thích ngữ pháp/từ vựng inline trong chat. |
| 🤖 **AI roleplay (tu chọn)** | Khi cấu hình khoá API, nhân viên AI đóng vai theo tình huống và trả lời linh hoạt theo câu người học nói (chữ hoặc giọng nói), kèm pinyin, nghĩa và góp ý. Không có khoá → tự dùng kịch bản có sẵn. |
| 📚 **Ôn thi HSK 1–4** | 734 từ vựng · 121 câu mẫu · 40 điểm ngữ pháp. Duyệt từ theo cấp, lọc/tìm kiếm, bật–tắt pinyin & nghĩa, **nút loa nghe đọc** trên từng thẻ từ và trên câu ví dụ, **flashcard SRS** và **bài tập trắc nghiệm** (nghĩa / nghe / điền từ / xếp câu / dịch). |
| 👤 **Tài khoản & đồng bộ** | Đăng ký bằng email + mật khẩu, tiến độ lưu trên máy chủ và **tự gộp giữa các thiết bị** — học trên điện thoại rồi mở máy tính vẫn giữ nguyên. Dữ liệu SQLite nhúng, mật khẩu băm bằng scrypt, không cần dịch vụ ngoài. Cần bản có máy chủ (`npm start`). |
| ⭐ **Sổ từ vựng** | Bấm ★ để lưu từ cần ôn, rồi luyện lại bằng thẻ ghi nhớ trong `/notebook`. Kết quả đánh giá được đẩy thẳng vào lịch SRS. |
| 🔁 **Lặp lại ngắt quãng (SRS)** | Thuật toán SM-2 biến thể (4 mức đánh giá, ease factor, khoảng cách 1→3→7→14→30 ngày) + phiên flashcard tương tác. |
| 🎤 **Phát âm & thanh điệu** | Ghi âm zh-CN → YIN trích F0 → tách âm tiết (tự tách pinyin kiểu từ điển như `wǒmen` thành từng âm tiết) → đo 4 thanh điệu + thanh nhẹ → căn chỉnh 1-1 với câu chuẩn → chấm điểm từng chữ, vẽ đường cong cao độ, sinh gợi ý sửa bằng tiếng Việt. |
| 📊 **Tiến độ** | Chuỗi ngày, XP, thời gian học, điểm phát âm trung bình, tỷ lệ hoàn thành theo từng cấp HSK. Lưu cục bộ (localStorage). |
| 📱 **PWA** | Manifest + service worker: cài được lên home screen điện thoại, dùng được offline, tôn trọng `prefers-reduced-motion`. |
| 🔊 **Phát âm chuẩn** | Nút “Nghe” dùng TTS máy chủ (OpenAI/Azure) khi có key, tự fallback về giọng sẵn có của trình duyệt. |
| ✅ **Kiểm thử tự động** | 88 unit test cho lõi thuật toán (pinyin, tách âm tiết, thanh điệu, căn chỉnh, SM-2, gộp tiến độ) và **chất lượng dữ liệu** + 12 bộ E2E Playwright (quét mọi trang, bấm mọi nút, thao tác, mobile, PWA, offline, a11y, AI, TTS, tài khoản). |

---

## 🚀 Chạy ngay

> Yêu cầu: **Node.js 22+** (bản máy chủ dùng SQLite nhúng nên cần Node 22 trở lên). Bản web tĩnh chạy được trên mọi trình duyệt hiện đại. Không cần API key để chạy toàn bộ tính năng hiện có.

`@bash
# 0. Lấy mã nguồn
git clone https://github.com/dhuy87897-ai/hanzi-master.git
cd hanzi-master

# 1. Cài phụ thuộc
npm install

# 2. Chạy môi trường phát triển
npm run dev
# → http://localhost:3000

# 3. Build & chạy production
npm run build
npm start
`@

### Các lệnh khác

`@bash
npm run typecheck      # kiểm tra kiểu dữ liệu (tsc --noEmit)
npm run lint           # eslint
npm test               # unit test cho lõi thuật toán + kiểm tra chất lượng dữ liệu (vitest)
npm run data:validate  # kiểm tra chất lượng dữ liệu HSK
`@

> `npm run build` sẽ tự sinh lại `public/sw.js` từ `scripts/sw-template.js` (bước `postbuild`),
> nạp sẵn toàn bộ file tĩnh của bản build vào cache và đánh dấu cache theo build id —
> nhờ vậy app chạy được offline và không bao giờ dùng chunk cũ.

### Đẩy mã nguồn lên GitHub

```bash
# Token: github.com/settings/tokens -> Generate new token (classic) -> scope "repo"
REPO_URL=https://github.com/dhuy87897-ai/hanzi-master.git GITHUB_TOKEN=ghp_xxx \
  bash scripts/publish-github.sh
```

> Token không được ghi vào `.git/config` — script dùng header xác thực cho đúng một lần push.

### Bản web tĩnh (để đưa lên link chia sẻ)

Không cần máy chủ, không cần API key — xuất ra thư mục `out/` rồi đẩy lên bất kỳ host tĩnh nào (CDN, Netlify, GitHub Pages…):

`@bash
npm run build:static          # -> out/  (HTML + JS + CSS + service worker)
node scripts/serve-static.mjs 4180   # xem thử tại http://127.0.0.1:4180
`@

Trong bản tĩnh, mọi thứ chạy trên trình duyệt: **Web Speech API** (đọc chữ Trung + nhận dạng giọng nói) và **Web Audio API** (đo cao độ, chấm thanh điệu). Hai tính năng phụ cần máy chủ (AI roleplay, TTS máy chủ) sẽ tự ẩn và chuyển về phương án trong trình duyệt; tính năng **tài khoản / đồng bộ tiến độ** cũng hiện thông báo hướng dẫn thay vì form đăng nhập.

> Muốn bản có API thật (AI roleplay + Whisper + TTS máy chủ)? Chạy `npm run build` + `npm start` như bình thường và deploy Next.js lên Vercel.

### Kiểm thử E2E (Playwright + Chromium)

`@bash
npm run build && npm start            # chạy production ở cổng 3000

python3 scripts/screenshot.py          # 12 ảnh giao diện → docs/screenshots/
python3 scripts/e2e-pronunciation.py  # ghi âm thật → chấm điểm → bắt lỗi thanh điệu
python3 scripts/e2e-pwa.py             # manifest + service worker + cache offline
python3 scripts/e2e-notebook.py         # lưu từ → sổ từ vựng → ôn tập → xoá
python3 scripts/e2e-tts.py              # TTS máy chủ + nút "Nghe" (cần mock + key)
python3 scripts/e2e-sweep.py            # quét 10 trang, bắt lỗi console / HTTP
python3 scripts/e2e-interact.py         # trả lời quiz, ôn flashcard, tìm kiếm, gửi tin
python3 scripts/e2e-voice-chat.py       # ghi âm trong chat + kiểm tra mobile 390px
python3 scripts/e2e-legacy-state.py     # tương thích dữ liệu người dùng phiên bản cũ
python3 scripts/e2e-a11y.py              # nút có tên, điều hướng bằng bàn phím
python3 scripts/e2e-quiz-quality.py      # sinh câu hỏi HSK2 và kiểm tra chất lượng
python3 scripts/e2e-click-all.py         # bấm mọi nút trên 13 trang, bắt lỗi console
python3 scripts/e2e-edge-routes.py       # route sai, tìm kiếm biên, trang rỗng
python3 scripts/e2e-offline.py           # tắt mạng thật rồi tải lại từng trang
python3 scripts/e2e-account.py           # đăng ký → học → đồng bộ → đăng nhập máy khác
python3 scripts/e2e-account-ui.py        # trang /account: form (máy chủ) vs hướng dẫn (bản tĩnh)
python3 scripts/e2e-tts-wordlist.py      # nút loa nghe đọc từ + câu ví dụ + flashcard

# AI roleplay không cần khoá thật: mock server OpenAI-compatible
node scripts/mock-llm.js &
OPENAI_API_KEY=test-key WHISPER_API_BASE=http://127.0.0.1:3999/v1 npm start
python3 scripts/e2e-ai-roleplay.py
`@

### Biến môi trường (tuỳ chọn)

Sao chép `.env.example` → `.env.local`. Chỉ cần khi bật Whisper / Azure / AI roleplay / TTS máy chủ:

`@
OPENAI_API_KEY=      # Whisper transcription + AI roleplay + TTS máy chủ
WHISPER_API_BASE=
OPENAI_TTS_MODEL=gpt-4o-mini-tts
AZURE_SPEECH_KEY=    # Azure Pronunciation Assessment + Azure TTS
AZURE_SPEECH_REGION=eastasia
`@

---

## 📂 Cấu trúc thư mục

`@
src/
├── app/            # Next.js App Router (trang + API routes)
│   ├── chat/       # Luyện giao tiếp
│   ├── hsk/        # Ôn thi HSK 1–4
│   ├── pronounce/  # Luyện phát âm
│   └── progress/   # Tiến độ
├── components/     # UI dùng chung (không chứa logic nghiệp vụ)
├── core/           # Lõi nghiệp vụ (không import React)
│   ├── types/      # Kiểu dữ liệu TS cho toàn hệ thống
│   ├── data/       # HSK 1–4, câu mẫu, ngữ pháp, kịch bản
│   ├── audio/      # YIN · tách âm tiết · thanh điệu · ghi âm
│   ├── speech/     # ASR (Web Speech/Whisper) · TTS
│   ├── scoring/    # Căn chỉnh âm tiết · chấm điểm
│   ├── srs/        # SM-2
│   └── store/      # Zustand + persist
├── lib/            # pinyin helpers, utils
├── tests/          # Unit test cho lõi thuật toán (vitest)
└── docs/           # Kiến trúc + ảnh giao diện
`@

Chi tiết đầy đủ: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**

---

## 🧩 Kiến trúc ngắn gọn

`@
Trình bày (app, components)
        │  chỉ đọc dữ liệu & gọi hàm thuần
Nghiệp vụ (core: data · srs · audio · speech · scoring)
        │  gọi HTTP (tuỳ chọn)
Dịch vụ (app/api: proxy Whisper / Azure)
`@

Quy tắc phụ thuộc: `app → core` một chiều. `core` không bao giờ import từ `app` hay `components`.

---

## 🇨🇳 Về bộ dữ liệu HSK

- Bộ từ viết theo **tuple** gọn, chuẩn hoá tự động qua `defineLevel()` (sinh `id`, `pyPlain` bỏ dấu, `tone`).
- `pyPlain` và `tone` là nền tảng cho module chấm phát âm ở Phần 3: so khớp với kết quả ASR và đối chiếu thanh điệu.
- Pinyin viết theo kiểu từ điển (`wǒmen`, `míngzi`) nên được tách âm tiết bằng bộ tách riêng (`splitPinyinSyllables`) để luôn khớp 1 chữ Hán = 1 âm tiết.
- Trình kiểm tra tự động bắt: trùng ID, từ trùng trong cùng cấp, thiếu pinyin/nghĩa, sai số thanh, kịch bản thiếu lượt thoại, **lệch số âm tiết so với số chữ Hán**.
- Mỗi từ có thêm `pyPlain` (pinyin không dấu) và `viPlain` (nghĩa tiếng Việt không dấu) — tìm kiếm chấp nhận cả hai kiểu gõ: `ni hao`, `nihao`, `hoc`, `duong`.
- **121 câu nghe** chia theo 4 kiểu (trần định · câu hỏi · mệnh lệnh · hội thoại), **40 điểm ngữ pháp**, **17 kịch bản hội thoại** phủ đủ 10 chủ đề (gặp gỡ · mua sắm · ẩm thực · du lịch · công việc · gia đình · sức khoẻ · học tập · thành phố · điện thoại).
- Validator kiểm tra cả **chất lượng nội dung**: không trùng câu, mỗi cấp HSK phải có câu hỏi và câu mệnh lệnh, mọi chủ đề phải có kịch bản, từ khoá phải xuất hiện thật trong lời thoại, và **số âm tiết pinyin phải khớp số chữ Hán** (áp dụng cho cả câu mẫu, lượt thoại, ví dụ ngữ pháp và gợi ý trả lời).

`@bash
$ npm run data:validate
Tổng: 734 từ · 121 câu · 40 điểm ngữ pháp · 17 kịch bản
✓ Không có lỗi (0 cảnh báo).
`@

---

## 📸 Giao diện

| Trang chủ | Khung chat roleplay |
|---|---|
| ![Trang chủ](docs/screenshots/01-home.png) | ![Khung chat](docs/screenshots/02-chat-scenario.png) |

| Duyệt từ HSK | Mobile |
|---|---|
| ![Duyệt từ](docs/screenshots/03-hsk-level.png) | ![Mobile](docs/screenshots/04-mobile-home.png) |

| Phòng lab phát âm | Kết quả chấm điểm |
|---|---|
| ![Phòng lab](docs/screenshots/05-pronounce-lab.png) | ![Kết quả](docs/screenshots/06-pronounce-result.png) |

| Flashcard SRS | Bài luyện trắc nghiệm |
|---|---|
| ![Flashcard](docs/screenshots/07-flashcard.png) | ![Quiz](docs/screenshots/08-quiz.png) |

| Trả lời bằng giọng nói | AI roleplay |
|---|---|
| ![Trả lời bằng giọng nói](docs/screenshots/09-chat-voice.png) | ![AI roleplay](docs/screenshots/10-chat-ai-roleplay.png) |

| Sổ từ vựng | Ôn tập nhanh |
|---|---|
| ![Sổ từ](docs/screenshots/11-notebook.png) | ![Ôn tập](docs/screenshots/12-notebook-review.png) |

| Trang 404 tiếng Việt | Giao diện mobile |
|---|---|
| ![404](docs/screenshots/13-not-found.png) | ![Mobile](docs/screenshots/04-mobile-home.png) |

| Tài khoản & đồng bộ | Nghe đọc từ vựng |
|---|---|
| ![Tài khoản](docs/screenshots/14-account-signedin.png) | ![Nghe đọc](docs/screenshots/16-tts-wordlist.png) |

---

## 🗺️ Lộ trình

| Phần | Nội dung | Trạng thái |
|---|---|---|
| 1 | Kiến trúc, công nghệ, cấu trúc thư mục, model dữ liệu | ✅ |
| 2 | Dữ liệu HSK 1–4 + kịch bản hội thoại + validator | ✅ |
| 3 | Module nhận diện giọng nói & phát âm (YIN · DTW · 4 thanh điệu · ASR · TTS) | ✅ |
| 4 | Giao diện hoàn chỉnh (flashcard SRS, bài tập, roleplay có mic, biểu đồ thanh điệu) | ✅ |
| 5 | Mở rộng dữ liệu: 121 câu nghe · 17 kịch bản (đủ 10 chủ đề) · 40 điểm ngữ pháp + validator kiểm tra chất lượng nội dung | ✅ |
| 6 | Bản build tĩnh (`npm run build:static`) để đưa lên link web, không cần máy chủ / API key | ✅ |
| 7 | Tài khoản + đồng bộ tiến độ qua tài khoản (SQLite, scrypt, gộp không mất dữ liệu) | ✅ |
| 8 | Nghe đọc từ vựng (nút loa trên thẻ từ, câu ví dụ và flashcard) | ✅ |

---

## 🛠 Công nghệ

Next.js 15 · React 19 · TypeScript · Tailwind CSS · Zustand · Web Audio API · Web Speech API · Lucide

---

## 📄 Giấy phép

Mã nguồn phát hành theo giấy phép **MIT** — xem tệp LICENSE ở thư mục gốc.

Dữ liệu mẫu do dự án tự biên soạn phục vụ mục đích học tập. Khi mở rộng ra bộ từ vựng HSK chính thức, vui lòng kiểm tra điều khoản bản quyền của nguồn dữ liệu sử dụng.

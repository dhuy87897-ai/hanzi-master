/**
 * Kiem tra du lieu HSK: trung lap, thieu pinyin/nghia, sai cap, thieu vi du.
 * Chay: npm run data:validate
 */

import { allWords, wordsByLevel, allSentences, allGrammarPoints, allScenarios } from "../src/core/data";
import { detectTone, stripTones } from "../src/lib/pinyin";
import { splitPinyinSyllables } from "../src/lib/pinyin_syllables";
import type { HSKLevel, ScenarioTheme, SentenceType } from "../src/core/types";

let errorCount = 0;
let warnCount = 0;

/**
 * Kiem tra so am tiet pinyin co khop so chu Han khong.
 *
 * Pinyin trong du lieu duoc viet theo kieu tu dien ("wǒmen"), nen phai tach
 * am tiet theo luat tieng Trung. Neu lech, phong lab phat am se ghep sai chu
 * va cham sai thanh dieu.
 *
 * Luu y: noi dung trong app phai tranh dung biet ngoai hoa (儿化) nhu "nǎr"
 * (哪儿) - mot am tiet nhung hai chu Han, se lech so am tiet. Hay viet "nǎlǐ"
 * (哪里) de moi chu Han tuong ung dung mot am tiet.
 */
function checkSyllables(label: string, zh: string, py: string) {
  const chars = [...zh].filter((c) => /[\u4e00-\u9fa5]/.test(c)).length;
  // Cach ghep nhat: dung de so am tiet that cua chuoi pinyin
  const natural = splitPinyinSyllables(py);
  if (natural.length !== chars) {
    error(
      `Số âm tiết lệch ở ${label}: ${chars} chữ Hán nhưng pinyin có ${natural.length} âm tiết ` +
        `("${py}")`,
    );
    return;
  }
  // Cach bi ep so am tiet: phai giong het cach ghep nhat
  const forced = splitPinyinSyllables(py, chars);
  if (forced.join(" ") !== natural.join(" ")) {
    error(
      `Cách tách âm tiết không tự nhiên ở ${label}: "${py}" → ${forced.join(" ")}`,
    );
  }
}

function error(msg: string) {
  errorCount++;
  console.error(`  ✗ ${msg}`);
}
function warn(msg: string) {
  warnCount++;
  console.warn(`  ! ${msg}`);
}

// 1. ID / tu trung lap
console.log("Kiểm tra từ vựng…");
const seenIds = new Set<string>();
const seenZh = new Map<string, string>();
for (const w of allWords) {
  if (seenIds.has(w.id)) error(`ID trùng: ${w.id}`);
  seenIds.add(w.id);

  const key = `${w.level}:${w.zh}`;
  if (seenZh.has(key)) {
    warn(`Từ trùng trong cùng cấp: ${w.zh} (${seenZh.get(key)} và ${w.id})`);
  } else {
    seenZh.set(key, w.id);
  }

  if (!w.zh || !w.py || !w.vi) error(`Thiếu dữ liệu ở ${w.id}`);
  if (w.level !== (Number(w.id.match(/hsk(\d)/)?.[1]) as HSKLevel)) {
    error(`Sai cấp HSK ở ${w.id}`);
  }
  if (w.pyPlain !== stripTones(w.py)) error(`pyPlain sai ở ${w.id}`);
  if (w.tone !== detectTone(w.py)) error(`Thanh điệu sai ở ${w.id}`);
  if (!w.example) warn(`Chưa có ví dụ: ${w.id} ${w.zh}`);
}

// 2. Can bang muc do
console.log("Kiểm tra phân bổ theo cấp…");
const counts = ([1, 2, 3, 4] as HSKLevel[]).map((l) => wordsByLevel[l].length);
console.log(`  Số từ mỗi cấp: HSK1=${counts[0]} HSK2=${counts[1]} HSK3=${counts[2]} HSK4=${counts[3]}`);
if (Math.max(...counts) / Math.min(...counts) > 3) {
  warn("Phân bổ giữa các cấp chênh lệch lớn (>3 lần)");
}

// 3. Câu mẫu
console.log("Kiểm tra câu mẫu…");
const sentIds = new Set<string>();
for (const s of allSentences) {
  if (sentIds.has(s.id)) error(`ID câu trùng: ${s.id}`);
  sentIds.add(s.id);
  if (!s.zh || !s.py || !s.vi) error(`Câu thiếu dữ liệu: ${s.id}`);
  checkSyllables(`câu ${s.id}`, s.zh, s.py);
}

// 4. Ngữ pháp
console.log("Kiểm tra điểm ngữ pháp…");
const gIds = new Set<string>();
for (const g of allGrammarPoints) {
  if (gIds.has(g.id)) error(`ID ngữ pháp trùng: ${g.id}`);
  gIds.add(g.id);
  if (g.examples.length === 0) error("Điểm ngữ pháp không có ví dụ: " + g.id);
}

// 5. Kịch bản
console.log("Kiểm tra kịch bản hội thoại…");
const scIds = new Set<string>();
for (const sc of allScenarios) {
  if (scIds.has(sc.id)) error(`ID kịch bản trùng: ${sc.id}`);
  scIds.add(sc.id);
  if (!sc.opening?.zh) error(`Kịch bản thiếu opening: ${sc.id}`);
  if (sc.lines.length === 0) error(`Kịch bản không có lượt thoại: ${sc.id}`);
  if (sc.suggestedReplies.length < 3) warn(`Ít gợi ý trả lời: ${sc.id}`);
  for (const l of [sc.opening, ...sc.lines]) {
    if (!l.zh || !l.py || !l.vi) error(`Lượt thoại thiếu dữ liệu ở ${sc.id}/${l.id}`);
    checkSyllables(`lượt thoại ${sc.id}/${l.id}`, l.zh, l.py);
  }
}

// 6. Chat luong noi dung: trung lap, phan bo kieu cau, phu chu de, tu khoa
console.log("Kiểm tra chất lượng nội dung…");

// 6a. Cau mau trung nhau
const sentZh = new Map<string, string>();
for (const s of allSentences) {
  const key = s.zh.replace(/[\s，。？！、,.?!]/g, "");
  if (sentZh.has(key)) {
    error(`Câu trùng: "${s.zh}" (${sentZh.get(key)} và ${s.id})`);
  } else {
    sentZh.set(key, s.id);
  }
}

// 6b. Moi cap deu phai co cau hoi va cau menh lenh
const typesByLevel = new Map<number, Set<string>>();
for (const s of allSentences) {
  if (!typesByLevel.has(s.level)) typesByLevel.set(s.level, new Set());
  typesByLevel.get(s.level)!.add(s.type);
}
for (const level of [1, 2, 3, 4]) {
  const types = typesByLevel.get(level) ?? new Set<string>();
  for (const need of ["question", "imperative"] as SentenceType[]) {
    if (!types.has(need)) error(`HSK ${level} chưa có câu loại "${need}"`);
  }
}
const allTypes = new Set(allSentences.map((s) => s.type));
for (const need of ["statement", "question", "imperative", "dialogue"] as SentenceType[]) {
  if (!allTypes.has(need)) error(`Ngân hàng câu thiếu loại "${need}"`);
}

// 6c. Moi chu de kich ban deu phai co it nhat mot kich ban
const usedThemes = new Set(allScenarios.map((s) => s.theme));
const ALL_THEMES: ScenarioTheme[] = [
  "intro",
  "shopping",
  "food",
  "travel",
  "work",
  "family",
  "health",
  "study",
  "city",
  "phone",
];
for (const theme of ALL_THEMES) {
  if (!usedThemes.has(theme)) error(`Chủ đề "${theme}" chưa có kịch bản nào`);
}

// 6d. Tu khoa phai xuat hien trong loi thoai cua kich ban
for (const sc of allScenarios) {
  const text = [sc.opening.zh, ...sc.lines.map((l) => l.zh)].join("");
  for (const kw of sc.keyWords) {
    const clean = kw.replace(/[…\.。]/g, "");
    if (!clean) continue;
    if (!text.includes(clean)) {
      warn(`Từ khoá "${kw}" không xuất hiện trong thoại của ${sc.id}`);
    }
  }
}

// 6e. Vi du ngu phap va goi y tra loi cung phai dung so am tiet
for (const g of allGrammarPoints) {
  for (const ex of g.examples) checkSyllables(`ví dụ ${g.id}`, ex.zh, ex.py);
}
for (const sc of allScenarios) {
  for (const r of sc.suggestedReplies) checkSyllables(`gợi ý ${sc.id}`, r.zh, r.py);
}

// 6f. So diem ngu phap moi cap
for (const level of [1, 2, 3, 4]) {
  const n = allGrammarPoints.filter((g) => g.level === level).length;
  if (n < 10) error(`HSK ${level} chỉ có ${n} điểm ngữ pháp (cần ≥ 10)`);
}

console.log("");
console.log(`Tổng: ${allWords.length} từ · ${allSentences.length} câu · ${allGrammarPoints.length} điểm ngữ pháp · ${allScenarios.length} kịch bản`);
if (errorCount > 0) {
  console.error(`✗ Có ${errorCount} lỗi.`);
  process.exit(1);
}
console.log(`✓ Không có lỗi (${warnCount} cảnh báo).`);

"use client";

import { useEffect, useMemo, useState } from "react";
import { Volume2, Gauge, Lightbulb, Send, Bot, ScrollText } from "lucide-react";

import { HanziText } from "@/components/hanzi/HanziText";
import { VoiceReply } from "./VoiceReply";
import { AiChat } from "./AiChat";
import { speakAsync } from "@/core/speech/tts";
import { isRoleplayAvailable } from "@/core/chat/roleplay";
import { cn } from "@/lib/utils";
import type { DialogueLine, Scenario } from "@/core/types";

/** Che do hoi thoai. */
type ChatMode = "scripted" | "ai";

/**
 * Khung chat phong vai (roleplay).
 *
 * - Che do "Kich ban": loi thoai mau + goi y tra loi + giai thich ngan phap.
 * - Che do "AI": nhan vien AI noi dua tren tinh huong (can khoa API, tu fallback).
 * - Nut loa phat tieng chuan (binh thuong / cham).
 * - O "tra loi bang giong noi": ghi am, cham diem phat am so voi cau mau.
 */
export function ScenarioPlayer({ scenario }: { scenario: Scenario }) {
  const [showPinyin, setShowPinyin] = useState(true);
  const [showMeaning, setShowMeaning] = useState(true);
  const [userLines, setUserLines] = useState<DialogueLine[]>([]);
  const [openNote, setOpenNote] = useState<string | null>(null);
  const [mode, setMode] = useState<ChatMode>("scripted");
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);

  const lines: DialogueLine[] = [scenario.opening, ...scenario.lines];

  /** Kiem tra xem server co AI roleplay khong (khong lo key). */
  useEffect(() => {
    let alive = true;
    void isRoleplayAvailable().then((ok) => {
      if (alive) setAiAvailable(ok);
    });
    return () => {
      alive = false;
    };
  }, []);

  /** Cau mau dau tien cua nguoi dung trong kich ban. */
  const expectedUserLine = useMemo(
    () => scenario.lines.find((l) => l.role === "user"),
    [scenario.lines],
  );

  function addReply(index: number) {
    const reply = scenario.suggestedReplies[index];
    if (!reply) return;
    const line: DialogueLine = {
      id: "user-" + Date.now(),
      role: "user",
      zh: reply.zh,
      py: reply.py,
      vi: reply.vi,
    };
    setUserLines((prev) => prev.concat(line));
  }

  function addSpoken(transcript: string) {
    if (!transcript.trim()) return;
    const line: DialogueLine = {
      id: "spoken-" + Date.now(),
      role: "user",
      zh: transcript,
      py: "",
      vi: "Bạn đã nói (ghi bằng giọng)",
    };
    setUserLines((prev) => prev.concat(line));
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col">
      {/* Thanh dieu khien hien thi */}
      <div className="sticky top-14 z-20 -mx-4 mb-4 flex flex-wrap items-center gap-2 border-b border-ink-100 bg-white/85 px-4 py-3 backdrop-blur lg:top-0">
        <button
          onClick={() => setShowPinyin((v) => !v)}
          className={cn(
            "rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
            showPinyin ? "bg-brand-50 text-brand-700" : "bg-ink-50 text-ink-500",
          )}
        >
          Pinyin: {showPinyin ? "Bật" : "Tắt"}
        </button>
        <button
          onClick={() => setShowMeaning((v) => !v)}
          className={cn(
            "rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
            showMeaning ? "bg-brand-50 text-brand-700" : "bg-ink-50 text-ink-500",
          )}
        >
          Nghĩa: {showMeaning ? "Bật" : "Tắt"}
        </button>

        <div className="ml-auto flex items-center gap-1 rounded-lg border border-ink-100 bg-white p-1">
          <button
            onClick={() => setMode("scripted")}
            className={cn(
              "inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
              mode === "scripted" ? "bg-ink-900 text-white" : "text-ink-500 hover:bg-ink-50",
            )}
          >
            <ScrollText className="h-3.5 w-3.5" /> Kịch bản
          </button>
          <button
            onClick={() => setMode("ai")}
            disabled={aiAvailable === false}
            title={
              aiAvailable === false
                ? "Cần cấu hình OPENAI_API_KEY trong .env.local để dùng AI roleplay"
                : "AI trả lời tự nhiên theo tình huống"
            }
            className={cn(
              "inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
              mode === "ai" ? "bg-brand-500 text-white" : "text-ink-500 hover:bg-ink-50",
            )}
          >
            <Bot className="h-3.5 w-3.5" /> AI
          </button>
        </div>
      </div>

      {mode === "ai" ? (
        <AiChat
          scenario={scenario}
          showPinyin={showPinyin}
          showMeaning={showMeaning}
          onFallback={() => setMode("scripted")}
        />
      ) : (
        <>
          {/* Bong thoai */}
          <div className="space-y-4 pb-44">
            {lines.map((line) => (
              <Bubble
                key={line.id}
                line={line}
                showPinyin={showPinyin}
                showMeaning={showMeaning}
                openNote={openNote}
                onToggleNote={(id) => setOpenNote((cur) => (cur === id ? null : id))}
              />
            ))}

            {userLines.map((line) => (
              <Bubble
                key={line.id}
                line={line}
                showPinyin={showPinyin}
                showMeaning={showMeaning}
                openNote={openNote}
                onToggleNote={() => undefined}
              />
            ))}
          </div>

          {/* Khung ghep cau tra loi */}
          <div className="sticky bottom-20 z-10 space-y-3 border-t border-ink-100 bg-white/95 p-3 shadow-[0_-8px_24px_-16px_rgba(17,24,35,.35)] backdrop-blur lg:bottom-0">
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-ink-400">
                <Lightbulb className="h-3.5 w-3.5" /> Gợi ý trả lời
              </p>
              <div className="flex flex-wrap gap-2">
                {scenario.suggestedReplies.map((reply, i) => (
                  <button
                    key={reply.zh}
                    onClick={() => addReply(i)}
                    className="group flex items-center gap-2 rounded-xl border border-ink-100 bg-white px-3 py-2 text-left transition-colors hover:border-brand-300 hover:bg-brand-50/50"
                  >
                    <span className="hanzi text-sm text-ink-800">{reply.zh}</span>
                    <span className="text-xs text-ink-400">{reply.py}</span>
                    <Send className="h-3.5 w-3.5 text-ink-300 group-hover:text-brand-500" />
                  </button>
                ))}
              </div>
            </div>

            {expectedUserLine ? (
              <div className="rounded-xl border border-ink-100 bg-ink-50/50 p-2.5">
                <p className="mb-1.5 text-[11px] font-medium text-ink-500">
                  Trả lời bằng giọng nói (câu mẫu: {expectedUserLine.zh})
                </p>
                <VoiceReply
                  target={expectedUserLine.zh}
                  targetPy={expectedUserLine.py}
                  onSpoken={addSpoken}
                />
              </div>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}

function Bubble({
  line,
  showPinyin,
  showMeaning,
  openNote,
  onToggleNote,
}: {
  line: DialogueLine;
  showPinyin: boolean;
  showMeaning: boolean;
  openNote: string | null;
  onToggleNote: (id: string) => void;
}) {
  const isAI = line.role === "ai";
  const hasNote = Boolean(line.grammarNote || line.vocabNote);

  return (
    <div className={cn("flex gap-2.5", isAI ? "justify-start" : "justify-end")}>
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-4 py-3 shadow-card sm:max-w-[75%]",
          isAI ? "rounded-bl-md border border-ink-100 bg-white" : "rounded-br-md bg-brand-500 text-white",
        )}
      >
        <HanziText
          zh={line.zh}
          py={line.py}
          vi={line.vi}
          showPinyin={showPinyin}
          showMeaning={showMeaning}
          size="md"
          className={
            isAI
              ? undefined
              : "[&_p]:text-white/90 [&_.hanzi]:text-white [&_.pinyin]:text-white/80"
          }
        />

        {isAI && hasNote ? (
          <div className="mt-2 border-t border-dashed border-ink-100 pt-2">
            <button
              onClick={() => onToggleNote(line.id)}
              className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700"
            >
              <Lightbulb className="h-3.5 w-3.5" />
              {openNote === line.id ? "Ẩn giải thích" : "Giải thích"}
            </button>
            {openNote === line.id ? (
              <div className="mt-1.5 space-y-1 text-xs leading-relaxed">
                {line.grammarNote ? (
                  <p className="text-ink-600">
                    <span className="font-semibold text-ink-800">Ngữ pháp:</span> {line.grammarNote}
                  </p>
                ) : null}
                {line.vocabNote ? (
                  <p className="text-ink-600">
                    <span className="font-semibold text-ink-800">Từ vựng:</span> {line.vocabNote}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {isAI ? (
        <div className="mt-1 flex shrink-0 flex-col gap-1">
          <button
            aria-label="Nghe phát âm"
            onClick={() => void speakAsync(line.zh, { rate: 1 })}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-ink-100 bg-white text-ink-400 transition-colors hover:border-brand-300 hover:text-brand-600"
          >
            <Volume2 className="h-4 w-4" />
          </button>
          <button
            aria-label="Nghe chậm"
            onClick={() => void speakAsync(line.zh, { rate: 0.5 })}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-ink-100 bg-white text-ink-400 transition-colors hover:border-brand-300 hover:text-brand-600"
          >
            <Gauge className="h-4 w-4" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

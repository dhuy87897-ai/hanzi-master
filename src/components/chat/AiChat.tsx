"use client";

import { useRef, useState } from "react";
import { Send, Sparkles, Bot, AlertCircle } from "lucide-react";

import { HanziText } from "@/components/hanzi/HanziText";
import { VoiceReply } from "./VoiceReply";
import { requestAiReply, type RoleplayTurn } from "@/core/chat/roleplay";
import { speakAsync } from "@/core/speech/tts";
import type { Scenario } from "@/core/types";
import { cn } from "@/lib/utils";

/**
 * Hoi thoai AI that: nhan vien AI noi dua tren tinh huong, nguoi hoc
 * tra loi bang text hoac giong noi.
 */
export function AiChat({
  scenario,
  showPinyin,
  showMeaning,
  onFallback,
}: {
  scenario: Scenario;
  showPinyin: boolean;
  showMeaning: boolean;
  /** Goi khi AI loi va nguoi hoc muon quay lai che do kich ban. */
  onFallback?: () => void;
}) {
  const [turns, setTurns] = useState<RoleplayTurn[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const turnsRef = useRef<RoleplayTurn[]>([]);

  async function send(text: string) {
    const clean = text.trim();
    if (!clean || loading) return;

    const userTurn: RoleplayTurn = { role: "user", zh: clean };
    const nextTurns = [...turnsRef.current, userTurn];
    turnsRef.current = nextTurns;
    setTurns(nextTurns);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const reply = await requestAiReply(scenario.id, nextTurns, clean);
      const aiTurn: RoleplayTurn = {
        role: "assistant",
        zh: reply.zh ?? "",
        py: reply.py,
        vi: reply.vi,
        note: reply.note,
      };
      const withAi = [...turnsRef.current, aiTurn];
      turnsRef.current = withAi;
      setTurns(withAi);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Khong ket noi duoc AI.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Loi chao cua nhan vien AI */}
      <div className="flex gap-2.5">
        <div className="max-w-[85%] rounded-2xl rounded-bl-md border border-ink-100 bg-white px-4 py-3 shadow-card sm:max-w-[75%]">
          <HanziText
            zh={scenario.opening.zh}
            py={scenario.opening.py}
            vi={scenario.opening.vi}
            showPinyin={showPinyin}
            showMeaning={showMeaning}
          />
        </div>
        <button
          aria-label="Nghe phát âm"
          onClick={() => void speakAsync(scenario.opening.zh)}
          className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-ink-100 bg-white text-ink-400 hover:border-brand-300 hover:text-brand-600"
        >
          <Bot className="h-4 w-4" />
        </button>
      </div>

      {/* Cac luot hoi thoai */}
      {turns.map((turn, i) => (
        <div key={i} className={cn("flex gap-2.5", turn.role === "user" ? "justify-end" : "justify-start")}>
          <div
            className={cn(
              "max-w-[85%] rounded-2xl px-4 py-3 shadow-card sm:max-w-[75%]",
              turn.role === "user"
                ? "rounded-br-md bg-brand-500 text-white"
                : "rounded-bl-md border border-ink-100 bg-white",
            )}
          >
            <HanziText
              zh={turn.zh}
              py={turn.py}
              vi={turn.vi}
              showPinyin={showPinyin}
              showMeaning={showMeaning}
              className={
                turn.role === "user"
                  ? "[&_p]:text-white/90 [&_.hanzi]:text-white [&_.pinyin]:text-white/80"
                  : undefined
              }
            />
            {turn.note ? (
              <p className="mt-2 border-t border-dashed border-ink-100 pt-2 text-xs text-ink-500">
                <span className="font-semibold text-ink-700">Góp ý: </span>
                {turn.note}
              </p>
            ) : null}
          </div>
        </div>
      ))}

      {loading ? (
        <p className="flex items-center gap-2 text-sm text-ink-400">
          <Sparkles className="h-4 w-4 animate-pulse text-brand-500" />
          AI đang soạn câu trả lời…
        </p>
      ) : null}

      {error ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-score-poor/30 bg-red-50 px-3 py-2 text-sm text-score-poor">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="min-w-0 flex-1">{error}</span>
          {onFallback ? (
            <button
              onClick={onFallback}
              className="rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-score-poor shadow-sm"
            >
              Dùng kịch bản có sẵn
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Goi y tra loi nhanh */}
      <div className="flex flex-wrap gap-2">
        {scenario.suggestedReplies.slice(0, 3).map((reply) => (
          <button
            key={reply.zh}
            onClick={() => void send(reply.zh)}
            className="rounded-xl border border-ink-100 bg-white px-3 py-2 text-sm transition-colors hover:border-brand-300 hover:bg-brand-50/50"
          >
            <span className="hanzi text-ink-800">{reply.zh}</span>
          </button>
        ))}
      </div>

      {/* O nhap lieu + giong noi */}
      <div className="space-y-2 rounded-xl border border-ink-100 bg-white/90 p-3">
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send(input);
              }
            }}
            rows={2}
            placeholder="Trả lời bằng tiếng Trung (Enter để gửi, Shift+Enter xuống dòng)"
            className="min-h-[44px] flex-1 resize-none rounded-lg border border-ink-100 px-3 py-2 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
          />
          <button
            onClick={() => void send(input)}
            disabled={!input.trim() || loading}
            aria-label="Gửi"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white transition-colors hover:bg-brand-600 disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-lg bg-ink-50/60 p-2">
          <p className="mb-1.5 text-[11px] font-medium text-ink-500">
            Hoặc trả lời bằng giọng nói (được chấm điểm phát âm)
          </p>
          <VoiceReply
            target={scenario.opening.zh}
            targetPy={scenario.opening.py}
            onSpoken={(text) => void send(text)}
          />
        </div>
      </div>
    </div>
  );
}

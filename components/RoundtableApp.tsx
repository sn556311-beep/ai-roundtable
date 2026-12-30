"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCheck, Copy, Loader2, MessagesSquare, Plus } from "lucide-react";
import { buildSummaryMarkdown, copyText } from "@/lib/export";
import { LIMITS, MEMBER_ORDER } from "@/lib/members";
import type { MemberId, RoundtableResponse, RoundtableSuccess, ServiceInfo } from "@/lib/types";
import ChatThread from "./ChatThread";
import SetupPanel from "./SetupPanel";

type Phase = "idle" | "running" | "done";

const DEFAULT_MEMBERS: MemberId[] = ["gpt", "claude", "gemini", "chair"];
const REQUEST_TIMEOUT_MS = 95_000;

function StatusPill({ service }: { service: ServiceInfo | null }) {
  if (!service) return null;
  if (service.demoMode) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-400/10 px-2.5 py-1 text-[10.5px] font-bold text-amber-200">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
        데모 모드
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 text-[10.5px] font-bold text-emerald-200"
      title="OpenRouter API 키가 연결되어 실제 모델이 토론합니다"
    >
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
      Live
    </span>
  );
}

export default function RoundtableApp() {
  const [topic, setTopic] = useState("");
  const [selected, setSelected] = useState<MemberId[]>(DEFAULT_MEMBERS);
  const [rounds, setRounds] = useState<1 | 2 | 3>(2);
  const [freeOnly, setFreeOnly] = useState(false);

  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<RoundtableSuccess | null>(null);
  const [pendingMembers, setPendingMembers] = useState<MemberId[]>(DEFAULT_MEMBERS);
  const [revealed, setRevealed] = useState(0);
  const [summaryShown, setSummaryShown] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [memberHint, setMemberHint] = useState<string | null>(null);
  const [service, setService] = useState<ServiceInfo | null>(null);
  const [copied, setCopied] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  // Service status (demo mode? which models?) — no secrets in this response.
  useEffect(() => {
    let alive = true;
    fetch("/api/roundtable")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: ServiceInfo | null) => {
        if (alive && data && data.ok) setService(data);
      })
      .catch(() => {
        /* status pill is optional */
      });
    return () => {
      alive = false;
    };
  }, []);

  // Staggered reveal of the turns (works for both demo and real mode).
  useEffect(() => {
    if (phase !== "done" || !result) return;
    const turns = result.turns;

    if (revealed < turns.length) {
      const next = turns[revealed];
      const delay =
        revealed === 0 ? 450 : Math.min(1100, 350 + Math.min(next.content.length, 450) * 1.6);
      const timer = window.setTimeout(() => setRevealed((n) => n + 1), delay);
      return () => window.clearTimeout(timer);
    }

    if (result.summary && !summaryShown) {
      const timer = window.setTimeout(() => setSummaryShown(true), 1000);
      return () => window.clearTimeout(timer);
    }
  }, [phase, result, revealed, summaryShown]);

  // Keep the newest bubble in view.
  useEffect(() => {
    if (phase === "idle") return;
    const timer = window.setTimeout(() => {
      bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [phase, result, revealed, summaryShown]);

  const toggleMember = (id: MemberId) => {
    setMemberHint(null);
    if (selected.includes(id)) {
      if (selected.length <= LIMITS.minMembers) {
        setMemberHint(`멤버는 ${LIMITS.minMembers}명 이상 참여해야 해요.`);
        return;
      }
      const next = selected.filter((m) => m !== id);
      if (!next.some((m) => m !== "chair")) {
        setMemberHint("토론자(GPT · Claude · Gemini)가 최소 1명은 필요해요.");
        return;
      }
      setSelected(next);
    } else {
      setSelected(MEMBER_ORDER.filter((m) => m === id || selected.includes(m)));
    }
  };

  const start = useCallback(async () => {
    const cleaned = topic.replace(/\s+/g, " ").trim();
    if (cleaned.length < LIMITS.minTopicChars) {
      setError(`토론 주제를 ${LIMITS.minTopicChars}자 이상 입력해 주세요.`);
      return;
    }
    if (selected.length < LIMITS.minMembers) {
      setError(`멤버를 ${LIMITS.minMembers}명 이상 선택해 주세요.`);
      return;
    }
    if (!selected.some((id) => id !== "chair")) {
      setError("토론자(GPT · Claude · Gemini)를 최소 1명 선택해 주세요.");
      return;
    }

    setError(null);
    setNotice(null);
    setCopied(false);
    setPendingMembers(selected);
    setResult(null);
    setRevealed(0);
    setSummaryShown(false);
    setPhase("running");

    const controller = new AbortController();
    abortRef.current = controller;
    const killTimer = window.setTimeout(() => controller.abort("timeout"), REQUEST_TIMEOUT_MS);

    try {
      const res = await fetch("/api/roundtable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: cleaned,
          members: selected,
          rounds,
          mode: freeOnly ? "free" : "paid",
        }),
        signal: controller.signal,
      });

      const data = (await res.json().catch(() => null)) as RoundtableResponse | null;
      if (!data) {
        setError("서버 응답을 읽지 못했어요. 잠시 뒤 다시 시도해 주세요.");
        setPhase("idle");
        return;
      }
      if (!data.ok) {
        setError(data.error?.message || "토론에 실패했어요. 잠시 뒤 다시 시도해 주세요.");
        setPhase("idle");
        return;
      }
      setResult(data);
      setPhase("done");
    } catch (err) {
      const aborted = err instanceof DOMException && err.name === "AbortError";
      if (aborted && controller.signal.reason === "timeout") {
        setError("응답이 너무 오래 걸려 요청을 멈췄어요. 라운드를 줄여 다시 시도해 주세요.");
      } else if (aborted) {
        setNotice("토론을 중단했어요. 설정은 그대로 남아 있어요.");
      } else {
        setError("네트워크 오류로 토론을 시작하지 못했어요. 연결을 확인하고 다시 시도해 주세요.");
      }
      setPhase("idle");
    } finally {
      window.clearTimeout(killTimer);
      abortRef.current = null;
    }
  }, [topic, selected, rounds, freeOnly]);

  const cancel = useCallback(() => {
    abortRef.current?.abort("cancel");
  }, []);

  const goHome = useCallback(() => {
    setPhase("idle");
    setResult(null);
    setRevealed(0);
    setSummaryShown(false);
    setCopied(false);
    setError(null);
    setNotice(null);
  }, []);

  const handleCopy = useCallback(async () => {
    if (!result) return;
    const ok = await copyText(buildSummaryMarkdown(result));
    if (ok) {
      setCopied(true);
      setNotice(null);
      window.setTimeout(() => setCopied(false), 2400);
    } else {
      setNotice("복사에 실패했어요. 요약 카드를 길게 눌러 직접 복사해 주세요.");
    }
  }, [result]);

  const revealDone = result !== null && revealed >= result.turns.length;
  const canCopyDigest = revealDone && result !== null && !result.summary;

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-canvas/80 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[560px] items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 shadow-lg shadow-indigo-500/25">
              <MessagesSquare className="h-[18px] w-[18px] text-white" />
            </span>
            <div className="leading-tight">
              <div className="text-[15px] font-extrabold tracking-tight text-white">AI 단톡방</div>
              <div className="text-[10.5px] text-zinc-500">GPT · Claude · Gemini 토론 → 진행자 정리</div>
            </div>
          </div>
          <StatusPill service={service} />
        </div>
      </header>

      {/* Content */}
      <main className="mx-auto w-full max-w-[560px] flex-1 px-4 pb-36 pt-5">
        {phase === "idle" ? (
          <SetupPanel
            topic={topic}
            onTopicChange={(v) => {
              setTopic(v);
              if (error) setError(null);
            }}
            selected={selected}
            onToggleMember={toggleMember}
            memberHint={memberHint}
            rounds={rounds}
            onRoundsChange={setRounds}
            freeOnly={freeOnly}
            onFreeOnlyChange={setFreeOnly}
            service={service}
            onStart={start}
            error={error}
            notice={notice}
          />
        ) : (
          <ChatThread
            topic={topic}
            result={result}
            revealed={revealed}
            summaryShown={summaryShown}
            pendingMembers={pendingMembers}
            rounds={rounds}
            copied={copied}
            onCopy={handleCopy}
            onCancel={cancel}
            onRetry={start}
            onNewTopic={goHome}
          />
        )}
        <div ref={bottomRef} className="h-1 w-full" />
      </main>

      {/* Sticky bottom action bar during a session */}
      {phase !== "idle" ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.06] bg-canvas/85 backdrop-blur-xl">
          <div className="mx-auto flex w-full max-w-[560px] items-center gap-2 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3">
            {phase === "running" ? (
              <>
                <div className="flex min-w-0 flex-1 items-center gap-2 text-[12px] text-zinc-400">
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-indigo-300" />
                  <span className="truncate">멤버들이 토론을 준비하는 중…</span>
                </div>
                <button
                  type="button"
                  onClick={cancel}
                  className="flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-[12.5px] font-semibold text-zinc-200 transition hover:bg-white/[0.08] active:scale-[0.98]"
                >
                  중단
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={goHome}
                  className="flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-[12.5px] font-semibold text-zinc-200 transition hover:bg-white/[0.08] active:scale-[0.98]"
                >
                  <Plus className="h-4 w-4" />
                  새 주제
                </button>
                {canCopyDigest ? (
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 px-3 text-[13.5px] font-bold text-white shadow-lg shadow-indigo-500/25 transition active:scale-[0.98]"
                  >
                    {copied ? (
                      <>
                        <CheckCheck className="h-4 w-4" /> 복사됐어요!
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" /> 토론 내용 복사
                      </>
                    )}
                  </button>
                ) : result?.summary && summaryShown ? (
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 px-3 text-[13.5px] font-bold text-white shadow-lg shadow-indigo-500/25 transition active:scale-[0.98]"
                  >
                    {copied ? (
                      <>
                        <CheckCheck className="h-4 w-4" /> 복사됐어요!
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" /> 요약 복사 (피클에 던지기)
                      </>
                    )}
                  </button>
                ) : (
                  <div className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-white/[0.04] text-[12px] text-zinc-500">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    토론 진행 중…
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

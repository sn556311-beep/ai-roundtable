"use client";

import { AlertTriangle, CheckCheck, Copy, Info, Loader2, Sparkles, X } from "lucide-react";
import { MEMBERS, roundMeta } from "@/lib/members";
import type { MemberId, RoundtableSuccess, Turn } from "@/lib/types";
import InlineText from "./InlineText";
import MemberAvatar from "./MemberAvatar";
import SummaryCard from "./SummaryCard";

interface ChatThreadProps {
  topic: string;
  result: RoundtableSuccess | null;
  revealed: number;
  summaryShown: boolean;
  pendingMembers: MemberId[];
  rounds: number;
  copied: boolean;
  onCopy: () => void;
  onCancel: () => void;
  onRetry: () => void;
  onNewTopic: () => void;
}

function RoundDivider({ round }: { round: number }) {
  const meta = roundMeta(round);
  return (
    <div className="flex animate-fade-in items-center gap-2 py-1">
      <div className="h-px flex-1 bg-white/[0.07]" />
      <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-zinc-400">
        {meta.label} · {meta.subtitle}
      </span>
      <div className="h-px flex-1 bg-white/[0.07]" />
    </div>
  );
}

function TurnBubble({ turn, showModel }: { turn: Turn; showModel: boolean }) {
  const member = MEMBERS[turn.memberId];

  if (turn.error) {
    return (
      <div className="flex animate-bubble-in items-start gap-2.5">
        <MemberAvatar id={turn.memberId} size="sm" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`text-[12.5px] font-bold ${member.theme.name}`}>{member.name}</span>
            <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${member.theme.badge}`}>
              {member.role}
            </span>
          </div>
          <div className="mt-1 flex items-start gap-2 rounded-2xl rounded-tl-md border border-rose-400/20 bg-rose-500/[0.07] px-3.5 py-2.5 text-[13px] leading-relaxed text-rose-200/90">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
            <span className="min-w-0 flex-1">이번 발언을 받지 못했어요. {turn.error}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex animate-bubble-in items-start gap-2.5">
      <MemberAvatar id={turn.memberId} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`text-[12.5px] font-bold ${member.theme.name}`}>{member.name}</span>
          <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${member.theme.badge}`}>
            {member.role}
          </span>
        </div>
        <div
          className={`mt-1 rounded-2xl rounded-tl-md border ${member.theme.bubble} bg-surface/90 px-3.5 py-3 text-[14px] leading-[1.72] text-zinc-100 shadow-sm`}
        >
          <p className="whitespace-pre-wrap break-words">
            <InlineText text={turn.content} />
          </p>
        </div>
        {showModel && turn.model ? (
          <div className="mt-1 truncate font-mono text-[10px] text-zinc-600">{turn.model}</div>
        ) : null}
      </div>
    </div>
  );
}

function TypingBubble({ memberId, label }: { memberId: MemberId; label?: string }) {
  const member = MEMBERS[memberId];
  return (
    <div className="flex animate-bubble-in items-start gap-2.5">
      <MemberAvatar id={memberId} size="sm" />
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className={`text-[12.5px] font-bold ${member.theme.name}`}>{member.name}</span>
          <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${member.theme.badge}`}>
            {member.role}
          </span>
        </div>
        <div className="mt-1 inline-flex items-center gap-2 rounded-2xl rounded-tl-md border border-white/[0.06] bg-surface/80 px-3.5 py-2.5">
          <span className="flex items-center gap-1">
            <span
              className="typing-dot h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: member.theme.hex, animationDelay: "0ms" }}
            />
            <span
              className="typing-dot h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: member.theme.hex, animationDelay: "150ms" }}
            />
            <span
              className="typing-dot h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: member.theme.hex, animationDelay: "300ms" }}
            />
          </span>
          <span className="text-[12px] text-zinc-500">{label ?? "입력 중…"}</span>
        </div>
      </div>
    </div>
  );
}

function WaitingCard({ pendingMembers, onCancel }: { pendingMembers: MemberId[]; onCancel: () => void }) {
  const shown = pendingMembers.length > 0 ? pendingMembers : (["gpt", "claude", "gemini", "chair"] as MemberId[]);
  return (
    <div className="animate-fade-in rounded-3xl border border-white/[0.07] bg-surface/80 p-4">
      <div className="flex items-center gap-1.5">
        {shown.map((id) => (
          <MemberAvatar
            key={id}
            id={id}
            size="sm"
            className="animate-soft-pulse ring-2 ring-canvas"
          />
        ))}
        <Loader2 className="ml-2 h-4 w-4 animate-spin text-indigo-300" />
      </div>
      <p className="mt-3 text-[13.5px] font-semibold text-zinc-100">
        멤버 {shown.length}명을 소집했어요. 첫 발언을 기다리는 중…
      </p>
      <p className="mt-1 text-[11.5px] leading-relaxed text-zinc-500">
        실제 모델 모드에서는 보통 15~40초 걸려요. 오래 걸리면 라운드를 줄여 보세요.
      </p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
        <div className="h-full w-1/3 animate-loading-bar rounded-full bg-gradient-to-r from-indigo-400 to-fuchsia-400" />
      </div>
      <button
        type="button"
        onClick={onCancel}
        className="mt-3.5 inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-[12px] font-semibold text-zinc-300 transition hover:bg-white/[0.08] active:scale-[0.98]"
      >
        <X className="h-3.5 w-3.5" />
        중단
      </button>
    </div>
  );
}

export default function ChatThread({
  topic,
  result,
  revealed,
  summaryShown,
  pendingMembers,
  rounds,
  copied,
  onCopy,
  onCancel,
  onRetry,
  onNewTopic,
}: ChatThreadProps) {
  const totalTurns = result?.turns.length ?? 0;
  const revealDone = result !== null && revealed >= totalTurns;
  const nextTurn = result && revealed < totalTurns ? result.turns[revealed] : null;

  const handleCancel = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    onCancel();
  };

  return (
    <div className="space-y-3.5">
      {/* User's topic as a chat bubble */}
      <div className="flex animate-bubble-in justify-end">
        <div className="max-w-[88%]">
          <div className="mb-1 text-right text-[11px] text-zinc-500">나 · 토론 주제</div>
          <div className="whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-gradient-to-br from-indigo-500 to-violet-600 px-4 py-3 text-[14.5px] font-semibold leading-relaxed text-white shadow-lg shadow-indigo-950/40">
            {result?.topic ?? topic}
          </div>
        </div>
      </div>

      {/* Meta line */}
      {result ? (
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
          <span>{result.rounds}라운드</span>
          <span>·</span>
          <span>{result.speakers.map((id) => MEMBERS[id].name).join(" · ")}</span>
          {result.includeChair ? (
            <>
              <span>·</span>
              <span>진행자</span>
            </>
          ) : null}
        </div>
      ) : (
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
          <span>{rounds}라운드 토론 준비 중</span>
        </div>
      )}

      {/* Demo mode banner */}
      {result?.isDemoMode ? (
        <div className="flex animate-fade-in items-start gap-2.5 rounded-2xl border border-amber-400/20 bg-amber-400/[0.07] px-3.5 py-3">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <div className="text-[12px] leading-relaxed text-amber-100/90">
            <span className="font-bold text-amber-200">데모 모드</span> — 서버에{" "}
            <code className="rounded bg-black/30 px-1 py-0.5 font-mono text-[11px] text-amber-200">
              OPENROUTER_API_KEY
            </code>
            가 없어 내장 예시 응답으로 보여 주고 있어요. Vercel에 키를 넣으면 실제 모델이 토론합니다.
          </div>
        </div>
      ) : null}

      {/* Still waiting for the API */}
      {!result ? <WaitingCard pendingMembers={pendingMembers} onCancel={handleCancel} /> : null}

      {/* Revealed turns, grouped by round */}
      {result
        ? Array.from({ length: result.rounds }, (_, i) => i + 1).map((round) => {
            const roundTurns = result.turns.filter((t) => t.round === round);
            const visible = roundTurns.filter((t) => result.turns.indexOf(t) < revealed);
            if (visible.length === 0) return null;
            return (
              <div key={round} className="space-y-3.5">
                <RoundDivider round={round} />
                {visible.map((turn) => (
                  <TurnBubble key={turn.id} turn={turn} showModel={!result.isDemoMode} />
                ))}
              </div>
            );
          })
        : null}

      {/* Typing indicator for the next turn / chair */}
      {nextTurn ? <TypingBubble memberId={nextTurn.memberId} /> : null}
      {result && revealDone && result.summary && !summaryShown ? (
        <TypingBubble memberId="chair" label="토론을 정리하는 중…" />
      ) : null}

      {/* Warnings (partial failures, time budget, free-model fallback) */}
      {result && revealDone && result.warnings.length > 0 ? (
        <div className="flex animate-fade-in items-start gap-2.5 rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] px-3.5 py-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <ul className="min-w-0 flex-1 space-y-1 text-[12px] leading-relaxed text-amber-100/90">
            {result.warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Chair summary */}
      {result && revealDone && result.summary && summaryShown ? (
        <SummaryCard
          result={result}
          copied={copied}
          onCopy={onCopy}
          onRetry={onRetry}
          onNewTopic={onNewTopic}
        />
      ) : null}

      {/* Chair on, but synthesis failed / skipped */}
      {result && revealDone && result.includeChair && !result.summary ? (
        <div className="animate-fade-in rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-3 text-[12.5px] leading-relaxed text-zinc-400">
          진행자 정리를 만들지 못했어요. 위 경고를 확인하고 <span className="font-semibold text-zinc-200">‘다시 토론’</span>
          을 눌러 주세요.
        </div>
      ) : null}

      {/* Chair off → debate-only digest */}
      {result && revealDone && !result.includeChair ? (
        <section className="animate-pop-in rounded-3xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex items-center gap-2 text-[13.5px] font-bold text-zinc-100">
            <Info className="h-4 w-4 text-zinc-400" />
            진행자 없이 토론만 진행했어요
          </div>
          <p className="mt-1.5 text-[12px] leading-relaxed text-zinc-500">
            진행자를 켜면 핵심 결론·리스크·다음 행동까지 정리해 드려요. 지금은 ‘토론 내용 복사’로 발언을 그대로
            가져갈 수 있어요.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onCopy}
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 text-[12.5px] font-bold text-white transition active:scale-[0.98]"
            >
              {copied ? (
                <>
                  <CheckCheck className="h-4 w-4" /> 복사됐어요!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> 토론 내용 복사
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onNewTopic}
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] text-[12.5px] font-semibold text-zinc-200 transition hover:bg-white/[0.08] active:scale-[0.98]"
            >
              새 주제
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}

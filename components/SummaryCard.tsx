"use client";

import {
  AlertTriangle,
  CheckCheck,
  CheckCircle2,
  Copy,
  ListChecks,
  Plus,
  RotateCcw,
  Scale,
  Target,
  type LucideIcon,
} from "lucide-react";
import type { RoundtableSuccess } from "@/lib/types";
import InlineText from "./InlineText";
import MemberAvatar from "./MemberAvatar";

const TONES = {
  emerald: "text-emerald-300",
  amber: "text-amber-300",
  rose: "text-rose-300",
  violet: "text-violet-300",
} as const;

function ListBlock({
  title,
  items,
  icon: Icon,
  tone,
  checkboxes = false,
}: {
  title: string;
  items: string[];
  icon: LucideIcon;
  tone: keyof typeof TONES;
  checkboxes?: boolean;
}) {
  return (
    <div>
      <div className={`flex items-center gap-1.5 text-[12.5px] font-bold ${TONES[tone]}`}>
        <Icon className="h-4 w-4" />
        {title}
      </div>
      <ul className="mt-1.5 space-y-1.5">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2 text-[13px] leading-[1.65] text-zinc-200">
            {checkboxes ? (
              <span
                aria-hidden
                className="mt-[3px] h-3.5 w-3.5 shrink-0 rounded-[4px] border border-violet-300/50 bg-violet-400/10"
              />
            ) : (
              <span aria-hidden className={`mt-[8px] h-1 w-1 shrink-0 rounded-full ${TONES[tone]} bg-current`} />
            )}
            <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">
              <InlineText text={item} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface SummaryCardProps {
  result: RoundtableSuccess;
  copied: boolean;
  onCopy: () => void;
  onRetry: () => void;
  onNewTopic: () => void;
}

export default function SummaryCard({ result, copied, onCopy, onRetry, onNewTopic }: SummaryCardProps) {
  const s = result.summary;
  if (!s) return null;

  return (
    <section className="mt-2 animate-pop-in overflow-hidden rounded-3xl border border-violet-400/25 bg-gradient-to-b from-violet-500/[0.14] via-surface to-surface shadow-2xl shadow-violet-950/40">
      {/* Header */}
      <div className="px-4 pb-3.5 pt-4">
        <div className="flex items-center gap-2.5">
          <MemberAvatar id="chair" size="md" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[14.5px] font-extrabold text-violet-100">진행자 정리</span>
              <span className="rounded-full bg-violet-400/10 px-1.5 py-0.5 text-[10px] font-semibold text-violet-300 ring-1 ring-inset ring-violet-400/25">
                최종 정리
              </span>
              {result.isDemoMode ? (
                <span className="rounded-full bg-amber-400/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300 ring-1 ring-inset ring-amber-400/25">
                  데모 예시
                </span>
              ) : null}
            </div>
            <div className="mt-0.5 truncate font-mono text-[10px] text-zinc-500">
              {result.isDemoMode ? "내장 예시 응답" : (s.model ?? "")}
            </div>
          </div>
        </div>
        {s.oneLine ? (
          <p className="mt-3 text-[17px] font-extrabold leading-snug tracking-tight text-white">{s.oneLine}</p>
        ) : null}
      </div>

      {/* Body */}
      <div className="space-y-4 border-t border-white/[0.06] px-4 py-4">
        {s.raw ? (
          <div>
            <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-rose-300">
              <AlertTriangle className="h-4 w-4" />
              진행자 원문
            </div>
            <p className="mt-1.5 whitespace-pre-wrap break-words rounded-2xl border border-white/[0.06] bg-black/20 p-3 text-[13px] leading-relaxed text-zinc-300">
              <InlineText text={s.raw} />
            </p>
            <p className="mt-1.5 text-[11px] text-zinc-500">
              진행자 응답을 항목별로 나누지 못해 원문을 그대로 담았어요.
            </p>
          </div>
        ) : (
          <>
            {s.conclusion ? (
              <div>
                <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-indigo-300">
                  <Target className="h-4 w-4" />
                  핵심 결론
                </div>
                <p className="mt-1.5 whitespace-pre-wrap break-words text-[13.5px] leading-[1.75] text-zinc-100">
                  <InlineText text={s.conclusion} />
                </p>
              </div>
            ) : null}
            {s.agreements.length > 0 ? (
              <ListBlock title="합의된 점" items={s.agreements} icon={CheckCircle2} tone="emerald" />
            ) : null}
            {s.disagreements.length > 0 ? (
              <ListBlock title="갈린 지점 · 남은 쟁점" items={s.disagreements} icon={Scale} tone="amber" />
            ) : null}
            {s.risks.length > 0 ? (
              <ListBlock title="남은 리스크" items={s.risks} icon={AlertTriangle} tone="rose" />
            ) : null}
            {s.nextActions.length > 0 ? (
              <ListBlock title="다음 행동" items={s.nextActions} icon={ListChecks} tone="violet" checkboxes />
            ) : null}
          </>
        )}
      </div>

      {/* Actions */}
      <div className="space-y-2 border-t border-white/[0.06] bg-black/25 px-4 py-3.5">
        <button
          type="button"
          onClick={onCopy}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 px-3 text-[14px] font-bold text-white shadow-lg shadow-indigo-500/25 transition active:scale-[0.98]"
        >
          {copied ? (
            <>
              <CheckCheck className="h-5 w-5" />
              복사됐어요! 피클에 붙여넣어 주세요
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              요약 복사 (피클에 던지기)
            </>
          )}
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onRetry}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] text-[12.5px] font-semibold text-zinc-200 transition hover:bg-white/[0.08] active:scale-[0.98]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            다시 토론
          </button>
          <button
            type="button"
            onClick={onNewTopic}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] text-[12.5px] font-semibold text-zinc-200 transition hover:bg-white/[0.08] active:scale-[0.98]"
          >
            <Plus className="h-3.5 w-3.5" />
            새 주제
          </button>
        </div>
      </div>
    </section>
  );
}

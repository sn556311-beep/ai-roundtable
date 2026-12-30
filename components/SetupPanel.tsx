"use client";

import { CheckCircle2, Circle, Info, Sparkles } from "lucide-react";
import { LIMITS, MEMBER_ORDER, MEMBERS, PRESET_TOPICS, ROUND_META } from "@/lib/members";
import type { MemberId, ModelMode, ServiceInfo } from "@/lib/types";
import MemberAvatar from "./MemberAvatar";

const ROUND_HINTS: Record<number, string> = {
  1: "한 번씩 입장만 말하고 바로 정리해요 — 가장 빠름",
  2: "입장 → 반박·보완까지 — 추천",
  3: "입장 → 반박 → 최종 절충까지 — 가장 깊음",
};

interface SetupPanelProps {
  topic: string;
  onTopicChange: (value: string) => void;
  selected: MemberId[];
  onToggleMember: (id: MemberId) => void;
  memberHint: string | null;
  rounds: 1 | 2 | 3;
  onRoundsChange: (r: 1 | 2 | 3) => void;
  freeOnly: boolean;
  onFreeOnlyChange: (value: boolean) => void;
  service: ServiceInfo | null;
  onStart: () => void;
  error: string | null;
  notice: string | null;
}

export default function SetupPanel({
  topic,
  onTopicChange,
  selected,
  onToggleMember,
  memberHint,
  rounds,
  onRoundsChange,
  freeOnly,
  onFreeOnlyChange,
  service,
  onStart,
  error,
  notice,
}: SetupPanelProps) {
  const mode: ModelMode = freeOnly ? "free" : "paid";
  const cleanedLength = topic.replace(/\s+/g, " ").trim().length;
  const ready = cleanedLength >= LIMITS.minTopicChars;
  const roundMeta = ROUND_META[rounds - 1];

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <div className="mb-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-indigo-300/80">AI Roundtable</p>
        <h1 className="mt-1.5 text-[23px] font-extrabold leading-[1.3] tracking-tight text-white">
          주제 하나 던지면,
          <br />
          AI 4명이 토론하고 정리해요
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-zinc-400">
          GPT는 <span className="font-semibold text-emerald-300">구체안</span>을, Claude는{" "}
          <span className="font-semibold text-orange-300">논리 구조</span>를, Gemini는{" "}
          <span className="font-semibold text-sky-300">반박</span>을 맡고, 진행자가 결론과 다음 행동을 정리해요.
        </p>
      </div>

      {service?.demoMode ? (
        <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-amber-400/20 bg-amber-400/[0.07] px-3.5 py-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <div className="text-[12px] leading-relaxed text-amber-100/90">
            <span className="font-bold text-amber-200">지금은 데모 모드예요.</span> 서버에{" "}
            <code className="rounded bg-black/30 px-1 py-0.5 font-mono text-[11px] text-amber-200">
              OPENROUTER_API_KEY
            </code>
            가 없어 내장 예시 응답으로 화면과 흐름을 미리 보여 드려요. Vercel 환경변수에 키를 넣으면 실제
            GPT · Claude · Gemini가 토론합니다.
          </div>
        </div>
      ) : null}

      {/* Topic */}
      <section className="rounded-3xl border border-white/[0.07] bg-surface/80 p-4 shadow-lg shadow-black/20">
        <div className="flex items-center justify-between">
          <label htmlFor="topic" className="text-[13px] font-bold text-zinc-200">
            토론 주제
          </label>
          <span className={`font-mono text-[10.5px] ${topic.length > 450 ? "text-amber-300" : "text-zinc-500"}`}>
            {topic.length}/{LIMITS.maxTopicChars}
          </span>
        </div>
        <textarea
          id="topic"
          value={topic}
          onChange={(e) => onTopicChange(e.target.value)}
          maxLength={LIMITS.maxTopicChars}
          rows={3}
          placeholder="예: K-Pin에 외국인 유입을 만들려면 뭘 먼저 해야 할까?"
          className="mt-2 w-full resize-none rounded-2xl border border-white/10 bg-canvas/70 px-3.5 py-3 text-[15px] leading-relaxed text-zinc-100 placeholder:text-zinc-600 outline-none transition focus:border-indigo-400/60 focus:ring-2 focus:ring-indigo-400/20"
        />

        <div className="mt-3">
          <div className="text-[11px] font-semibold text-zinc-500">빠른 주제</div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {PRESET_TOPICS.map((preset) => {
              const active = topic.trim() === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onTopicChange(preset)}
                  className={`rounded-full border px-3 py-1.5 text-[12px] font-medium transition active:scale-95 ${
                    active
                      ? "border-indigo-400/60 bg-indigo-500/20 text-indigo-100"
                      : "border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]"
                  }`}
                >
                  {preset}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Members */}
      <section className="mt-5">
        <div className="flex items-end justify-between">
          <h2 className="text-[13px] font-bold text-zinc-200">참여 멤버</h2>
          <span className="text-[11px] text-zinc-500">{selected.length}명 참여 · 최소 {LIMITS.minMembers}명</span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {MEMBER_ORDER.map((id) => {
            const member = MEMBERS[id];
            const on = selected.includes(id);
            const modelId = service ? service.models[mode][id] : null;
            return (
              <button
                key={id}
                type="button"
                role="checkbox"
                aria-checked={on}
                aria-label={`${member.name} — ${member.role}`}
                onClick={() => onToggleMember(id)}
                className={`relative flex min-h-[128px] flex-col rounded-2xl border p-3 text-left transition active:scale-[0.98] ${
                  on
                    ? `border-transparent bg-white/[0.06] ring-2 ${member.theme.ring}`
                    : "border-white/[0.06] bg-white/[0.02] opacity-55"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <MemberAvatar id={id} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] font-bold leading-tight text-zinc-50">{member.name}</div>
                    <span
                      className={`mt-1 inline-block rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${member.theme.badge}`}
                    >
                      {member.role}
                    </span>
                  </div>
                  {on ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-zinc-600" />
                  )}
                </div>
                <p className="mt-2 text-[11px] leading-snug text-zinc-400">{member.tagline}</p>
                {modelId ? (
                  <div className="mt-auto truncate pt-2 font-mono text-[10px] text-zinc-500" title={modelId}>
                    {modelId}
                  </div>
                ) : null}
              </button>
            );
          })}
        </div>
        {memberHint ? (
          <p className="mt-2 text-[11.5px] font-medium text-amber-300">{memberHint}</p>
        ) : null}
      </section>

      {/* Rounds */}
      <section className="mt-5">
        <h2 className="text-[13px] font-bold text-zinc-200">토론 라운드</h2>
        <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-1.5">
          {([1, 2, 3] as const).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={rounds === r}
              onClick={() => onRoundsChange(r)}
              className={`h-11 rounded-xl text-[13.5px] font-bold transition active:scale-[0.97] ${
                rounds === r
                  ? "bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-md shadow-indigo-900/40"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {r}라운드
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11.5px] leading-relaxed text-zinc-500">
          <span className="font-semibold text-zinc-300">
            {roundMeta.label} · {roundMeta.subtitle}
          </span>{" "}
          — {ROUND_HINTS[rounds]}
        </p>
      </section>

      {/* Free models toggle */}
      <button
        type="button"
        role="switch"
        aria-checked={freeOnly}
        onClick={() => onFreeOnlyChange(!freeOnly)}
        className="mt-4 flex w-full items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3.5 text-left transition active:scale-[0.99]"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[13.5px] font-bold text-zinc-100">
            <Sparkles className="h-4 w-4 text-emerald-300" />
            무료 모델만 (:free)
          </div>
          <p className="mt-0.5 text-[11.5px] leading-snug text-zinc-500">
            OpenRouter의 :free 모델로 ₩0에 토론해요. 대신 모델 품질이 낮고 일일 요청 한도가 있어요.
          </p>
        </div>
        <span
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
            freeOnly ? "bg-emerald-500" : "bg-zinc-700"
          }`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
              freeOnly ? "left-[22px]" : "left-0.5"
            }`}
          />
        </span>
      </button>

      {error ? (
        <div
          role="alert"
          className="mt-4 rounded-2xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-3 text-[12.5px] leading-relaxed text-rose-200"
        >
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-3 text-[12.5px] leading-relaxed text-zinc-300">
          {notice}
        </div>
      ) : null}

      <button
        type="button"
        onClick={onStart}
        className={`mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-[16px] font-bold transition active:scale-[0.98] ${
          ready
            ? "bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-xl shadow-indigo-500/25"
            : "bg-white/[0.08] text-zinc-400"
        }`}
      >
        <Sparkles className="h-5 w-5" />
        토론 시작
      </button>

      <p className="mt-4 text-center text-[11px] leading-relaxed text-zinc-600">
        API 키는 서버(Vercel 환경변수)에만 보관돼요 · 토론 내용은 저장되지 않아요
      </p>
    </div>
  );
}

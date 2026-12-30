import type { MemberId, SpeakerId } from "./types";

export interface MemberTheme {
  /** Accent hex for inline styles (typing dots, glows). */
  hex: string;
  /** Avatar circle: gradient background + dark glyph color. */
  avatar: string;
  /** Role badge under/next to the name. */
  badge: string;
  /** Ring when the member is selected on the setup screen. */
  ring: string;
  /** Left accent border on chat bubbles. */
  bubble: string;
  /** Name text color in chat headers. */
  name: string;
}

export interface MemberInfo {
  id: MemberId;
  name: string;
  role: string;
  tagline: string;
  glyph: string;
  theme: MemberTheme;
}

/**
 * Static class names only (no string interpolation) so Tailwind's content scan
 * in lib/ picks every class up.
 */
export const MEMBERS: Record<MemberId, MemberInfo> = {
  gpt: {
    id: "gpt",
    name: "GPT",
    role: "실용·구체안",
    tagline: "실행 가능한 방법과 숫자를 먼저 던집니다",
    glyph: "G",
    theme: {
      hex: "#34d399",
      avatar: "bg-gradient-to-br from-emerald-400 to-teal-500 text-emerald-950",
      badge: "bg-emerald-400/10 text-emerald-300 ring-1 ring-inset ring-emerald-400/25",
      ring: "ring-emerald-400/70",
      bubble: "border-emerald-400/25",
      name: "text-emerald-300",
    },
  },
  claude: {
    id: "claude",
    name: "Claude",
    role: "분석·구조",
    tagline: "논리·숨은 가정·엣지 케이스를 점검합니다",
    glyph: "C",
    theme: {
      hex: "#fb923c",
      avatar: "bg-gradient-to-br from-amber-400 to-orange-500 text-orange-950",
      badge: "bg-orange-400/10 text-orange-300 ring-1 ring-inset ring-orange-400/25",
      ring: "ring-orange-400/70",
      bubble: "border-orange-400/25",
      name: "text-orange-300",
    },
  },
  gemini: {
    id: "gemini",
    name: "Gemini",
    role: "비판·반박",
    tagline: "맹점·과장·반례를 파고듭니다",
    glyph: "✦",
    theme: {
      hex: "#38bdf8",
      avatar: "bg-gradient-to-br from-sky-400 to-blue-500 text-sky-950",
      badge: "bg-sky-400/10 text-sky-300 ring-1 ring-inset ring-sky-400/25",
      ring: "ring-sky-400/70",
      bubble: "border-sky-400/25",
      name: "text-sky-300",
    },
  },
  chair: {
    id: "chair",
    name: "진행자",
    role: "최종 정리",
    tagline: "합의점·리스크·다음 행동으로 정리합니다",
    glyph: "★",
    theme: {
      hex: "#a78bfa",
      avatar: "bg-gradient-to-br from-violet-400 to-fuchsia-500 text-violet-950",
      badge: "bg-violet-400/10 text-violet-300 ring-1 ring-inset ring-violet-400/25",
      ring: "ring-violet-400/70",
      bubble: "border-violet-400/25",
      name: "text-violet-300",
    },
  },
};

/** Canonical display/speaking order. */
export const MEMBER_ORDER: MemberId[] = ["gpt", "claude", "gemini", "chair"];

export const SPEAKER_ORDER: SpeakerId[] = ["gpt", "claude", "gemini"];

export const ROUND_META = [
  { label: "라운드 1", subtitle: "입장 제시" },
  { label: "라운드 2", subtitle: "반박과 보완" },
  { label: "라운드 3", subtitle: "최종 절충" },
] as const;

export function roundMeta(round: number) {
  return ROUND_META[Math.min(Math.max(round, 1), ROUND_META.length) - 1];
}

export const PRESET_TOPICS = [
  "K-Pin 외국인 유입 전략",
  "수능 수학 공부법 비판 토론",
  "앱 수익화 모델 비교",
  "AI 단톡방 MVP 기능 우선순위",
] as const;

export const LIMITS = {
  minTopicChars: 3,
  maxTopicChars: 500,
  maxRounds: 3,
  minMembers: 2,
} as const;

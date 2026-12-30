/** Shared types for the AI Roundtable API and UI. */

/** Members who debate in rounds. */
export type SpeakerId = "gpt" | "claude" | "gemini";

/** Every member of the roundtable, including the chair (진행자). */
export type MemberId = SpeakerId | "chair";

/** "paid" = cheap flagship defaults, "free" = OpenRouter `:free` models (₩0). */
export type ModelMode = "paid" | "free";

export interface Turn {
  /** Stable id such as "r1-gpt". */
  id: string;
  /** 1-based round number. */
  round: number;
  memberId: SpeakerId;
  content: string;
  /** OpenRouter model id that produced this turn; null in demo mode. */
  model: string | null;
  isDemo?: boolean;
  /** Safe, user-facing error when this one turn failed (others may still have succeeded). */
  error?: string;
}

export interface Summary {
  chairName: string;
  /** OpenRouter model id used for the synthesis; null in demo mode. */
  model: string | null;
  oneLine: string;
  conclusion: string;
  agreements: string[];
  disagreements: string[];
  risks: string[];
  nextActions: string[];
  /** Raw chair output when it could not be parsed into the fields above. */
  raw?: string;
  isDemo?: boolean;
}

export interface RoundtableSuccess {
  ok: true;
  isDemoMode: boolean;
  topic: string;
  mode: ModelMode;
  rounds: number;
  speakers: SpeakerId[];
  includeChair: boolean;
  turns: Turn[];
  summary: Summary | null;
  warnings: string[];
}

export interface RoundtableFailure {
  ok: false;
  error: {
    code: string;
    message: string;
  };
}

export type RoundtableResponse = RoundtableSuccess | RoundtableFailure;

/** Request body accepted by POST /api/roundtable. */
export interface RoundtableRequest {
  topic: string;
  /** Selected members (any of gpt / claude / gemini / chair). Defaults to all four. */
  members?: MemberId[];
  /** 1–3 debate rounds. Defaults to 2. */
  rounds?: number;
  /** "paid" (default) or "free". */
  mode?: ModelMode;
}

/** Response of GET /api/roundtable (service status; no secrets). */
export interface ServiceInfo {
  ok: true;
  service: "ai-roundtable";
  demoMode: boolean;
  models: Record<ModelMode, Record<MemberId, string>>;
  limits: {
    minTopicChars: number;
    maxTopicChars: number;
    maxRounds: number;
    requestsPerMinute: number;
  };
}

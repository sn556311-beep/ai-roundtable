import { buildDemoResult } from "./demo";
import { MEMBERS, SPEAKER_ORDER } from "./members";
import { getModels } from "./models";
import { chatCompletion, OpenRouterError, type ChatMessage } from "./openrouter";
import { CHAIR_SYSTEM, SPEAKER_SYSTEM, buildChairUserPrompt, buildDebateUserPrompt } from "./prompts";
import type {
  MemberId,
  RoundtableFailure,
  RoundtableSuccess,
  Summary,
  Turn,
} from "./types";
import type { RoundtableInput } from "./validate";

const TURN_MAX_TOKENS = 1000;
const CHAIR_MAX_TOKENS = 1400;
const TURN_TEMPERATURE = 0.75;
const CHAIR_TEMPERATURE = 0.3;
/** Minimum remaining time before we start another model call. */
const MIN_TURN_WINDOW_MS = 4000;
/** Time kept back from the debate budget so the chair can still summarize. */
const CHAIR_RESERVE_MS = 14000;

function numEnv(name: string, fallback: number, min: number, max: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(n)));
}

export function getTimings() {
  return {
    callTimeoutMs: numEnv("ROUNDTABLE_CALL_TIMEOUT_MS", 18000, 3000, 55000),
    budgetMs: numEnv("ROUNDTABLE_TIME_BUDGET_MS", 50000, 10000, 55000),
  };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Errors that mean the server configuration is wrong — no point continuing. */
function isFatalConfigError(err: OpenRouterError): boolean {
  return err.code === "unauthorized" || err.code === "not_found" || err.code === "bad_request";
}

function stripFence(text: string): string {
  const m = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return m ? m[1] : text;
}

function asString(value: unknown, max: number): string {
  if (typeof value === "string") return value.trim().slice(0, max);
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return "";
}

function asStringList(value: unknown, maxItems = 4, maxLen = 200): string[] {
  let items: unknown[] = [];
  if (Array.isArray(value)) items = value;
  else if (typeof value === "string") items = value.split(/\n+/);

  const out: string[] = [];
  for (const item of items) {
    let s = "";
    if (typeof item === "string") {
      s = item;
    } else if (item && typeof item === "object") {
      s = Object.values(item as Record<string, unknown>)
        .filter((v): v is string => typeof v === "string")
        .join(" — ");
    }
    s = s.replace(/^[\s\-*•·]+/, "").replace(/\s+/g, " ").trim();
    if (s) out.push(s.slice(0, maxLen));
    if (out.length >= maxItems) break;
  }
  return out;
}

/** Turns the chair's raw reply into a structured Summary. Never throws. */
export function parseChairSummary(rawContent: string, model: string | null): Summary {
  const base: Summary = {
    chairName: MEMBERS.chair.name,
    model,
    oneLine: "",
    conclusion: "",
    agreements: [],
    disagreements: [],
    risks: [],
    nextActions: [],
  };
  const text = rawContent.trim();
  const fenced = stripFence(text);
  const start = fenced.indexOf("{");
  const end = fenced.lastIndexOf("}");

  let obj: unknown = null;
  if (start !== -1 && end > start) {
    try {
      obj = JSON.parse(fenced.slice(start, end + 1));
    } catch {
      obj = null;
    }
  }

  if (obj && typeof obj === "object" && !Array.isArray(obj)) {
    const o = obj as Record<string, unknown>;
    const oneLine = asString(o.oneLine ?? o.oneline ?? o.one_liner ?? o.summary, 200);
    const conclusion = asString(o.conclusion, 1200);
    const agreements = asStringList(o.agreements);
    const disagreements = asStringList(o.disagreements);
    const risks = asStringList(o.risks);
    const nextActions = asStringList(o.nextActions ?? o.next_actions ?? o.actions);
    const hasAny =
      oneLine || conclusion || agreements.length || disagreements.length || risks.length || nextActions.length;
    if (hasAny) {
      return { ...base, oneLine, conclusion: conclusion || oneLine, agreements, disagreements, risks, nextActions };
    }
  }

  // Could not parse JSON: keep the raw text so nothing is lost.
  const firstLine = text.split(/\n+/).map((l) => l.trim()).find(Boolean) ?? text;
  return {
    ...base,
    oneLine: firstLine.replace(/^[\s\-*•·#]+/, "").slice(0, 120),
    conclusion: "",
    raw: text.slice(0, 4000),
  };
}

export async function runRoundtable(
  input: RoundtableInput,
  apiKey: string | undefined,
): Promise<RoundtableSuccess | RoundtableFailure> {
  const key = apiKey?.trim();
  if (!key) {
    // No key configured → Demo Mode (clearly labeled in the response).
    return buildDemoResult(input);
  }

  const startedAt = Date.now();
  const { callTimeoutMs, budgetMs } = getTimings();
  const deadline = startedAt + budgetMs;
  const models = getModels(input.mode);
  const freeModels = getModels("free");

  const speakers = SPEAKER_ORDER.filter((id) => input.speakers.includes(id));
  const turns: Turn[] = [];
  const warnings: string[] = [];

  let fallbackNoticeAdded = false;
  let truncationNoticeAdded = false;

  const callMember = async (
    memberId: MemberId,
    messages: ChatMessage[],
    maxTokens: number,
    limitMs: number,
  ): Promise<{ content: string; model: string }> => {
    const primary = models[memberId];
    const temperature = memberId === "chair" ? CHAIR_TEMPERATURE : TURN_TEMPERATURE;

    const attempt = async (model: string): Promise<string> => {
      const remaining = deadline - Date.now();
      if (remaining < 1500) throw new OpenRouterError("timeout");
      return chatCompletion({
        apiKey: key,
        model,
        messages,
        maxTokens,
        temperature,
        timeoutMs: Math.min(limitMs, remaining),
      });
    };

    try {
      return { content: await attempt(primary), model: primary };
    } catch (err) {
      if (!(err instanceof OpenRouterError)) throw err;

      // Paid mode ran out of credits → transparently retry with the free model for this role.
      if (err.code === "insufficient_credits" && input.mode === "paid" && freeModels[memberId] !== primary) {
        if (!fallbackNoticeAdded) {
          warnings.push("유료 모델 크레딧이 부족해 무료 모델(:free)로 자동 전환했어요.");
          fallbackNoticeAdded = true;
        }
        return { content: await attempt(freeModels[memberId]), model: freeModels[memberId] };
      }

      // One polite retry for transient failures if there is time left.
      // Timeouts are NOT retried: a hung model would otherwise eat the whole budget.
      if (err.retryable && err.code !== "timeout" && deadline - Date.now() > 6000) {
        if (err.code === "rate_limited") await sleep(700);
        return { content: await attempt(primary), model: primary };
      }

      throw err;
    }
  };

  // ---- Turn-by-turn debate loop (each model sees the topic + prior replies) ----
  const debateDeadline = input.includeChair ? deadline - Math.min(CHAIR_RESERVE_MS, Math.floor(budgetMs * 0.3)) : deadline;
  let outOfTime = false;

  roundLoop: for (let round = 1; round <= input.rounds; round++) {
    for (const speakerId of speakers) {
      if (Date.now() + MIN_TURN_WINDOW_MS > debateDeadline) {
        outOfTime = true;
        break roundLoop;
      }

      const priorTurns = turns.filter((t) => !t.error && t.content.trim().length > 0);
      const messages: ChatMessage[] = [
        { role: "system", content: SPEAKER_SYSTEM[speakerId] },
        {
          role: "user",
          content: buildDebateUserPrompt({
            topic: input.topic,
            rounds: input.rounds,
            round,
            speakerId,
            activeSpeakers: speakers,
            priorTurns,
          }),
        },
      ];

      const turnLimit = Math.max(2000, Math.min(callTimeoutMs, debateDeadline - Date.now()));
      try {
        const res = await callMember(speakerId, messages, TURN_MAX_TOKENS, turnLimit);
        turns.push({
          id: `r${round}-${speakerId}`,
          round,
          memberId: speakerId,
          content: res.content,
          model: res.model,
        });
      } catch (err) {
        if (err instanceof OpenRouterError) {
          if (isFatalConfigError(err)) {
            return { ok: false, error: { code: err.code, message: err.message } };
          }
          turns.push({
            id: `r${round}-${speakerId}`,
            round,
            memberId: speakerId,
            content: "",
            model: models[speakerId],
            error: err.message,
          });
          warnings.push(`${MEMBERS[speakerId].name}의 ${round}라운드 발언에 실패했어요: ${err.message}`);
        } else {
          turns.push({
            id: `r${round}-${speakerId}`,
            round,
            memberId: speakerId,
            content: "",
            model: models[speakerId],
            error: "알 수 없는 오류로 발언하지 못했어요.",
          });
          warnings.push(`${MEMBERS[speakerId].name}의 ${round}라운드 발언에 실패했어요.`);
        }
      }
    }
  }

  if (outOfTime && !truncationNoticeAdded) {
    truncationNoticeAdded = true;
    warnings.push("시간 제한에 걸려 일부 발언은 생략했어요. 라운드를 줄이면 더 빠르게 끝나요.");
  }

  const okTurns = turns.filter((t) => !t.error && t.content.trim().length > 0);
  if (okTurns.length === 0) {
    const firstError = turns.find((t) => t.error)?.error ?? "모든 모델 호출에 실패했어요.";
    return { ok: false, error: { code: "all_failed", message: firstError } };
  }
  if (turns.some((t) => t.error)) {
    warnings.push("일부 멤버의 발언이 비어 있어요. 오류 표시가 있는 말풍선을 확인해 주세요.");
  }

  // ---- Chair synthesis (진행자 최종 정리) ----
  let summary: Summary | null = null;
  if (input.includeChair) {
    const remaining = deadline - Date.now();
    if (remaining < 3000) {
      warnings.push("시간이 부족해 진행자 정리를 건너뛰었어요.");
    } else {
      const chairMessages: ChatMessage[] = [
        { role: "system", content: CHAIR_SYSTEM },
        {
          role: "user",
          content: buildChairUserPrompt({
            topic: input.topic,
            rounds: input.rounds,
            speakers,
            turns: okTurns,
          }),
        },
      ];
      try {
        const res = await callMember("chair", chairMessages, CHAIR_MAX_TOKENS, Math.min(callTimeoutMs, remaining));
        summary = parseChairSummary(res.content, res.model);
      } catch (err) {
        if (err instanceof OpenRouterError && isFatalConfigError(err)) {
          return { ok: false, error: { code: err.code, message: err.message } };
        }
        const msg = err instanceof OpenRouterError ? err.message : "알 수 없는 오류";
        warnings.push(`진행자 정리에 실패했어요: ${msg}`);
      }
    }
  }

  return {
    ok: true,
    isDemoMode: false,
    topic: input.topic,
    mode: input.mode,
    rounds: input.rounds,
    speakers,
    includeChair: input.includeChair,
    turns,
    summary,
    warnings,
  };
}


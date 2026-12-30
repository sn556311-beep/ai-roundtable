/**
 * Minimal server-side OpenRouter chat-completions client.
 * Uses process.env.OPENROUTER_API_KEY only on the server. Never import this
 * from a client component.
 */

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export type OpenRouterErrorCode =
  | "unauthorized"
  | "insufficient_credits"
  | "rate_limited"
  | "timeout"
  | "bad_request"
  | "not_found"
  | "model_error"
  | "empty_response"
  | "network";

/** Fixed, user-facing Korean messages — provider bodies are never passed through. */
export const OPENROUTER_ERROR_MESSAGES: Record<OpenRouterErrorCode, string> = {
  unauthorized: "OpenRouter API 키가 올바르지 않아요. 환경변수 OPENROUTER_API_KEY를 확인해 주세요.",
  insufficient_credits: "OpenRouter 크레딧이 부족해요. 충전하거나 무료 모델 모드로 바꿔 주세요.",
  rate_limited: "모델 요청이 잠시 제한됐어요(429). 조금 뒤에 다시 시도해 주세요.",
  timeout: "모델 응답이 제한 시간 안에 오지 않았어요.",
  bad_request: "모델에 보낸 요청이 거절됐어요.",
  not_found: "설정한 모델 ID를 OpenRouter에서 찾을 수 없어요. MODEL_* 환경변수를 확인해 주세요.",
  model_error: "모델 제공자가 오류를 반환했어요. 잠시 뒤 다시 시도해 주세요.",
  empty_response: "모델이 빈 응답을 보냈어요.",
  network: "OpenRouter에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.",
};

export class OpenRouterError extends Error {
  readonly code: OpenRouterErrorCode;
  readonly status: number | null;

  constructor(code: OpenRouterErrorCode, status: number | null = null) {
    super(OPENROUTER_ERROR_MESSAGES[code]);
    this.name = "OpenRouterError";
    this.code = code;
    this.status = status;
  }

  get retryable(): boolean {
    return (
      this.code === "rate_limited" ||
      this.code === "timeout" ||
      this.code === "model_error" ||
      this.code === "network" ||
      this.code === "empty_response"
    );
  }
}

/** Default OpenRouter API base. `OPENROUTER_API_BASE` can override it (e.g. a proxy or a local mock). */
function endpoint(): string {
  const base = (process.env.OPENROUTER_API_BASE || "https://openrouter.ai/api/v1").replace(/\/+$/, "");
  return `${base}/chat/completions`;
}

export interface ChatCompletionArgs {
  apiKey: string;
  model: string;
  messages: ChatMessage[];
  maxTokens: number;
  temperature?: number;
  timeoutMs: number;
}

function extractContent(data: unknown): string {
  if (!data || typeof data !== "object") return "";
  const choices = (data as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || choices.length === 0) return "";
  const first = choices[0] as { message?: { content?: unknown }; text?: unknown };
  const content = first?.message?.content ?? first?.text;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && typeof (part as { text?: unknown }).text === "string") {
          return (part as { text: string }).text;
        }
        return "";
      })
      .join("");
  }
  return "";
}

export async function chatCompletion(args: ChatCompletionArgs): Promise<string> {
  const { apiKey, model, messages, maxTokens, temperature = 0.7, timeoutMs } = args;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(1000, timeoutMs));

  let res: Response;
  try {
    res = await fetch(endpoint(), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "X-Title": "AI Roundtable",
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: maxTokens,
        temperature,
      }),
      signal: controller.signal,
      cache: "no-store",
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new OpenRouterError("timeout");
    }
    throw new OpenRouterError("network");
  } finally {
    clearTimeout(timer);
  }

  let raw: string | null = null;
  try {
    raw = await res.text();
  } catch {
    raw = null;
  }

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) throw new OpenRouterError("unauthorized", res.status);
    if (res.status === 402) throw new OpenRouterError("insufficient_credits", res.status);
    if (res.status === 429) throw new OpenRouterError("rate_limited", res.status);
    if (res.status === 404) throw new OpenRouterError("not_found", res.status);
    if (res.status === 400 || res.status === 422) throw new OpenRouterError("bad_request", res.status);
    throw new OpenRouterError("model_error", res.status);
  }

  let data: unknown = null;
  try {
    data = raw ? JSON.parse(raw) : null;
  } catch {
    data = null;
  }

  const content = extractContent(data).trim();
  if (!content) throw new OpenRouterError("empty_response", res.status);
  return content;
}

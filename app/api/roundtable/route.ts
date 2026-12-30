import { NextResponse } from "next/server";
import { LIMITS } from "@/lib/members";
import { getAllModels } from "@/lib/models";
import { checkRateLimit, getRateLimitPerMinute } from "@/lib/rate-limit";
import { runRoundtable } from "@/lib/roundtable";
import { parseRoundtableRequest } from "@/lib/validate";
import type { RoundtableFailure, ServiceInfo } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const NO_STORE = { "Cache-Control": "no-store" };

function clientKey(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || "anonymous";
}

function fail(status: number, code: string, message: string, headers?: Record<string, string>) {
  const body: RoundtableFailure = { ok: false, error: { code, message } };
  return NextResponse.json(body, { status, headers: { ...NO_STORE, ...headers } });
}

/** Service status (no secrets): whether Demo Mode is active and which models each role maps to. */
export async function GET() {
  const info: ServiceInfo = {
    ok: true,
    service: "ai-roundtable",
    demoMode: !process.env.OPENROUTER_API_KEY?.trim(),
    models: getAllModels(),
    limits: {
      minTopicChars: LIMITS.minTopicChars,
      maxTopicChars: LIMITS.maxTopicChars,
      maxRounds: LIMITS.maxRounds,
      requestsPerMinute: getRateLimitPerMinute(),
    },
  };
  return NextResponse.json(info, { headers: NO_STORE });
}

export async function POST(req: Request) {
  try {
    const rl = checkRateLimit(`rt:${clientKey(req)}`);
    if (!rl.allowed) {
      return fail(429, "rate_limited", `요청이 너무 잦아요. ${rl.retryAfterSec}초 뒤에 다시 시도해 주세요.`, {
        "Retry-After": String(rl.retryAfterSec),
      });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return fail(400, "invalid_json", "요청 본문을 JSON으로 읽지 못했어요.");
    }

    const parsed = parseRoundtableRequest(body);
    if (!parsed.ok) {
      return fail(400, "invalid_request", parsed.message);
    }

    const result = await runRoundtable(parsed.value, process.env.OPENROUTER_API_KEY);
    if (!result.ok) {
      // Upstream/provider failure — the message is already a fixed, safe Korean string.
      return NextResponse.json(result, { status: 502, headers: NO_STORE });
    }
    return NextResponse.json(result, { status: 200, headers: NO_STORE });
  } catch (err) {
    // Never leak stack traces, upstream bodies or API keys.
    console.error("[api/roundtable] unexpected error:", err instanceof Error ? err.name : "unknown");
    return fail(500, "internal_error", "토론을 진행하는 중 예상치 못한 오류가 발생했어요. 잠시 뒤 다시 시도해 주세요.");
  }
}

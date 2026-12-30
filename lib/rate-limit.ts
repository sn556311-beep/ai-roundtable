/**
 * Tiny in-memory sliding-window rate limiter.
 *
 * Good enough for a serverless MVP: each warm function instance keeps its own
 * bucket map, so the effective limit can be looser than configured when Vercel
 * scales out. No external store, no dependencies.
 */

const WINDOW_MS = 60_000;
const buckets = new Map<string, number[]>();
let lastSweep = 0;

export function getRateLimitPerMinute(): number {
  const raw = Number(process.env.ROUNDTABLE_RATE_LIMIT_PER_MINUTE);
  if (Number.isFinite(raw) && raw >= 1) return Math.min(120, Math.floor(raw));
  return 8;
}

function sweep(now: number) {
  for (const [key, hits] of buckets) {
    const fresh = hits.filter((t) => now - t < WINDOW_MS);
    if (fresh.length === 0) buckets.delete(key);
    else buckets.set(key, fresh);
  }
  lastSweep = now;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSec: number;
}

export function checkRateLimit(key: string, now: number = Date.now()): RateLimitResult {
  const limit = getRateLimitPerMinute();

  if (now - lastSweep > WINDOW_MS || buckets.size > 1000) {
    sweep(now);
  }

  const hits = (buckets.get(key) ?? []).filter((t) => now - t < WINDOW_MS);

  if (hits.length >= limit) {
    const oldest = hits[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((WINDOW_MS - (now - oldest)) / 1000));
    buckets.set(key, hits);
    return { allowed: false, limit, remaining: 0, retryAfterSec };
  }

  hits.push(now);
  buckets.set(key, hits);
  return { allowed: true, limit, remaining: Math.max(0, limit - hits.length), retryAfterSec: 0 };
}

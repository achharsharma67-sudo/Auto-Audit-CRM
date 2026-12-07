import { NextRequest } from 'next/server';

const MAX_WRONG_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export function getClientIp(req: NextRequest): string {
  const xff = req.headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  return req.headers.get('x-real-ip')?.trim() || '127.0.0.1';
}

export function isRateLimited(scope: string, req: NextRequest): { limited: boolean; retryAfterSec: number } {
  const key = `${scope}:${getClientIp(req)}`;
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || now >= bucket.resetAt) {
    if (bucket) buckets.delete(key);
    return { limited: false, retryAfterSec: 0 };
  }
  if (bucket.count >= MAX_WRONG_ATTEMPTS) {
    return { limited: true, retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
  }
  return { limited: false, retryAfterSec: 0 };
}

export function recordFailedAttempt(scope: string, req: NextRequest): { limited: boolean; remaining: number } {
  const key = `${scope}:${getClientIp(req)}`;
  const now = Date.now();
  const existing = buckets.get(key);
  if (!existing || now >= existing.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { limited: false, remaining: MAX_WRONG_ATTEMPTS - 1 };
  }
  existing.count += 1;
  return {
    limited: existing.count >= MAX_WRONG_ATTEMPTS,
    remaining: Math.max(0, MAX_WRONG_ATTEMPTS - existing.count),
  };
}

export function clearFailedAttempts(scope: string, req: NextRequest): void {
  const key = `${scope}:${getClientIp(req)}`;
  buckets.delete(key);
}

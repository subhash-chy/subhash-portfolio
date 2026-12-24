import type { NextApiRequest } from "next";

/**
 * A small in-memory rate limiter for the public API routes.
 *
 * `/api/sendmail` sends real email from the owner's Gmail account, so without a
 * limit it is both a spam relay and a way to get that account suspended. The
 * state lives in the server instance's memory: that is enough for a portfolio
 * deployment, but it is per-instance, so a horizontally scaled host should swap
 * the store below for a shared one (Redis, Upstash, …) behind the same two
 * exported functions.
 */

/** One hit window: when it started, and how many requests landed in it. */
interface Window {
  startedAt: number;
  count: number;
}

export interface RateLimitRule {
  /** Length of the window, in milliseconds. */
  windowMs: number;
  /** Requests allowed per window, per key. */
  max: number;
}

export interface RateLimitResult {
  allowed: boolean;
  /** Requests left in the current window. */
  remaining: number;
  /** Milliseconds until the window resets. */
  retryAfterMs: number;
}

/** Drops stale entries so the map cannot grow without bound. */
const MAX_TRACKED_KEYS = 5000;

const windows = new Map<string, Window>();

const now = (): number => Date.now();

const sweep = (currentTime: number, windowMs: number): void => {
  for (const [key, window] of windows) {
    if (currentTime - window.startedAt >= windowMs) windows.delete(key);
  }
};

/**
 * Records one request for `key` and reports whether it is within `rule`.
 *
 * Counting on the request itself (rather than on failures only) is deliberate:
 * a rejected request still costs work, and an attacker should not be able to
 * reset the budget by failing.
 */
export const rateLimit = (key: string, rule: RateLimitRule): RateLimitResult => {
  const currentTime = now();

  if (windows.size >= MAX_TRACKED_KEYS) sweep(currentTime, rule.windowMs);

  const existing = windows.get(key);
  const isExpired = !existing || currentTime - existing.startedAt >= rule.windowMs;
  const window: Window = isExpired
    ? { startedAt: currentTime, count: 0 }
    : existing;

  window.count += 1;
  windows.set(key, window);

  const retryAfterMs = Math.max(0, rule.windowMs - (currentTime - window.startedAt));

  return {
    allowed: window.count <= rule.max,
    remaining: Math.max(0, rule.max - window.count),
    retryAfterMs,
  };
};

/** Test seam: clears all counters. */
export const resetRateLimits = (): void => windows.clear();

/**
 * The caller's address, as reported by the platform proxy.
 *
 * `x-forwarded-for` is client-supplied and spoofable in general; it is trusted
 * here because the deployment terminates on Vercel, which overwrites the header.
 * The limiter is a speed bump against abuse, not an authorization control — the
 * routes that need real protection also require an owner session.
 */
export const clientIp = (req: Pick<NextApiRequest, "headers" | "socket">): string => {
  const forwarded = req.headers["x-forwarded-for"];
  const first = Array.isArray(forwarded) ? forwarded[0] : forwarded;

  if (typeof first === "string" && first.trim()) {
    const [address] = first.split(",");
    const trimmed = address?.trim();
    if (trimmed) return trimmed;
  }

  const real = req.headers["x-real-ip"];
  if (typeof real === "string" && real.trim()) return real.trim();

  return req.socket.remoteAddress ?? "unknown";
};

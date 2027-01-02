import type { NextApiRequest } from "next";

/**
 * Fixed-window rate limiter for the public POST routes.
 *
 * Serverless functions keep memory only per warm instance, so this is a
 * best-effort brake on abusive bursts — each cold instance starts fresh and
 * the platform may run several in parallel. It stops trivial scripted spam;
 * for hard guarantees pair it with an external store or platform-level
 * rate limiting.
 */
interface Window {
  count: number;
  resetAt: number;
}

const windows = new Map<string, Window>();

/** Behind Vercel the real client IP arrives in `x-forwarded-for`. */
const clientIp = (req: NextApiRequest): string => {
  const forwarded = req.headers["x-forwarded-for"];
  const first =
    typeof forwarded === "string" ? forwarded.split(",")[0]?.trim() : undefined;
  return first || req.socket?.remoteAddress || "unknown";
};

const pruneExpired = (now: number): void => {
  if (windows.size <= 10_000) return;
  for (const [key, window] of windows) {
    if (window.resetAt <= now) windows.delete(key);
  }
};

/**
 * Returns `true` when the request may proceed. `scope` namespaces the counter
 * so separate routes (and separate limits) never interfere.
 */
export const rateLimit = (
  req: NextApiRequest,
  scope: string,
  limit: number,
  windowMs: number
): boolean => {
  const key = `${scope}:${clientIp(req)}`;
  const now = Date.now();
  const window = windows.get(key);

  if (!window || window.resetAt <= now) {
    pruneExpired(now);
    windows.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (window.count >= limit) return false;

  window.count += 1;
  return true;
};

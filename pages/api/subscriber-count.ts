import type { NextApiRequest, NextApiResponse } from "next";
import { allowMethod, reportError } from "../../lib/api";
import { clientIp, rateLimit } from "../../lib/rate-limit";
import { fetchSubscribers, isConfigured, mailchimpSettings } from "./subscribers";

/**
 * How many people have subscribed — and nothing else.
 *
 * The newsletter block on the home page shows a count, but it used to read the
 * full `/api/subscribers` response, which meant that endpoint had to be public
 * and therefore published every subscriber's email address. This route exposes
 * the one figure the UI needs; the list itself is owner-only again.
 */

export interface SubscriberCountResponse {
  total_items: number;
  /**
   * Whether the figure is real.
   *
   * Without this, "0 subscribers" and "Mailchimp is not configured" look
   * identical to the page, and it would announce "No subscribers yet" on a
   * deployment where nobody can subscribe at all.
   */
  available: boolean;
  error?: string;
}

const COUNT_LIMIT = { windowMs: 60 * 1000, max: 30 } as const;

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<SubscriberCountResponse>
) {
  if (!allowMethod(req, res, "GET")) return;

  // Cached hard at the edge: the number is decorative and the upstream call
  // costs a Mailchimp request every time.
  res.setHeader(
    "Cache-Control",
    "public, s-maxage=3600, stale-while-revalidate=86400"
  );

  const limit = rateLimit(`subscriber-count:${clientIp(req)}`, COUNT_LIMIT);
  if (!limit.allowed) {
    res.setHeader("Retry-After", Math.ceil(limit.retryAfterMs / 1000));
    return res
      .status(429)
      .json({ total_items: 0, available: false, error: "Too many requests" });
  }

  const current = mailchimpSettings();

  if (!isConfigured(current)) {
    return res.status(200).json({ total_items: 0, available: false });
  }

  try {
    const { total_items } = await fetchSubscribers(current);
    return res.status(200).json({ total_items, available: true });
  } catch (error) {
    reportError("Could not load the subscriber count", error);
    // A missing count must not break the home page.
    return res
      .status(200)
      .json({ total_items: 0, available: false, error: "Unavailable" });
  }
}

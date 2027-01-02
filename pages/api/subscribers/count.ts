import type { NextApiRequest, NextApiResponse } from "next";
import { allowMethod, reportError } from "../../../lib/api";
import { totalItemsFrom } from "../../../lib/subscribers";

interface CountResponse {
  /** `null` when Mailchimp is not configured or temporarily unavailable. */
  total_items: number | null;
}

const EMPTY_RESPONSE: CountResponse = { total_items: null };

interface MailchimpConfig {
  server?: string;
  listId?: string;
  apiKey?: string;
}

const config = (): MailchimpConfig => ({
  server: process.env.MAILCHIMP_API_SERVER,
  listId: process.env.MAILCHIMP_AUDIENCE_ID,
  apiKey: process.env.MAILCHIMP_API_KEY,
});

/**
 * Public subscriber count for the newsletter block.
 *
 * The dashboard endpoint (`/api/subscribers`) returns every member's name and
 * email address and is admin-only; this route instead asks Mailchimp for zero
 * members — the response still carries the audience size in `total_items`, so
 * no personal data ever reaches a public visitor.
 *
 * The count is identical for everyone, so the response is CDN-cached: Mailchimp
 * is queried at most once per ten minutes no matter how many visitors arrive.
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<CountResponse>
) {
  if (!allowMethod(req, res, "GET")) return;

  const { server, listId, apiKey } = config();

  if (!server || !listId || !apiKey) {
    return res.status(200).json(EMPTY_RESPONSE);
  }

  try {
    const response = await fetch(
      `https://${server}.api.mailchimp.com/3.0/lists/${listId}/members?count=0`,
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        method: "GET",
        cache: "no-store",
      }
    );

    if (!response.ok) throw new Error(`Mailchimp responded ${response.status}`);

    // `Response.json()` is typed `Promise<any>`; `totalItemsFrom` narrows the
    // only field this route exposes.
    const payload: unknown = await response.json();
    res.setHeader(
      "Cache-Control",
      "public, s-maxage=600, stale-while-revalidate=3600"
    );
    return res.status(200).json({ total_items: totalItemsFrom(payload) });
  } catch (error) {
    reportError("Could not load subscriber count", error);
    return res.status(502).json(EMPTY_RESPONSE);
  }
}

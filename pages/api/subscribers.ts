import type { NextApiRequest, NextApiResponse } from "next";
import { allowMethod, reportError } from "../../lib/api";
import { readOwnerSession } from "../../lib/admin-auth";
import { subscribersFrom } from "../../lib/subscribers";
import type { SubscribersResponse } from "../../types/domain";

const EMPTY_RESPONSE: SubscribersResponse = { members: [], total_items: 0 };
const MEMBERS_PER_PAGE = 1000;

interface MailchimpConfig {
  server?: string;
  listId?: string;
  apiKey?: string;
}

/** The Mailchimp configuration is complete and safe to request with. */
export interface ConfiguredMailchimp {
  server: string;
  listId: string;
  apiKey: string;
}

/**
 * Reads the Mailchimp settings from the environment.
 *
 * Named `mailchimpSettings` rather than `config` on purpose: Next.js reserves an
 * exported `config` in a route file for its own segment configuration, and
 * exporting one here makes the build fail with "can't recognize the exported
 * `config` field".
 */
export const mailchimpSettings = (): MailchimpConfig => ({
  server: process.env.MAILCHIMP_API_SERVER,
  listId: process.env.MAILCHIMP_AUDIENCE_ID,
  apiKey: process.env.MAILCHIMP_API_KEY,
});

export const isConfigured = (
  candidate: MailchimpConfig
): candidate is ConfiguredMailchimp =>
  Boolean(candidate.server && candidate.listId && candidate.apiKey);

/**
 * Fetches the list from Mailchimp, narrowing the payload on the way out.
 *
 * Shared with `/api/subscriber-count`, which exposes the total only. Keeping one
 * implementation means the two routes cannot drift apart on how they read an
 * untrusted Mailchimp response.
 */
export const fetchSubscribers = async ({
  server,
  listId,
  apiKey,
}: ConfiguredMailchimp): Promise<SubscribersResponse> => {
  const response = await fetch(
    `https://${server}.api.mailchimp.com/3.0/lists/${listId}/members?count=${MEMBERS_PER_PAGE}`,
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

  // `Response.json()` is typed `Promise<any>`; `subscribersFrom` narrows every
  // field it reads, so the payload is handled as `unknown` rather than `any`.
  const payload: unknown = await response.json();
  const members = subscribersFrom(payload);

  // Mailchimp reports the true total separately from the page of members; the
  // list is paginated, so `members.length` under-reports large audiences.
  const reported: unknown =
    typeof payload === "object" && payload !== null
      ? Reflect.get(payload, "total_items")
      : undefined;

  return {
    members,
    total_items:
      typeof reported === "number" && Number.isFinite(reported)
        ? reported
        : members.length,
  };
};

/**
 * The full subscriber list — owner only.
 *
 * This used to be a public endpoint, which published every subscriber's email
 * address and name to anyone who requested it. The number the public site shows
 * comes from `/api/subscriber-count` instead.
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<SubscribersResponse>
) {
  if (!allowMethod(req, res, "GET")) return;

  if (!(await readOwnerSession(req))) {
    return res.status(401).json({
      ...EMPTY_RESPONSE,
      error: "Sign in as the owner to see the subscriber list",
    });
  }

  // Personal data: never let a proxy or the browser keep a copy.
  res.setHeader("Cache-Control", "no-store");

  const current = mailchimpSettings();

  if (!isConfigured(current)) {
    return res.status(200).json(EMPTY_RESPONSE);
  }

  try {
    return res.status(200).json(await fetchSubscribers(current));
  } catch (error) {
    reportError("Could not load subscribers", error);
    return res
      .status(502)
      .json({ ...EMPTY_RESPONSE, error: "Could not load subscribers" });
  }
}

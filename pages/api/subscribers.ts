import type { NextApiRequest, NextApiResponse } from "next";
import { allowMethod, reportError } from "../../lib/api";
import { adminSessionFrom } from "../../lib/admin-auth";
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
interface ConfiguredMailchimp {
  server: string;
  listId: string;
  apiKey: string;
}

const config = (): MailchimpConfig => ({
  server: process.env.MAILCHIMP_API_SERVER,
  listId: process.env.MAILCHIMP_AUDIENCE_ID,
  apiKey: process.env.MAILCHIMP_API_KEY,
});

/** Normalises Mailchimp's optional fields into the shape the UI expects. */
const summary = (data: unknown): SubscribersResponse => {
  const members = subscribersFrom(data);
  return { members, total_items: members.length };
};

const fetchMembers = async ({
  server,
  listId,
  apiKey,
}: ConfiguredMailchimp): Promise<unknown> => {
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

  // `Response.json()` is typed `Promise<any>`; `summary` narrows every field it
  // reads, so the payload is passed on as `unknown` rather than leaking `any`.
  const payload: unknown = await response.json();
  return payload;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<SubscribersResponse>
) {
  if (!allowMethod(req, res, "GET")) return;

  // This response contains every subscriber's name and email address, so it is
  // for the owner only. Without this guard the whole newsletter list was
  // publicly readable by anyone hitting the endpoint.
  const session = await adminSessionFrom(req);
  if (!session) {
    return res.status(401).json({ ...EMPTY_RESPONSE, error: "Not signed in" });
  }

  const { server, listId, apiKey } = config();

  if (!server || !listId || !apiKey) {
    // Keeps the newsletter UI working on deployments without Mailchimp configured.
    return res.status(200).json(EMPTY_RESPONSE);
  }

  try {
    const data = await fetchMembers({ server, listId, apiKey });

    return res.status(200).json(summary(data));
  } catch (error) {
    reportError("Could not load subscribers", error);
    return res.status(502).json({ ...EMPTY_RESPONSE, error: "Could not load subscribers" });
  }
}

import type { NextApiRequest, NextApiResponse } from "next";
import { allowMethod, reportError } from "../../lib/api";
import type { Subscriber, SubscribersResponse } from "../../types/domain";

const EMPTY_RESPONSE: SubscribersResponse = { members: [], total_items: 0 };
const EMPTY_MEMBERS: Subscriber[] = [];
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
const summary = (data: Partial<SubscribersResponse>): SubscribersResponse => {
  const members = data.members ?? EMPTY_MEMBERS;
  return { members, total_items: data.total_items ?? members.length };
};

const fetchMembers = async ({
  server,
  listId,
  apiKey,
}: ConfiguredMailchimp): Promise<Partial<SubscribersResponse>> => {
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

  return response.json();
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<SubscribersResponse>
) {
  if (!allowMethod(req, res, "GET")) return;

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

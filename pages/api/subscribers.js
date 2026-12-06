import { allowMethod, reportError } from "../../lib/api";

const EMPTY_RESPONSE = { members: [], total_items: 0 };
const EMPTY_MEMBERS = [];
const MEMBERS_PER_PAGE = 1000;

const config = () => ({
  server: process.env.MAILCHIMP_API_SERVER,
  listId: process.env.MAILCHIMP_AUDIENCE_ID,
  apiKey: process.env.MAILCHIMP_API_KEY,
});

/** Normalises Mailchimp's optional fields into the shape the UI expects. */
const summary = (data) => {
  const members = data.members ?? EMPTY_MEMBERS;
  return { members, total_items: data.total_items ?? members.length };
};

const fetchMembers = async ({ server, listId, apiKey }) => {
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

export default async function handler(req, res) {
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

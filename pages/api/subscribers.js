const EMPTY_RESPONSE = { members: [], total_items: 0 };

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const server = process.env.MAILCHIMP_API_SERVER;
  const listId = process.env.MAILCHIMP_AUDIENCE_ID;
  const apiKey = process.env.MAILCHIMP_API_KEY;

  if (!server || !listId || !apiKey) {
    // Keeps the newsletter UI working on deployments without Mailchimp configured.
    return res.status(200).json(EMPTY_RESPONSE);
  }

  try {
    const response = await fetch(
      `https://${server}.api.mailchimp.com/3.0/lists/${listId}/members?count=1000`,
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

    const data = await response.json();

    return res.status(200).json({
      members: data.members ?? [],
      total_items: data.total_items ?? data.members?.length ?? 0,
    });
  } catch (error) {
    console.error("Could not load subscribers:", error);
    return res.status(502).json({ ...EMPTY_RESPONSE, error: "Could not load subscribers" });
  }
}

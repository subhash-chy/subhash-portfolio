import mailchimp from "@mailchimp/mailchimp_marketing";
import { isValidEmail } from "../../lib/escape";

mailchimp.setConfig({
  apiKey: process.env.MAILCHIMP_API_KEY,
  server: process.env.MAILCHIMP_API_SERVER,
});

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const email = String(req.body?.email ?? "").trim().toLowerCase();

  if (!isValidEmail(email)) {
    return res.status(400).json({ error: "A valid email address is required" });
  }

  if (!process.env.MAILCHIMP_API_KEY || !process.env.MAILCHIMP_AUDIENCE_ID) {
    return res.status(503).json({ error: "Subscriptions are not configured" });
  }

  if (!process.env.MAILCHIMP_API_KEY || !process.env.MAILCHIMP_AUDIENCE_ID) {
    return res
      .status(200)
      .json({ error: "Newsletter is not configured right now." });
  }

  try {
    await mailchimp.lists.addListMember(process.env.MAILCHIMP_AUDIENCE_ID, {
      email_address: email,
      status: "subscribed",
    });

    return res
      .status(201)
      .json({ error: "", message: "You have been subscribed successfully!" });
  } catch (error) {
    const detail = error.response?.body?.detail ?? error.message ?? String(error);

    // Already-subscribed addresses are not an error for the person submitting.
    if (typeof detail === "string" && detail.includes("Member Exists")) {
      return res.status(200).json({ error: "", message: "You are already subscribed." });
    }

    console.error("Mailchimp subscription failed:", detail);
    return res.status(502).json({ error: "Subscription failed. Please try again later." });
  }
}

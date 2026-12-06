import mailchimp from "@mailchimp/mailchimp_marketing";
import { allowMethod, errorDetailOf, reportError } from "../../lib/api";
import { isValidEmail } from "../../lib/escape";

mailchimp.setConfig({
  apiKey: process.env.MAILCHIMP_API_KEY,
  server: process.env.MAILCHIMP_API_SERVER,
});

const isConfigured = () =>
  Boolean(process.env.MAILCHIMP_API_KEY && process.env.MAILCHIMP_AUDIENCE_ID);

const alreadySubscribed = (detail) =>
  typeof detail === "string" && detail.includes("Member Exists");

export default async function handler(req, res) {
  if (!allowMethod(req, res, "POST")) return;

  const email = String(req.body?.email ?? "").trim().toLowerCase();

  if (!isValidEmail(email)) {
    return res.status(400).json({ error: "A valid email address is required" });
  }

  if (!isConfigured()) {
    return res.status(200).json({ error: "Newsletter is not configured right now." });
  }

  try {
    // `addListMember` rejects with a plain object for some API errors, so the
    // catch below reads the upstream detail rather than assuming an Error.
    await mailchimp.lists.addListMember(process.env.MAILCHIMP_AUDIENCE_ID, {
      email_address: email,
      status: "subscribed",
    });

    return res
      .status(201)
      .json({ error: "", message: "You have been subscribed successfully!" });
  } catch (subscribeError) {
    const detail = errorDetailOf(subscribeError);

    // Already-subscribed addresses are not an error for the person submitting.
    if (alreadySubscribed(detail)) {
      return res.status(200).json({ error: "", message: "You are already subscribed." });
    }

    reportError("Mailchimp subscription failed", subscribeError);
    return res
      .status(502)
      .json({ error: "Subscription failed. Please try again later." });
  }
}

import type { NextApiRequest, NextApiResponse } from "next";
import mailchimp from "@mailchimp/mailchimp_marketing";
import { allowMethod, errorDetailOf, reportError } from "../../lib/api";
import { isValidEmail } from "../../lib/escape";
import { rateLimit } from "../../lib/rate-limit";

mailchimp.setConfig({
  apiKey: process.env.MAILCHIMP_API_KEY,
  server: process.env.MAILCHIMP_API_SERVER,
});

const isConfigured = () =>
  Boolean(process.env.MAILCHIMP_API_KEY && process.env.MAILCHIMP_AUDIENCE_ID);

const alreadySubscribed = (detail: unknown): boolean =>
  typeof detail === "string" && detail.includes("Member Exists");

interface SubscribeResponse {
  error: string;
  message?: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<SubscribeResponse>
) {
  if (!allowMethod(req, res, "POST")) return;

  // Brake on scripted sign-ups flooding the Mailchimp audience.
  if (!rateLimit(req, "subscribe", 5, 15 * 60_000)) {
    return res.status(429).json({
      error: "Too many attempts — please try again later.",
    });
  }

  // Narrow the field itself rather than stringifying whatever was sent: a
  // non-string would otherwise become "[object Object]".
  const body: unknown = req.body;
  const submitted: unknown =
    typeof body === "object" && body !== null ? Reflect.get(body, "email") : undefined;
  const email =
    typeof submitted === "string" ? submitted.trim().toLowerCase() : "";

  if (!isValidEmail(email)) {
    return res.status(400).json({ error: "A valid email address is required" });
  }

  const audienceId = process.env.MAILCHIMP_AUDIENCE_ID;

  if (!isConfigured() || !audienceId) {
    return res.status(200).json({ error: "Newsletter is not configured right now." });
  }

  try {
    // `addListMember` rejects with a plain object for some API errors, so the
    // catch below reads the upstream detail rather than assuming an Error.
    await mailchimp.lists.addListMember(audienceId, {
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

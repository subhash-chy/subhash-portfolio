import type { NextApiRequest, NextApiResponse } from "next";
import mailchimp from "@mailchimp/mailchimp_marketing";
import { allowMethod, errorDetailOf, reportError } from "../../lib/api";
import { isValidEmail } from "../../lib/escape";
import { clientIp, rateLimit } from "../../lib/rate-limit";

/** Public sign-up form: a few attempts per address per hour. */
const SUBSCRIBE_LIMIT = { windowMs: 60 * 60 * 1000, max: 10 } as const;

/**
 * Mailchimp needs a key, an audience *and* a server prefix; with any of them
 * missing the SDK throws mid-request, so all three are checked together and the
 * route answers "not configured" instead of failing.
 */
const isConfigured = (): boolean => {
  const { MAILCHIMP_API_KEY, MAILCHIMP_API_SERVER, MAILCHIMP_AUDIENCE_ID } =
    process.env;

  if (!MAILCHIMP_API_KEY || !MAILCHIMP_API_SERVER || !MAILCHIMP_AUDIENCE_ID) {
    return false;
  }

  // Configured here rather than at module load: an import of this file must not
  // depend on the environment already being populated.
  mailchimp.setConfig({
    apiKey: MAILCHIMP_API_KEY,
    server: MAILCHIMP_API_SERVER,
  });

  return true;
};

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

  const limit = rateLimit(`subscribe:${clientIp(req)}`, SUBSCRIBE_LIMIT);
  if (!limit.allowed) {
    res.setHeader("Retry-After", Math.ceil(limit.retryAfterMs / 1000));
    return res
      .status(429)
      .json({ error: "Too many attempts. Please try again later." });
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
    // 503, not 200: the address was *not* stored, and a 2xx here made the form
    // tell visitors "Subscribed! Thanks for joining." while silently dropping it.
    return res
      .status(503)
      .json({ error: "Newsletter is not configured right now." });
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

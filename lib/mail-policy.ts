/**
 * Deciding what a `POST /api/sendmail` body is asking for.
 *
 * Split out of the route so the authorization rule is unit-testable without a
 * server: whether a request is a public contact-form submission or an admin
 * broadcast is the single most security-relevant decision in the API, and it used
 * to be an inline expression with no test and no session check.
 */

/** Splits the comma-separated recipient field the dashboard sends. */
export const parseRecipients = (value: string | undefined): string[] =>
  (value ?? "")
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);

export type MailIntent =
  /** The public contact form: always delivered to the site owner. */
  | { kind: "contact" }
  /** A newsletter broadcast to a caller-supplied list — owner only. */
  | { kind: "broadcast"; recipients: string[] };

/**
 * A named sender with a single address is the contact form. Anything else — no
 * name, or more than one address — is treated as a broadcast and must prove an
 * owner session before any mail is sent.
 *
 * The rule is deliberately biased towards `broadcast`: a request that merely
 * looks ambiguous (a missing name, an empty name) is not allowed to take the
 * public path.
 */
export const mailIntent = (
  name: string | undefined,
  recipients: string[]
): MailIntent =>
  name?.trim() && recipients.length <= 1
    ? { kind: "contact" }
    : { kind: "broadcast", recipients };

import type { NextApiRequest, NextApiResponse } from "next";
import nodemailer from "nodemailer";
import { allowMethod, reportError } from "../../lib/api";
import { isOwnerRequest } from "../../lib/admin-auth";
import {
  escapeHtml,
  isValidEmail,
  sanitizeDisplayName,
  sanitizeHeader,
} from "../../lib/escape";
import { clientIp, rateLimit } from "../../lib/rate-limit";
import { mailIntent, parseRecipients } from "../../lib/mail-policy";

const MAX_RECIPIENTS = 500;
const MAX_MESSAGE_LENGTH = 5000;
const MAX_NAME_LENGTH = 100;
const FROM_NAME = "Subhash Chaudhary";

/** Public contact form: a handful of messages per address per hour. */
const CONTACT_LIMIT = { windowMs: 60 * 60 * 1000, max: 5 } as const;

const smtpUser = () => process.env.GMAIL_SMTP_USER;

const isSmtpConfigured = () =>
  Boolean(process.env.GMAIL_SMTP_USER && process.env.GMAIL_SMTP_PASSWORD);

const escapeMessage = (message: string): string =>
  escapeHtml(message).replace(/\r?\n/g, "<br />");

interface ContactMail {
  name: string;
  message: string;
  /** The visitor's address, used as Reply-To. */
  email: string;
}

interface BroadcastMail {
  message: string;
  recipients: string[];
}

const createTransporter = () =>
  nodemailer.createTransport({
    service: "gmail",
    auth: { user: smtpUser(), pass: process.env.GMAIL_SMTP_PASSWORD },
  });

/**
 * The public contact form. The recipient is *always* the site owner's own
 * mailbox: the caller chooses nothing but the reply address, so this route
 * cannot be used to send mail to anyone else.
 */
const contactMail = ({ name, message, email }: ContactMail) => {
  const safeName = sanitizeDisplayName(name);
  const safeMessage = escapeMessage(message);
  const safeSender = escapeHtml(email);
  const replyTo = sanitizeHeader(email);

  return {
    from: `"${safeName || "Website contact"}" <${smtpUser()}>`,
    replyTo,
    to: smtpUser(),
    // `name` is visitor-controlled and lands in a header, so control characters
    // (which would end the header and inject new ones) are stripped first.
    subject: `Message from ${safeName || "the contact form"}`,
    text: `${message}\n\n— ${safeName} <${replyTo}>`,
    html: `
      <div>
        <p>From: <strong>${escapeHtml(safeName)}</strong> &lt;${safeSender}&gt;</p>
        <h1>Hey Subhash!</h1>
        <p>${escapeHtml(safeName) || "Someone"} has messaged you from your site.</p>
        <p><strong>Message:</strong></p>
        <p>${safeMessage}</p>
      </div>
    `,
  };
};

/** Newsletter broadcast. Only ever reached by a verified owner session. */
const broadcastMail = ({ message, recipients }: BroadcastMail) => ({
  from: `${FROM_NAME} <${smtpUser()}>`,
  to: recipients.join(", "),
  subject: "A new message from the Subhash newsletter",
  text: `${message}\n\n— Sent from the admin dashboard`,
  html: `
      <div>
        <h1>A new message for you!</h1>
        <p><strong>Message:</strong></p>
        <p>${escapeMessage(message)}</p>
      </div>
    `,
});

/** Reads one string field from an untrusted JSON body. */
const stringField = (body: unknown, key: string): string | undefined => {
  if (typeof body !== "object" || body === null) return undefined;
  const value: unknown = Reflect.get(body, key);
  return typeof value === "string" ? value : undefined;
};

/** Validates the free-text message; returns an error string, or null. */
const validateMessage = (message: string | undefined): string | null => {
  if (!message || !message.trim()) return "A message is required";
  if (message.length > MAX_MESSAGE_LENGTH) {
    return `Please keep the message under ${MAX_MESSAGE_LENGTH} characters`;
  }
  return null;
};

type MailBody = { message?: string } & Record<string, unknown>;

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<MailBody>
) {
  if (!allowMethod(req, res, "POST")) return;

  const body: unknown = req.body;
  const name = stringField(body, "name");
  const email = stringField(body, "email");
  const message = stringField(body, "message");
  const requestedRecipients = parseRecipients(email);
  // The public path is chosen from the body, so it is decided in one tested
  // place: anything that is not clearly a named single-sender contact message is
  // treated as a broadcast and has to prove an owner session.
  const intent = mailIntent(name, requestedRecipients);

  // Validation and authorization both come *before* the configuration check:
  // a malformed request must be reported as such, and an unauthorized one must
  // be refused, whether or not this deployment has SMTP credentials.
  const messageError = validateMessage(message);
  if (messageError) return res.status(400).json({ message: messageError });

  // `validateMessage` guarantees a usable message from here on.
  const text = message ?? "";

  if (intent.kind === "broadcast") {
    // Sending to arbitrary addresses is the owner's privilege, and only the
    // owner's. Without this check the route is an open relay: anyone could
    // send mail from this domain to any address they like.
    if (!(await isOwnerRequest(req))) {
      return res.status(401).json({ message: "Sign in as the owner to send this" });
    }

    const recipients = requestedRecipients.filter(isValidEmail);
    if (recipients.length === 0) {
      return res
        .status(400)
        .json({ message: "At least one valid recipient is required" });
    }
    if (recipients.length > MAX_RECIPIENTS) {
      return res.status(400).json({ message: "Too many recipients" });
    }

    if (!isSmtpConfigured()) return notConfigured(res);

    return send(res, broadcastMail({ message: text, recipients }));
  }

  // Public contact form: rate limited, and the destination is fixed.
  const limit = rateLimit(`sendmail:${clientIp(req)}`, CONTACT_LIMIT);
  if (!limit.allowed) {
    res.setHeader("Retry-After", Math.ceil(limit.retryAfterMs / 1000));
    return res
      .status(429)
      .json({ message: "Too many messages. Please try again later." });
  }

  if (!email || !isValidEmail(email)) {
    return res
      .status(400)
      .json({ message: "A valid email address is required so I can reply" });
  }

  if ((name ?? "").length > MAX_NAME_LENGTH) {
    return res
      .status(400)
      .json({ message: `Please keep the name under ${MAX_NAME_LENGTH} characters` });
  }

  if (!isSmtpConfigured()) return notConfigured(res);

  return send(res, contactMail({ name: name ?? "", message: text, email }));
}

/** The deployment has no SMTP credentials; the form must not claim success. */
const notConfigured = (res: NextApiResponse<MailBody>): void => {
  res
    .status(503)
    .json({ message: "Email is not configured on this deployment" });
};

/** Sends one message and maps any transport failure to a 502. */
async function send(
  res: NextApiResponse<MailBody>,
  mailOptions: Parameters<ReturnType<typeof createTransporter>["sendMail"]>[0]
): Promise<void> {
  try {
    await createTransporter().sendMail(mailOptions);
    res.status(201).json({ message: "Message sent successfully!" });
  } catch (sendError) {
    reportError("Could not send mail", sendError);
    res.status(502).json({ message: "The message could not be sent" });
  }
}

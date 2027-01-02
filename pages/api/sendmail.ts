import type { NextApiRequest, NextApiResponse } from "next";
import nodemailer from "nodemailer";
import { allowMethod, reportError } from "../../lib/api";
import { adminSessionFrom } from "../../lib/admin-auth";
import { escapeHtml, isValidEmail } from "../../lib/escape";
import { rateLimit } from "../../lib/rate-limit";

const MAX_RECIPIENTS = 500;
const FROM_NAME = "Subhash Chaudhary";

/** Splits the comma-separated recipient field the dashboard sends. */
const parseRecipients = (value: string | undefined): string[] =>
  (value ?? "")
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);

const smtpUser = () => process.env.GMAIL_SMTP_USER;

const isSmtpConfigured = () =>
  Boolean(process.env.GMAIL_SMTP_USER && process.env.GMAIL_SMTP_PASSWORD);

const escapeMessage = (message: string): string => escapeHtml(message).replace(/\r?\n/g, "<br />");

interface MailRequest {
  name?: string;
  message?: string;
  recipients: string[];
}

/** Already-validated contact-form message: one recipient, named sender. */
interface ContactMail {
  name: string;
  message: string;
  recipient: string;
}

/** Already-validated broadcast: one or more recipients. */
interface BroadcastMail {
  message: string;
  recipients: string[];
}

/** Validates the payload; returns an error message, or null when it is usable. */
const validate = ({ message, recipients }: MailRequest): string | null => {
  if (!message || !message.trim()) return "A message is required";
  if (recipients.length === 0) return "At least one valid recipient is required";
  if (recipients.length > MAX_RECIPIENTS) return "Too many recipients";
  return null;
};

const createTransporter = () =>
  nodemailer.createTransport({
    service: "gmail",
    auth: { user: smtpUser(), pass: process.env.GMAIL_SMTP_PASSWORD },
  });

/**
 * A single recipient plus a name is the contact form (reply to the visitor);
 * anything else is an admin broadcast to the whole subscriber list.
 */
const contactMail = ({ name, message, recipient }: ContactMail) => {
  const safeName = escapeHtml(name);
  const safeMessage = escapeMessage(message);
  const safeSender = escapeHtml(recipient);

  return {
    from: `"${safeName || "Website contact"}" <${smtpUser()}>`,
    replyTo: recipient,
    to: smtpUser(),
    subject: `Message from ${name}`,
    text: `${message}\n\n— ${name} <${recipient}>`,
    html: `
      <div>
        <p>From: <strong>${safeName}</strong> &lt;${safeSender}&gt;</p>
        <h1>Hey Subhash!</h1>
        <p>${safeName} has messaged you from your site.</p>
        <p><strong>Message:</strong></p>
        <p>${safeMessage}</p>
      </div>
    `,
  };
};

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

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<{ message: string }>
) {
  if (!allowMethod(req, res, "POST")) return;

  // Brake on bursts from any single address; the broadcast path is additionally
  // admin-gated below.
  if (!rateLimit(req, "sendmail", 10, 10 * 60_000)) {
    return res.status(429).json({ message: "Too many requests — please try again later." });
  }

  const body: unknown = req.body;
  const name = stringField(body, "name");
  const email = stringField(body, "email");
  const message = stringField(body, "message");
  const recipients = parseRecipients(email).filter(isValidEmail);
  const error = validate({ message, recipients });

  if (error) return res.status(400).json({ message: error });

  if (!isSmtpConfigured()) {
    return res.status(503).json({ message: "Email is not configured on this deployment" });
  }

  // `validate` above guarantees a non-empty message and at least one recipient.
  const text = message ?? "";
  const isContactForm = Boolean(name) && recipients.length === 1;

  // The public contact form is exactly one named recipient (a reply-to the
  // owner always receives). Anything else is a broadcast to arbitrary
  // addresses through this deployment's SMTP credentials, so it must be the
  // signed-in admin — previously anyone could relay mail here anonymously.
  if (!isContactForm) {
    const session = await adminSessionFrom(req);
    if (!session) {
      return res.status(401).json({ message: "Not signed in" });
    }
  }

  const mailOptions =
    isContactForm && name
      ? contactMail({ name, message: text, recipient: recipients[0] ?? "" })
      : broadcastMail({ message: text, recipients });

  try {
    await createTransporter().sendMail(mailOptions);
    return res.status(201).json({ message: "Message sent successfully!" });
  } catch (sendError) {
    reportError("Could not send mail", sendError);
    return res.status(502).json({ message: "The message could not be sent" });
  }
}

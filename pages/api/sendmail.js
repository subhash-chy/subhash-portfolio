import nodemailer from "nodemailer";
import { allowMethod, reportError } from "../../lib/api";
import { escapeHtml, isValidEmail } from "../../lib/escape";

const MAX_RECIPIENTS = 500;
const FROM_NAME = "Subhash Chaudhary";

const parseRecipients = (value) =>
  String(value ?? "")
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);

const smtpUser = () => process.env.GMAIL_SMTP_USER;

const isSmtpConfigured = () =>
  Boolean(process.env.GMAIL_SMTP_USER && process.env.GMAIL_SMTP_PASSWORD);

const escapeMessage = (message) => escapeHtml(message).replace(/\r?\n/g, "<br />");

/** Validates the payload; returns an error message, or null when it is usable. */
const validate = ({ message, recipients }) => {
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
const contactMail = ({ name, message, recipient }) => {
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

const broadcastMail = ({ message, recipients }) => ({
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

export default async function handler(req, res) {
  if (!allowMethod(req, res, "POST")) return;

  const { name, email, message } = req.body ?? {};
  const recipients = parseRecipients(email).filter(isValidEmail);
  const error = validate({ message, recipients });

  if (error) return res.status(400).json({ message: error });

  if (!isSmtpConfigured()) {
    return res.status(503).json({ message: "Email is not configured on this deployment" });
  }

  const isContactForm = Boolean(name) && recipients.length === 1;
  const mailOptions = isContactForm
    ? contactMail({ name, message, recipient: recipients[0] })
    : broadcastMail({ message, recipients });

  try {
    await createTransporter().sendMail(mailOptions);
    return res.status(201).json({ message: "Message sent successfully!" });
  } catch (sendError) {
    reportError("Could not send mail", sendError);
    return res.status(502).json({ message: "The message could not be sent" });
  }
}

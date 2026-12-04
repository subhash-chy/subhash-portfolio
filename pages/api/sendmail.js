import nodemailer from "nodemailer";
import { escapeHtml, isValidEmail } from "../../lib/escape";

const MAX_RECIPIENTS = 500;

const parseRecipients = (value) =>
  String(value ?? "")
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ message: "Method not allowed" });
  }

  const { name, email, message } = req.body ?? {};

  if (!message || typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ message: "A message is required" });
  }

  const recipients = parseRecipients(email).filter(isValidEmail);

  if (recipients.length === 0) {
    return res.status(400).json({ message: "At least one valid recipient is required" });
  }

  if (recipients.length > MAX_RECIPIENTS) {
    return res.status(400).json({ message: "Too many recipients" });
  }

  if (!process.env.GMAIL_SMTP_USER || !process.env.GMAIL_SMTP_PASSWORD) {
    return res.status(503).json({ message: "Email is not configured on this deployment" });
  }

  const isContactForm = Boolean(name) && recipients.length === 1;
  const safeName = escapeHtml(name);
  const safeMessage = escapeHtml(message).replace(/\r?\n/g, "<br />");
  const safeSender = escapeHtml(recipients[0]);

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL_SMTP_USER,
      pass: process.env.GMAIL_SMTP_PASSWORD,
    },
  });

  const mailOptions = {
    from: isContactForm
      ? `"${safeName || "Website contact"}" <${process.env.GMAIL_SMTP_USER}>`
      : `Subhash Chaudhary <${process.env.GMAIL_SMTP_USER}>`,
    replyTo: isContactForm ? recipients[0] : undefined,
    to: isContactForm ? process.env.GMAIL_SMTP_USER : recipients.join(", "),
    subject: isContactForm
      ? `Message from ${name}`
      : "A new message from the Subhash newsletter",
    text: `${message}\n\n— ${isContactForm ? `${name} <${recipients[0]}>` : "Sent from the admin dashboard"}`,
    html: `
      <div>
        ${isContactForm ? `<p>From: <strong>${safeName}</strong> &lt;${safeSender}&gt;</p>` : ""}
        <h1>${isContactForm ? "Hey Subhash!" : "A new message for you!"}</h1>
        ${isContactForm ? `<p>${safeName} has messaged you from your site.</p>` : ""}
        <p><strong>Message:</strong></p>
        <p>${safeMessage}</p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    return res.status(201).json({ message: "Message sent successfully!" });
  } catch (error) {
    console.error("Could not send mail:", error);
    return res.status(502).json({ message: "The message could not be sent" });
  }
}

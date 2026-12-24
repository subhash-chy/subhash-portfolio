const HTML_ENTITIES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
} as const;

type HtmlEntity = keyof typeof HTML_ENTITIES;

/** Narrows an arbitrary match to the entity keys the pattern can produce. */
const isHtmlEntity = (value: string): value is HtmlEntity => value in HTML_ENTITIES;

/**
 * Escapes user-controlled text before it is interpolated into an HTML string
 * (for example the HTML body of an email). Never build HTML from raw input.
 */
export const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (character) =>
    isHtmlEntity(character) ? HTML_ENTITIES[character] : character
  );

/** Escapes the five XML predefined entities for sitemap / feed output. */
export const escapeXml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isValidEmail = (value: string): boolean =>
  EMAIL_PATTERN.test(value.trim());

/** Control characters, including the CR/LF that end an email header. */
// eslint-disable-next-line no-control-regex -- matching control characters is the point
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]+/g;

/** Quotes and backslashes, which terminate a quoted display name. */
const DISPLAY_NAME_UNSAFE = /["\\]+/g;

/**
 * Makes user text safe to place in an email header (`Subject`, `From`, …).
 *
 * `escapeHtml` is not enough here: an email header ends at a line break, so a
 * name containing `\r\nBcc: victim@example.com` would inject extra recipients
 * into the outgoing message. Control characters are therefore removed outright,
 * and quotes are dropped so a quoted display name cannot be terminated early.
 */
export const sanitizeHeader = (value: string): string =>
  value
    .replace(CONTROL_CHARACTERS, " ")
    .replace(DISPLAY_NAME_UNSAFE, "")
    .replace(/\s+/g, " ")
    .trim();

/** `sanitizeHeader` plus a length cap, for names shown in a `From` header. */
export const sanitizeDisplayName = (value: string, maxLength = 100): string =>
  sanitizeHeader(value).slice(0, maxLength).trim();

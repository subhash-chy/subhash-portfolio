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

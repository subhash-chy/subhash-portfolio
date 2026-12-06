const HTML_ENTITIES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
} as const;

/**
 * Escapes user-controlled text before it is interpolated into an HTML string
 * (for example the HTML body of an email). Never build HTML from raw input.
 */
export const escapeHtml = (value: unknown): string =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (character) => HTML_ENTITIES[character as keyof typeof HTML_ENTITIES]
  );

/** Escapes the five XML predefined entities for sitemap / feed output. */
export const escapeXml = (value: unknown): string =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isValidEmail = (value: unknown): boolean =>
  EMAIL_PATTERN.test(String(value ?? "").trim());

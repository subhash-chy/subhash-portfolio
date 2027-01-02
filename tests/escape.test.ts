import { describe, expect, it } from "vitest";

import { escapeHtml, escapeXml, isValidEmail } from "../lib/escape";

describe("escapeHtml", () => {
  it("escapes the five HTML entities", () => {
    expect(escapeHtml(`<script>&"'`)).toBe(
      "&lt;script&gt;&amp;&quot;&#39;"
    );
  });

  it("leaves safe text untouched", () => {
    expect(escapeHtml("Hello world — héllo")).toBe("Hello world — héllo");
  });

  it("escapes every occurrence", () => {
    expect(escapeHtml("&&")).toBe("&amp;&amp;");
  });
});

describe("escapeXml", () => {
  it("escapes the five XML predefined entities", () => {
    expect(escapeXml(`<a href="x">&'</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;&amp;&apos;&lt;/a&gt;"
    );
  });

  it("keeps sitemap URLs intact", () => {
    expect(escapeXml("https://example.com/post?slug=a&b=1")).toBe(
      "https://example.com/post?slug=a&amp;b=1"
    );
  });
});

describe("isValidEmail", () => {
  it.each([
    ["reader@example.com", true],
    ["first.last+tag@sub.example.co", true],
    // Callers trim input before validating, so padding is tolerated here too.
    ["  spaces@example.com  ", true],
    ["", false],
    ["no-at-sign", false],
    ["double@@example.com", false],
    ["trailing@.com", false],
    ["spa ces@example.com", false],
  ])("%s → %s", (input, expected) => {
    expect(isValidEmail(input)).toBe(expected);
  });
});

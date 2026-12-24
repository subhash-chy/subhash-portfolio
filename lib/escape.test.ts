import { describe, expect, it } from "vitest";
import {
  escapeHtml,
  escapeXml,
  isValidEmail,
  sanitizeDisplayName,
  sanitizeHeader,
} from "./escape";

describe("escapeHtml", () => {
  it("escapes the five HTML-significant characters", () => {
    expect(escapeHtml(`<img src="x" onerror='alert(1)'>`)).toBe(
      "&lt;img src=&quot;x&quot; onerror=&#39;alert(1)&#39;&gt;"
    );
  });

  it("escapes ampersands first, so entities are not double-escaped", () => {
    expect(escapeHtml("Tom & Jerry &amp; Co")).toBe("Tom &amp; Jerry &amp;amp; Co");
  });

  it("leaves plain text untouched", () => {
    expect(escapeHtml("Hello, world")).toBe("Hello, world");
  });

  it("neutralises an injection attempt in an email body", () => {
    const attempt = "</p><script>fetch('https://evil.test')</script>";
    const escaped = escapeHtml(attempt);

    expect(escaped).not.toContain("<script>");
    expect(escaped).toContain("&lt;script&gt;");
  });
});

describe("escapeXml", () => {
  it("escapes the XML predefined entities", () => {
    expect(escapeXml(`a & b < c > d " e ' f`)).toBe(
      "a &amp; b &lt; c &gt; d &quot; e &apos; f"
    );
  });

  it("keeps a URL valid inside a <loc> element", () => {
    const loc = "https://example.test/blog/a?x=1&y=2";
    expect(`<loc>${escapeXml(loc)}</loc>`).toBe(
      "<loc>https://example.test/blog/a?x=1&amp;y=2</loc>"
    );
  });
});

describe("isValidEmail", () => {
  it.each([
    "someone@example.com",
    "first.last@sub.example.co.uk",
    "  padded@example.com  ",
    "user+tag@example.io",
  ])("accepts %s", (value) => {
    expect(isValidEmail(value)).toBe(true);
  });

  it.each([
    "",
    "not-an-email",
    "missing-domain@",
    "@no-local.com",
    "spaces in@example.com",
    "two@@example.com",
    "trailing@example.com extra",
    "no-dot@example",
  ])("rejects %s", (value) => {
    expect(isValidEmail(value)).toBe(false);
  });
});

describe("sanitizeHeader", () => {
  it("removes the CRLF that would end an email header", () => {
    expect(sanitizeHeader("Alice\r\nBcc: victim@example.com")).toBe(
      "Alice Bcc: victim@example.com"
    );
    expect(sanitizeHeader("Alice\r\nBcc: victim@example.com")).not.toMatch(/[\r\n]/);
  });

  it("collapses other control characters", () => {
    expect(sanitizeHeader("Ali\u0000ce\t\u001b")).toBe("Ali ce");
  });

  it("strips quotes so a display name cannot be terminated early", () => {
    expect(sanitizeHeader('Alice" <attacker@evil.test>')).toBe(
      "Alice <attacker@evil.test>"
    );
  });

  it("collapses runs of whitespace and trims", () => {
    expect(sanitizeHeader("   Alice    Smith   ")).toBe("Alice Smith");
  });

  it("leaves an ordinary name alone", () => {
    expect(sanitizeHeader("Subhash Chaudhary")).toBe("Subhash Chaudhary");
  });
});

describe("sanitizeDisplayName", () => {
  it("caps the length", () => {
    expect(sanitizeDisplayName("a".repeat(500))).toHaveLength(100);
  });

  it("honours a custom cap", () => {
    expect(sanitizeDisplayName("abcdefghij", 4)).toBe("abcd");
  });

  it("applies the header sanitising too", () => {
    expect(sanitizeDisplayName("Bob\r\nX-Injected: yes")).toBe("Bob X-Injected: yes");
  });
});

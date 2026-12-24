import { describe, expect, it } from "vitest";
import { isCurrentPath, navLinks } from "./navigation";

describe("isCurrentPath", () => {
  it("matches the home page exactly", () => {
    expect(isCurrentPath("/", "/")).toBe(true);
  });

  it("does not treat every path as the home page", () => {
    expect(isCurrentPath("/blog", "/")).toBe(false);
    expect(isCurrentPath("/about", "/")).toBe(false);
  });

  it("matches an exact route", () => {
    expect(isCurrentPath("/blog", "/blog")).toBe(true);
  });

  it("keeps the section highlighted on nested routes", () => {
    expect(isCurrentPath("/blog/some-post", "/blog")).toBe(true);
  });

  it("does not match a route that merely starts with the same letters", () => {
    // /blogger is not inside /blog.
    expect(isCurrentPath("/blogger", "/blog")).toBe(false);
  });

  it("returns false for unrelated routes", () => {
    expect(isCurrentPath("/contact", "/blog")).toBe(false);
  });
});

describe("navLinks", () => {
  it("links only to internal paths", () => {
    for (const { href } of navLinks) {
      expect(href.startsWith("/")).toBe(true);
    }
  });

  it("has a label for every link", () => {
    for (const { label } of navLinks) {
      expect(label.trim()).not.toBe("");
    }
  });

  it("contains no duplicate hrefs", () => {
    const hrefs = navLinks.map(({ href }) => href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });
});

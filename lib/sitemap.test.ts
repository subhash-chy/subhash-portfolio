import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PostEdge } from "../types/domain";

const getPosts = vi.fn<() => Promise<PostEdge[]>>();

vi.mock("../data/blog/blog_data", () => ({
  getPosts: () => getPosts(),
}));

const { buildSitemap } = await import("./sitemap");
const { SITE_URL } = await import("./site");

const edge = (node: Partial<PostEdge["node"]>): PostEdge => ({
  node: {
    createdAt: "2024-01-02T00:00:00.000Z",
    updatedAt: "2024-02-03T00:00:00.000Z",
    slug: "a-post",
    title: "A post",
    metaDescription: null,
    ...node,
  },
});

describe("buildSitemap", () => {
  beforeEach(() => {
    getPosts.mockReset();
    getPosts.mockResolvedValue([]);
  });

  it("emits a well-formed XML document", async () => {
    const xml = await buildSitemap();

    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(xml.trimEnd().endsWith("</urlset>")).toBe(true);
  });

  it("lists every static route", async () => {
    const xml = await buildSitemap();

    for (const route of ["/blog", "/about", "/contact", "/my-projects"]) {
      expect(xml).toContain(`<loc>${SITE_URL}${route}</loc>`);
    }
    expect(xml).toContain(`<loc>${SITE_URL}</loc>`);
  });

  it("lists every post", async () => {
    getPosts.mockResolvedValue([edge({ slug: "hello-world" })]);

    const xml = await buildSitemap();

    expect(xml).toContain(`<loc>${SITE_URL}/blog/hello-world</loc>`);
  });

  it("normalises lastmod to a W3C Datetime", async () => {
    // An offset timestamp is valid input but invalid <lastmod> as-is.
    getPosts.mockResolvedValue([edge({ updatedAt: "2024-02-03T05:45:00+05:45" })]);

    const xml = await buildSitemap();

    expect(xml).toContain("<lastmod>2024-02-03T00:00:00.000Z</lastmod>");
    expect(xml).not.toContain("+05:45");
  });

  it("falls back to createdAt when updatedAt is unparseable", async () => {
    getPosts.mockResolvedValue([
      edge({ updatedAt: "not a date", createdAt: "2024-01-02T00:00:00.000Z" }),
    ]);

    const xml = await buildSitemap();

    expect(xml).toContain("<lastmod>2024-01-02T00:00:00.000Z</lastmod>");
  });

  it("omits lastmod rather than emitting junk when no date parses", async () => {
    getPosts.mockResolvedValue([
      edge({ updatedAt: "nonsense", createdAt: "also nonsense" }),
    ]);

    const xml = await buildSitemap();
    const postEntry = xml.slice(xml.indexOf("/blog/a-post"));

    expect(postEntry).not.toContain("<lastmod>");
    // The rest of the entry is still emitted.
    expect(postEntry).toContain("<changefreq>daily</changefreq>");
  });

  it("escapes the slug so the XML stays well-formed", async () => {
    getPosts.mockResolvedValue([edge({ slug: "a&b<c>" })]);

    const xml = await buildSitemap();

    expect(xml).toContain("/blog/a&amp;b&lt;c&gt;");
    expect(xml).not.toContain("<c>");
  });

  it("still produces a valid sitemap when the CMS returns nothing", async () => {
    getPosts.mockResolvedValue([]);

    const xml = await buildSitemap();

    expect(xml).toContain("<urlset");
    expect(xml).toContain("<loc>");
    expect(xml).not.toContain("undefined");
  });
});

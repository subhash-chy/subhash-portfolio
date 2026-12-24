import { createRequire } from "node:module";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

/**
 * Pins the security-header configuration in `next.config.js`.
 *
 * This file exists because the headers have now broken the site three separate
 * ways, each time silently and only in a browser:
 *
 *   1. `script-src` without `'unsafe-eval'` — Next.js dev tooling emits
 *      `eval()` and `next-mdx-remote`'s `<MDXRemote>` rehydrates markdown with
 *      `new Function(...)`. Without it the dev server renders a blank page and
 *      every /blog/<slug> throws "a client-side exception has occurred".
 *   2. `upgrade-insecure-requests` — rewrites every http:// subresource to
 *      https://, which a plain-HTTP local server cannot answer.
 *   3. `X-Frame-Options: DENY` / `frame-ancestors 'none'` — blocks *all*
 *      embedders, including any editor or cloud workspace that renders the app
 *      in an iframe, so the preview shows nothing.
 *
 * None of these fail a build, a typecheck or a lint, which is why they are
 * asserted here instead.
 */

const require_ = createRequire(import.meta.url);

/**
 * `process.env` is typed with `NODE_ENV` as read-only (it is, in Next.js), but
 * this test has to vary it to cover the dev / local-build / deployed cases, so it
 * goes through a writable view of the same object.
 */
const env = process.env as Record<string, string | undefined>;

interface HeaderEntry {
  key: string;
  value: string;
}

interface NextConfig {
  headers: () => Promise<Array<{ source: string; headers: HeaderEntry[] }>>;
}

/**
 * Re-reads the config under a given environment, because `next.config.js`
 * computes the header list at module load from `NODE_ENV` and `VERCEL`.
 */
const loadConfig = (overrides: { NODE_ENV?: string; VERCEL?: string }): NextConfig => {
  const previousNodeEnv = process.env.NODE_ENV;
  const previousVercel = process.env.VERCEL;

  if (overrides.NODE_ENV === undefined) delete env.NODE_ENV;
  else env.NODE_ENV = overrides.NODE_ENV;

  if (overrides.VERCEL === undefined) delete env.VERCEL;
  else env.VERCEL = overrides.VERCEL;

  try {
    const path = require_.resolve("./next.config.js");
    delete require_.cache[path];
    return require_(path) as NextConfig;
  } finally {
    if (previousNodeEnv === undefined) delete env.NODE_ENV;
    else env.NODE_ENV = previousNodeEnv;

    if (previousVercel === undefined) delete env.VERCEL;
    else env.VERCEL = previousVercel;
  }
};

/** The headers applied to every path. */
const globalHeaders = async (overrides: {
  NODE_ENV?: string;
  VERCEL?: string;
}): Promise<Map<string, string>> => {
  const config = loadConfig(overrides);
  const groups = await config.headers();
  const all = groups.find((group) => group.source === "/:path*");

  return new Map((all?.headers ?? []).map(({ key, value }) => [key, value]));
};

let savedNodeEnv: string | undefined;
let savedVercel: string | undefined;

beforeEach(() => {
  savedNodeEnv = env.NODE_ENV;
  savedVercel = env.VERCEL;
});

afterEach(() => {
  if (savedNodeEnv === undefined) delete env.NODE_ENV;
  else env.NODE_ENV = savedNodeEnv;

  if (savedVercel === undefined) delete env.VERCEL;
  else env.VERCEL = savedVercel;
});

const LOCAL_DEV = { NODE_ENV: "development", VERCEL: undefined };
const LOCAL_PROD = { NODE_ENV: "production", VERCEL: undefined };
const DEPLOYED = { NODE_ENV: "production", VERCEL: "1" };

describe("Content-Security-Policy", () => {
  it.each([
    ["development", LOCAL_DEV],
    ["local production build", LOCAL_PROD],
    ["deployed", DEPLOYED],
  ])("allows 'unsafe-eval' in %s, or the app cannot boot", async (_label, env) => {
    const headers = await globalHeaders(env);
    const csp = headers.get("Content-Security-Policy") ?? "";

    // Next.js dev tooling uses eval(); next-mdx-remote uses new Function().
    expect(csp).toContain("'unsafe-eval'");
  });

  it.each([
    ["development", LOCAL_DEV],
    ["local production build", LOCAL_PROD],
    ["deployed", DEPLOYED],
  ])("never sends upgrade-insecure-requests in %s", async (_label, env) => {
    const headers = await globalHeaders(env);
    const csp = headers.get("Content-Security-Policy") ?? "";

    // Rewrites http:// subresources to https:// and breaks a local server.
    expect(csp).not.toContain("upgrade-insecure-requests");
  });

  it("allows the inline bootstrap the Pages Router needs", async () => {
    const headers = await globalHeaders(DEPLOYED);

    expect(headers.get("Content-Security-Policy")).toContain("'unsafe-inline'");
  });

  it("allows the HMR websocket in development", async () => {
    const headers = await globalHeaders(LOCAL_DEV);

    expect(headers.get("Content-Security-Policy")).toContain("ws:");
  });

  it("denies framing when deployed", async () => {
    const headers = await globalHeaders(DEPLOYED);

    expect(headers.get("Content-Security-Policy")).toContain("frame-ancestors 'none'");
  });
});

describe("headers that must not break local development", () => {
  it.each([
    ["development", LOCAL_DEV],
    ["local production build", LOCAL_PROD],
  ])("omits X-Frame-Options and HSTS in %s", async (_label, env) => {
    const headers = await globalHeaders(env);

    // X-Frame-Options: DENY blocks the preview pane of any iframe-based editor.
    expect(headers.has("X-Frame-Options")).toBe(false);
    // HSTS would pin the developer's browser to https://localhost.
    expect(headers.has("Strict-Transport-Security")).toBe(false);
  });

  it.each([
    ["development", LOCAL_DEV],
    ["local production build", LOCAL_PROD],
  ])("permits framing in %s so previews can embed the app", async (_label, env) => {
    const csp = (await globalHeaders(env)).get("Content-Security-Policy") ?? "";

    expect(csp).not.toContain("frame-ancestors 'none'");
    expect(csp).toContain("frame-ancestors *");
  });

  it("keeps full clickjacking protection when deployed", async () => {
    const headers = await globalHeaders(DEPLOYED);

    expect(headers.get("X-Frame-Options")).toBe("DENY");
    expect(headers.get("Strict-Transport-Security")).toContain("max-age=");
  });
});

describe("headers that are always set", () => {
  it.each([
    ["development", LOCAL_DEV],
    ["local production build", LOCAL_PROD],
    ["deployed", DEPLOYED],
  ])("sets the baseline security headers in %s", async (_label, env) => {
    const headers = await globalHeaders(env);

    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(headers.get("Permissions-Policy")).toContain("camera=()");
  });

  it("keeps admin and API routes out of search indexes and caches", async () => {
    const groups = await loadConfig(DEPLOYED).headers();
    const admin = groups.find((group) => group.source.includes("admin"));

    expect(admin?.headers).toContainEqual({
      key: "X-Robots-Tag",
      value: "noindex, nofollow",
    });
    expect(admin?.headers).toContainEqual({
      key: "Cache-Control",
      value: "no-store, max-age=0",
    });
  });
});

# Subhash Chaudhary — Portfolio & Blog

[Visit the live site](https://subash-portfolio.vercel.app/)

A personal portfolio and blog built with Next.js (Pages Router), React 19,
TypeScript and Tailwind CSS v4. The code is open source: use it, modify it and
make it your own.

## Stack

| Concern        | Tooling                                                              |
| -------------- | -------------------------------------------------------------------- |
| Framework      | Next.js 15 (Pages Router, SSG + ISR)                                 |
| Language       | TypeScript 5 (`strict`, `noUncheckedIndexedAccess`)                  |
| UI             | React 19                                                             |
| Styling        | Tailwind CSS v4 with CSS design tokens (`light-dark()`, `@theme`)    |
| Theming        | `next-themes` (system / light / dark)                                |
| Content        | GraphCMS (GraphQL) + markdown via `next-mdx-remote`                  |
| Newsletter     | Mailchimp API                                                        |
| Admin login    | Magic (passwordless) + encrypted cookie session (`@hapi/iron`)        |
| Email          | Nodemailer (Gmail SMTP)                                              |
| Tests          | Vitest + Testing Library (jsdom)                                     |
| CI             | GitHub Actions (lint, typecheck, test, build)                        |

## Getting started

This repo uses **npm** — `package-lock.json` is the single lockfile.

```bash
npm ci                       # or `npm install` for a first checkout
cp .env.example .env.local   # fill in the values you need
npm run dev                  # http://localhost:3000
```

Production build:

```bash
npm run build
npm start
```

Quality checks (these are what CI runs):

```bash
npm run lint        # ESLint, type-aware
npm run typecheck   # tsc --noEmit
npm run test        # Vitest, run once
npm run test:watch  # Vitest, watch mode
npm run verify      # lint + typecheck + test
```

`npm run build` succeeds with **no** environment variables set: every
integration is optional and the site degrades to empty states rather than
failing. CI relies on exactly that.

The lint config is type-aware and enforces the same rules as the compiler:
`no-explicit-any`, the `no-unsafe-*` family, and `no-non-null-assertion` are
errors, so an `any` arriving from a dependency is caught as well as one written
by hand. Data from outside the program (`fetch` bodies, `Response.json()`,
unsealed cookies, `Iron`/Mailchimp payloads) is narrowed by the guards in
`lib/` rather than asserted.

If you deploy somewhere other than Vercel, `npm i sharp` enables image
optimization.

## Environment variables

Every variable is documented in [`.env.example`](./.env.example), which is the
source of truth. Summary:

| Variable                                     | Used by                          | Required for                    |
| -------------------------------------------- | -------------------------------- | ------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                       | `lib/site.ts`                    | canonical URLs, sitemap, OG     |
| `GRAPHCMS_WEBHOOK_TOKEN`                     | `pages/api/webhook.ts`           | on-demand revalidation          |
| `GRAPHCMS_ENDPOINT`                          | `data/blog/blog_data.ts`         | overriding the CMS endpoint     |
| `NEXT_PUBLIC_GOOGLE_ANALYTICS_TRACKING_ID`   | `lib/gtag.ts`, `pages/_app.tsx`  | analytics (skipped when empty)  |
| `GOOGLE_SITE_VERIFICATION_CONTENT`           | `pages/_document.tsx`            | Search Console verification     |
| `MAILCHIMP_API_KEY`, `MAILCHIMP_API_SERVER`, `MAILCHIMP_AUDIENCE_ID` | `pages/api/subscribe.ts`, `pages/api/subscribers.ts` | newsletter |
| `GMAIL_SMTP_USER`, `GMAIL_SMTP_PASSWORD`     | `pages/api/sendmail.ts`          | contact form + broadcasts       |
| `MAGIC_SECRET_KEY`, `NEXT_PUBLIC_MAGIC_PUB_KEY`, `MAGIC_ENCRYPTION_SECRET`, `OWNER_EMAIL` | `pages/api/admin-login.ts`, `lib/admin-auth.ts` | admin login |

Rules worth knowing before you deploy:

- **`OWNER_EMAIL` is server-only and is what actually grants admin access.** It
  is a comma-separated allowlist. It deliberately has no `NEXT_PUBLIC_` prefix:
  the owner address used to be published in the client bundle. Without it,
  `/api/admin-login` answers `503` — admin login is *closed*, never open.
- **`MAGIC_ENCRYPTION_SECRET` must be at least 32 characters** (`openssl rand
  -base64 32`); Iron throws on a shorter value.
- **Mailchimp needs all three of its variables.** With any of them missing,
  `/api/subscribe` answers `503` and the subscriber count renders as nothing,
  so the page degrades instead of telling visitors they were subscribed.
- Without `GMAIL_SMTP_*` the contact form answers `503`.

## Security model

The site is a public portfolio with one private area, so the boundaries matter:

- **Admin is allowlisted on the server.** `/api/admin-login` verifies the Magic
  DID *and* checks the returned email against `OWNER_EMAIL`; every privileged
  path then re-verifies the sealed cookie via `lib/admin-auth.ts`
  (`readOwnerSession`), which unseals with Iron and re-checks the allowlist.
  `pages/admin-dashboard.tsx` does this in `getServerSideProps`, so a forged or
  expired cookie is redirected before anything renders — a cookie merely *named*
  `api_admin_token` is not authentication.
- **The subscriber list is private.** `/api/subscribers` returns
  `id`/`email_address`/`full_name` only to a verified owner session and is sent
  with `Cache-Control: no-store`. The public home page reads a *count* from
  `/api/subscriber-count`, which exposes nothing else and is edge-cached.
- **The mail endpoint is not an open relay.** `POST /api/sendmail` has two
  modes, decided by `lib/mail-policy.ts`. A named single-sender message is the
  public contact form and is always delivered to the owner's own mailbox — the
  caller cannot choose the destination. Anything else is treated as a broadcast
  and requires a verified owner session first. The public path is rate limited
  per IP (`lib/rate-limit.ts`) and caps the message length.
- **Admin logout exists.** `POST /api/admin-logout` expires the http-only
  session cookies; the dashboard has a sign-out button.
- **Ownership is never decided in the browser.** The old `useAuth` hook was
  removed for this reason: the dashboard now receives a server-verified session
  from `getServerSideProps`, and every admin API route checks it again.
- **User input never reaches a header or HTML unescaped.** `lib/escape.ts`
  provides `escapeHtml` for email bodies, `escapeXml` for the sitemap, and
  `sanitizeHeader`/`sanitizeDisplayName` for email *headers* — a name containing
  `\r\nBcc: …` cannot inject extra recipients.
- **CMS content is compiled as markdown, not MDX.** `pages/blog/[slug].tsx`
  serializes with `format: "md"`, so a published post cannot execute JavaScript
  in the build process.
- **The webhook secret is compared in constant time** and is accepted in an
  `Authorization: Bearer` header, so it stays out of access logs.

## Project structure

```
components/   UI building blocks (Button, Header, Navbar, MobileMenu, …)
constants/    Navigation + social link definitions, with tests
data/         CMS queries and static project data
hooks/        useSendMail, useSubscribers
layouts/      Page shell (metadata, skip link, landmarks)
lib/          Site metadata, dates, escaping, cookies, auth, rate limiting
lib/*.test.ts Unit tests for the pure modules (Vitest)
pages/        Routes, including /api handlers
styles/       Design tokens + Tailwind entry point
types/        Shared domain types (CMS post, project, subscriber, nav link)
utils/        Small helpers (cn, shuffle), with tests
middleware.ts Serves /sitemap.xml with the right content type and caching
```

The three `*.config.js` files (`next`, `postcss`, `eslint`) stay JavaScript on
purpose: Next.js does not load TypeScript configs. `vitest.config.mts` is
TypeScript because only Vitest reads it.

## Tests

Vitest covers the pure logic in `lib/`, `utils/` and `constants/` — the parts
that are easy to break and cheap to check:

- `lib/escape.test.ts` — HTML/XML escaping, header-injection defences, email validation
- `lib/mail-policy.test.ts` — which requests may take the public contact path
- `lib/session.test.ts` — session narrowing and the owner allowlist
- `lib/cookie.test.ts` — cookie flags, `__Host-` prefix, expiry on sign-out
- `lib/rate-limit.test.ts` — window behaviour and client-IP parsing
- `lib/sitemap.test.ts` — well-formed XML, valid `lastmod`, escaping
- `lib/subscribers.test.ts`, `lib/date.test.ts`, `lib/code-title.test.ts`,
  `lib/webhook-secret.test.ts`, `constants/navigation.test.ts`,
  `utils/shuffle.test.ts`, `utils/cn.test.ts`

```bash
npm run test              # once, as CI does
npm run test:watch        # while developing
npm run test:coverage     # v8 coverage over lib/, utils/, constants/
```

Route handlers are not yet covered by integration tests; the authorization and
validation logic they depend on has been extracted into `lib/` precisely so it
*can* be tested without a server (see `lib/mail-policy.ts`,
`lib/admin-auth.ts`). Adding supertest-style route tests is the natural next
step.

## Web-platform notes

The refactor follows the
[Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance)
skill that ships in `.agents/skills`:

- **One `<h1>` per page, real landmarks, skip link.** `header`/`nav`/`main`/
  `footer` wrap every page, the current page is marked with `aria-current`, and
  a “Skip to main content” link is the first tab stop. Heading outlines run
  h1 → h2 → h3 (see `/my-projects`).
- **Native `<dialog>` mobile menu.** Focus trapping, Escape, inertness of the
  page behind the overlay and focus restoration are all handled by the browser —
  there is no custom focus trap, scroll lock or animation library.
- **Design tokens instead of duplicated `dark:` utilities.** Semantic tokens live
  in `styles/globals.css` and use `light-dark()`, so colors follow the OS
  preference even before JavaScript runs; `next-themes` then applies an explicit
  override through the `color-scheme` property.
- **Fluid typography.** Font sizes use `clamp()` with font-relative bounds, text
  is sized in `rem`, and line lengths are capped for readability.
- **Form feedback on interaction.** Validation messages appear through CSS
  `:user-invalid` only after the user leaves a field, while a small observer
  mirrors the state to `aria-invalid`/`aria-describedby` and announces messages
  through one polite live region.
- **No click-handling `<div>`s.** Buttons are `<button>`, navigation and project
  cards are links, external links announce that they open a new tab, and icon-only
  controls have accessible names.
- **Machine-readable dates.** `<time datetime="…">` carries an ISO 8601 value
  alongside the human-readable text (`lib/date.ts`).
- **Image priority.** The hero portrait is the LCP image: it is preloaded,
  `fetchPriority="high"`, sized and served as AVIF/WebP by `next/image`.
- **Motion and contrast.** Every animation respects `prefers-reduced-motion`,
  focus styles use `:focus-visible` with a 3:1+ outline, and form borders meet
  the 3:1 non-text contrast requirement.
- **Security.** User input is escaped before it is interpolated into email HTML
  or headers, API routes validate methods/payloads and rate limit public
  endpoints, the admin session cookie is http-only, same-site and `__Host-`
  prefixed in production, and `next.config.js` sets
  `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy` and
  `Permissions-Policy`, plus `X-Robots-Tag: noindex` and `Cache-Control:
  no-store` on admin routes. `Strict-Transport-Security` and
  `X-Frame-Options: DENY` are added **only when deployed** (`VERCEL` set) — see
  "Security headers and local development" below.

### Security headers and local development

Three header settings break local development if they are applied everywhere, so
they are scoped to a real deployment (`process.env.VERCEL` set):

| Header / directive                       | Why it is scoped                                                          |
| ---------------------------------------- | ------------------------------------------------------------------------- |
| `X-Frame-Options: DENY`, `frame-ancestors 'none'` | Blocks *every* embedder, including the preview pane of any editor or cloud workspace that renders the app in an iframe — the preview then shows nothing. |
| `Strict-Transport-Security`              | Meaningless over plain HTTP, and would pin the browser to `https://localhost`. |
| `upgrade-insecure-requests`              | Not sent at all: it rewrites `http://` subresources to `https://`, which a local server cannot answer. HSTS plus the host's redirect cover the deployed site. |

Conversely, `script-src` **must** include `'unsafe-eval'` in every environment.
Next.js dev tooling emits `eval()`, and `next-mdx-remote`'s `<MDXRemote>`
rehydrates compiled markdown with `new Function(...)`. Removing it renders a
blank page in dev and makes every `/blog/<slug>` throw *"Application error: a
client-side exception has occurred"*.

`next.config.test.ts` pins all of this, because none of it fails a build, a
typecheck or a lint — it only fails in a browser.
- **Resilient content.** CMS and Mailchimp failures resolve to empty states
  instead of breaking a build or a page.

### Browser support

The site targets **Baseline Widely available** features and uses progressive
enhancement for newer ones:

- `light-dark()` and `color-scheme` degrade to the system preference; without
  JavaScript the site still renders in the user's OS color scheme.
- The mobile menu is a `<dialog>` opened from a `<button>`; browsers without
  `<dialog>` support show the inline desktop navigation at wide viewports.
- `:user-invalid` styling falls back to no inline error text on very old
  browsers, where native validation messages are still announced.

## Revalidation

`POST /api/webhook` revalidates `/blog` and the changed post. Send it from the
CMS with `Authorization: Bearer <GRAPHCMS_WEBHOOK_TOKEN>` (a `?secret=` query
parameter is still accepted, but appears in access logs). Listing pages also
revalidate on a timer (`revalidate` in `getStaticProps`).

## Continuous integration

`.github/workflows/ci.yml` runs on every push to `main` and every pull request:
`npm ci`, then lint, typecheck, test and a production build. The build step
runs with no secrets on purpose — it proves the "degrades gracefully" claim.

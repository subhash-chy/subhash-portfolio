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
| Content        | GraphCMS (GraphQL) + MDX via `next-mdx-remote`                       |
| Newsletter     | Mailchimp API                                                        |
| Admin login    | Magic (passwordless) + encrypted cookie session (`@hapi/iron`)        |
| Email          | Nodemailer (Gmail SMTP)                                              |

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in the values you need
npm run dev                  # http://localhost:3000
```

Production build:

```bash
npm run build
npm start
```

Linting, type checking and unit tests:

```bash
npm run lint
npm run typecheck
npm test
```

GitHub Actions runs all of the above plus a production build on every pull
request; Dependabot keeps dependencies fresh with weekly update PRs.

## Admin dashboard & webhook

The dashboard at `/admin-dashboard` is protected by a Magic (passwordless)
sign-in. After verifying the DID token, `/api/admin-login` seals an encrypted,
http-only session cookie; every private route (`/api/admin-user`,
`/api/subscribers`, `/api/sendmail` broadcasts and the dashboard's server
render) re-verifies that session with the shared `adminSessionFrom` helper.
Set `MAGIC_SECRET_KEY`, `NEXT_PUBLIC_MAGIC_PUB_KEY`, `NEXT_PUBLIC_EMAIL` and a
unique `MAGIC_ENCRYPTION_SECRET` (generate one with `openssl rand -base64 32`).

To rebuild pages when content changes, point a HyGraph webhook at:

```
POST <SITE_URL>/api/webhook?secret=<GRAPHCMS_WEBHOOK_TOKEN>
```

The `x-webhook-secret` header is accepted as well and is preferred, since query
parameters tend to end up in access logs. Secrets are compared in constant
time. `NEXT_PUBLIC_SITE_URL` must match the deployed origin for the sitemap and
canonical URLs.

The lint config is type-aware and enforces the same rules as the compiler:
`no-explicit-any`, the `no-unsafe-*` family, and `no-non-null-assertion` are
errors, so an `any` arriving from a dependency is caught as well as one written
by hand. Data from outside the program (`fetch` bodies, `Response.json()`,
unsealed cookies, `Iron`/Mailchimp payloads) is narrowed by the guards in
`lib/` rather than asserted.

If you deploy somewhere other than Vercel, `npm i sharp` enables image
optimization.

## Environment variables

All variables are documented in `.env.example`. The ones that affect the UI:

- `NEXT_PUBLIC_SITE_URL` — canonical URLs, Open Graph images and the sitemap.
- `NEXT_PUBLIC_GOOGLE_ANALYTICS_TRACKING_ID` — analytics is skipped when empty.
- `NEXT_PUBLIC_MAGIC_PUB_KEY`, `NEXT_PUBLIC_EMAIL` — admin sign-in.
- `MAILCHIMP_*`, `GMAIL_*`, `MAGIC_*` — server-only integrations. Pages and API
  routes degrade gracefully when they are missing.

## Project structure

```
components/   UI building blocks (Button, Header, Navbar, MobileMenu, …)
constants/    Navigation + social link definitions
data/         CMS queries and static project data
hooks/        useAuth, useSendMail, useSubscribers
layouts/      Page shell (metadata, skip link, landmarks)
lib/          Site metadata, date formatting, escaping, cookies, analytics
pages/        Routes, including /api handlers and /sitemap.xml
styles/       Design tokens + Tailwind entry point
types/        Shared domain types (CMS post, project, subscriber, nav link)
```

The three `*.config.js` files (`next`, `postcss`, `eslint`) stay JavaScript on
purpose: Next.js does not load TypeScript configs.

## Web-platform notes

The refactor follows the
[Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance)
skill that ships in `.agents/skills`:

- **One `<h1>` per page, real landmarks, skip link.** `header`/`nav`/`main`/
  `footer` wrap every page, the current page is marked with `aria-current`, and
  a “Skip to main content” link is the first tab stop.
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
- **Image priority.** The hero portrait is the LCP image: it is preloaded,
  `fetchPriority="high"`, sized and served as AVIF/WebP by `next/image`.
- **Motion and contrast.** Every animation respects `prefers-reduced-motion`,
  focus styles use `:focus-visible` with a 3:1+ outline, and form borders meet
  the 3:1 non-text contrast requirement.
- **Security.** User input is escaped before it is interpolated into email HTML,
  API routes validate methods/payloads, private endpoints verify the admin
  session server-side, public POST routes are rate-limited, the webhook secret
  is compared in constant time, and `Strict-Transport-Security`,
  `X-Frame-Options`, `Content-Security-Policy-Report-Only`,
  `X-Content-Type-Options` / `Referrer-Policy` / `Permissions-Policy` headers
  are set in `next.config.js`.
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

`/api/webhook?secret=…` revalidates `/blog` and the changed post. Send a POST
request from the CMS webhook with `GRAPHCMS_WEBHOOK_TOKEN` as the secret. Listing
pages also revalidate on a timer (`revalidate` in `getStaticProps`).

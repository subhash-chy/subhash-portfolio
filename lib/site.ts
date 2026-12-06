export const SITE_URL: string = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.chaudharysubash.com.np"
).replace(/\/$/, "");

export const SITE_NAME = "Subhash Chaudhary";

export const SITE_TITLE = `${SITE_NAME} — Blogger, Front-End Developer`;

export const SITE_DESCRIPTION =
  "Front-end developer, JavaScript enthusiast and blogger sharing insights on React, Next.js, accessibility and the modern web platform.";

export const DEFAULT_OG_IMAGE = "/profile-pic.png";

export const absoluteUrl = (path = "/"): string =>
  `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

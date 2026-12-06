import type { NavLink } from "../types/domain";

export const navLinks: NavLink[] = [
  { href: "/", label: "Home" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/my-projects", label: "Projects" },
];

export const socialLinks: NavLink[] = [
  { href: "https://www.facebook.com/imsuubash", label: "Facebook" },
  { href: "https://github.com/subhash-chy", label: "GitHub" },
  { href: "https://www.instagram.com/_subhash_chy", label: "Instagram" },
];

/**
 * A nav item is current when the path matches exactly (the home page) or when it
 * is an ancestor of the current route (e.g. /blog/[slug] keeps "Blog" highlighted).
 */
export const isCurrentPath = (pathname: string, href: string): boolean =>
  href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);

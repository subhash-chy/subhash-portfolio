import Link from "next/link";
import { navLinks, socialLinks } from "../constants/navigation";

export default function Footer() {
  return (
    <footer className="bg-band">
      <div className="shell flex flex-col justify-between gap-10 py-16 md:flex-row">
        <div>
          <h2 className="mb-5 text-subsection font-bold">Subhash Chaudhary</h2>
          <nav aria-label="Footer">
            <ul role="list" className="flex flex-col gap-1">
              {navLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="inline-flex min-h-9 items-center text-muted transition-colors hover:text-accent"
                  >
                    {label}
                  </Link>
                </li>
              ))}
              <li>
                {/* Plain anchor: /sitemap.xml returns XML, so it must not be
                    handled by the client-side router. */}
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                <a
                  href="/sitemap.xml"
                  className="inline-flex min-h-9 items-center text-muted transition-colors hover:text-accent"
                >
                  Sitemap
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <div>
          <h2 className="mb-5 text-subsection font-bold">Social links</h2>
          <ul role="list" className="flex flex-col gap-1">
            {socialLinks.map(({ href, label }) => (
              <li key={href}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center text-muted transition-colors hover:text-accent"
                >
                  {label}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}

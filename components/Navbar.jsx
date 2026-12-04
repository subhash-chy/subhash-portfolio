import Link from "next/link";
import { useRouter } from "next/router";
import MobileMenu from "./MobileMenu";
import ThemeToggle from "./ThemeToggle";
import { navLinks, isCurrentPath } from "../constants/navigation";

export default function Navbar() {
  const { asPath } = useRouter();
  const pathname = asPath.split("?")[0].split("#")[0];

  return (
    <header className="bg-band">
      <div className="shell flex items-center justify-between gap-4 py-6 md:py-10">
        <div className="flex items-center gap-6">
          <MobileMenu />

          <nav aria-label="Primary" className="hidden md:block">
            <ul role="list" className="flex items-center gap-5 text-sm font-semibold tracking-wide">
              {navLinks.map(({ href, label }) => {
                const current = isCurrentPath(pathname, href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={current ? "page" : undefined}
                      className={`inline-flex min-h-11 items-center border-b-2 border-transparent transition-colors hover:text-accent ${
                        current ? "border-accent text-accent" : "text-ink"
                      }`}
                    >
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <ThemeToggle />
      </div>
    </header>
  );
}

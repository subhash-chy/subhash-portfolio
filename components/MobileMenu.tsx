import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { navLinks, isCurrentPath } from "../constants/navigation";

interface MenuListProps {
  pathname: string;
  onNavigate: () => void;
}

interface MenuLinkProps {
  href: string;
  label: string;
  current: boolean;
  onNavigate: () => void;
}

interface MenuDialogProps extends MenuListProps {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  closeButtonRef: React.RefObject<HTMLButtonElement | null>;
  onClose: () => void;
}

const MenuIcon = () => (
  <svg
    aria-hidden="true"
    className="size-7"
    width="20"
    height="20"
    viewBox="0 0 20 20"
    fill="none"
  >
    <path
      d="M2.5 7.5H17.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M2.5 12.5H17.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const CrossIcon = () => (
  <svg
    aria-hidden="true"
    className="size-7"
    viewBox="0 0 24 24"
    width="24"
    height="24"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    fill="none"
  >
    <path d="M18 6L6 18" />
    <path d="M6 6l12 12" />
  </svg>
);

const MenuLink = ({ href, label, current, onNavigate }: MenuLinkProps) => (
  <li className="border-b border-line">
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      onClick={onNavigate}
      className={`flex min-h-12 items-center py-3 font-semibold ${
        current ? "text-accent" : "text-ink"
      }`}
    >
      {label}
    </Link>
  </li>
);

const MenuList = ({ pathname, onNavigate }: MenuListProps) => (
  <nav aria-label="Mobile">
    <ul role="list" className="flex flex-col">
      {navLinks.map(({ href, label }) => (
        <MenuLink
          key={href}
          href={href}
          label={label}
          current={isCurrentPath(pathname, href)}
          onNavigate={onNavigate}
        />
      ))}
    </ul>
  </nav>
);

/** The full-screen menu surface; open state is owned by the native dialog. */
const MenuDialog = ({
  dialogRef,
  closeButtonRef,
  pathname,
  onClose,
  onNavigate,
}: MenuDialogProps) => (
  <dialog
    ref={dialogRef}
    id="mobile-menu"
    className="mobile-menu"
    aria-labelledby="mobile-menu-title"
    onClose={onClose}
  >
    <div className="shell flex min-h-dvh flex-col gap-8 py-6">
      <div className="flex items-center justify-between">
        <h2 id="mobile-menu-title" className="text-subsection">
          Menu
        </h2>
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onNavigate}
          aria-label="Close navigation menu"
          className="grid size-11 place-items-center rounded-md text-ink hover:bg-field"
        >
          <CrossIcon />
        </button>
      </div>

      <MenuList pathname={pathname} onNavigate={onNavigate} />
    </div>
  </dialog>
);

/**
 * Mobile navigation built on the native <dialog> element: the browser handles
 * focus trapping, inertness of the page behind the menu, Escape and focus
 * restoration, so no hand-rolled focus management is needed.
 */
export default function MobileMenu() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const { asPath } = useRouter();
  const pathname = (asPath.split("?")[0] ?? "").split("#")[0] ?? "";

  const openMenu = () => {
    if (dialogRef.current?.open) return;

    dialogRef.current?.showModal();
    setIsOpen(true);
    // Move focus into the dialog (the browser restores it on close).
    requestAnimationFrame(() => closeButtonRef.current?.focus());
  };

  const closeMenu = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={openMenu}
        aria-label="Open navigation menu"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls="mobile-menu"
        className="grid size-11 place-items-center rounded-md text-ink md:hidden"
      >
        <MenuIcon />
      </button>

      <MenuDialog
        dialogRef={dialogRef}
        closeButtonRef={closeButtonRef}
        pathname={pathname}
        onClose={() => setIsOpen(false)}
        onNavigate={closeMenu}
      />
    </>
  );
}

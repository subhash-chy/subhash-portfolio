import { useEffect, useState, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { IoMdMoon } from "react-icons/io";
import { RiSunFill } from "react-icons/ri";

const QUERY = "(prefers-color-scheme: dark)";

const subscribeToSystemTheme = (onChange: () => void): (() => void) => {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};

const getSystemTheme = (): boolean => window.matchMedia(QUERY).matches;
const getServerSystemTheme = (): boolean => false;

/**
 * Two-state color-scheme toggle:
 * - no stored value  -> "system" (follows the OS, which is the default)
 * - stored value     -> an explicit "light" or "dark" override
 *
 * Toggling back to whatever the OS currently is clears the override instead of
 * pinning it, so the site keeps following the system afterwards.
 */
export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const systemPrefersDark = useSyncExternalStore(
    subscribeToSystemTheme,
    getSystemTheme,
    getServerSystemTheme
  );

  useEffect(() => setMounted(true), []);

  const isDark = mounted && resolvedTheme === "dark";

  const toggleTheme = (): void => {
    const target = isDark ? "light" : "dark";
    const systemTheme = systemPrefersDark ? "dark" : "light";
    setTheme(target === systemTheme ? "system" : target);
  };

  const label = !mounted
    ? "Toggle color theme"
    : isDark
      ? "Switch to light theme"
      : "Switch to dark theme";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      className="grid size-11 place-items-center rounded-full text-ink transition-colors hover:bg-surface cursor-pointer"
    >
      {/* Both icons stay in the DOM; CSS shows the one matching the active scheme. */}
      <IoMdMoon aria-hidden="true" className="size-6 dark:hidden" />
      <RiSunFill aria-hidden="true" className="hidden size-6 dark:block" />
    </button>
  );
}

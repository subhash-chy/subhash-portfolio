import { useEffect, useRef } from "react";
import { observeFormValidation, supportsUserInvalid } from "../lib/form-validation";

/**
 * Keeps programmatic form state in sync with the visual `:user-invalid` state.
 *
 * - Visual feedback comes from CSS (`.field:has(:user-invalid) .field-error`).
 * - This observer mirrors it to `aria-invalid` + `aria-describedby`, and
 *   announces the message through a single polite live region.
 * - Errors are only announced after the user leaves the field (or submits), never
 *   while they are still typing.
 *
 * Fields opt in by pointing `data-error` at the id of their error message.
 * The DOM behaviour lives in `lib/form-validation.js`.
 */
export default function FormValidationObserver() {
  const liveRegionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!supportsUserInvalid()) return undefined;
    return observeFormValidation(liveRegionRef.current);
  }, []);

  return (
    <div ref={liveRegionRef} aria-live="polite" aria-atomic="true" className="sr-only" />
  );
}

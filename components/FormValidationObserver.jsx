import { useEffect, useRef } from "react";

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
 */
const supportsUserInvalid = () =>
  typeof CSS !== "undefined" && CSS.supports?.("selector(:user-invalid)");

const spokenText = (node) => {
  const copy = node.cloneNode(true);
  copy.querySelectorAll('[aria-hidden="true"]').forEach((element) => element.remove());
  return copy.textContent.replace(/\s+/g, " ").trim();
};

export default function FormValidationObserver() {
  const liveRegionRef = useRef(null);

  useEffect(() => {
    if (!supportsUserInvalid()) return undefined;

    const liveRegion = liveRegionRef.current;
    const flagged = new WeakSet();
    const announced = new WeakSet();
    let announceTimer;
    let announcedField;

    const linkError = (field, shown) => {
      const errorId = field.dataset.error;
      if (!errorId) return;

      const ids = (field.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter((id) => id && id !== errorId);

      if (shown) ids.push(errorId);

      if (ids.length) field.setAttribute("aria-describedby", ids.join(" "));
      else field.removeAttribute("aria-describedby");
    };

    const announceError = (field) => {
      const error = document.getElementById(field.dataset.error);
      if (!error || !liveRegion) return;

      const label = field.labels?.[0] ? `${spokenText(field.labels[0])}: ` : "";

      clearTimeout(announceTimer);
      liveRegion.textContent = "";
      announcedField = field;

      // Let the screen reader finish announcing the field that just received focus.
      announceTimer = setTimeout(() => {
        liveRegion.textContent = label + spokenText(error);
      }, 500);
    };

    const syncField = (field, announce = false) => {
      if (!field.matches?.("input, select, textarea")) return;

      const invalid = field.matches(":user-invalid");

      if (invalid) {
        if (announce && !announced.has(field)) {
          announceError(field);
          announced.add(field);
        }
        field.setAttribute("aria-invalid", "true");
        linkError(field, true);
        flagged.add(field);
        return;
      }

      if (flagged.has(field) || field.getAttribute("aria-invalid") !== "true") {
        field.setAttribute("aria-invalid", "false");
        linkError(field, false);
        flagged.delete(field);
        announced.delete(field);

        if (announcedField === field) {
          clearTimeout(announceTimer);
          if (liveRegion) liveRegion.textContent = "";
        }
      }
    };

    const syncAll = () =>
      document
        .querySelectorAll("input, select, textarea")
        .forEach((field) => syncField(field));

    const handleBlur = (event) => syncField(event.target, true);
    const handleInput = (event) => {
      if (event.target.hasAttribute?.("aria-invalid")) syncField(event.target);
    };
    const handleChange = (event) => syncField(event.target, true);
    const handleInvalid = (event) => {
      announced.add(event.target);
      syncField(event.target);
    };
    const handleReset = (event) => {
      setTimeout(() => {
        [...(event.target.elements || [])].forEach((field) => syncField(field));
      });
    };

    const handleMutation = (mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType !== Node.ELEMENT_NODE) return;
          if (node.matches?.("input, select, textarea")) syncField(node);
          node
            .querySelectorAll?.("input, select, textarea")
            .forEach((field) => syncField(field));
        });
      });
    };

    syncAll();

    document.addEventListener("blur", handleBlur, true);
    document.addEventListener("input", handleInput, true);
    document.addEventListener("change", handleChange, true);
    document.addEventListener("invalid", handleInvalid, true);
    document.addEventListener("reset", handleReset, true);

    // Fields rendered later (admin dashboard, etc.) start in a clean state too.
    const observer = new MutationObserver(handleMutation);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      clearTimeout(announceTimer);
      observer.disconnect();
      document.removeEventListener("blur", handleBlur, true);
      document.removeEventListener("input", handleInput, true);
      document.removeEventListener("change", handleChange, true);
      document.removeEventListener("invalid", handleInvalid, true);
      document.removeEventListener("reset", handleReset, true);
    };
  }, []);

  return (
    <div
      ref={liveRegionRef}
      aria-live="polite"
      aria-atomic="true"
      className="sr-only"
    />
  );
}

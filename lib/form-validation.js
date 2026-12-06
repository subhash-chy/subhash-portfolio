/**
 * Programmatic mirror of the visual `:user-invalid` state.
 *
 * Extracted from the React component so the DOM behaviour is testable on its
 * own: given a field, decide `aria-invalid` + `aria-describedby`, and announce
 * the message through one polite live region.
 */

const FIELDS = "input, select, textarea";
const ANNOUNCE_DELAY_MS = 500;

export const supportsUserInvalid = () =>
  typeof CSS !== "undefined" && Boolean(CSS.supports?.("selector(:user-invalid)"));

/** Visible text of a node, ignoring anything already hidden from assistive tech. */
const spokenText = (node) => {
  const copy = node.cloneNode(true);
  copy.querySelectorAll('[aria-hidden="true"]').forEach((element) => element.remove());
  return copy.textContent.replace(/\s+/g, " ").trim();
};

/** Adds/removes the error id from `aria-describedby`, keeping other ids intact. */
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

const isField = (node) => Boolean(node?.matches?.(FIELDS));

/** "Label: message", so the live region is understandable out of context. */
const announcementFor = (field, error) =>
  (field.labels?.[0] ? `${spokenText(field.labels[0])}: ` : "") + spokenText(error);

/**
 * Owns the single polite live region: delays a message so the screen reader can
 * finish announcing newly-focused fields, and knows which field it describes.
 */
const createAnnouncement = (liveRegion) => {
  let timer;
  let describedField;

  const clear = () => {
    clearTimeout(timer);
    if (liveRegion) liveRegion.textContent = "";
  };

  const announce = (field) => {
    const error = document.getElementById(field.dataset.error);
    if (!error || !liveRegion) return;

    const message = announcementFor(field, error);
    clear();
    describedField = field;
    timer = setTimeout(() => {
      liveRegion.textContent = message;
    }, ANNOUNCE_DELAY_MS);
  };

  const clearIfAbout = (field) => {
    if (describedField === field) clear();
  };

  return { announce, clear, clearIfAbout };
};

/**
 * The stateful syncer. Holds the two WeakSets plus the pending announcement, and
 * exposes `syncField(field, announce)` for the event wiring below.
 */
const createFieldSync = (liveRegion) => {
  const flagged = new WeakSet();
  const announced = new WeakSet();
  const announcement = createAnnouncement(liveRegion);

  /** True when the field is already tracked or explicitly marked invalid. */
  const known = (field) =>
    flagged.has(field) || field.getAttribute("aria-invalid") === "true";

  /** Writes the invalid state (and optionally announces it) onto the field. */
  const writeInvalid = (field, announce) => {
    if (announce && !announced.has(field)) {
      announcement.announce(field);
      announced.add(field);
    }
    field.setAttribute("aria-invalid", "true");
    linkError(field, true);
    flagged.add(field);
  };

  /** Clears the invalid state, and any announcement still tied to the field. */
  const writeValid = (field) => {
    field.setAttribute("aria-invalid", "false");
    linkError(field, false);
    flagged.delete(field);
    announced.delete(field);
    // Drop an announcement that is about to describe a now-valid field.
    announcement.clearIfAbout(field);
  };

  /** Mirrors `:user-invalid` onto the field, leaving untouched fields alone. */
  const syncField = (field, announce = false) => {
    if (!isField(field)) return;

    if (field.matches(":user-invalid")) writeInvalid(field, announce);
    else if (known(field)) writeValid(field);
  };

  return { syncField, clearAnnouncement: announcement.clear, announced };
};

/** Syncs every form control currently in the document. */
const syncAllFields = (syncField) =>
  document.querySelectorAll(FIELDS).forEach((field) => syncField(field));

const isElement = (node) => node?.nodeType === Node.ELEMENT_NODE;

/** Mutations that added form controls: sync the node itself and any inside it. */
const handleMutation = (syncField) => (mutations) =>
  mutations.forEach((mutation) =>
    mutation.addedNodes.forEach((node) => {
      if (!isElement(node)) return;
      if (node.matches?.(FIELDS)) syncField(node);
      node.querySelectorAll?.(FIELDS).forEach((field) => syncField(field));
    })
  );

const EVENT_HANDLERS = [
  ["blur", (syncField) => (event) => syncField(event.target, true)],
  [
    "input",
    (syncField) => (event) => {
      if (event.target.hasAttribute?.("aria-invalid")) syncField(event.target);
    },
  ],
  ["change", (syncField) => (event) => syncField(event.target, true)],
  [
    "invalid",
    (syncField, api) => (event) => {
      api.announced.add(event.target);
      syncField(event.target);
    },
  ],
  [
    "reset",
    (syncField) => (event) => {
      setTimeout(() => [...(event.target.elements || [])].forEach((f) => syncField(f)));
    },
  ],
];

/**
 * Starts observing the document and returns a teardown function, so the calling
 * effect stays a single line.
 */
export const observeFormValidation = (liveRegion) => {
  const api = createFieldSync(liveRegion);
  const { syncField, clearAnnouncement } = api;
  const listeners = EVENT_HANDLERS.map(([type, makeHandler]) => [
    type,
    makeHandler(syncField, api),
  ]);

  syncAllFields(syncField);
  listeners.forEach(([type, handler]) =>
    document.addEventListener(type, handler, true)
  );

  // Fields rendered later (admin dashboard, etc.) start in a clean state too.
  const observer = new MutationObserver(handleMutation(syncField));
  observer.observe(document.body, { childList: true, subtree: true });

  return () => {
    clearAnnouncement();
    observer.disconnect();
    listeners.forEach(([type, handler]) =>
      document.removeEventListener(type, handler, true)
    );
  };
};

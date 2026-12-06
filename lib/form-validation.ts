/**
 * Programmatic mirror of the visual `:user-invalid` state.
 *
 * Extracted from the React component so the DOM behaviour is testable on its
 * own: given a field, decide `aria-invalid` + `aria-describedby`, and announce
 * the message through one polite live region.
 */

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const FIELDS = "input, select, textarea";
const ANNOUNCE_DELAY_MS = 500;

/** The live region that carries announcements, if it is in the document. */
type LiveRegion = HTMLElement | null;

export const supportsUserInvalid = (): boolean =>
  typeof CSS !== "undefined" && CSS.supports("selector(:user-invalid)");

/** Visible text of a node, ignoring anything already hidden from assistive tech. */
const spokenText = (node: Node): string => {
  const copy = node.cloneNode(true);
  if (!(copy instanceof Element)) return node.textContent ?? "";

  copy.querySelectorAll('[aria-hidden="true"]').forEach((element) => element.remove());

  const textContent = copy.textContent;
  return textContent === null ? "" : textContent.replace(/\s+/g, " ").trim();
};

/** Adds/removes the error id from `aria-describedby`, keeping other ids intact. */
const linkError = (field: Field, shown: boolean): void => {
  const errorId = field.dataset.error;
  if (!errorId) return;

  const ids = (field.getAttribute("aria-describedby") || "")
    .split(/\s+/)
    .filter((id) => id && id !== errorId);

  if (shown) ids.push(errorId);

  if (ids.length) field.setAttribute("aria-describedby", ids.join(" "));
  else field.removeAttribute("aria-describedby");
};

const isField = (node: Element | null): node is Field =>
  Boolean(node?.matches(FIELDS));

/**
 * Owns the single polite live region: delays a message so the screen reader can
 * finish announcing newly-focused fields, and knows which field it describes.
 */
const createAnnouncement = (liveRegion: LiveRegion) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let describedField: Field | null = null;

  const clear = (): void => {
    clearTimeout(timer);
    if (liveRegion) liveRegion.textContent = "";
  };

  /** "Label: message", so the live region is understandable out of context. */
  const announcementFor = (field: Field, error: Element): string => {
    const label = field.labels?.[0];
    return (label ? `${spokenText(label)}: ` : "") + spokenText(error);
  };

  const announce = (field: Field): void => {
    const error = document.getElementById(field.dataset.error ?? "");
    if (!error || !liveRegion) return;

    const message = announcementFor(field, error);
    clear();
    describedField = field;
    timer = setTimeout(() => {
      if (liveRegion) liveRegion.textContent = message;
    }, ANNOUNCE_DELAY_MS);
  };

  const clearIfAbout = (field: Field): void => {
    if (describedField === field) clear();
  };

  return { announce, clear, clearIfAbout };
};

/**
 * The stateful syncer: holds the tracked/announced sets and writes the ARIA
 * state onto each field.
 */
const createFieldSync = (liveRegion: LiveRegion) => {
  const flagged = new WeakSet<Field>();
  const announced = new WeakSet<Field>();
  const announcement = createAnnouncement(liveRegion);

  /** True when the field is already tracked or explicitly marked invalid. */
  const known = (field: Field): boolean =>
    flagged.has(field) || field.getAttribute("aria-invalid") === "true";

  /** Writes the invalid state (and optionally announces it) onto the field. */
  const writeInvalid = (field: Field, announce: boolean): void => {
    if (announce && !announced.has(field)) {
      announcement.announce(field);
      announced.add(field);
    }
    field.setAttribute("aria-invalid", "true");
    linkError(field, true);
    flagged.add(field);
  };

  /** Clears the invalid state, and any announcement still tied to the field. */
  const writeValid = (field: Field): void => {
    field.setAttribute("aria-invalid", "false");
    linkError(field, false);
    flagged.delete(field);
    announced.delete(field);
    // Drop an announcement that is about to describe a now-valid field.
    announcement.clearIfAbout(field);
  };

  const syncField = (element: Element, announce = false): void => {
    if (!isField(element)) return;

    if (element.matches(":user-invalid")) writeInvalid(element, announce);
    else if (known(element)) writeValid(element);
  };

  return { syncField, announced, clearAnnouncement: announcement.clear };
};

/** Syncs every form control currently in the document. */
const syncAllFields = (
  syncField: (field: Element, announce?: boolean) => void
): void =>
  document.querySelectorAll(FIELDS).forEach((field) => syncField(field));

const isElement = (node: Node): node is Element =>
  node.nodeType === Node.ELEMENT_NODE;

/** Mutations that added form controls: sync the node itself and any inside it. */
const handleMutation =
  (syncField: (field: Element, announce?: boolean) => void) =>
  (mutations: MutationRecord[]): void =>
    mutations.forEach((mutation) =>
      mutation.addedNodes.forEach((node) => {
        if (!isElement(node)) return;
        if (node.matches(FIELDS)) syncField(node);
        node.querySelectorAll(FIELDS).forEach((field) => syncField(field));
      })
    );

type SyncField = (field: Element, announce?: boolean) => void;

interface FieldSyncApi {
  syncField: SyncField;
  announced: WeakSet<Field>;
}

type HandlerFactory = (syncField: SyncField, api: FieldSyncApi) => EventListener;

const EVENT_HANDLERS: Array<[string, HandlerFactory]> = [
  [
    "blur",
    (syncField) => (event) => {
      const target = event.target;
      if (target instanceof Element) syncField(target, true);
    },
  ],
  [
    "input",
    (syncField) => (event) => {
      const target = event.target;
      if (target instanceof Element && target.hasAttribute("aria-invalid")) {
        syncField(target);
      }
    },
  ],
  [
    "change",
    (syncField) => (event) => {
      const target = event.target;
      if (target instanceof Element) syncField(target, true);
    },
  ],
  [
    "invalid",
    (syncField, api) => (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      if (isField(target)) api.announced.add(target);
      syncField(target);
    },
  ],
  [
    "reset",
    (syncField) => (event) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;

      setTimeout(() =>
        Array.from(form.elements).forEach((field) => syncField(field))
      );
    },
  ],
];

/**
 * Starts observing the document and returns a teardown function, so the calling
 * effect stays a single line.
 */
export const observeFormValidation = (liveRegion: LiveRegion): (() => void) => {
  const api = createFieldSync(liveRegion);
  const { syncField, clearAnnouncement } = api;

  const listeners = EVENT_HANDLERS.map(
    ([type, makeHandler]): [string, EventListener] => [
      type,
      makeHandler(syncField, api),
    ]
  );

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

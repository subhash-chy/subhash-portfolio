const TITLE_PATTERN = /title="([^"]+)"/;

/** Fence flags that are not filenames, e.g. ```js showLineNumbers. */
const NON_TITLE_FLAGS = /^(showLineNumbers|showLineNumbers=true|highlight=|copyable)$/i;

/** Reads the title out of fence meta, plain or already `title="…"` wrapped. */
export const parseCodeTitle = (meta = ""): string => {
  const value = meta.trim();
  if (!value) return "";
  return TITLE_PATTERN.exec(value)?.[1] ?? value;
};

/** True when a bare meta value is a flag rather than a filename. */
export const isFenceFlag = (meta = ""): boolean => NON_TITLE_FLAGS.test(meta.trim());

/** True when the meta already carries an explicit `title="…"`. */
export const hasExplicitTitle = (meta = ""): boolean => TITLE_PATTERN.test(meta);

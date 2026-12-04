import { visit } from "unist-util-visit";

const TITLE_PATTERN = /title="([^"]+)"/;

/** Fence flags that are not filenames, e.g. ```js showLineNumbers. */
const NON_TITLE_FLAGS = /^(showLineNumbers|showLineNumbers=true|highlight=|copyable)$/i;

/**
 * Normalises the two fence-title syntaxes seen in the wild so the rehype
 * stage can render a single title bar:
 *
 *   ```js title="app.js"   -> lang: js,   meta: title="app.js"
 *   ```html:index.html     -> lang: html, meta: title="index.html"
 *
 * The second form is what GitHub uses and what the existing blog posts use;
 * markdown parsers keep the whole info string in `lang`, which also stops the
 * highlighter from finding the grammar.
 */
export default function remarkCodeTitle() {
  return (tree) => {
    visit(tree, "code", (node) => {
      const lang = node.lang ?? "";
      const separator = lang.indexOf(":");

      if (separator > 0) {
        node.lang = lang.slice(0, separator);
        node.meta = lang.slice(separator + 1).trim() || node.meta;
      }

      const meta = (node.meta ?? "").trim();
      if (!meta || TITLE_PATTERN.test(meta) || NON_TITLE_FLAGS.test(meta)) return;

      // A bare meta value (e.g. `index.html`) is a filename, not a flag.
      node.meta = `title="${meta}"`;
    });
  };
}

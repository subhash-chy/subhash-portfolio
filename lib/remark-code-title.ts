import { visit } from "unist-util-visit";
import type { Code, Root } from "mdast";
import { hasExplicitTitle, isFenceFlag } from "./code-title";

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

/** Moves an `html:index.html` style info string into `lang` + `meta`. */
const splitLanguageAndMeta = (node: Code): void => {
  const lang = node.lang ?? "";
  const separator = lang.indexOf(":");
  if (separator <= 0) return;

  node.lang = lang.slice(0, separator);
  node.meta = lang.slice(separator + 1).trim() || node.meta;
};

export default function remarkCodeTitle() {
  return (tree: Root): undefined => {
    visit(tree, "code", (node) => {
      splitLanguageAndMeta(node);

      const meta = (node.meta ?? "").trim();
      if (!meta || hasExplicitTitle(meta) || isFenceFlag(meta)) return;

      // A bare meta value (e.g. `index.html`) is a filename, not a flag.
      node.meta = `title="${meta}"`;
    });

    return undefined;
  };
}

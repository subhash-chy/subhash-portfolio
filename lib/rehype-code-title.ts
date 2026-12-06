import { visit } from "unist-util-visit";
import type { Element, Root, Text } from "hast";
import { parseCodeTitle } from "./code-title";

/**
 * Adds a filename bar above code blocks that declare a title in their fence
 * meta, e.g. ```js title="app.js".
 *
 * (The `rehype-code-titles` package this replaces did not receive the fence
 * meta through the MDX pipeline, so titles never rendered.)
 */

/** The <code> child of a <pre>, whose data carries the fence meta. */
const codeOf = (node: Element): Element | undefined =>
  node.children.find(
    (child): child is Element => child.type === "element" && child.tagName === "code"
  );

const titleElement = (title: string): Element => {
  const label: Text = { type: "text", value: title };

  return {
    type: "element",
    tagName: "div",
    properties: { className: ["rehype-code-title"] },
    children: [label],
  };
};

export default function rehypeCodeTitle() {
  return (tree: Root): undefined => {
    visit(tree, "element", (node, index, parent) => {
      if (node.tagName !== "pre" || !parent || typeof index !== "number") return;

      // remark-code-title rewrites fences to title="…"; a bare value is still
      // accepted so hand-written MDX keeps working.
      const meta = codeOf(node)?.data?.meta;
      const title = parseCodeTitle(typeof meta === "string" ? meta : "");
      if (!title) return;

      parent.children.splice(index, 0, titleElement(title));

      // Skip the <pre> we just moved past.
      return index + 2;
    });

    return undefined;
  };
}

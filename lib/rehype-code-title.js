import { visit } from "unist-util-visit";
import { parseCodeTitle } from "./code-title";

/**
 * Adds a filename bar above code blocks that declare a title in their fence
 * meta, e.g. ```js title="app.js".
 *
 * (The `rehype-code-titles` package this replaces did not receive the fence
 * meta through the MDX pipeline, so titles never rendered.)
 */

/** The <code> child of a <pre>, whose data carries the fence meta. */
const codeOf = (node) => node.children?.find((child) => child.tagName === "code");

const titleElement = (title) => ({
  type: "element",
  tagName: "div",
  properties: { className: ["rehype-code-title"] },
  children: [{ type: "text", value: title }],
});

export default function rehypeCodeTitle() {
  return (tree) => {
    visit(tree, "element", (node, index, parent) => {
      if (node.tagName !== "pre" || !parent || typeof index !== "number") return;

      // remark-code-title rewrites fences to title="…"; a bare value is still
      // accepted so hand-written MDX keeps working.
      const title = parseCodeTitle(codeOf(node)?.data?.meta ?? "");
      if (!title) return;

      parent.children.splice(index, 0, titleElement(title));

      // Skip the <pre> we just moved past.
      return index + 2;
    });
  };
}

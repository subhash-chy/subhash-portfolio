import { visit } from "unist-util-visit";

const TITLE_PATTERN = /title="([^"]+)"/;

/**
 * Adds a filename bar above code blocks that declare a title in their fence
 * meta, e.g. ```js title="app.js".
 *
 * (The `rehype-code-titles` package this replaces did not receive the fence
 * meta through the MDX pipeline, so titles never rendered.)
 */
export default function rehypeCodeTitle() {
  return (tree) => {
    visit(tree, "element", (node, index, parent) => {
      if (node.tagName !== "pre" || !parent || typeof index !== "number") return;

      const code = node.children?.find((child) => child.tagName === "code");
      const meta = (code?.data?.meta ?? "").trim();
      // remark-code-title rewrites fences to title="…"; a bare value is still
      // accepted so hand-written MDX keeps working.
      const title = TITLE_PATTERN.exec(meta)?.[1] ?? meta;

      if (!title) return;

      parent.children.splice(index, 0, {
        type: "element",
        tagName: "div",
        properties: { className: ["rehype-code-title"] },
        children: [{ type: "text", value: title }],
      });

      // Skip the <pre> we just moved past.
      return index + 2;
    });
  };
}

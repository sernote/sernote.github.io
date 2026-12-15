import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { frontmatter } from "fumadocs-core/content/md/frontmatter";
import { remarkStructureDefaultOptions, structure } from "fumadocs-core/mdx-plugins/remark-structure";
import type { Plugin } from "fumadocs-mdx";
import remarkMdx from "remark-mdx";

import { orderChapters } from "./handbook";
import { getChapterIndex, type HandbookSearchData } from "./handbook-search";
import { v3FrontmatterSchema } from "./schema";

// Run in the MDX build, without evaluating the components embedded in the book.
export function buildHandbookIndex(): HandbookSearchData {
  const root = "content/v3/ai-platform";
  const entries = readdirSync(root, { recursive: true, encoding: "utf8" }).sort().flatMap(path => {
    if (!path.endsWith(".mdx")) return [];
    const { data, content } = frontmatter(readFileSync(join(root, path), "utf8"));
    const record = v3FrontmatterSchema.parse(data);
    if (record.locale !== "ru" || record.publicationStatus !== "published" ||
      (record.type !== "platform-area" && record.type !== "platform-component")) return [];
    const structuredData = structure(content, [remarkMdx], {
      types: [...remarkStructureDefaultOptions.types, "code"]
    });
    return [{ ...record, structuredData }];
  });
  const book = orderChapters(entries);
  return { book, index: getChapterIndex(book, entries) };
}

export const handbookIndex: Plugin = {
  name: "handbook-index",
  configureServer({ watcher }) {
    watcher?.on("all", (event, path) => {
      if (["add", "change", "unlink"].includes(event) && path.includes("v3/ai-platform/") && path.endsWith(".mdx")) {
        void this.core.emit({ write: true, filterPlugin: plugin => plugin.name === "handbook-index" });
      }
    });
  },
  emit() {
    return [{ path: "../public/handbook-index.json", content: JSON.stringify(buildHandbookIndex()) }];
  }
};

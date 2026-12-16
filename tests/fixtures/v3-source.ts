import { createElement } from "react";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { frontmatter } from "fumadocs-core/content/md/frontmatter";
import { createV3Source } from "../../lib/content-v3/source-core";

type ActualV3Document = {
  sourcePath: string;
  content: string;
  data: Record<string, unknown>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readActualV3Documents(): ActualV3Document[] {
  const contentRoot = join(process.cwd(), "content/v3");

  function listMdxFiles(directory: string, prefix = ""): string[] {
    return readdirSync(directory, { withFileTypes: true })
      .flatMap((entry) => {
        const sourcePath = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
        if (entry.isDirectory()) {
          return listMdxFiles(join(directory, entry.name), sourcePath);
        }
        return entry.isFile() && entry.name.endsWith(".mdx") ? [sourcePath] : [];
      })
      .sort();
  }

  return listMdxFiles(contentRoot)
    .sort()
    .map((sourcePath) => {
      const parsed = frontmatter(readFileSync(join(contentRoot, sourcePath), "utf8"));
      if (!isRecord(parsed.data)) {
        throw new Error(`Expected object frontmatter in content/v3/${sourcePath}`);
      }
      return { sourcePath, content: parsed.content.trim(), data: parsed.data };
    });
}

export const actualV3Documents = readActualV3Documents();
export const actualV3Source = createV3Source(
  actualV3Documents.map(({ sourcePath, data }) => ({
    ...data,
    body: () => createElement("p"),
    info: { path: sourcePath }
  }))
);

import type { ReactNode } from "react";
import type { ContentToc as Toc } from "@/lib/content-v3/source-core";
import { ContentToc } from "./content-toc";

export function ReaderBody({ toc, tocTitle, children }: { toc?: Toc; tocTitle?: string; children: ReactNode }) {
  return (
    <div className="reader-layout">
      <div className="reader-progress" aria-hidden />
      <ContentToc toc={toc} label={tocTitle} />
      <div className="reader-body">{children}</div>
    </div>
  );
}

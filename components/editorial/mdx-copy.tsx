"use client";

import { CodeBlock, Pre } from "fumadocs-ui/components/codeblock";
import { Check, Clipboard, LinkIcon } from "lucide-react";
import { useEffect, useRef, useState, type ComponentProps, type MouseEvent } from "react";
import { cn } from "@/lib/utils";

function CopyButton({ anchor, className }: { anchor?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy(event: MouseEvent<HTMLButtonElement>) {
    let text: string;
    if (anchor) {
      const url = new URL(window.location.href);
      url.hash = anchor;
      text = url.href;
    } else {
      const clone = event.currentTarget.closest("figure")?.querySelector("pre")?.cloneNode(true);
      if (!(clone instanceof HTMLElement)) return;
      clone.querySelectorAll(".nd-copy-ignore").forEach(node => node.replaceWith("\n"));
      text = clone.textContent ?? "";
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  const Icon = copied ? Check : anchor ? LinkIcon : Clipboard;
  return <button type="button" onClick={copy} data-checked={copied || undefined}
    aria-label={copied ? "Скопировано" : anchor ? "Скопировать ссылку на раздел" : "Скопировать код"}
    className={cn("inline-flex size-7 items-center justify-center rounded-md hover:bg-fd-accent hover:text-fd-accent-foreground", className)}>
    <Icon aria-hidden="true" className="size-4" />
  </button>;
}

export function MdxCodeBlock({ children, allowCopy = true, ...props }: ComponentProps<typeof CodeBlock>) {
  return <CodeBlock {...props} allowCopy={false} Actions={({ className }) => allowCopy && <div className={className}><CopyButton /></div>}>
    <Pre>{children}</Pre>
  </CodeBlock>;
}

export function MdxHeading({ as: Tag, children, id, className, ...props }: ComponentProps<"h2"> & { as: "h1" | "h2" | "h3" | "h4" | "h5" | "h6" }) {
  if (!id) return <Tag {...props} className={className}>{children}</Tag>;
  return <Tag {...props} id={id} className={cn("group/heading flex scroll-m-28 flex-row items-center gap-1", className)}>
    <a data-card="" href={`#${id}`}>{children}</a>
    <CopyButton anchor={id} className="not-prose shrink-0 text-fd-muted-foreground opacity-0 transition-opacity group-hover/heading:opacity-100 focus-visible:opacity-100" />
  </Tag>;
}

"use client";
import { useEffect, useState } from "react";
import type { ContentToc } from "@/lib/content-v3/source-core";

export function StickyToc({ headings }: { headings: ContentToc }) {
  const [active, setActive] = useState<string | undefined>(headings[0]?.url);
  useEffect(() => {
    const sections = headings.map(h => document.getElementById(decodeURIComponent(h.url.slice(1))));
    const update = () => {
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) {
        setActive(headings.at(-1)?.url);
        return;
      }
      const index = sections.findLastIndex(el => el && el.getBoundingClientRect().top <= window.innerHeight * 0.35);
      setActive(headings[Math.max(index, 0)]?.url);
    };
    const observer = new IntersectionObserver(update, { rootMargin: "0px 0px -65% 0px" });
    sections.forEach(el => { if (el) observer.observe(el); });
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [headings]);
  return <nav aria-label="Содержание статьи" className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] self-start overflow-auto border-l border-border pl-5 xl:block">
    <p className="section-kicker">Содержание</p>
    {headings.map((heading, index) => (
      <a key={heading.url} href={heading.url} aria-current={active === heading.url ? "location" : undefined} className="group flex items-baseline gap-2.5 py-2 text-sm text-muted-foreground hover:text-primary aria-[current=location]:text-primary">
        <span aria-hidden="true" className="w-5 shrink-0 whitespace-nowrap font-mono text-[0.6875rem] tabular-nums text-muted-foreground group-hover:text-primary">{String(index + 1).padStart(2, "0")}</span>
        <span className="min-w-0">{heading.title}</span>
      </a>
    ))}
  </nav>;
}

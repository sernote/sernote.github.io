"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, List } from "lucide-react";
import type { ContentToc as Toc } from "@/lib/content-v3/source-core";

/** Use the MDX compiler's anchors, including suffixes for repeated headings. */
export function ContentToc({ toc = [], label }: { toc?: Toc; label?: string }) {
  const headings = toc.filter(({ depth }) => depth === 2);
  const [active, setActive] = useState("");
  const [expanded, setExpanded] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const id = useId();
  const title = label ?? "Содержание";
  const current = headings.find(({ url }) => active === url)?.title;

  useEffect(() => {
    const elements = toc.filter(({ depth }) => depth === 2).map(({ url }) => ({
      url, target: document.getElementById(decodeURIComponent(url.slice(1)))
    }));
    if (!elements.length) return;
    let frame = 0;
    function update() {
      frame = 0;
      const offset = (document.querySelector(".site-header")?.clientHeight ?? 76) +
        (button.current?.offsetHeight ?? 0) + 40;
      let current = "";
      for (const { target, url } of elements) {
        if (!target) continue;
        if (target.getBoundingClientRect().top > offset) break;
        current = url;
      }
      setActive(current);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    schedule();
    const reflow = new ResizeObserver(schedule);
    reflow.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      reflow.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [toc]);

  useEffect(() => {
    if (!expanded) return;
    function dismiss(event: Event) {
      if (!nav.current?.contains(event.target as Node)) setExpanded(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setExpanded(false);
        button.current?.focus();
      }
    }
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [expanded]);

  useEffect(() => {
    const menu = list.current;
    const item = menu?.querySelector<HTMLElement>('a[aria-current="location"]');
    if (!menu || !item || !menu.clientHeight || menu.contains(document.activeElement)) return;
    const box = menu.getBoundingClientRect();
    const link = item.getBoundingClientRect();
    if (link.bottom > box.bottom) menu.scrollTop += link.bottom - box.bottom + 10;
    if (link.top < box.top) menu.scrollTop -= box.top - link.top + 10;
  }, [active, expanded]);

  if (!headings.length) return null;
  return (
    <nav className="reader-toc" aria-label={label ?? "В этой статье"} ref={nav}>
      <h2>{title}</h2>
      <button ref={button} type="button" aria-expanded={expanded} aria-controls={id}
        onClick={() => setExpanded(!expanded)} aria-label={title}>
        <List size={18} aria-hidden />
        <span>{expanded ? title : current ?? title}</span>
        <ChevronDown size={17} aria-hidden />
      </button>
      <ol id={id} ref={list}>
        {headings.map(({ title, url }, index) => (
          <li key={url}>
            <a href={url} onClick={() => setExpanded(false)} aria-current={url === active ? "location" : undefined}>
              <span aria-hidden className="shrink-0 whitespace-nowrap">{String(index + 1).padStart(2, "0")}</span>
              <span>{title}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

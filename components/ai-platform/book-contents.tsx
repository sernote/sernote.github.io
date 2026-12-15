"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, ChevronDown, Download, List, Network, Search, Waypoints } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { meetingPath, type Chapter, type Handbook } from "@/lib/content-v3/handbook";
import { activeBookPart, modeFor, useHandbookLocation } from "./handbook-location";
import type { PlatformLandingViewModel } from "@/lib/content-v3/view-models";
import { HandbookSearch } from "@/components/site/site-search";
import styles from "./book.module.css";

const roman = ["I", "II", "III", "IV", "V", "VI", "VII"];

export function BookContents({ book, model }: { book: Handbook; model: PlatformLandingViewModel }) {
  const location = useHandbookLocation();
  const [active, setActive] = useState(book[0].id);
  const menu = useRef<HTMLDetailsElement>(null);
  const { cache, pool } = model;

  useEffect(() => {
    if (location === null || modeFor(location) !== "contents") return;
    const sections = book.map(({ id }) => document.getElementById(id));
    let frame = 0;
    function update() {
      frame = 0;
      const headerBottom = (document.querySelector("[data-manual] > nav")?.getBoundingClientRect().bottom ?? 155)
        + (menu.current?.offsetHeight ?? 0);
      const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
      const parts = sections.flatMap(node => {
        const rect = node?.getClientRects()[0];
        return node && rect ? [{ id: node.id, top: rect.top }] : [];
      });
      const id = activeBookPart(parts, headerBottom, atBottom, location);
      if (id) setActive(id);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, [book, location]);

  useEffect(() => {
    const dropdown = menu.current;
    if (!dropdown) return;
    const dismiss = (event: Event) => {
      if (!dropdown.open || !(event.target instanceof Node) || dropdown.contains(event.target)) return;
      // WebKit can focus the enclosing main element between pressing a link
      // and dispatching its click. Closing here would swallow the selection.
      if (event.type === "focusin" && event.target.contains(dropdown)) return;
      dropdown.open = false;
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !dropdown.open) return;
      dropdown.open = false;
      dropdown.querySelector("summary")?.focus();
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  const navigation = (
    <nav aria-label="Части книги" className={styles.links}
      onClick={() => menu.current?.removeAttribute("open")}>
      <a className={styles.toContents} href="#contents"><Search size={16} aria-hidden />К поиску по хэндбуку</a>
      {book.map((part, i) => (
        <a key={part.id} href={"#" + part.id} aria-current={active === part.id ? "location" : undefined}>
          <span>{roman[i]}</span>{part.title}
        </a>
      ))}
      <div className={styles.addenda}>
        <Link prefetch={false} href="/ai-platform/map/#architecture"><Network size={17} aria-hidden />Как связаны части</Link>
      </div>
    </nav>
  );

  return (
    <section id="contents" aria-labelledby="book-heading" className={styles.contents}>
      <aside className={styles.sidebar}>
        <h2 id="book-heading" className="atlas-section-title">Оглавление</h2>
        <HandbookSearch className={styles.find} />
        <div className={styles.wideNav}>{navigation}</div>
      </aside>

      <details ref={menu} className={styles.mobileNav} onToggle={event => {
          const dropdown = event.currentTarget;
          const top = dropdown.getBoundingClientRect().top;
          if (dropdown.open && (top < 0 || top > 100)) {
            dropdown.scrollIntoView({ block: "start", behavior: "instant" });
          }
        }}>
          <summary><List size={18} aria-hidden />Перейти к разделу<ChevronDown size={17} aria-hidden /></summary>
          {navigation}
      </details>
      <div className={styles.main}>
        {book.map((part, i) => (
          <section key={part.id} id={part.id} className={styles.part} aria-labelledby={"part-" + part.number}>
            <h3 id={"part-" + part.number}><span>{roman[i]}</span>{part.title}</h3>
            {part.chapters.map(chapter => (
              <BookRow key={chapter.id} chapter={chapter} text={chapter.question} />
            ))}
            {part.id === cache.inference.entityId && (
              <aside className={styles.extras} aria-label="Практика по инференсу">
                <span id="current-vertical" /><span id="handbook-questions" />
                <Link prefetch={false} href={cache.example.href}>
                  <span>Кейс</span>Переставляем инструменты в запросе <ArrowUpRight size={17} aria-hidden />
                </Link>
                <Link prefetch={false} href={cache.audit.href}>
                  <span>Аудит</span>{cache.audit.entityId} <ArrowUpRight size={17} aria-hidden />
                </Link>
                {pool && <Link prefetch={false} href={pool.href}>
                  <span>Блог</span>{pool.title} <ArrowUpRight size={17} aria-hidden />
                </Link>}
              </aside>
            )}
          </section>
        ))}
      </div>
    </section>
  );
}

export function MeetingPath({ book }: { book: Handbook }) {
  const chapters = book.flatMap(part => part.chapters);
  return (
    <section id="meeting" className={styles.meeting} aria-labelledby="meeting-heading">
      <div className={styles.caseHeader}>
        <span><Waypoints size={18} aria-hidden />Одна встреча · {meetingPath.length} шагов</span>
        <h2 id="meeting-heading">От разговора до поручения</h2>
        <blockquote>«Я подготовлю смету. А ты, пожалуйста, проверь её в пятницу».<br />
          «Хорошо. Только в понедельник, в пятницу меня нет».</blockquote>
        <p>Один участник попросил проверить смету в пятницу. Второй предложил понедельник. На этом запись обрывается. Что помощник запишет в поле «Срок»?</p>
        <a className={styles.essay} href="/files/ai-meeting.json" download="ai-meeting.json">
          <Download size={17} aria-hidden />Скачать тесты и ожидаемые результаты · JSON
        </a>
      </div>
      {meetingPath.map(([id, text]) => (
        <BookRow key={id} chapter={chapters.find(chapter => chapter.id === id)!} text={text} extra />
      ))}
    </section>
  );
}

function BookRow({ chapter, text, extra = false }: {
  chapter: Chapter; text: string; extra?: boolean;
}) {
  const body = (
    <>
      <span className={styles.n}>{chapter.number}</span>
      <span className={styles.name}>
        <strong>{chapter.title}</strong>
        <span>{text}</span>
      </span>
      <ArrowRight size={20} aria-hidden />
    </>
  );
  return (
    <Link className={styles.row} href={chapter.href + (extra ? "/#meeting-step" : "")}
      prefetch={false} data-chapter={extra ? undefined : chapter.id}>
      {body}
    </Link>
  );
}

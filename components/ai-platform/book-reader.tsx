import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpenText, Calculator, ChevronDown, FileDown, FlaskConical, Waypoints } from "lucide-react";

import type { Chapter, Handbook, HandbookPart } from "@/lib/content-v3/handbook";
import s from "./book-reader.module.css";

function Part({ part, active, current }: { part: HandbookPart; active: boolean; current: Chapter }) {
  return (
    <details open={active} className={s.part}>
      <summary>{part.title}<ChevronDown size={15} aria-hidden /></summary>
      {part.chapters.map(item => (
        <Link key={item.id} href={item.href} aria-current={item.id === current.id ? "page" : undefined} prefetch={false}>
          <span>{item.number}</span>{item.title}
        </Link>
      ))}
      {part.id === "inference-plane" && <>
        <Link href="/ai-platform/cases/agent-session-cache-reuse" prefetch={false}><span>↳</span>Порядок инструментов</Link>
        <Link href="/projects/audit-prompt-caching" prefetch={false}><span>↳</span>audit-prompt-caching</Link>
      </>}
    </details>
  );
}

export function BookRail({ book, current, part }: { book: Handbook; current: Chapter; part: HandbookPart }) {
  return (
    <nav aria-label="Главы хэндбука" className={s.rail} key={current.id}>
      <Link prefetch={false} className={s.contents} href={"/ai-platform/#" + part.id}><BookOpenText size={18} aria-hidden />Оглавление</Link>
      <div className={s.desktop}>
        {book.map(item => (
          <Part key={item.id} part={item} active={item === part} current={current} />
        ))}
        <Link prefetch={false} className={s.extra} href="/ai-platform/#situations"><FlaskConical size={15} aria-hidden />Лаборатория</Link>
        <Link prefetch={false} className={s.extra} href="/ai-platform/#meeting"><Waypoints size={15} aria-hidden />Сквозной пример</Link>
        <Link prefetch={false} className={s.extra} href="/ai-platform/#metrics"><Calculator size={15} aria-hidden />Как считать метрики</Link>
        <Link prefetch={false} className={s.extra} href="/ai-platform/#templates"><FileDown size={15} aria-hidden />Шаблоны для работы</Link>
      </div>
      <div className={s.compact}>
        <Part part={part} active={false} current={current} />
      </div>
    </nav>
  );
}

export function BookNext({ chapters, current }: { chapters: Chapter[]; current: Chapter }) {
  const i = chapters.indexOf(current);
  const previous = chapters[i - 1];
  const next = chapters[i + 1];
  return (
    <nav aria-label="Читать по порядку" className="reader-sequence">
      {previous && (
        <Link href={previous.href} rel="prev" prefetch={false}>
          <span><ArrowLeft size={16} aria-hidden />Глава {previous.number}</span>{previous.title}
        </Link>
      )}
      {next ? (
        <Link href={next.href} rel="next" className="reader-later" prefetch={false}>
          <span>Глава {next.number}<ArrowRight size={16} aria-hidden /></span>{next.title}
        </Link>
      ) : (
        <Link className="reader-later" prefetch={false} href="/ai-platform/#situations">
          <span>Лаборатория<ArrowRight size={16} aria-hidden /></span>Подставить свои числа
        </Link>
      )}
    </nav>
  );
}

import type { ComponentProps, ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Download, Waypoints } from "lucide-react";

import { EditorialMdxLink } from "@/components/editorial/mdx-link";
import { ReaderCode } from "@/components/editorial/reader-code";
import { ChapterTable } from "./chapter-table";
import { HandbookListItem } from "@/components/handbook/checklist";
import { getMDXComponents } from "@/components/mdx";
import { meetingPath, type Handbook } from "@/lib/content-v3/handbook";
import styles from "./meeting-step.module.css";

function ChapterLink({ href, ...props }: ComponentProps<"a">) {
  if (href?.startsWith("/files/")) return <EditorialMdxLink {...props} href={href} download />;
  if (href?.startsWith("/") && !href.startsWith("//")) {
    return <Link {...props} href={href} prefetch={false} className="font-medium underline underline-offset-4" />;
  }
  return <EditorialMdxLink {...props} href={href} />;
}

/** Each stop lives next to the reasoning in the chapter, with its own stable deep link. */
export function chapterComponents(id: string, book: Handbook) {
  const position = meetingPath.findIndex(([chapter]) => chapter === id);
  const next = meetingPath[position + 1];
  const following = next && book.flatMap(part => part.chapters).find(chapter => chapter.id === next[0]);

  function MeetingStep({ children }: { children?: ReactNode }) {
    if (position < 0 || (next && !following)) throw new Error("Unknown meeting chapter " + id);
    return (
      <section id="meeting-step" className={`not-prose ${styles.step}`} aria-label="Сквозной пример">
        <Link href="/ai-platform/#meeting" prefetch={false} className={styles.back}>
          <Waypoints size={17} aria-hidden />От разговора до поручения
          <span>{position + 1} / {meetingPath.length}</span>
        </Link>
        {children}
        {following ? (
          <Link href={following.href + "/#meeting-step"} prefetch={false} className={styles.next}>
            <span>Дальше · Глава {following.number}</span>
            <span>{next[1]}</span>
            <ArrowRight size={19} aria-hidden />
          </Link>
        ) : (
          <a className={styles.download} href="/files/ai-meeting.json" download="ai-meeting.json">
            <Download size={17} aria-hidden />Скачать данные и ответы для сверки
          </a>
        )}
      </section>
    );
  }

  return getMDXComponents({
    a: ChapterLink,
    pre: ReaderCode,
    table: ChapterTable,
    li: HandbookListItem,
    MeetingStep
  });
}

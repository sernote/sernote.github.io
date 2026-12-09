import { StickyToc } from "@/components/editorial/sticky-toc";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { ContentToc } from "@/components/editorial/content-toc";
import { ArticleSeries } from "@/components/editorial/article-series";
import type { CacheSeries } from "@/lib/content-v3/cache-series";
import type { ContentToc as Toc } from "@/lib/content-v3/source-core";
import { EditorialShell } from "@/components/site/editorial-shell";
import { formatRussianDate } from "@/lib/content-v3/view-models";
import { siteLinks } from "@/lib/i18n";

export type DetailFact = Readonly<{
  label: string;
  value: string;
  dateTime?: string;
}>;

export type DetailRelatedItem = Readonly<{
  href: string;
  title: string;
  meta: string;
}>;

type DetailAction = Readonly<{
  href: string;
  label: string;
  external?: boolean;
}>;

type V31ContentDetailPageProps = Readonly<{
  toc?: Toc;
  readingTime?: number;
  previousArticle?: { title: string; href: string };
  nextArticle?: { title: string; href: string };
  currentPath: string;
  kindLabel: string;
  title: string;
  lead: string;
  authorHref: string;
  bylineLabel?: string;
  publishedAt?: string;
  updatedAt?: string;
  facts?: readonly DetailFact[];
  media?: ReactNode;
  primaryAction?: DetailAction;
  related?: readonly DetailRelatedItem[];
  contactLabel: string;
  compactIntro?: boolean;
  series?: CacheSeries | null;
  children?: ReactNode;
}>;

function Action({ action }: { action: DetailAction }) {
  const contents = (
    <>
      {action.label}
      {action.external ? <ArrowUpRight aria-hidden="true" className="size-4" /> : <ArrowRight aria-hidden="true" className="size-4" />}
    </>
  );
  const className = "inline-flex min-h-11 items-center gap-2 py-2 text-sm font-medium text-primary hover:underline";
  return action.external ? (
    <a href={action.href} target="_blank" rel="noreferrer" className={className}>
      {contents}<span className="sr-only">Внешняя ссылка, откроется в новой вкладке</span>
    </a>
  ) : (
    <Link href={action.href} className={className}>{contents}</Link>
  );
}

export function V31ContentDetailPage({
  toc, readingTime, previousArticle, nextArticle,
  currentPath,
  kindLabel,
  title,
  lead,
  authorHref,
  bylineLabel = "Автор",
  publishedAt,
  updatedAt,
  facts = [],
  media,
  primaryAction,
  related = [],
  contactLabel,
  compactIntro = false,
  series = null,
  children
}: V31ContentDetailPageProps) {
  if ((publishedAt === undefined) !== (updatedAt === undefined)) {
    throw new Error("Publication dates must be supplied together");
  }

  const headings = toc?.filter(item => item.depth === 2) ?? [];
  const rail = headings.length >= 2;
  return (
    <EditorialShell currentPath={currentPath}>
      <article className={`mx-auto w-full max-w-[52rem] px-5 py-12 md:px-10 md:py-20 lg:px-0 ${rail ? "xl:grid xl:max-w-[74rem] xl:grid-cols-[minmax(0,48rem)_minmax(15rem,18rem)] xl:gap-14" : ""}`}>
        <div className="min-w-0">
        <header className="border-b border-border pb-9">
          <p className="section-kicker" data-rule="none">{kindLabel}</p>
          <h1 className={`${compactIntro ? "max-w-3xl text-[2.15rem] md:text-[2.75rem]" : "text-[2.35rem] md:text-[3.5rem]"} mt-5 font-semibold leading-[1.05] tracking-[-0.05em]`}>
            {title}
          </h1>
          <p className={`${compactIntro ? "max-w-2xl text-base leading-7" : "max-w-3xl text-lg leading-8 md:text-xl md:leading-9"} mt-6 text-muted-foreground`}>
            {lead}
          </p>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-4 text-sm text-muted-foreground">
            <p>{bylineLabel} — <Link href={authorHref} className="text-foreground hover:text-primary">Сергей Нотевский</Link></p>
            {publishedAt ? <p>Опубликовано <time dateTime={publishedAt}>{formatRussianDate(publishedAt)}</time></p> : null}
            {readingTime && <p>~{readingTime} мин чтения</p>}
            {updatedAt && updatedAt !== publishedAt ? <p>Обновлено <time dateTime={updatedAt}>{formatRussianDate(updatedAt)}</time></p> : null}
          </div>
          {facts.length ? (
            <dl className={`mt-6 grid gap-px border border-border bg-[var(--border)] ${facts.length > 1 ? "sm:grid-cols-2" : ""}`}>
              {facts.map((fact, index) => (
                <div key={fact.label} className={`bg-background px-4 py-3 ${facts.length > 1 && facts.length % 2 === 1 && index === facts.length - 1 ? "sm:col-span-2" : ""}`}>
                  <dt className="font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-muted-foreground">{fact.label}</dt>
                  <dd className="mt-1 text-base font-medium">
                    {fact.dateTime ? <time dateTime={fact.dateTime}>{fact.value}</time> : fact.value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
          {media ? <div className="mt-8">{media}</div> : null}
          {primaryAction ? <div className="mt-5"><Action action={primaryAction} /></div> : null}
        </header>

        <ArticleSeries series={series} />

        <div className="prose mt-10 max-w-none prose-headings:tracking-[-0.025em] prose-a:text-primary prose-pre:max-w-full prose-pre:overflow-x-auto md:prose-lg">
          <div className={rail ? "xl:hidden" : undefined}><ContentToc toc={toc} /></div>{children}
        </div>

        {related.length ? (
          <section className="mt-14 border-t border-border pt-8">
            <h2 className="section-kicker" data-rule="none">Связанные материалы</h2>
            <div className="mt-4 border-t border-border">
              {related.slice(0, 3).map((item) => (
                <Link key={`${item.href}:${item.title}`} href={item.href} className="grid min-h-16 gap-1 border-b border-border py-4 hover:text-primary sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-8">
                  <span className="text-lg font-semibold tracking-[-0.015em]">{item.title}</span>
                  <span className="font-mono text-xs uppercase leading-7 tracking-[0.06em] text-muted-foreground">{item.meta}</span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {(previousArticle || nextArticle) && <nav aria-label="Соседние статьи" className="mt-12 grid gap-6 border-t border-border pt-5 sm:grid-cols-2">
          {previousArticle && <Link href={previousArticle.href}><small className="block text-muted-foreground">Предыдущая</small>{previousArticle.title}</Link>}
          {nextArticle && <Link className="sm:col-start-2" href={nextArticle.href}><small className="block text-muted-foreground">Следующая</small>{nextArticle.title}</Link>}
        </nav>}
        <footer className="mt-12 border-t border-border pt-7">
          <a href={siteLinks.telegram} className="inline-flex min-h-11 items-center gap-2 py-2 text-sm font-medium text-primary hover:underline">
            {contactLabel}<ArrowUpRight aria-hidden="true" className="size-4" />
          </a>
        </footer>
        </div>
        {rail && <StickyToc headings={headings} />}
      </article>
    </EditorialShell>
  );
}

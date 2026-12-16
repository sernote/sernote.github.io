import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Play } from "lucide-react";

import { ArticleSeries } from "@/components/editorial/article-series";
import type { CacheSeries } from "@/lib/content-v3/cache-series";
import { ArticleArt } from "@/components/editorial/article-art";
import { CopyLink } from "@/components/editorial/copy-link";
import { DrylayDiagram } from "@/components/editorial/drylay-diagram";
import { ReaderBody } from "@/components/editorial/reader-body";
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
  series?: CacheSeries | null;
  currentPath: string;
  kindLabel: string;
  title: string;
  lead: string;
  authorHref: string;
  bylineLabel?: "Автор" | "Участник";
  publishedAt?: string;
  updatedAt?: string;
  facts?: readonly DetailFact[];
  media?: ReactNode;
  primaryAction?: DetailAction;
  secondaryAction?: DetailAction;
  showcase?: ReactNode;
  repositoryUrl?: string;
  related?: readonly DetailRelatedItem[];
  contactLabel: string;
  compactIntro?: boolean;
  children?: ReactNode;
}>;

function Action({ action, variant = "primary" }: { action: DetailAction; variant?: "primary" | "secondary" }) {
  const contents = (
    <>
      {action.label}
      {action.external ? <ArrowUpRight aria-hidden="true" className="size-4" /> : <ArrowRight aria-hidden="true" className="size-4" />}
    </>
  );
  const className = variant === "primary" ? "atlas-button atlas-primary" : "atlas-button";
  return action.external ? (
    <a href={action.href} target="_blank" rel="noreferrer" className={className}>
      {contents}<span className="sr-only">Внешняя ссылка, откроется в новой вкладке</span>
    </a>
  ) : (
    <Link href={action.href} className={className}>{contents}</Link>
  );
}

export function V31ContentDetailPage({
  toc,
  readingTime,
  previousArticle,
  nextArticle,
  series = null,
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
  secondaryAction,
  showcase,
  repositoryUrl,
  related = [],
  contactLabel,
  compactIntro = false,
  children
}: V31ContentDetailPageProps) {
  if ((publishedAt === undefined) !== (updatedAt === undefined)) {
    throw new Error("Publication dates must be supplied together");
  }

  const post = currentPath.startsWith("/blog/");
  const drylay = currentPath === "/projects/drylay";
  const id = currentPath.split("/").filter(Boolean).at(-1)!;
  const section = post ? { href: "/blog", title: "Блог" } : { href: "/materials", title: "Материалы" };

  return (
    <EditorialShell currentPath={currentPath}>
      <article className="reader atlas-frame">
        <header className="reader-header" data-compact={compactIntro} data-drylay={drylay}>
          <div className="reader-heading">
            <div>
              <div className="reader-kicker">
                <Link href={section.href}><ArrowLeft size={16} aria-hidden />{section.title}</Link>
                <span aria-hidden>/</span>{kindLabel}
              </div>
              <h1>{title}</h1>
              <p className="reader-lead">{lead}</p>
              {primaryAction ? (
                <div className="reader-actions">
                  <Action action={primaryAction} />
                  {secondaryAction ? <Action action={secondaryAction} variant="secondary" /> : null}
                  {repositoryUrl && primaryAction.href !== repositoryUrl ? (
                    <a className="atlas-button" href={repositoryUrl} target="_blank" rel="noreferrer">
                      GitHub<ArrowUpRight size={16} aria-hidden />
                      <span className="sr-only">Откроется в новой вкладке</span>
                    </a>
                  ) : null}
                </div>
              ) : null}
            </div>
            {media ? (
              <div className="reader-media">{media}<span aria-hidden><Play size={25} /></span></div>
            ) : drylay ? (
              <DrylayDiagram />
            ) : post || repositoryUrl ? (
              <ArticleArt id={id} />
            ) : null}
          </div>
          <div className="reader-byline">
            <p>{bylineLabel} — <Link href={authorHref}>Сергей Нотевский</Link></p>
            {publishedAt ? <p>Опубликовано <time dateTime={publishedAt}>{formatRussianDate(publishedAt)}</time></p> : null}
            {updatedAt && updatedAt !== publishedAt ? <p>Обновлено <time dateTime={updatedAt}>{formatRussianDate(updatedAt)}</time></p> : null}
            {facts.map(({ label, value, dateTime }) => (
              <p key={label}>{label} <span>{dateTime ? <time dateTime={dateTime}>{value}</time> : value}</span></p>
            ))}
            {readingTime ? <p>{readingTime} мин чтения</p> : null}
            <CopyLink />
          </div>
        </header>
        {showcase ? showcase : null}
        <ArticleSeries series={series} />
        <ReaderBody toc={toc}>{children}</ReaderBody>
        {related.length ? (
          <section className="reader-related">
            <h2 className="atlas-section-title">Связанные материалы</h2>
            {related.slice(0, 3).map((item) => (
              <Link key={item.href} href={item.href}>
                <span>{item.meta}</span>
                <strong>{item.title}</strong>
                <ArrowRight size={18} aria-hidden />
              </Link>
            ))}
          </section>
        ) : null}
        {previousArticle || nextArticle ? (
          <nav aria-label="Соседние статьи" className="reader-sequence">
            {previousArticle && <Link href={previousArticle.href}><span><ArrowLeft size={16} aria-hidden />Предыдущая</span>{previousArticle.title}</Link>}
            {nextArticle && <Link className="reader-later" href={nextArticle.href}><span>Следующая<ArrowRight size={16} aria-hidden /></span>{nextArticle.title}</Link>}
          </nav>
        ) : null}
        <footer className="reader-footer">
          <Link href={section.href} className="atlas-text-link">
            <ArrowLeft size={16} aria-hidden />{post ? "Все статьи" : "Все материалы"}
          </Link>
          <a href={siteLinks.telegramDm} className="atlas-button">
            {contactLabel}<ArrowUpRight aria-hidden size={16} />
          </a>
        </footer>
      </article>
    </EditorialShell>
  );
}

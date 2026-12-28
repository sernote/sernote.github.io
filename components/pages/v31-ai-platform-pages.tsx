import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, ChevronDown, ChevronRight, ListTree, Map, Play } from "lucide-react";

import { Architecture } from "@/components/ai-platform/architecture";
import { BookNext, BookRail } from "@/components/ai-platform/book-reader";
import reader from "@/components/ai-platform/book-reader.module.css";
import { HandbookModes } from "@/components/ai-platform/handbook-modes";
import { SystemMap } from "@/components/ai-platform/system-map";
import { BookContents, MeetingPath } from "@/components/ai-platform/book-contents";
import { meetingPath, type Handbook } from "@/lib/content-v3/handbook";
import type { MetricDestinations } from "@/lib/content-v3/handbook-metrics";
import { MetricReference } from "@/components/ai-platform/metric-reference";
import { DecisionLab } from "@/components/ai-platform/decision-lab";
import { Fabric } from "@/components/ai-platform/fabric";
import { PlatformMap } from "@/components/ai-platform/platform-map";
import { PlatformStart } from "@/components/ai-platform/platform-start";
import { RequestMap } from "@/components/ai-platform/request-map";
import { TraceComparison } from "@/components/ai-platform/trace-comparison";
import { ArticleArt } from "@/components/editorial/article-art";
import { ReaderBody } from "@/components/editorial/reader-body";
import { CopyLink } from "@/components/editorial/copy-link";
import { EditorialShell } from "@/components/site/editorial-shell";
import { formatRussianDate } from "@/lib/content-v3/view-models";
import type {
  PlatformLandingViewModel,
  PlatformMapViewModel,
  ReferenceDetailViewModel,
  V3ListItemViewModel
} from "@/lib/content-v3/view-models";

export function AiPlatformPageContent({ model, book, destinations }: {
  model: PlatformLandingViewModel;
  book: Handbook;
  destinations: MetricDestinations;
}) {
  return (
    <EditorialShell currentPath="/ai-platform">
      <header className="platform-hero" data-platform-hero="">
        <div className="atlas-frame">
          <div className="platform-intro">
            <div>
              <p className="atlas-kicker"><BookOpen size={18} aria-hidden />Инженерный хэндбук Сергея Нотевского</p>
              <h1 className="atlas-page-title">AI Platform</h1>
            </div>
            <div className="author-actions">
              <a href="#contents" className="atlas-button atlas-primary"><ListTree size={18} aria-hidden />Оглавление</a>
              <Link href="/ai-platform/map" prefetch={false} className="atlas-button"><Map size={17} aria-hidden />Путь запроса</Link>
            </div>
          </div>
          <SystemMap book={book} />
        </div>
      </header>
      <HandbookModes
        situations={<DecisionLab cache={model.cache} book={book} />}
        contents={<BookContents book={book} model={model} />}
        meeting={<MeetingPath book={book} />}
        metrics={<MetricReference destinations={destinations} />}
        templates={<PlatformStart introduction={model.introduction} />}
      />
    </EditorialShell>
  );
}

export function AiPlatformMapPageContent({ model, book }: { model: PlatformMapViewModel; book: Handbook }) {
  return (
    <EditorialShell currentPath="/ai-platform/map">
      <header className="platform-map-heading">
        <div className="atlas-frame">
          <div className="platform-map-copy">
            <Link href="/ai-platform" prefetch={false} className="atlas-text-link">
              <ArrowLeft size={16} aria-hidden />Хэндбук AI Platform
            </Link>
            <h1 className="atlas-page-title">Путь запроса</h1>
            <p className="atlas-lead">Выберите сценарий и{"\u00A0"}посмотрите, на{"\u00A0"}каком этапе запрос теряет время. Ниже — сравнение двух трасс, разбор ошибки в{"\u00A0"}ответе и{"\u00A0"}границы ответственности.</p>
            <div className="author-actions">
              <a className="atlas-button atlas-primary" href="#request">
                <Play size={17} aria-hidden />Пройти путь запроса
              </a>
              <a className="atlas-text-link" href="#compare">Сравнить трассы <ArrowDown size={15} aria-hidden /></a>
              <a className="atlas-text-link" href="#architecture">Найти ошибку в{"\u00A0"}ответе <ArrowDown size={15} aria-hidden /></a>
              <a className="atlas-text-link" href="#responsibility">Кто за{"\u00A0"}что отвечает <ArrowDown size={15} aria-hidden /></a>
            </div>
          </div>
          <Fabric />
        </div>
      </header>
      <div className="atlas-frame atlas-page platform-map-body">
        <RequestMap />
        <TraceComparison />
        <Architecture book={book} />
        <PlatformMap model={model} book={book} />
        <nav aria-label="Дальше в хэндбуке" className="mt-14 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-border pt-8">
          <Link href="/ai-platform/#contents" prefetch={false} className="atlas-button">
            К{"\u00A0"}оглавлению (26 глав) <ArrowRight size={17} aria-hidden />
          </Link>
          <Link href="/ai-platform/#situations" prefetch={false} className="atlas-text-link min-h-11">
            Другие эксперименты в{"\u00A0"}лаборатории <ArrowRight size={15} aria-hidden />
          </Link>
        </nav>
      </div>
    </EditorialShell>
  );
}

function Breadcrumb({ model }: { model: ReferenceDetailViewModel }) {
  const ancestors: V3ListItemViewModel[] = [];
  if (model.primaryArea !== null) ancestors.push(model.primaryArea);
  if (model.parentComponent !== null) ancestors.push(model.parentComponent);

  return (
    <nav aria-label="Хлебные крошки" className="mb-7 flex min-w-0 flex-wrap items-center gap-x-1 text-sm text-muted-foreground">
      <Link href="/ai-platform" className="inline-flex min-h-11 items-center py-2 hover:text-primary">AI Platform</Link>
      {model.contentType === "platform-area" ? (
        <>
          <ChevronRight aria-hidden="true" className="size-3.5" />
          <Link href="/ai-platform/map" className="inline-flex min-h-11 items-center py-2 hover:text-primary">Путь запроса</Link>
        </>
      ) : null}
      {ancestors.map((item) => (
        <span key={item.entityId} className="inline-flex min-w-0 items-center gap-1">
          <ChevronRight aria-hidden="true" className="size-3.5 shrink-0" />
          <Link href={item.href} className="inline-flex min-h-11 min-w-0 items-center py-2 hover:text-primary">{item.title}</Link>
        </span>
      ))}
      <ChevronRight aria-hidden="true" className="size-3.5 shrink-0" />
      <span aria-current="page" className="inline-flex min-h-11 min-w-0 items-center py-2 text-foreground">{model.title}</span>
    </nav>
  );
}

function RelatedReference({ item }: { item: V3ListItemViewModel }) {
  const caption = item.linkKind === "external"
    ? new URL(item.href).hostname + " · внешний материал"
    : item.meta;
  const body = (
    <>
      <span>
        <span className="block text-sm text-muted-foreground">{caption}</span>
        <span className="mt-1 block text-base font-semibold group-hover:text-primary group-focus-visible:text-primary">{item.title}</span>
      </span>
      {item.linkKind === "external" ? <ArrowUpRight aria-hidden="true" className="size-4 text-primary" /> : <ArrowRight aria-hidden="true" className="size-4 text-primary" />}
    </>
  );
  const className = "group grid min-h-11 grid-cols-[minmax(0,1fr)_1.25rem] items-center gap-4 border-b border-border py-4";
  return item.linkKind === "external" ? (
    <a href={item.href} target="_blank" rel="noreferrer" className={className}>{body}<span className="sr-only">Внешняя ссылка, откроется в новой вкладке</span></a>
  ) : (
    <Link prefetch={false} href={item.href} className={className}>{body}</Link>
  );
}

const practicalLinks: Record<string, { href: string; label: string; related: string; text: string }> = {
  "inference-plane": {
    href: "/ai-platform/map/#compare", label: "Сравнить две трассы",
    related: "#где-кончается-очередь", text: "Где поставить таймеры"
  },
  "prefix-cache": {
    href: "#experiment", label: "Сравнить две реплики",
    related: "/ai-platform/map?trace=miss", text: "Если в кэше ничего нет"
  },
  "agent-session-cache-reuse": {
    href: "#tool-order", label: "Поменять инструменты местами",
    related: "#как-повторить-проверку", text: "Повторить у себя"
  }
};

function Evidence({ model, items }: { model: ReferenceDetailViewModel; items: readonly V3ListItemViewModel[] }) {
  return (
    <details className={reader.evidence}>
      <summary id="reference-evidence-heading">Источники и куда дальше <ChevronDown size={17} aria-hidden /></summary>
      {items.length > 0 && (
        <div className={reader.related}>
          {items.map(item => (
            <div key={item.href} data-related-reference={item.entityId}>
              <RelatedReference item={item} />
            </div>
          ))}
        </div>
      )}
      <h3>Когда пригодится</h3>
      <p>{model.applicability}</p>
      <h3>Что учесть</h3>
      <p>{model.limitations}</p>
      {model.sources.length > 0 && (
        <>
          <h3>Источники</h3>
          <ul aria-label="Источники" className={reader.sources}>
            {model.sources.map((source) => (
              <li key={source.url}>
                <a href={source.url} target="_blank" rel="noreferrer">
                  <span>{source.title}<span>Дата обращения <time dateTime={source.verifiedAt}>{source.verifiedLabel}</time></span></span>
                  <ArrowUpRight aria-hidden size={16} />
                  <span className="sr-only">Внешняя ссылка, откроется в новой вкладке</span>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </details>
  );
}

export function AiPlatformReferencePage({ model, book, children }: {
  model: ReferenceDetailViewModel;
  book: Handbook;
  children?: ReactNode;
}) {
  const task = practicalLinks[model.entityId];
  const chapters = book.flatMap(item => item.chapters);
  const chapter = chapters.find(item => item.id === model.entityId);
  const part = chapter && book.find(item => item.chapters.includes(chapter));
  const index = chapter ? chapters.indexOf(chapter) : -1;
  const alreadyLinked = chapter
    ? [chapter.id, chapters[index - 1]?.id, chapters[index + 1]?.id]
    : [model.entityId, model.parentComponent?.entityId, "audit-prompt-caching"];
  const related = model.related.filter(item => !alreadyLinked.some(id => item.entityId === id));
  return (
    <EditorialShell currentPath={model.href}>
      <article data-reference-type={model.contentType} className={`reader atlas-frame ${chapter ? reader.reader : ""}`}>
        {chapter && part && <BookRail book={book} current={chapter} part={part} />}
        <div className={reader.paper}>
          <header className="reader-header">
            {!chapter && <Breadcrumb model={model} />}
            <div className="reader-heading">
              <div>
                {chapter && part ? (
                  <p className={reader.volume}>
                    <span>Глава {chapter.number} из {chapters.length}</span>
                    <Link prefetch={false} href={"/ai-platform/#" + part.id}>{part.title}</Link>
                    {meetingPath.some(([id]) => id === chapter.id) && (
                      <a className={reader.example} href="#meeting-step">Пример с поручением <ArrowDown size={14} aria-hidden /></a>
                    )}
                  </p>
                ) : <p className="atlas-kicker">{model.typeLabel}</p>}
                <h1 id="reference-detail-title">{model.title}</h1>
                <p className="reader-lead">{model.description}</p>
                {task && (
                  <div className="reader-actions">
                    <a className="atlas-button" href={task.href}>
                      {task.label}{task.href.startsWith("#") ? <ArrowDown size={16} aria-hidden /> : <ArrowRight size={16} aria-hidden />}
                    </a>
                    <a className="atlas-text-link" href={task.related}>{task.text}</a>
                  </div>
                )}
              </div>
              {!chapter && <ArticleArt id={model.entityId} />}
            </div>
            <div className="reader-byline">
              <span>Автор · <Link href="/about">Сергей Нотевский</Link></span>
              <span>Обновлено <time dateTime={model.updatedAt}>{formatRussianDate(model.updatedAt)}</time></span>
              <CopyLink />
            </div>
          </header>
          <ReaderBody toc={model.toc} tocTitle={chapter ? "В этой главе" : undefined}>
            {children}
            {chapter ? (
              <BookNext chapters={chapters} current={chapter} />
            ) : (
              <nav className="reader-sequence" aria-label="От главы к практике">
                {model.parentComponent && <Link prefetch={false} href={model.parentComponent.href} rel="prev">
                  <span><ArrowLeft size={16} aria-hidden />Вернуться к главе</span>{model.parentComponent.title}
                </Link>}
                <Link prefetch={false} className="reader-later" href="/projects/audit-prompt-caching">
                  <span>Проверить свой запрос <ArrowRight size={16} aria-hidden /></span>audit-prompt-caching
                </Link>
              </nav>
            )}
            <Evidence model={model} items={related} />
          </ReaderBody>
        </div>
      </article>
    </EditorialShell>
  );
}

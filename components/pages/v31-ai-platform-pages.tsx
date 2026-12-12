import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, ChevronRight, Layers3, Map, ScanLine, Terminal, Waypoints } from "lucide-react";

import { PlatformMap } from "@/components/ai-platform/platform-map";
import { RequestMap } from "@/components/ai-platform/request-map";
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
export { EditorialMdxLink as AiPlatformMdxLink } from "@/components/editorial/mdx-link";

function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="atlas-section-title">{children}</h2>;
}

const symbols = [Layers3, ScanLine, Waypoints, Terminal];

export function AiPlatformPageContent({ model }: { model: PlatformLandingViewModel }) {
  const questions = model.questions ?? [];
  const mapEntry = model.entryModes.find((entry) => entry.id === "map")!;
  const verticalEntry = model.entryModes.find((entry) => entry.id === "vertical")!;

  return (
    <EditorialShell currentPath="/ai-platform">
      <div className="atlas-frame atlas-page">
        <header className="platform-cover" data-platform-hero="">
          <div>
            <p className="atlas-kicker"><BookOpen size={18} aria-hidden />Инженерный справочник</p>
            <h1 className="atlas-page-title">AI Platform</h1>
            <p className="atlas-lead">
              Два запроса к одной модели. Первый ответ начинается через 300 мс, второй — через 1,2 секунды. Где потерялись 900 мс?
            </p>
            <div className="author-actions">
              <Link href={mapEntry.href} className="atlas-button atlas-primary">
                Открыть карту <ArrowRight size={18} aria-hidden />
              </Link>
              <Link href={verticalEntry.href} className="atlas-button">Читать по порядку</Link>
            </div>
          </div>
          <Link href={mapEntry.href} className="platform-preview">
            <span><Map size={18} aria-hidden />Путь запроса <ArrowUpRight size={18} aria-hidden /></span>
            <div>
              <div>Обычный чат <strong>300 мс</strong></div>
              <div className="preview-line"><i /><i /><i /></div>
            </div>
            <div>
              <div>Длинная очередь <strong>1 200 мс</strong></div>
              <div className="preview-line queue"><i /><i /><i /></div>
            </div>
            <div>
              <div>Холодный кэш <strong>1 200 мс</strong></div>
              <div className="preview-line miss"><i /><i /><i /></div>
            </div>
            <div className="preview-key"><span>До реплики</span><span>Очередь</span><span>Prefill</span></div>
          </Link>
        </header>

        {questions.length > 0 ? (
          <section id="handbook-questions" className="atlas-block" aria-labelledby="handbook-questions-heading">
            <SectionTitle><span id="handbook-questions-heading">Что мешает ответить быстрее</span></SectionTitle>
            <div className="question-list">
              {questions.map((question, index) => {
                const Icon = symbols[index];
                return (
                  <Link key={question.id} data-platform-question={question.id} href={question.href}>
                    <p className="atlas-kicker"><Icon size={19} aria-hidden />{question.meta}</p>
                    <h3>{question.question}</h3>
                    <p>{question.outcome}</p>
                    <span className="atlas-text-link">{question.action}<ArrowRight size={16} aria-hidden /></span>
                  </Link>
                );
              })}
            </div>
          </section>
        ) : null}

        <section id="current-vertical" className="atlas-block" aria-labelledby="platform-vertical-heading">
          <SectionTitle><span id="platform-vertical-heading">От запроса до аудита кэша</span></SectionTitle>
          <p className="mt-3 max-w-2xl leading-7 text-muted-foreground">{verticalEntry.description}</p>
          <ol className="atlas-sequence">
            {model.vertical.map((node) => (
              <li key={node.entityId} data-vertical-node={node.entityId}>
                <Link href={node.href}>
                  <span>{node.index}</span>
                  <div>
                    <p className="mb-1.5 text-sm text-muted-foreground">{node.meta}</p>
                    <h3>{node.title}</h3>
                  </div>
                  <p>{node.outcome}</p>
                  <ArrowRight size={18} aria-hidden />
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <div className="platform-resources">
          <Link href="/projects/drylay">
            <span className="atlas-kicker"><Terminal size={19} aria-hidden />Симулятор</span>
            <h2>Что изменит ещё одна реплика?</h2>
            <span className="atlas-text-link">Запустить drylay<ArrowRight size={16} aria-hidden /></span>
          </Link>
          {model.introduction ? (
            <Link href={model.introduction.href}>
              <span className="atlas-kicker"><Layers3 size={19} aria-hidden />Проектирование</span>
              <h2>{model.introduction.title}</h2>
              <span className="atlas-text-link">Читать в блоге<ArrowRight size={16} aria-hidden /></span>
            </Link>
          ) : null}
        </div>
      </div>
    </EditorialShell>
  );
}

export function AiPlatformMapPageContent({ model }: { model: PlatformMapViewModel }) {
  return (
    <EditorialShell currentPath="/ai-platform/map">
      <div className="atlas-frame atlas-page">
        <header>
          <Link href="/ai-platform" className="atlas-text-link"><ArrowLeft size={16} aria-hidden />AI Platform</Link>
          <h1 className="atlas-page-title">Путь запроса</h1>
          <p className="atlas-lead">Сравните четыре сценария и выберите этап, чтобы разобраться, куда уходит время.</p>
        </header>
        <RequestMap />
        <PlatformMap model={model} />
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
          <Link href="/ai-platform/map" className="inline-flex min-h-11 items-center py-2 hover:text-primary">Карта</Link>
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
  const body = (
    <>
      <span>
        <span className="block text-sm text-muted-foreground">{item.meta}</span>
        <span className="mt-1 block text-base font-semibold group-hover:text-primary group-focus-visible:text-primary">{item.title}</span>
      </span>
      {item.linkKind === "external" ? <ArrowUpRight aria-hidden="true" className="size-4 text-primary" /> : <ArrowRight aria-hidden="true" className="size-4 text-primary" />}
    </>
  );
  const className = "group grid min-h-11 grid-cols-[minmax(0,1fr)_1.25rem] items-center gap-4 border-b border-border py-4";
  return item.linkKind === "external" ? (
    <a href={item.href} target="_blank" rel="noreferrer" className={className}>{body}<span className="sr-only">Внешняя ссылка, откроется в новой вкладке</span></a>
  ) : (
    <Link href={item.href} className={className}>{body}</Link>
  );
}

export function AiPlatformReferencePage({
  model,
  children
}: {
  model: ReferenceDetailViewModel;
  children?: ReactNode;
}) {

  return (
    <EditorialShell currentPath={model.href}>
      <article data-reference-type={model.contentType} className="reader atlas-frame">
        <header className="reader-header">
          <Breadcrumb model={model} />
          <div className="reader-heading">
            <div>
              <p className="atlas-kicker">{model.typeLabel}</p>
              <h1 id="reference-detail-title">{model.title}</h1>
              <p className="reader-lead">{model.description}</p>
            </div>
            <ArticleArt id={model.entityId} />
          </div>
          <div className="reader-byline">
            <span>Автор — <Link href="/about">Сергей Нотевский</Link></span>
            <span>Обновлено <time dateTime={model.updatedAt}>{formatRussianDate(model.updatedAt)}</time></span>
            <CopyLink />
          </div>
        </header>

        <ReaderBody toc={model.toc}>{children}</ReaderBody>

        <section aria-labelledby="reference-evidence-heading" className="mt-14 border-t border-border pt-7">
          <SectionTitle>
            <span id="reference-evidence-heading">Источники и ограничения</span>
          </SectionTitle>
          <div className="panel mt-6 grid md:grid-cols-2">
            <div className="border-b border-border p-5 md:border-b-0 md:border-r md:p-7">
              <h3 className="text-base font-semibold">Применимость</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{model.applicability}</p>
            </div>
            <div className="p-5 md:p-7">
              <h3 className="text-base font-semibold">Ограничения</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{model.limitations}</p>
            </div>
          </div>
          <div className="mt-7 max-w-[760px]">
            <h3 className="text-lg font-semibold">Источники</h3>
            <ul className="m-0 mt-3 list-none border-t border-border p-0">
              {model.sources.map((source) => (
                <li key={source.url} className="border-b border-border">
                  <a href={source.url} target="_blank" rel="noreferrer" className="group grid min-h-11 grid-cols-[minmax(0,1fr)_1.25rem] items-center gap-4 py-4 text-sm hover:text-primary">
                    <span>{source.title}<span className="mt-1 block text-xs text-muted-foreground">Дата обращения <time dateTime={source.verifiedAt}>{source.verifiedLabel}</time></span></span>
                    <ArrowUpRight aria-hidden="true" className="size-4 text-primary" />
                    <span className="sr-only">Внешняя ссылка, откроется в новой вкладке</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {model.related.length > 0 ? (
          <section aria-labelledby="related-reference-heading" className="mt-14 border-t border-border pt-7">
            <SectionTitle><span id="related-reference-heading">Связанные материалы</span></SectionTitle>
            <div className="max-w-[760px]">
              {model.related.slice(0, 4).map((item) => (
                <div key={`${item.contentType}:${item.entityId}`} data-related-reference={item.entityId}>
                  <RelatedReference item={item} />
                </div>
              ))}
            </div>
          </section>
        ) : null}
        <footer className="reader-footer">
          <Link href="/ai-platform" className="atlas-text-link"><ArrowLeft size={16} aria-hidden />Справочник</Link>
          <Link href="/ai-platform/map" className="atlas-button"><Map size={17} aria-hidden />Карта платформы</Link>
        </footer>
      </article>
    </EditorialShell>
  );
}

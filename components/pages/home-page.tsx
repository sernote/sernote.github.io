import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, Calculator, FlaskConical, Layers3, ListTree, Map, SquareTerminal } from "lucide-react";

import { ArticleArt } from "@/components/editorial/article-art";
import { DrylayDiagram } from "@/components/editorial/drylay-diagram";
import { EditorialLink } from "@/components/editorial/editorial-link";
import { EditorialShell } from "@/components/site/editorial-shell";
import { Terrain } from "@/components/terrain/terrain";
import { AUTHOR_PROFILE } from "@/lib/author-profile";
import type { BlogListItemViewModel, HomeViewModel } from "@/lib/content-v3/view-models";

function ArticleHighlight({ item }: { item: BlogListItemViewModel }) {
  return (
    <article className="article-highlight">
      <ArticleArt id={item.entityId} showTopic />
      <div className="highlight-copy">
        <p>
          {item.editorialFormat === "note" ? "Заметка" : "Статья"}
          <span aria-hidden>·</span>
          <time dateTime={item.publishedAt}>{item.publishedLabel.replace(" года", "")}</time>
        </p>
        <h3><Link href={item.href}>{item.title}</Link></h3>
      </div>
    </article>
  );
}

function HandbookFeature({ model }: { model: HomeViewModel }) {
  const section = model.entrances.find(({ id }) => id === "ai-platform")!;
  return (
    <section className="home-handbook panel">
      <header>
        <p className="atlas-kicker"><Layers3 size={18} aria-hidden />Инженерный справочник</p>
        <h2>{section.label}</h2>
        <p className="max-w-md leading-7 text-muted-foreground">
          26 глав о{"\u00A0"}том, как устроена AI‑платформа. Разберите путь запроса, оцените нагрузку на{"\u00A0"}GPU и{"\u00A0"}проверьте, сколько стоит решённая задача.
        </p>
        <Link href={section.href} className="atlas-button mt-7">
          Открыть хэндбук <ArrowRight size={18} aria-hidden />
        </Link>
        <p className="mt-5 max-w-md text-sm leading-6 text-muted-foreground">
          Нужен глубокий разбор именно кэширования? Отдельная книга про KV- и{"\u00A0"}префикс-кэш:{" "}
          <a
            href="https://kvhandbook.tech/ru/"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            kvhandbook.tech/ru <ArrowUpRight aria-hidden className="inline size-3.5" />
            <span className="sr-only">Внешняя ссылка, откроется в новой вкладке</span>
          </a>
        </p>
      </header>
      <nav aria-label="Разделы хэндбука AI Platform" className="self-center">
        <Link href="/ai-platform/#contents">
          <ListTree aria-hidden />
          <span><strong>Оглавление</strong><span>7 частей и{"\u00A0"}26 глав об{"\u00A0"}архитектуре и{"\u00A0"}эксплуатации.</span></span>
          <ArrowRight aria-hidden />
        </Link>
        <Link href="/ai-platform/map">
          <Map aria-hidden />
          <span><strong>Путь запроса</strong><span>Где теряется время до{"\u00A0"}первого токена и{"\u00A0"}почему падает качество.</span></span>
          <ArrowRight aria-hidden />
        </Link>
        <Link href="/ai-platform/#situations">
          <FlaskConical aria-hidden />
          <span><strong>Лаборатория</strong><span>Проверьте расчёты очередей, повторов и{"\u00A0"}стоимости на{"\u00A0"}своих данных.</span></span>
          <ArrowRight aria-hidden />
        </Link>
        <Link href="/ai-platform/#metrics">
          <Calculator aria-hidden />
          <span><strong>Метрики</strong><span>Формулы, примеры расчётов и{"\u00A0"}ограничения.</span></span>
          <ArrowRight aria-hidden />
        </Link>
      </nav>
    </section>
  );
}

export function HomePageContent({ model }: { model: HomeViewModel }) {
  const blog = model.entrances.find(({ id }) => id === "blog")!;
  const materials = model.entrances.find(({ id }) => id === "materials")!;
  const aiPlatform = model.entrances.find(({ id }) => id === "ai-platform")!;
  const project = model.featured.find(({ surface }) => surface === "materials");

  return (
    <EditorialShell currentPath="/">
      <section className="author-hero">
        <div className="atlas-frame">
          <header className="author-intro">
            <p className="author-role"><span aria-hidden />{AUTHOR_PROFILE.role} в {AUTHOR_PROFILE.company}</p>
            <h1>{AUTHOR_PROFILE.name}</h1>
            <p className="author-deck">
              Разбираю, как работают <span className="whitespace-nowrap">AI-платформы,</span> где запрос теряет время и сколько стоит ответ.
            </p>
            <div className="author-actions">
              <Link href={aiPlatform.href} data-home-entrance={aiPlatform.id} className="atlas-button atlas-primary">
                Открыть хэндбук <ArrowRight aria-hidden size={18} />
              </Link>
              <Link href={blog.href} data-home-entrance={blog.id} className="atlas-button">
                <BookOpen aria-hidden size={18} />Читать блог
              </Link>
            </div>
          </header>
          <Terrain />
        </div>
      </section>

      <div className="atlas-frame">
        {model.articles.length ? (
          <section className="highlights" aria-labelledby="recent-heading">
            <header className="feature-heading">
              <h2 id="recent-heading">Новое в блоге</h2>
              <EditorialLink href={blog.href}>Весь блог</EditorialLink>
            </header>
            <div className="highlights-grid">
              {model.articles.slice(0, 3).map((item) => (
                <ArticleHighlight item={item} key={item.entityId} />
              ))}
            </div>
          </section>
        ) : null}
        <section className="drylay-feature panel" aria-labelledby="drylay-heading">
          <header>
            <p className="atlas-kicker"><SquareTerminal size={18} aria-hidden />Открытый симулятор AI-платформ</p>
            <h2 id="drylay-heading">drylay</h2>
            <p>В симуляции добавили время в начало промпта. Задержка до первого токена на 95-м перцентиле выросла в девять раз. Поможет ли ещё одна реплика модели?</p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href="/projects/drylay#first-dry-test" className="atlas-button">
                Открыть пример <ArrowRight size={18} aria-hidden />
              </Link>
              <Link href="/projects/drylay" className="atlas-text-link min-h-11">О проекте</Link>
            </div>
          </header>
          <DrylayDiagram />
        </section>
        <HandbookFeature model={model} />
        <div className="home-more">
          <section>
            <header className="feature-heading">
              <h2>{materials.label}</h2>
              <EditorialLink href={materials.href} data-home-entrance={materials.id}>Все материалы</EditorialLink>
            </header>
            {project ? (
              <article>
                <p className="atlas-kicker">
                  {project.item.sourceName ? `${project.label} · ${project.item.sourceName}` : project.label}
                </p>
                <h3>
                  {project.item.linkKind === "external" ? (
                    <a
                      className="hover:text-primary"
                      href={project.item.href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {project.item.title} <ArrowUpRight aria-hidden className="inline size-5 text-primary" />
                      <span className="sr-only">Внешняя ссылка, откроется в новой вкладке</span>
                    </a>
                  ) : (
                    <Link className="hover:text-primary" href={project.item.href}>
                      {project.item.title} <ArrowRight aria-hidden className="inline size-5 text-primary" />
                    </Link>
                  )}
                </h3>
                <p>{project.item.description}</p>
              </article>
            ) : <p>{materials.description}</p>}
          </section>
          <section>
            <header className="feature-heading">
              <h2>Обо мне</h2>
              <EditorialLink href="/about">Подробнее</EditorialLink>
            </header>
            <p>{AUTHOR_PROFILE.aboutIntro}</p>
          </section>
        </div>
      </div>
    </EditorialShell>
  );
}

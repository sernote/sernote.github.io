import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, Layers3, Library, Map, SquareTerminal } from "lucide-react";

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
  const reference = model.featured.find(({ surface }) => surface === "ai-platform");
  return (
    <section className="home-handbook panel">
      <header>
        <p className="atlas-kicker"><Layers3 size={18} aria-hidden />Инженерный справочник</p>
        <h2>{section.label}</h2>
        <p className="max-w-md leading-7 text-muted-foreground">
          Первый токен задержался. Дело в очереди, длине промпта или выборе реплики? Пройдите от разбора запроса до эксперимента на своих данных.
        </p>
        <Link href={section.href} className="atlas-button mt-7" data-home-entrance={section.id}>
          Открыть справочник <ArrowRight size={18} aria-hidden />
        </Link>
      </header>
      <nav aria-label="Разобраться с префиксным кэшем" className="self-center">
        {model.readingPath?.map((step) => (
          <Link href={step.href} key={step.entityId}>
            {step.contentType === "project" ? <SquareTerminal aria-hidden /> : <Library aria-hidden />}
            <span><strong>{step.action}</strong><span>{step.outcome}</span></span>
            <ArrowRight aria-hidden />
          </Link>
        ))}
        {reference && !model.readingPath?.some((step) => step.entityId === reference.item.entityId) ? (
          <Link href={reference.item.href}>
            <Layers3 aria-hidden /><strong>{reference.item.title}</strong><ArrowRight aria-hidden />
          </Link>
        ) : null}
        <Link href="/ai-platform/map">
          <Map aria-hidden />
          <span><strong>Карта AI Platform</strong><span>Где теряется время от сборки контекста до ответа.</span></span>
          <ArrowRight aria-hidden />
        </Link>
      </nav>
    </section>
  );
}

export function HomePageContent({ model }: { model: HomeViewModel }) {
  const blog = model.entrances.find(({ id }) => id === "blog")!;
  const materials = model.entrances.find(({ id }) => id === "materials")!;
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
              <Link href="/ai-platform/map" className="atlas-button atlas-primary">
                Карта платформы <ArrowRight aria-hidden size={18} />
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
                Запустить пример <ArrowRight size={18} aria-hidden />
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
                <p className="atlas-kicker">{project.label}</p>
                <h3>
                  <Link className="hover:text-primary" href={project.item.href}>
                    {project.item.title} <ArrowUpRight aria-hidden className="inline size-5 text-primary" />
                  </Link>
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

import { ArticleArt } from "@/components/editorial/article-art";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, Play, SquareTerminal } from "lucide-react";

import { BlogFilterableList } from "@/components/editorial/blog-filterable-list";
import { DrylayDiagram } from "@/components/editorial/drylay-diagram";
import { EditorialLink } from "@/components/editorial/editorial-link";
import { ReadingJourney, SelectedReadingCards } from "@/components/editorial/selected-reading";
import { EditorialShell } from "@/components/site/editorial-shell";
import { AUTHOR_PROFILE } from "@/lib/author-profile";
import type {
  AboutViewModel,
  BlogViewModel,
  MaterialsViewModel,
  TalkSummaryViewModel,
  ExternalPublicationViewModel
} from "@/lib/content-v3/view-models";
import { siteLinks } from "@/lib/i18n";

export { HomePageContent } from "./home-page";

const frameClassName = "atlas-frame";

function ExternalEditorialLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-11 items-center gap-2 py-2 text-sm font-medium text-primary underline-offset-4 hover:underline"
    >
      {children}
      <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
      <span className="sr-only">Внешняя ссылка, откроется в новой вкладке</span>
    </a>
  );
}

function PageIntro({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header className="collection-intro atlas-frame">
      <h1 className="atlas-page-title">{title}</h1>
      <p className="atlas-lead">{children}</p>
    </header>
  );
}

export function BlogPageContent({ model }: { model: BlogViewModel }) {
  return (
    <EditorialShell currentPath="/blog">
      <PageIntro title="Блог">
        Пишу о том, как устроены AI-платформы: что происходит с запросами, где теряется время и как меняется стоимость. Здесь собрал несколько текстов, с которых можно начать.
      </PageIntro>
      <div className={`${frameClassName} pb-14 md:pb-20`}>
        <SelectedReadingCards items={model.selected ?? []} />
        <ReadingJourney items={model.journey ?? []} />
        <section aria-labelledby="blog-archive-heading" className="pt-14 md:pt-20">
          <h2 id="blog-archive-heading" className="atlas-section-title">Все тексты на сайте</h2>
          <BlogFilterableList items={model.items} />
        </section>
        <div className="mt-12 flex flex-col gap-4 panel px-5 py-6 md:flex-row md:items-center md:justify-between md:px-8">
          <p className="max-w-2xl text-base leading-7 text-muted-foreground">Новые тексты и короткие заметки — в Telegram. Статьи с сайта можно читать через RSS.</p>
          <div className="flex shrink-0 flex-wrap items-center gap-x-7">
            <ExternalEditorialLink href={siteLinks.telegram}>Читать Telegram</ExternalEditorialLink>
            <EditorialLink href="/rss.xml" className="min-h-11">Подписаться на RSS</EditorialLink>
          </div>
        </div>
      </div>
    </EditorialShell>
  );
}

function TalkSummary({ talk, featured = false }: { talk: TalkSummaryViewModel; featured?: boolean }) {
  return (
    <article data-talk={talk.entityId} data-featured-talk={featured ? "true" : undefined} className="talk-summary">
      {talk.thumbnail ? (
        <Link
          href={talk.recordingUrl ?? talk.href}
          target={talk.recordingUrl ? "_blank" : undefined}
          rel={talk.recordingUrl ? "noreferrer" : undefined}
          className="talk-image"
          aria-label={talk.recordingUrl ? `Смотреть запись «${talk.title}» в новой вкладке` : talk.title}
        >
          <Image
            src={talk.thumbnail.path}
            alt={talk.thumbnail.alt}
            width={1280}
            height={720}
            sizes={featured ? "(max-width: 767px) 100vw, 50vw" : "(max-width: 639px) 100vw, 200px"}
            priority={featured}
            loading={featured ? undefined : "lazy"}
          />
          {talk.recordingUrl ? <span aria-hidden><Play size={featured ? 19 : 15} /></span> : null}
        </Link>
      ) : null}
      <div>
        <p className="talk-meta">{talk.formatLabel} · {talk.venue} · {talk.eventDateLabel}</p>
        <h3><Link href={talk.href}>{talk.title}</Link></h3>
        <p>{talk.description}</p>
        <div className="flex flex-wrap items-center gap-x-5">
          <EditorialLink href={talk.href} className={featured ? "atlas-button atlas-primary" : "min-h-11"}>
            {`Открыть ${talk.formatLabel.toLocaleLowerCase("ru-RU")}`}
          </EditorialLink>
          {talk.recordingUrl ? <ExternalEditorialLink href={talk.recordingUrl}>Смотреть запись</ExternalEditorialLink> : null}
        </div>
      </div>
    </article>
  );
}

function MaterialsSectionTitle({ index, children }: { index: string; children: ReactNode }) {
  return (
    <h2 className="atlas-section-title flex items-baseline gap-3">
      <span aria-hidden="true" className="shrink-0 whitespace-nowrap font-mono text-xs font-medium tracking-normal text-primary">{index}</span>
      <span>{children}</span>
    </h2>
  );
}

function PublicationGroup({ id, title, publications }: {
  id: string;
  title: string;
  publications: readonly ExternalPublicationViewModel[];
}) {
  if (publications.length === 0) return null;
  return (
    <div role="group" aria-labelledby={id} className="mt-10">
      <h3 id={id} className="text-lg font-semibold tracking-[-0.02em]">{title}</h3>
      <div className="mt-4 border-t border-border">
        {publications.map((publication) => (
          <article
            key={publication.entityId}
            data-publication={publication.entityId}
            className="publication-entry"
          >
            <p className="publication-meta">
              <span>{publication.externalTypeLabel}</span>
              <span>{publication.sourceName}</span>
              <span>{publication.publishedLabel}</span>
            </p>
            <div>
              <h4 className="text-xl font-semibold leading-7 tracking-[-0.025em]">
                <a href={publication.href} target="_blank" rel="noreferrer">
                  {publication.title}<ArrowUpRight aria-hidden className="ml-2 inline size-4 text-primary" />
                  <span className="sr-only">В новой вкладке</span>
                </a>
              </h4>
              <p className="mt-3 max-w-3xl text-base leading-7 text-muted-foreground">
                {publication.excerpt}
              </p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {publication.participationLabel}
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function MaterialsPageContent({ model }: { model: MaterialsViewModel }) {
  const otherTalks = model.talks.filter((talk) => talk.entityId !== model.featuredTalk?.entityId);
  const authoredPublications = model.publications.filter((publication) => publication.externalTypeLabel === "Авторская статья");
  const otherPublications = model.publications.filter((publication) => publication.externalTypeLabel !== "Авторская статья");
  return (
    <EditorialShell currentPath="/materials">
      <PageIntro title="Материалы">
        Здесь можно посмотреть доклады, послушать разговоры с инженерами и попробовать инструменты, которые я делаю.
      </PageIntro>
      <div className={`${frameClassName} pb-14 md:pb-20`}>
        <nav aria-label="Разделы материалов" className="media-index">
          <a href="#watching"><Play size={17} aria-hidden />Смотреть</a>
          <a href="#reading"><BookOpen size={17} aria-hidden />Читать</a>
          <a href="#projects"><SquareTerminal size={17} aria-hidden />Попробовать</a>
        </nav>
        <section id="watching" className="collection-section">
          <MaterialsSectionTitle index="01">
            Выступления, интервью и подкасты
          </MaterialsSectionTitle>
          {model.featuredTalk ? (
            <div className="mt-8"><TalkSummary talk={model.featuredTalk} featured /></div>
          ) : null}
          <div className="talk-catalog">
            {otherTalks.map((talk) => <TalkSummary key={talk.entityId} talk={talk} />)}
          </div>
        </section>

        <section id="reading" className="collection-section">
          <MaterialsSectionTitle index="02">
            Публикации на внешних площадках
          </MaterialsSectionTitle>
          <PublicationGroup id="authored-publications-heading" title="Авторские статьи" publications={authoredPublications} />
          <PublicationGroup id="comment-publications-heading" title="Комментарии и интервью" publications={otherPublications} />
        </section>

        <section id="projects" className="collection-section">
          <MaterialsSectionTitle index="03">Открытые проекты</MaterialsSectionTitle>
          <div className="project-list">
            {model.projects.map((project, index) => (
              <article key={project.entityId} data-project-separator={index < model.projects.length - 1 ? "true" : undefined}>
                {project.entityId === "drylay" ? <DrylayDiagram /> : <ArticleArt id={project.entityId} />}
                <div>
                  <p className="atlas-kicker">
                    {project.typeLabel}{project.releaseLabel ? ` · ${project.releaseLabel}` : ""}
                  </p>
                  <h3><Link href={project.href}>{project.title}</Link></h3>
                  <p>{project.description}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-6">
                    <EditorialLink href={project.href} className="min-h-11">Открыть проект</EditorialLink>
                    {project.entityId === "kv-handbook" ? (
                      <ExternalEditorialLink href="https://kvhandbook.tech/ru/">kvhandbook.tech/ru</ExternalEditorialLink>
                    ) : project.entityId === "drylay" ? (
                      <ExternalEditorialLink href="https://drylay.tech/?lang=ru">drylay.tech</ExternalEditorialLink>
                    ) : null}
                    <ExternalEditorialLink href={project.repositoryUrl}>GitHub</ExternalEditorialLink>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-12 panel px-5 py-6 md:flex md:items-center md:justify-between md:gap-8 md:px-8">
          <p className="max-w-2xl text-base leading-7 text-muted-foreground">
            Если хотите обсудить доклад, интервью или совместную статью, напишите мне.
          </p>
          <a
            href={siteLinks.telegramDm}
            className="mt-4 inline-flex min-h-11 shrink-0 items-center gap-2 py-2 text-sm font-medium text-primary hover:underline md:mt-0"
          >
            Написать в Telegram <ArrowUpRight aria-hidden="true" className="size-4" />
          </a>
        </section>
      </div>
    </EditorialShell>
  );
}

const aboutSectionClassName =
  "grid gap-6 border-b border-border py-12 md:grid-cols-[minmax(12rem,0.55fr)_minmax(0,1.45fr)] md:gap-12 md:py-16";

function AboutEvidenceRow({ item }: { item: AboutViewModel["evidence"][number] }) {
  const content = (
    <>
      <span>
        <span className="block text-lg font-semibold tracking-[-0.015em] group-hover:text-primary">{item.title}</span>
        <span className="mt-1 block max-w-3xl text-base leading-6 text-muted-foreground">
          {item.description}
        </span>
      </span>
      <span className="font-mono text-xs uppercase leading-6 tracking-[0.06em] text-muted-foreground md:whitespace-nowrap md:text-right">
        {item.meta}
      </span>
    </>
  );
  const rowClassName =
    "group grid gap-2 border-b border-border py-5 md:grid-cols-[minmax(0,1fr)_auto] md:gap-8";

  if (item.linkKind === "external") {
    return (
      <a
        href={item.href}
        target="_blank"
        rel="noreferrer"
        data-about-evidence={item.entityId}
        className={rowClassName}
      >
        {content}
        <span className="sr-only">Внешняя ссылка, откроется в новой вкладке</span>
      </a>
    );
  }

  return (
    <Link href={item.href} data-about-evidence={item.entityId} className={rowClassName}>
      {content}
    </Link>
  );
}

export function AboutPageContent({ model }: { model: AboutViewModel }) {
  return (
    <EditorialShell currentPath="/about">
      <div className="border-b border-border">
        <header data-about-intro className="atlas-frame profile-header">
          <div>
            <p className="author-role"><span aria-hidden />{AUTHOR_PROFILE.role} в {AUTHOR_PROFILE.company}</p>
            <h1 className="atlas-page-title">{AUTHOR_PROFILE.name}</h1>
            <p className="atlas-lead">{AUTHOR_PROFILE.aboutIntro}</p>
            <p className="mt-5 max-w-2xl leading-7 text-muted-foreground lg:text-lg lg:leading-8">{AUTHOR_PROFILE.currentWork}</p>
            <div className="reader-actions">
              <a href={siteLinks.telegramDm} className="atlas-button atlas-primary">
                Связаться со мной <ArrowUpRight size={16} aria-hidden />
              </a>
              <Link className="atlas-button" href="/materials#watching">
                Выступления <ArrowRight size={16} aria-hidden />
              </Link>
            </div>
          </div>
          {model.photo ? (
            <figure className="profile-portrait">
              <Link href={model.photo.href} className="block overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-card">
                <Image
                  src={model.photo.path}
                  alt={model.photo.alt}
                  width={1280}
                  height={720}
                  sizes="(max-width: 767px) 100vw, 40vw"
                  className="h-full w-full object-cover object-[40%_center]"
                  priority
                />
              </Link>
              <figcaption className="mt-3 text-sm leading-6 text-muted-foreground">
                <Link href={model.photo.href} className="hover:text-primary hover:underline underline-offset-4">{model.photo.caption}</Link>
              </figcaption>
            </figure>
          ) : null}
        </header>
      </div>

      <div className={`${frameClassName} pb-14 md:pb-20`}>
        <section className={aboutSectionClassName}>
          <h2 className="text-2xl font-semibold leading-tight tracking-[-0.03em] md:text-[1.75rem]">Как я пришёл к AI Platform</h2>
          <div>
            <p className="max-w-3xl text-base leading-7 text-muted-foreground md:text-lg md:leading-8">
              {AUTHOR_PROFILE.career}
            </p>
          </div>
        </section>

        <section className={aboutSectionClassName}>
          <h2 className="text-2xl font-semibold leading-tight tracking-[-0.03em] md:text-[1.75rem]">Что я здесь собираю</h2>
          <div className="space-y-4">
            {AUTHOR_PROFILE.sitePurpose.map((paragraph) => (
              <p key={paragraph} className="max-w-3xl text-base leading-7 text-muted-foreground md:text-lg md:leading-8">
                {paragraph}
              </p>
            ))}
          </div>
        </section>

        <section className={aboutSectionClassName}>
          <h2 className="text-2xl font-semibold leading-tight tracking-[-0.03em] md:text-[1.75rem]">
            Что почитать и посмотреть
          </h2>
          <div>
            <div className="border-t border-border">
              {model.evidence.map((item) => (
                <AboutEvidenceRow key={item.entityId} item={item} />
              ))}
            </div>
            <EditorialLink href="/materials" className="mt-5 min-h-11">
              Все материалы
            </EditorialLink>
          </div>
        </section>

        <section className="panel mt-12 px-5 py-8 md:px-10 md:py-10">
          <h2 className="atlas-kicker">
            Telegram-канал «{AUTHOR_PROFILE.channelName}»
          </h2>
          <p className="mt-4 max-w-3xl text-lg leading-8 text-foreground md:text-xl md:leading-9">
            {AUTHOR_PROFILE.channelPitch}
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-7">
            <ExternalEditorialLink href={siteLinks.telegram}>Читать канал</ExternalEditorialLink>
            <a
              href={siteLinks.telegramDm}
              className="inline-flex min-h-11 items-center gap-2 py-2 text-sm font-medium text-primary hover:underline"
            >
              Написать в Telegram <ArrowUpRight aria-hidden="true" className="size-4" />
            </a>
          </div>
          <p className="mt-5 max-w-3xl border-t border-border pt-5 text-sm leading-6 text-muted-foreground">
            {AUTHOR_PROFILE.organizerNote}
          </p>
        </section>
      </div>
    </EditorialShell>
  );
}

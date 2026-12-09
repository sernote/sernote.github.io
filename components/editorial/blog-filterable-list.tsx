"use client";
import Link from "next/link";
import { useState } from "react";
import { EditorialLink } from "./editorial-link";
import type { BlogListItemViewModel } from "@/lib/content-v3/view-models";

const topicLabels: Record<string, string> = {
  inference: "Инференс",
  "prefix-cache": "Префиксный кэш",
  routing: "Маршрутизация",
  capacity: "Планирование мощности",
  "ai-agents": "ИИ-агенты",
  "kv-cache": "KV-кэш",
  "ai-platform": "ИИ-платформа",
  economics: "Экономика",
  "prompt-caching": "Кэширование промптов",
  "workload-shape": "Профиль нагрузки",
  simulation: "Моделирование"
};

function BlogEntry({ item }: { item: BlogListItemViewModel }) {
  const isArticle = item.editorialFormat === "article";
  return (
    <article className={`grid gap-3 border-b border-border md:grid-cols-[11rem_minmax(0,1fr)] md:gap-10 ${isArticle ? "py-10 md:py-12" : "py-7 md:py-8"}`}>
      <p className="flex gap-2 font-mono text-xs uppercase leading-5 tracking-[0.08em] text-muted-foreground md:flex-col md:gap-1 md:pt-2">
        <span className={isArticle ? "text-primary" : undefined}>{isArticle ? "Статья" : "Короткая заметка"}</span>
        <span aria-hidden="true" className="md:hidden">·</span>
        <span>{item.publishedLabel}</span>
      </p>
      <div className="min-w-0">
        <h3
          className={
            isArticle
              ? "max-w-4xl text-[1.75rem] font-semibold leading-[1.12] tracking-[-0.035em] md:text-[2.25rem]"
              : "max-w-3xl text-[1.35rem] font-semibold leading-[1.2] tracking-[-0.025em] md:text-[1.6rem]"
          }
        >
          <Link href={item.href} className="hover:text-primary">{item.title}</Link>
        </h3>
        <p className={`mt-4 max-w-[48rem] text-base leading-7 text-muted-foreground ${isArticle ? "md:text-lg md:leading-8" : ""}`}>
          {item.description}
        </p>
        <EditorialLink href={item.href} className="mt-3 min-h-11">
          {isArticle ? "Читать статью" : "Читать заметку"}
        </EditorialLink>
      </div>
    </article>
  );
}

export function BlogFilterableList({ items }: { items: readonly BlogListItemViewModel[] }) {
  const [format, setFormat] = useState("all");
  const [topic, setTopic] = useState("");
  const counts = new Map<string, number>();
  for (const item of items) for (const tag of item.topics ?? []) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  const topics = [...counts.keys()].sort((a,b) => counts.get(b)! - counts.get(a)!).slice(0,5);
  const filtered = items.filter(item => (format === "all" || item.editorialFormat === format) && (!topic || item.topics?.includes(topic)));
  const button = "min-h-10 border border-border px-3 text-sm aria-pressed:border-primary aria-pressed:text-primary";
  return <>
    <div aria-label="Фильтр публикаций" role="group" className="mt-5 flex flex-wrap gap-2">
      {Object.entries({ all: "Все", article: "Статьи", note: "Заметки" }).map(([id,label]) =>
        <button key={id} className={button} aria-pressed={format === id && (id !== "all" || !topic)} onClick={() => {
          setFormat(id);
          if (id === "all") setTopic("");
        }}>{label}</button>)}
      {topics.map(tag => <button key={tag} className={button} aria-pressed={topic === tag} onClick={() => setTopic(topic === tag ? "" : tag)}>{topicLabels[tag] ?? tag.replaceAll("-", " ")}</button>)}
    </div>
    <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
      {format !== "all" || topic ? `Публикаций: ${filtered.length}` : ""}
    </p>
    {filtered.map(item => <BlogEntry key={item.entityId} item={item} />)}
    {!filtered.length && <p className="py-8">По этим условиям текстов нет.</p>}
  </>;
}

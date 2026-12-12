"use client";
import Link from "next/link";
import { useState } from "react";
import { ArticleArt } from "./article-art";
import { ArrowRight } from "lucide-react";
import type { BlogListItemViewModel } from "@/lib/content-v3/view-models";

const topicLabels: Record<string, string> = {
  reliability: "Надёжность",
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
    <article className="archive-entry">
      <div>
        <p className="entry-meta">
          <span>{isArticle ? "Статья" : "Короткая заметка"}</span>
          <time dateTime={item.publishedAt}>{item.publishedLabel}</time>
        </p>
        <h3><Link href={item.href}>{item.title}</Link></h3>
        <p>{item.description}</p>
        <span className="atlas-text-link" aria-hidden>
          {isArticle ? "Читать статью" : "Читать заметку"}<ArrowRight size={16} />
        </span>
      </div>
      <ArticleArt id={item.entityId} />
    </article>
  );
}

const formats = { all: "Все", article: "Статьи", note: "Заметки" } as const;

export function BlogFilterableList({ items }: { items: readonly BlogListItemViewModel[] }) {
  const [format, setFormat] = useState("all");
  const [topic, setTopic] = useState("");
  const counts = new Map<string, number>();
  for (const item of items) {
    for (const tag of item.topics ?? []) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  const topics = [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)!).slice(0, 5);
  const filtered = items.filter((item) =>
    (format === "all" || item.editorialFormat === format) && (!topic || item.topics?.includes(topic))
  );

  return (
    <>
      <div aria-label="Фильтр публикаций" role="group" className="archive-filters">
        {Object.entries(formats).map(([id, label]) => (
          <button type="button" key={id} aria-pressed={format === id && (id !== "all" || !topic)}
            onClick={() => {
              setFormat(format === id ? "all" : id);
              if (id === "all") setTopic("");
            }}>
            {label}
          </button>
        ))}
        {topics.map((tag) => (
          <button type="button" key={tag} aria-pressed={topic === tag}
            onClick={() => setTopic(topic === tag ? "" : tag)}>
            {topicLabels[tag] ?? tag.replaceAll("-", " ")}
          </button>
        ))}
      </div>
      <p role="status" className="sr-only">Найдено публикаций — {filtered.length}</p>
      <div className="mt-6 border-t border-border">
        {filtered.map((item) => <BlogEntry key={item.entityId} item={item} />)}
        {!filtered.length && (
          <div className="py-8">
            <p>По этим условиям текстов нет.</p>
            <button type="button" className="atlas-text-link mt-3 min-h-11"
              onClick={() => { setFormat("all"); setTopic(""); }}>
              Сбросить фильтры
            </button>
          </div>
        )}
      </div>
    </>
  );
}

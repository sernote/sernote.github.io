import { chapterIds, chapterTerms, type ChapterId } from "./handbook";
import { getCanonicalUrl } from "./registry";
import type { V3Source } from "./source-core";
import { situations, type Situation } from "../experiments/platform-decisions";
import { RU_PRIMARY_NAV } from "../site-routes";

export type SearchEntry = {
  title: string;
  category: string;
  href: string;
  keywords: string;
};

const categories = {
  article: "Блог",
  talk: "Запись",
  project: "Проект",
  "platform-area": "AI Platform",
  "platform-component": "AI Platform",
  case: "Кейс"
};

const sectionTerms: Record<string, string> = {
  "/about": "Сергей Нотевский автор контакты Telegram",
  "/blog": "заметки статьи",
  "/materials": "видео подкасты выступления статьи проекты",
  "/ai-platform": "хэндбук handbook хендбук книга справочник платформа карта платформы схема платформы архитектура система",
  "/ai-platform/map": "путь запроса очередь маршрутизация TTFT задержка шлюз prefill decode трассы"
};

const caseTerms: Record<Situation, string> = {
  retries: "повторы ретраи retry storm попытки",
  "unit-cost": "цена решённой задачи экономика стоимость результата калькулятор",
  quality: "качество оценка среднее регрессия релиз выпуск возвраты eval",
  "tool-call": "повтор вызова таймаут инструменты дубли заявок идемпотентность idempotency"
};

export function getSearchEntries(source: V3Source): SearchEntry[] {
  const sections = [
    ...RU_PRIMARY_NAV.filter(({ href }) => href !== "/projects/drylay"),
    { label: "Путь запроса", href: "/ai-platform/map" }
  ];
  return [
    ...sections.map(({ label, href }) => ({ title: label, category: "Раздел", href, keywords: sectionTerms[href] ?? "" })),
    ...source.listPublic(undefined, "ru")
      .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""))
      .map((record) => {
        const external = record.type === "article" && record.kind === "external-note";
        const chapter = chapterIds.indexOf(record.entityId as ChapterId);
        const category = chapter >= 0 ? "Хэндбук · Глава " + String(chapter + 1).padStart(2, "0")
          : external ? record.sourceName ?? "Публикация" : categories[record.type];
        const keywords = [
          chapterTerms[record.entityId as ChapterId] ?? "",
          record.description,
          record.entityId,
          ...record.topics,
          ...(record.toc ?? []).map(({ title }) => typeof title === "string" ? title : ""),
          record.type === "talk" ? record.venue : "",
          record.type === "article" ? record.excerpt : ""
        ].join(" ");
        return { title: record.title, category, href: getCanonicalUrl(record), keywords };
      }),
    { title: "Оглавление хэндбука", category: "Хэндбук", href: "/ai-platform/#contents", keywords: "оглавление 26 глав 7 частей книга все главы содержание" },
    { title: "От разговора до поручения", category: "Хэндбук", href: "/ai-platform/#meeting", keywords: "сквозной пример встреча голос протокол запись" },
    { title: "Как считать метрики", category: "Хэндбук", href: "/ai-platform/#metrics", keywords: "справочник метрик расчёт формулы tpot ttft p95 goodput параллельность wer rtf sli slo recall стоимость" },
    { title: "Шаблоны для работы", category: "Хэндбук", href: "/ai-platform/#templates", keywords: "скачать набор тест версии карточка сценария шаблон проектирование API MaaS GPU решение об инциденте CSV JSONL" },
    { title: "Лаборатория", category: "Хэндбук", href: "/ai-platform/#situations", keywords: "практикум калькуляторы интерактивные эксперименты сравнение трасс" },
    ...situations.map(({ id, title, topic }) => ({
      title, category: "AI Platform · " + topic, href: "/ai-platform#" + id, keywords: caseTerms[id]
    })),
    { title: "Сравнить две трассы", category: "AI Platform", href: "/ai-platform/map#compare", keywords: "свои замеры latency TTFT тайминги длительности сравнение трасс" },
    { title: "Как связаны части платформы", category: "AI Platform", href: "/ai-platform/map/#architecture", keywords: "архитектура поиск RAG пункт 2 трассы кружка возврат качество ответа" },
    { title: "Кто за что отвечает", category: "AI Platform", href: "/ai-platform/map#responsibility", keywords: "роли владелец ответственность ownership" },
    {
      title: "kvhandbook.tech — Prefix & KV Caching Handbook",
      category: "Внешний справочник",
      href: "https://kvhandbook.tech/ru/",
      keywords: "kvhandbook kv-handbook prefix kv cache кэш кэширование книга хэндбук хендбук vllm sglang mflashkv dualpath promptpeek ap-15 usage auditor"
    }
  ];
}

export function normalizeSearch(value: string) {
  return value.toLowerCase().replaceAll("ё", "е")
    .replaceAll("кеш", "кэш")
    .replace(/cache|caching/g, "кэш")
    .replaceAll("prefix", "префикс")
    .replaceAll("inference", "инференс")
    .replace(/routing|роутинг|маршрутизаци[яиюей]/g, "маршрутизаци")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export function searchEntries(entries: SearchEntry[], query: string) {
  const phrase = normalizeSearch(query);
  if (!phrase) return entries;
  const words = phrase.split(" ");
  return entries.flatMap((entry) => {
    const title = normalizeSearch(entry.title);
    const terms = title + " " + normalizeSearch(entry.category + " " + entry.keywords);
    if (!words.every((word) => terms.includes(word))) return [];
    const rank =
      (title === phrase ? 4 : title.includes(phrase) || (entry.category === "Раздел" && terms.includes(phrase)) ? 2 : 0) +
      words.filter((word) => title.includes(word)).length;
    return [{ entry, rank }];
  }).sort((a, b) => b.rank - a.rank).map(({ entry }) => entry);
}

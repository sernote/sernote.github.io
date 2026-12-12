import { getCanonicalUrl } from "./registry";
import type { V3Source } from "./source-core";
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
  "/ai-platform": "справочник платформа",
  "/ai-platform/map": "очередь маршрутизация TTFT задержка шлюз prefill decode"
};

export function getSearchEntries(source: V3Source): SearchEntry[] {
  const sections = [
    ...RU_PRIMARY_NAV.filter(({ href }) => href !== "/projects/drylay"),
    { label: "Карта AI Platform · Путь запроса", href: "/ai-platform/map" }
  ];
  return [
    ...sections.map(({ label, href }) => ({ title: label, category: "Раздел", href, keywords: sectionTerms[href] ?? "" })),
    ...source.listPublic(undefined, "ru")
      .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""))
      .map((record) => {
        const external = record.type === "article" && record.kind === "external-note";
        const category = external ? record.sourceName ?? "Публикация" : categories[record.type];
        const keywords = [
          record.description,
          record.entityId,
          ...record.topics,
          ...(record.toc ?? []).map(({ title }) => typeof title === "string" ? title : ""),
          record.type === "talk" ? record.venue : "",
          record.type === "article" ? record.excerpt : ""
        ].join(" ");
        return { title: record.title, category, href: getCanonicalUrl(record), keywords };
      })
  ];
}

function normalize(value: string) {
  return value.toLowerCase().replaceAll("ё", "е")
    .replaceAll("кеш", "кэш")
    .replace(/cache|caching/g, "кэш")
    .replaceAll("prefix", "префикс")
    .replaceAll("inference", "инференс")
    .replace(/routing|роутинг|маршрутизаци[яиюей]/g, "маршрутизаци")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export function searchEntries(entries: SearchEntry[], query: string) {
  const phrase = normalize(query);
  if (!phrase) return entries;
  const words = phrase.split(" ");
  return entries.flatMap((entry) => {
    const title = normalize(entry.title);
    const terms = title + " " + normalize(entry.category + " " + entry.keywords);
    if (!words.every((word) => terms.includes(word))) return [];
    const rank = (title === phrase ? 4 : title.includes(phrase) ? 2 : 0) + words.filter((word) => title.includes(word)).length;
    return [{ entry, rank }];
  }).sort((a, b) => b.rank - a.rank).map(({ entry }) => entry);
}

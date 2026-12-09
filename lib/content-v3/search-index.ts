import { getCanonicalUrl } from "./registry";
import type { V3Source } from "./source-core";

export function getSearchIndex(source: V3Source) {
  return source.listLocalCanonical(undefined, "ru").map(record => ({
    title: record.title,
    description: record.description,
    href: getCanonicalUrl(record),
    category: { article: "Блог", talk: "Выступления", project: "Проекты", "platform-area": "AI Platform", "platform-component": "AI Platform", case: "AI Platform" }[record.type],
    topics: record.topics
  }));
}

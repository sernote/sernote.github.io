import { answerMetric, metricTarget, type HandbookMetric } from "./handbook-metrics";
import { findChapters, type HandbookSearchData } from "./handbook-search";
import { normalizeSearch, searchEntries, type SearchEntry } from "./search";

export type SearchScope = "site" | "book";
export type MetricLinks = Record<string, { href: string; number: string }>;
export type SearchResult = Pick<SearchEntry, "category" | "title" | "href"> & {
  snippet?: string;
  metric?: HandbookMetric;
};

function inBook(entry: SearchEntry) {
  return entry.href.startsWith("/ai-platform") ||
    entry.href === "/projects/audit-prompt-caching" ||
    entry.href === "/projects/drylay" ||
    entry.href === "/projects/kv-handbook" ||
    entry.href === "https://kvhandbook.tech/ru/";
}

function resultKey(href: string) {
  return href.replace(/\/#/, "#").replace(/^(\/ai-platform\/(?:areas|components)\/[^#]+)#.*$/, "$1");
}

export function getSearchResults(
  entries: SearchEntry[], query: string, scope: SearchScope, data?: HandbookSearchData, links?: MetricLinks
) {
  const short = searchEntries(scope === "book" ? entries.filter(inBook) : entries, query);
  if (!query.trim()) return short as SearchResult[];

  const results: SearchResult[] = [];
  const metric = answerMetric(query);
  const seen = new Set<string>();
  if (metric) {
    // Cmdk and React use the URL as the identity of the selected row. Keep it stable on a slow connection.
    const link = links?.[metric.term];
    const target = !link && data ? metricTarget(metric, data.book.flatMap(part => part.chapters), data.index) : null;
    const href = link?.href ?? target?.href ?? "/ai-platform/#metrics";
    const number = link?.number ?? target?.chapter.number;
    results.push({
      title: metric.term + " · " + metric.label,
      href,
      category: number ? "Расчёт · Глава " + number : "Расчёт",
      metric
    });
    seen.add(resultKey(href));
  }
  const matches = data ? findChapters(data.book, data.index, query) : [];
  const passages = matches.map(({ chapter, href, section, snippet }) => ({
    category: "Глава " + chapter.number + (section ? " · " + section : ""),
    href, title: chapter.title, snippet
  }));
  // A matching title (including worksheets and tools) beats mentions in the book.
  const exact = short.filter(entry => normalizeSearch(entry.title) === normalizeSearch(query));
  const candidates = scope === "site"
    ? [...exact, ...short.filter(entry => !entry.category.startsWith("Хэндбук · Глава")), ...passages, ...short]
    : [...exact, ...passages, ...short];
  for (const item of candidates) {
    const key = resultKey(item.href);
    if (seen.has(key)) continue;
    seen.add(key);
    results.push(item);
  }
  return results;
}

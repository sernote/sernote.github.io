import { expect, it } from "vitest";
import { createV3Source } from "@/lib/content-v3/source-core";
import { getSearchEntries, searchEntries } from "@/lib/content-v3/search";
import { buildHandbookIndex } from "@/lib/content-v3/handbook-index";
import { handbookMetrics, metricTarget } from "@/lib/content-v3/handbook-metrics";
import { getSearchResults } from "@/lib/content-v3/search-results";
import { actualV3Source } from "../fixtures/v3-source";

const entries = [
  { title: "Запросы в очереди", category: "Разбор", href: "/case", keywords: "маршрутизация prefix-cache drylay" },
  { title: "Тёплый KV-кэш", category: "Блог", href: "/blog/example", keywords: "инференс routing" },
  { title: "drylay", category: "Проект", href: "/projects/drylay", keywords: "симулятор" }
];
const paths = (query: string) => searchEntries(entries, query).map(({ href }) => href);

it("matches engineering terms across languages, punctuation and spelling", () => {
  expect(paths("kv CACHE")).toEqual(["/blog/example"]);
  expect(paths("теплый кеш")).toEqual(paths("Тёплый кэш"));
  expect(paths("маршрутизации")).toEqual(paths("routing"));
  expect(paths("префикс кэш")).toEqual(["/case"]);
  expect(paths("inference роутинг")).toEqual(["/blog/example"]);
});

it("ranks the direct destination ahead of mentions without changing the initial order", () => {
  expect(paths("DRYLAY")).toEqual(["/projects/drylay", "/case"]);
  expect(paths("  ")).toEqual(["/case", "/blog/example", "/projects/drylay"]);
  expect(paths("симулятор очередь")).toEqual([]);
});

it("links engineering questions to the interactive example or working sheet", () => {
  const index = getSearchEntries(createV3Source([]));
  for (const [query, href] of [
    ["справочник метрик", "/ai-platform/#metrics"],
    ["цена решенной задачи", "/ai-platform#unit-cost"],
    ["повторы нагрузка", "/ai-platform#retries"],
    ["возвраты", "/ai-platform#quality"],
    ["идемпотентность", "/ai-platform#tool-call"],
    ["свои замеры", "/ai-platform/map#compare"],
    ["ответственность", "/ai-platform/map#responsibility"],
    ["карточка сценария", "/ai-platform/#templates"],
    ["лаборатория", "/ai-platform/#situations"]
  ]) {
    expect(searchEntries(index, query)[0]?.href).toBe(href);
  }
});

it("keeps a single selectable calculation at the same URL while the passage index loads", () => {
  const entries = getSearchEntries(actualV3Source);
  const data = buildHandbookIndex();
  const chapters = data.book.flatMap(part => part.chapters);
  for (const scope of ["site", "book"] as const) {
    for (const metric of handbookMetrics) {
      const query = metric.term === "TTFT" ? "ttft p95" : metric.term;
      const { href, chapter } = metricTarget(metric, chapters, data.index);
      const links = { [metric.term]: { href, number: chapter.number } };
      const before = getSearchResults(entries, query, scope, undefined, links);
      const after = getSearchResults(entries, query, scope, data, links);
      expect(before[0]).toEqual(after[0]);
      expect(before[0].href).toBe(href);
      for (const rows of [before, after, getSearchResults(entries, query, scope)]) {
        expect(rows.filter(item => item.metric)).toHaveLength(1);
        expect(new Set(rows.map(item => item.href)).size).toBe(rows.length);
      }
    }
  }
});

it("shares calculations and full-text destinations across the two search scopes", () => {
  const entries = getSearchEntries(actualV3Source);
  const data = buildHandbookIndex();
  expect(entries.some(item => item.title === "Когда нужна платформа?")).toBe(false);
  expect(entries.filter(item => item.title === "Шаблоны для работы")).toHaveLength(1);
  for (const scope of ["site", "book"] as const) {
    expect(getSearchResults(entries, "Шаблоны для работы", scope, data)[0].href).toBe("/ai-platform/#templates");
    for (const query of ["TTFT p95", "p95 TTFT", "как посчитать p95 TTFT?"]) {
      const [hit] = getSearchResults(entries, query, scope, data);
      expect(hit.metric?.example).toContain("92-м месте");
      expect(hit.href).toMatch(/^\/ai-platform\/areas\/inference-plane\/#.+/);
    }
    for (const query of ["кеш", "кэш", "cache"]) {
      const results = getSearchResults(entries, query, scope, data);
      expect(results[0].metric?.chapter).toEqual("prefix-cache");
      expect(results[0].metric?.example).toContain("81,8%");
      expect(new Set(results.map(item => item.href)).size).toBe(results.length);
    }
    expect(getSearchResults(entries, "bytes_per_token", scope, data).some(result =>
      result.href.startsWith("/ai-platform/components/batching/#") && result.snippet?.includes("bytes_per_token"))).toBe(true);
    expect(getSearchResults(entries, "стоимость результата", scope)[0].metric).toBeTruthy();
    expect(getSearchResults(entries, "карта платформы", scope, data)[0]?.href).toBe("/ai-platform");
    expect(getSearchResults(entries, "схема платформы", scope, data)[0]?.href).toBe("/ai-platform");
    expect(getSearchResults(entries, "оглавление", scope, data)[0]?.href).toBe("/ai-platform/#contents");
    expect(getSearchResults(entries, "путь запроса", scope, data)[0]?.href).toBe("/ai-platform/map");
    const kvResults = getSearchResults(entries, "kvhandbook", scope, data).map(({ href }) => href);
    expect(kvResults).toContain("https://kvhandbook.tech/ru/");
    expect(kvResults).toContain("/projects/kv-handbook");
    expect(getSearchResults(entries, "MFlashKV", scope, data).map(({ href }) => href)).toContain("https://kvhandbook.tech/ru/");
  }
});

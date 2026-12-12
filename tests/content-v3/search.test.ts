import { expect, it } from "vitest";
import { searchEntries } from "@/lib/content-v3/search";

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

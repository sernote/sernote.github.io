import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { actualV3Source } from "../fixtures/v3-source";
import { handbookMetrics } from "../../lib/content-v3/handbook-metrics";
import { getHandbook } from "../../lib/content-v3/handbook";
import { PlatformMap } from "../../components/ai-platform/platform-map";
import { activeBookPart } from "../../components/ai-platform/handbook-location";
import {
  AiPlatformMapPageContent,
  AiPlatformPageContent,
  AiPlatformReferencePage
} from "../../components/pages/v31-ai-platform-pages";
import { getPlatformLandingViewModel } from "../../lib/content-v3/view-models";
import type {
  PlatformMapViewModel,
  ReferenceBreadcrumbItemViewModel,
  ReferenceDetailViewModel
} from "../../lib/content-v3/view-models";

describe("Book section tracking", () => {
  const parts = [
    { id: "quality-lifecycle", top: -180 },
    { id: "operations-economics", top: 336 },
    { id: "security-ownership", top: 861 }
  ];

  it("keeps the clicked heading when two anchors share the same bottom scroll position", () => {
    expect(activeBookPart(parts, 165, true, "security-ownership")).toBe("security-ownership");
    expect(activeBookPart(parts, 165, true, "operations-economics")).toBe("operations-economics");
  });

  it("uses the last part after manual scrolling and ignores obsolete fragments", () => {
    expect(activeBookPart(parts, 165, true, "contents")).toBe("security-ownership");
    expect(activeBookPart(parts, 165, true, "quality-lifecycle")).toBe("security-ownership");
    expect(activeBookPart(parts, 165, false, "security-ownership")).toBe("quality-lifecycle");
    expect(activeBookPart([], 165, false, null)).toBeUndefined();
  });
});

const mapModel: PlatformMapViewModel = Object.freeze({
  areas: Object.freeze(
    [
      ["strategy-boundaries", "01", "Strategy & Boundaries", "Запланировано", null],
      ["control-plane", "02", "Control Plane", "Запланировано", null],
      ["inference-plane", "03", "Inference Plane", "Опубликовано", "/ai-platform/areas/inference-plane"],
      ["context-agent-runtime", "04", "Context & Agent Runtime", "Запланировано", null],
      ["quality-lifecycle", "05", "Quality & Lifecycle", "Запланировано", null],
      ["operations-economics", "06", "Operations & Economics", "Запланировано", null],
      ["security-ownership", "07", "Security & Ownership", "Запланировано", null]
    ].map(([entityId, index, title, statusLabel, href]) =>
      Object.freeze({
        entityId: entityId as string,
        index: index as string,
        title: title as string,
        purpose: `Назначение области ${title as string}.`,
        mapBoundary: `Граница ответственности ${title as string}.`,
        statusLabel: statusLabel as "Опубликовано" | "Запланировано",
        href: href as string | null
      })
    )
  ),
});

const landingModel = getPlatformLandingViewModel(actualV3Source);

const primaryArea: ReferenceBreadcrumbItemViewModel = Object.freeze({
  entityId: "inference-plane",
  contentType: "platform-area",
  slug: "inference-plane",
  title: "Inference Plane",
  description: "Исполнение model workloads.",
  meta: "Область AI Platform",
  href: "/ai-platform/areas/inference-plane",
  linkKind: "internal"
});

const referenceModel: ReferenceDetailViewModel = Object.freeze({
  entityId: "prefix-cache",
  contentType: "platform-component",
  title: "Prefix Cache",
  description: "Как повторно использовать общую часть запроса.",
  href: "/ai-platform/components/prefix-cache",
  typeLabel: "Компонент AI Platform",
  reviewStatus: "reviewed",
  reviewedAt: "2026-07-22",
  reviewedLabel: "22 июля 2026 года",
  publishedAt: "2026-07-22",
  updatedAt: "2026-07-22",
  purpose: "Сократить повторный prefill.",
  boundary: "Не ускоряет decode.",
  applicability: "Повторяемый префикс.",
  limitations: "Без обещания hit rate.",
  sources: Object.freeze([
    Object.freeze({ title: "vLLM", url: "https://docs.vllm.ai/", verifiedAt: "2026-07-22", verifiedLabel: "22 июля 2026 года" })
  ]),
  primaryArea,
  parentComponent: null,
  parentComponentPrimaryAreaId: null,
  related: Object.freeze([primaryArea]),
  isSynthetic: false
});

const book = getHandbook(actualV3Source);
const destinations = Object.fromEntries(handbookMetrics.map(metric => {
  const chapter = book.flatMap(part => part.chapters).find(chapter => chapter.id === metric.chapter)!;
  return [metric.term, { chapter, href: chapter.href + "/#example" }];
}));
function Reference({ model, children }: { model: ReferenceDetailViewModel; children?: ReactNode }) {
  return createElement(AiPlatformReferencePage, { model, book }, children);
}

function count(html: string, pattern: RegExp): number {
  return html.match(pattern)?.length ?? 0;
}

describe("v3.1 AI Platform landing", () => {
  it("opens on the engineering map with direct access to the handbook and the request trace", () => {
    const html = renderToStaticMarkup(createElement(AiPlatformPageContent, { model: landingModel, book, destinations }));
    expect(count(html, /<main\b/g)).toBe(1);
    expect(count(html, /<h1\b/g)).toBe(1);
    const hero = html.slice(html.indexOf('data-platform-hero'), html.indexOf('data-manual='));
    expect(hero).toContain('href="#contents"');
    expect(hero).toContain('href="/ai-platform/map"');
    expect(hero).not.toMatch(/data-write-replay|repeat-key|вторая\s+задача|глагол\s+на\s+кнопке/iu);
    expect(hero).toContain('data-system-map=""');
    expect(hero).toContain("980 мс");
    expect(hero).toContain("700 мс");
    expect(hero).toContain("280 мс");
    expect(hero).toContain("До конца prefill");
    expect(hero).not.toMatch(/>Роутер<|>Функции</u);
    expect(html).not.toContain("data-fabric=");
    expect(html).not.toMatch(/data-platform-question=|data-vertical-node=|platform-drylay|platform-reading/);
    expect(html).toContain('href="/ai-platform/map"');
    expect(html).toContain('href="/blog/ai-platform-before-gpu"');
    expect(html.indexOf('id="situations"')).toBeLessThan(html.indexOf('id="contents"'));
    const lab = html.slice(0, html.indexOf('id="contents"'));
    for (const path of ["/ai-platform/map/#request", "/ai-platform/map/#compare", "/ai-platform/map/#architecture",
      "/ai-platform/components/prefix-cache/#experiment", "/ai-platform/cases/agent-session-cache-reuse/#tool-order",
      "/ai-platform/components/drylay-experiment"]) {
      expect(lab.replaceAll('/#', '#')).toContain('href="' + path.replace('/#', '#') + '"');
    }
    const third = html.slice(html.indexOf('id="inference-plane"'), html.indexOf('id="context-agent-runtime"'));
    expect(third).toContain('href="/ai-platform/cases/agent-session-cache-reuse"');
    expect(third).toContain('href="/projects/audit-prompt-caching"');
    expect(html).not.toContain("Запланировано");
  });

  it("pre-renders a diagnosis and two real chapter destinations for each selectable node", () => {
    const html = renderToStaticMarkup(createElement(AiPlatformPageContent, { model: landingModel, book, destinations }));
    const nodes = new Map([
      ["search", ["retrieval", "embeddings"]],
      ["agent", ["context-agent-runtime", "security-ownership"]],
      ["tools", ["tool-execution", "quality-lifecycle"]],
      ["limits", ["admission", "workload"]],
      ["gateway", ["control-plane", "rollout"]],
      ["router", ["prefix-cache", "drylay-experiment"]],
      ["cache", ["batching", "prefix-cache"]],
      ["inference", ["inference-plane", "batching"]],
      ["queue", ["inference-plane", "capacity"]]
    ]);
    const chapters = book.flatMap(part => part.chapters);
    const controls = html.match(/<input[^>]+name="platform-node"[^>]+>/g) ?? [];
    expect(controls).toHaveLength(nodes.size);
    expect(controls.filter(input => input.includes('checked=""'))).toHaveLength(1);
    for (const [id, ids] of nodes) {
      const radio = controls.find(item => item.includes(`value="${id}"`));
      expect(radio).toContain(`aria-controls="inspect-${id}"`);
      const detail = html.match(new RegExp(`<section id="inspect-${id}"[^]*?</section>`))?.[0] ?? "";
      expect(detail, id).toContain("<h2");
      expect(count(detail, /<p\b/g)).toBeGreaterThanOrEqual(2);
      expect(count(detail, /<a\b/g)).toBe(2);
      for (const slug of ids) {
        const chapter = chapters.find(item => item.id === slug)!;
        expect(detail).toContain(`href="${chapter.href}"`);
        expect(detail).toContain(chapter.title);
      }
    }
  });

  it("exports the actual book in order with no client interaction", () => {
    const html = renderToStaticMarkup(createElement(AiPlatformPageContent, { model: landingModel, book, destinations }));
    const outline = [...html.matchAll(/data-chapter="([^"]+)"/g)].map(match => match[1]);
    expect(outline).toEqual(book.flatMap(part => part.chapters.map(item => item.id)));
    for (const section of ["contents", "meeting", "metrics", "templates", "situations"]) {
      expect(html).toContain('id="' + section + '"');
      expect(html).toContain('href="#' + section + '"');
    }
    expect(count(html, /data-metric=/g)).toBe(12);
    expect(html).toContain('data-metric="TPOT"');
    for (const file of ["ai-scenario.md", "ai-costs.csv", "ai-migration.md", "ai-incident.md", "ai-evals.jsonl", "ai-release.md"]) {
      expect(html).toContain('download="' + file + '"');
      expect(existsSync("public/files/" + file)).toBe(true);
    }
  });

  it("pre-renders all four exercises, chapter links and the scenario worksheet", () => {
    const html = renderToStaticMarkup(createElement(AiPlatformPageContent, { model: landingModel, book, destinations }));
    for (const id of ["retries", "unit-cost", "quality", "tool-call"]) {
      expect(html).toContain(`href="#${id}"`);
      expect(html).toContain(`id="${id}"`);
      expect(html).toMatch(new RegExp(`<article[^>]+data-lab="${id}"`));
    }
    expect(count(html, /data-active="true"/g)).toBe(1);
    expect(html.replaceAll("\u00a0", " ")).toContain("Операторы приняли 72 из 100 ответов по возвратам. Для выпуска нужно хотя бы 90. Эта версия не прошла проверку.");
    for (const slug of ["components/retries", "components/tool-execution", "areas/quality-lifecycle", "components/unit-economics"]) {
      expect(html.slice(0, html.indexOf('id="contents"'))).toContain('href="/ai-platform/' + slug + '"');
    }
    for (const id of ["retries", "unit-economics", "tool-execution", "quality-lifecycle"]) {
      const chapter = book.flatMap(part => part.chapters).find(item => item.id === id)!;
      expect(html).toContain(`Глава ${chapter.number} · ${chapter.title}`);
    }
    expect(html).toContain('download="ai-scenario.md"');
    expect(readFileSync("public/files/ai-scenario.md", "utf-8")).toContain("Учебный пример");
  });

  it("omits empty optional blocks and keeps workflow labels out of the reading path", () => {
    const html = renderToStaticMarkup(createElement(AiPlatformPageContent, {
      model: { ...landingModel, pool: null, introduction: null }, book, destinations
    }));
    expect(html).not.toContain('href="/blog/hybrid-reasoners-in-production"');
    expect(html).not.toContain('href="/blog/ai-platform-before-gpu"');
    expect(html).not.toContain("Нужна проверка");
    expect(html).toContain('href="/projects/audit-prompt-caching"');
  });
});

describe("AI Platform request map", () => {
  it("answers seven ownership questions with one link to an available chapter", () => {
    const html = renderToStaticMarkup(createElement(PlatformMap, { model: mapModel, book }));
    expect(count(html, /data-platform-area=/g)).toBe(7);
    expect(html).toMatch(/href="\/ai-platform\/?#templates"/);
    expect(count(html, /<summary>/g)).toBe(7);
    expect(count(html, /data-area-link=/g)).toBe(1);
    expect(count(html, /data-area-status="Опубликовано"/g)).toBe(1);
    expect(html).not.toContain("Запланировано");
  });

  it("exports a readable first trace alongside scenario and stage controls", () => {
    const html = renderToStaticMarkup(createElement(AiPlatformMapPageContent, { model: mapModel, book }));
    expect(html).toContain("Путь запроса");
    expect(html).toContain('data-fabric=""');
    expect(count(html, /href="\?trace=\w+&amp;step=\w+#request"/g)).toBe(3);
    expect(html).toContain('id="request"');
    expect(html).toContain("Учебные данные");
    expect(count(html, /data-step=/g)).toBe(7);
    expect(html).toContain("TTFT 300 мс");
    expect(html).toContain("Весь ответ <b>1,5 с</b>");
    expect(count(html, /aria-pressed=/g)).toBe(11);
    expect(count(html, /aria-pressed="true"/g)).toBe(2);
    expect(html).toContain("Холодный кэш");
    expect(html).toContain('href="#request"');
    expect(html).toContain('href="#compare"');
    expect(html).toContain('id="compare"');
    expect(html).toContain('id="responsibility"');
    expect(html).toContain('id="architecture"');
    expect(html).toContain("Следующий шаг · качество ответа");
    expect(html).toContain("Хэндбук AI Platform");
    expect(html).toMatch(/href="\/ai-platform\/?#contents"/);
    expect(html).toMatch(/href="\/ai-platform\/?#situations"/);
    expect(count(html, /data-trace-index=/g)).toBe(4);
    expect(count(html, /data-missing="true"/g)).toBe(3);
    expect(html).toContain('href="/ai-platform/components/retrieval"');
    expect(html).toContain("Команда инференса");
    expect(html).toContain("Разработчик агента и владелец инструмента");
    expect(count(html, /inputMode="decimal"/gi)).toBe(14);
    expect(html).toContain("Б − А");
    expect(html).toContain('href="/projects/drylay#first-dry-test"');
    expect(html).toContain('href="/ai-platform"');
  });
});

describe("v3.1 AI Platform reference shells", () => {
  it("differentiates area, component and case while sharing review evidence", () => {
    const variants = [
      { ...referenceModel, entityId: "inference-plane", contentType: "platform-area" as const, typeLabel: "Область AI Platform" as const, href: "/ai-platform/areas/inference-plane", primaryArea: null },
      referenceModel,
      { ...referenceModel, entityId: "agent-session-cache-reuse", contentType: "case" as const, typeLabel: "Синтетический кейс" as const, href: "/ai-platform/cases/agent-session-cache-reuse", isSynthetic: true }
    ];
    const html = variants.map((model) =>
      renderToStaticMarkup(createElement(Reference, { model }, createElement("h2", null, "Содержание")))
    );

    expect(html[0]).toContain('href="/ai-platform/map/#compare"');
    expect(html[1]).toContain('href="#experiment"');
    expect(html[2]).toContain('href="#tool-order"');
    expect(html[0]).toContain('data-reference-type="platform-area"');
    expect(html[0]).not.toContain('aria-label="Назначение и граница"');
    expect(html[1]).toContain('data-reference-type="platform-component"');
    expect(html[1]).not.toContain('aria-label="Назначение и граница"');
    expect(html[2]).toContain('data-reference-type="case"');
    expect(html[2]).not.toContain('aria-label="Назначение и граница"');
    for (const output of html) {
      const text = output.replace(/<[^>]+>/g, "");
      expect(text).toContain("Автор · Сергей Нотевский");
      expect(text).toContain("Когда пригодится");
      expect(text).toContain("Что учесть");
      expect(text).toContain("Источники и куда дальше");
      expect(output).not.toMatch(/reader-footer|related-reference-heading/);
      expect(output).toContain('class="reader-sequence"');
      expect(count(output, /data-related-reference=/g)).toBeLessThanOrEqual(4);
    }
  });

  it("keeps the publication link without the corporate byline inside the handbook", () => {
    const href = "https://example.org/articles/one";
    const html = renderToStaticMarkup(createElement(Reference, {
      model: {
        ...referenceModel,
        related: [{
          entityId: "external-article", contentType: "article", linkKind: "external", href,
          title: "Исходная статья", description: "Материал автора", meta: "Издание · блог компании · внешний материал"
        }]
      }
    }));
    expect(html).toContain('href="' + href + '"');
    expect(html).toContain("example.org · внешний материал");
    expect(html).not.toContain("блог компании");
  });

  it("links chapters across part boundaries and distinguishes related reading", () => {
    const html = renderToStaticMarkup(createElement(Reference, {
      model: { ...referenceModel, entityId: "drylay-experiment", href: "/ai-platform/components/drylay-experiment" }
    }));
    expect(html).toContain("Глава 13 из 26");
    expect(html).toContain('aria-label="Главы хэндбука"');
    expect(html).toMatch(/<a(?=[^>]+rel="prev")(?=[^>]+href="\/ai-platform\/components\/async-jobs")/);
    expect(html).toMatch(/<a(?=[^>]+rel="next")(?=[^>]+href="\/ai-platform\/areas\/context-agent-runtime")/);
    expect(html).not.toContain('data-related-reference="async-jobs"');
  });

  it("shows update and source dates without editorial review alerts", () => {
    const html = renderToStaticMarkup(createElement(Reference, {
      model: { ...referenceModel, updatedAt: "2026-12-12", reviewStatus: "stale" }
    }));
    expect(html).toContain("12 декабря 2026 года");
    expect(html).toContain("22 июля 2026 года");
    expect(html).not.toMatch(/Нужна (повторная )?проверка|review cycle|Проверено/i);
  });

  it("places the synthetic disclosure before the case title", () => {
    const html = renderToStaticMarkup(
      createElement(Reference, {
        model: {
          ...referenceModel,
          entityId: "agent-session-cache-reuse",
          contentType: "case",
          typeLabel: "Синтетический кейс",
          href: "/ai-platform/cases/agent-session-cache-reuse",
          isSynthetic: true
        }
      })
    );
    expect(count(html, /Синтетический кейс/g)).toBe(1);
    expect(html.indexOf("Синтетический кейс")).toBeLessThan(
      html.indexOf('<h1 id="reference-detail-title"')
    );
  });
});

describe("v3.1 AI Platform route generation", () => {
  it.each([
    ["areas", "area", "platform-area"],
    ["components", "component", "platform-component"],
    ["cases", "case", "case"]
  ] as const)("keeps the %s exemplar source-generated", (segment, param, type) => {
    const routePath = join(process.cwd(), `app/(en)/ai-platform/${segment}/[${param}]/page.tsx`);
    expect(existsSync(routePath)).toBe(true);
    const source = readFileSync(routePath, "utf8");
    expect(source).toContain("dynamicParams = false");
    expect(source).toMatch(new RegExp(`generateParams\\(\"${type}\", \\"ru\\"\\)`));
    expect(source).toContain("AiPlatformReferencePage");
  });
});

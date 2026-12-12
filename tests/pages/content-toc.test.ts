import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { ContentToc } from "../../components/editorial/content-toc";

it("links top-level compiled anchors without inventing slugs", () => {
  const html = renderToStaticMarkup(createElement(ContentToc, { toc: [
    { title: "Метрики", url: "#метрики-2", depth: 2 },
    { title: "Подробности", url: "#details", depth: 3 }
  ] }));
  expect(html).toContain('href="#метрики-2"');
  expect(html).not.toContain('href="#details"');
  const numberClasses = html.match(/<span aria-hidden="true" class="([^"]*)">01<\/span>/)?.[1].split(/\s+/);
  expect(numberClasses).toContain("shrink-0");
  expect(numberClasses).toContain("whitespace-nowrap");
  expect(html).toContain('aria-label="В этой статье"');
});
it("omits empty navigation", () => {
  expect(renderToStaticMarkup(createElement(ContentToc, {}))).toBe("");
});


it("starts collapsed on mobile with a control pointing to the compiled list", () => {
  const html = renderToStaticMarkup(createElement(ContentToc, { toc: [
    { title: "Метрики", url: "#метрики-2", depth: 2 },
    { title: "Подробности", url: "#details", depth: 3 }
  ] }));
  const listId = html.match(/aria-controls="([^"]+)"/)?.[1];
  expect(html).toContain('aria-expanded="false"');
  expect(html).toContain('aria-label="Содержание"');
  expect(listId).toBeTruthy();
  expect(html).toContain(`<ol id="${listId}"`);
  expect(html).toContain('href="#метрики-2"');
  expect(html).not.toContain('href="#details"');
});

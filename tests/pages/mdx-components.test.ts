import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { getMDXComponents } from "../../components/mdx";

it.each([
  [undefined, "Скопировать код", "Скопировать ссылку на раздел", "Прокручиваемая таблица"],
  ["en", "Copy Text", "Copy Anchor Link", "Scrollable table"],
] as const)("renders accessible MDX controls for locale %s", (locale, code, anchor, table) => {
  const components = getMDXComponents(undefined, locale);
  expect(renderToStaticMarkup(createElement<{ children?: string }>(components.pre, {}, "example")))
    .toContain(`aria-label="${code}"`);
  expect(renderToStaticMarkup(createElement(components.h2, { id: "example" }, "Example")))
    .toContain(`aria-label="${anchor}"`);

  const wrapper = renderToStaticMarkup(createElement(components.table, {})).split(">")[0];
  expect(wrapper).toContain('role="region"');
  expect(wrapper.toLowerCase()).toContain('tabindex="0"');
  expect(wrapper).toContain(`aria-label="${table}"`);
});

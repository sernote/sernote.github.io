import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { ToolOrderLab } from "@/components/tools/tool-order-lab";
import stable from "@/evidence/v3/agent-session-cache-reuse/step-stable.json";
import drift from "@/evidence/v3/agent-session-cache-reuse/step-drift.json";

it("only changes tool order and shows the compact JSON byte prefix", () => {
  expect({ ...stable, tools: [...stable.tools].reverse() }).toEqual(drift);
  const left = Buffer.from(JSON.stringify(stable));
  const right = Buffer.from(JSON.stringify(drift));
  expect(left.length).toBe(687);
  expect(left.findIndex((byte, index) => byte !== right[index])).toBe(370);
  const html = renderToStaticMarkup(createElement(ToolOrderLab));
  expect(html).toContain("370 из 687 байт");
});

it("offers the exact two source-controlled fixtures, without exposing the local execution log", () => {
  const html = renderToStaticMarkup(createElement(ToolOrderLab));
  const links = [...html.matchAll(/href="data:application\/json;charset=utf-8,([^"]+)" download="([^"]+)"/g)];
  expect(links.map((link) => link[2])).toEqual(["step-stable.json", "step-drift.json"]);
  for (const [, data, filename] of links) {
    expect(decodeURIComponent(data)).toEqual(readFileSync(`evidence/v3/agent-session-cache-reuse/${filename}`, "utf8"));
  }
  expect(html).not.toContain("/private/tmp");
});

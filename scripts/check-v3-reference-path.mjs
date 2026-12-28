import { existsSync, readFileSync } from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";

const exportRoot = resolve(process.argv[2] ?? "out");

function isWithinExportRoot(absolutePath) {
  const relativePath = relative(exportRoot, absolutePath);
  return relativePath === "" || (!relativePath.startsWith("..") && !isAbsolute(relativePath));
}

const pages = Object.freeze({
  home: "index.html",
  landing: "ai-platform/index.html",
  map: "ai-platform/map/index.html",
  area: "ai-platform/areas/inference-plane/index.html",
  component: "ai-platform/components/prefix-cache/index.html",
  case: "ai-platform/cases/agent-session-cache-reuse/index.html",
  project: "projects/audit-prompt-caching/index.html"
});

const transitions = Object.freeze([
  ["home", "/ai-platform"],
  ["home", "/ai-platform/#contents"],
  ["home", "/ai-platform/map"],
  ["home", "/ai-platform/#situations"],
  ["home", "/ai-platform/#metrics"],
  ["home", "/projects/drylay/#first-dry-test"],
  ["landing", "/ai-platform/map"],
  ["landing", "#situations"],
  ["landing", "#contents"],
  ["landing", "/ai-platform/map/#compare"],
  ["landing", "/ai-platform/components/prefix-cache/#experiment"],
  ["landing", "/ai-platform/cases/agent-session-cache-reuse/#tool-order"],
  ["landing", "/ai-platform/components/drylay-experiment"],
  ["landing", "/ai-platform/areas/inference-plane"],
  ["landing", "/ai-platform/components/prefix-cache"],
  ["landing", "/ai-platform/cases/agent-session-cache-reuse"],
  ["landing", "/projects/audit-prompt-caching"],
  ["map", "/ai-platform"],
  ["map", "#request"],
  ["map", "#compare"],
  ["map", "#architecture"],
  ["map", "#responsibility"],
  ["map", "/ai-platform/#contents"],
  ["map", "/ai-platform/areas/inference-plane"],
  ["area", "/ai-platform/map"],
  ["area", "/ai-platform/components/prefix-cache"],
  ["component", "/ai-platform/areas/inference-plane"],
  ["component", "/ai-platform/cases/agent-session-cache-reuse"],
  ["component", "/projects/audit-prompt-caching"],
  ["case", "/ai-platform/components/prefix-cache"],
  ["case", "/projects/audit-prompt-caching"],
  ["project", "/ai-platform/components/prefix-cache"]
]);

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasExactLink(html, target) {
  const hashIndex = target.indexOf("#");
  if (hashIndex > 0) {
    const base = escapeRegExp(target.slice(0, hashIndex).replace(/\/$/, ""));
    const fragment = escapeRegExp(target.slice(hashIndex));
    return new RegExp(
      `<a\\b[^>]*\\bhref\\s*=\\s*["']${base}/?${fragment}["'][^>]*>`,
      "i"
    ).test(html);
  }
  const escapedTarget = escapeRegExp(target);
  return new RegExp(
    `<a\\b[^>]*\\bhref\\s*=\\s*["']${escapedTarget}/?["'][^>]*>`,
    "i"
  ).test(html);
}

const failures = [];
const htmlByPage = new Map();

for (const [page, relativePath] of Object.entries(pages)) {
  const absolutePath = resolve(exportRoot, relativePath);
  if (!isWithinExportRoot(absolutePath)) {
    failures.push(`unsafe export path: ${relativePath}`);
    continue;
  }
  if (!existsSync(absolutePath)) {
    failures.push(`missing export file: ${relativePath}`);
    continue;
  }
  htmlByPage.set(page, readFileSync(absolutePath, "utf8"));
}

for (const [from, target] of transitions) {
  const html = htmlByPage.get(from);
  if (html !== undefined && !hasExactLink(html, target)) {
    failures.push(`missing transition from ${from} to ${target}`);
  }
}

const homeHtml = htmlByPage.get("home");
if (homeHtml !== undefined) {
  const hero = homeHtml.match(/<section\b[^>]*class=["'][^"']*\bauthor-hero\b[^"']*["'][^>]*>[\s\S]*?<\/section>/i)?.[0] ?? "";
  if (!/<a\b(?=[^>]*\bclass=["'][^"']*\batlas-primary\b[^"']*["'])(?=[^>]*\bhref=["']\/ai-platform\/?["'])[^>]*>/i.test(hero)) {
    failures.push("home hero primary CTA must link to /ai-platform");
  }
}

const mapHtml = htmlByPage.get("map");
if (mapHtml !== undefined) {
  const mapHeader = mapHtml.match(/<header\b[^>]*class=["'][^"']*\bplatform-map-heading\b[^"']*["'][^>]*>[\s\S]*?<\/header>/i)?.[0] ?? "";
  if (!hasExactLink(mapHeader, "/ai-platform")) {
    failures.push("map header must include a direct return link to /ai-platform");
  }
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`V3 reference path audit: ${failure}`);
  process.exitCode = 1;
} else {
  console.log(
    `V3 reference path audit passed: ${Object.keys(pages).length} files, ${transitions.length} transitions`
  );
}

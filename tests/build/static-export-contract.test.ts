import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";

const ORIGIN = "https://notevskii.tech";
const roots: string[] = [];

type PageSpec = {
  lang?: string | null;
  title?: string | null;
  description?: string | null;
  canonical?: string | string[] | null;
  robots?: string | null;
  head?: string;
  skipLinks?: number;
  mains?: number;
  body?: string;
};

function page(spec: PageSpec): string {
  const {
    lang = "ru",
    title = "Заголовок",
    description = "Описание страницы.",
    canonical = null,
    robots = null,
    head = "",
    skipLinks = 1,
    mains = 1,
    body = ""
  } = spec;
  const canonicals = canonical === null ? [] : Array.isArray(canonical) ? canonical : [canonical];
  const langAttr = lang === null ? "" : ` lang="${lang}"`;
  const titleTag = title === null ? "" : `<title>${title}</title>`;
  const descTag =
    description === null ? "" : `<meta name="description" content="${description}">`;
  const robotsTag = robots === null ? "" : `<meta name="robots" content="${robots}">`;
  const canonicalTags = canonicals.map((c) => `<link rel="canonical" href="${c}">`).join("");
  const skip = Array.from({ length: skipLinks }, () => `<a href="#main-content" class="skip-link">skip</a>`).join("");
  const mainOpen = Array.from({ length: mains }, () => `<main id="main-content" tabindex="-1">`).join("");
  const mainClose = Array.from({ length: mains }, () => `</main>`).join("");
  return `<!doctype html><html${langAttr}><head><meta charset="utf-8">${titleTag}${descTag}${robotsTag}${canonicalTags}${head}</head><body>${skip}${mainOpen}${body}${mainClose}</body></html>`;
}

function keep(route: string, body = ""): string {
  const canonical = route === "/" ? `${ORIGIN}/` : `${ORIGIN}${route}/`;
  return page({ canonical, body });
}

function alias(destination: string, body?: string): string {
  const canonical = destination === "/" ? `${ORIGIN}/` : `${ORIGIN}${destination}/`;
  const local = destination === "/" ? "/" : `${destination}/`;
  return page({
    canonical,
    robots: "noindex, follow",
    head: `<meta http-equiv="refresh" content="0; url=${local}">`,
    body: body ?? `<a href="${local}">go</a>`
  });
}

function archivePage(source: string, archiveTarget: string): string {
  return page({
    canonical: `${ORIGIN}${source}/`,
    robots: "noindex, follow",
    body: `<div data-archive="true"><strong>Архив</strong><time datetime="2026-08-02">2026-08-02</time><a href="${archiveTarget}/">Актуальный раздел</a></div>`
  });
}

const AUXILIARY = ["404.html", "404/index.html", "_not-found/index.html"];

const jsonLdScript = (obj: unknown) =>
  `<script type="application/ld+json">${JSON.stringify(obj)}</script>`;

/** Files for a complete, internally consistent minimal export. */
function validFiles(): Record<string, string> {
  const websiteLd = jsonLdScript({
    "@context": "https://schema.org",
    "@type": "WebSite",
    url: `${ORIGIN}/`,
    name: "Сергей Нотевский"
  });
  return {
    "index.html": page({
      canonical: `${ORIGIN}/`,
      head: websiteLd,
      body: `<a href="/blog/">Блог</a><a href="/work/">Материалы</a>`
    }),
    "blog/index.html": keep("/blog", `<a href="https://habr.com/x">Habr</a><a href="/about/">Обо мне</a>`),
    "work/index.html": keep("/work", `<a href="https://habr.com/x">Habr</a>`),
    "about/index.html": keep("/about", `<h2 id="about-heading">Обо мне</h2><a href="#about-heading">К заголовку</a><a href="/blog/">Блог</a>`),
    "writing/index.html": alias("/blog"),
    "old/index.html": archivePage("/old", "/blog"),
    "ru/index.html": alias("/"),
    "sitemap.xml": sitemap(["/", "/blog", "/work", "/about"]),
    "rss.xml": rss(),
    "robots.txt": `User-Agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`,
    ...Object.fromEntries(AUXILIARY.map((a) => [a, page({ canonical: null, skipLinks: 0, mains: 0, body: "404" })]))
  };
}

function sitemap(routes: string[]): string {
  const urls = routes
    .map((r) => (r === "/" ? `${ORIGIN}/` : `${ORIGIN}${r}/`))
    .map((u) => `<url><loc>${u}</loc></url>`)
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
}

function rss(): string {
  return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Блог</title><link>${ORIGIN}/</link><description>d</description><item><title>Native</title><link>${ORIGIN}/blog/</link><guid isPermaLink="true">${ORIGIN}/blog/</guid></item><item><title>Habr</title><link>https://habr.com/x</link><guid isPermaLink="true">https://habr.com/x</guid></item></channel></rss>`;
}

function manifestRecords(): Array<Record<string, unknown>> {
  return [
    { source: "/", destination: null, behavior: "keep", locale: "ru" },
    { source: "/blog", destination: null, behavior: "keep", locale: "ru" },
    { source: "/work", destination: null, behavior: "keep", locale: "ru" },
    { source: "/about", destination: null, behavior: "keep", locale: "ru" },
    { source: "/writing", destination: "/blog", behavior: "static-alias", locale: "ru" },
    { source: "/old", destination: null, behavior: "archive", locale: "ru", archivedAt: "2026-08-02", archiveTarget: "/blog" },
    { source: "/ru", destination: "/", behavior: "static-alias", locale: "ru" }
  ];
}

function buildExport(
  files: Record<string, string> = validFiles(),
  records: Array<Record<string, unknown>> = manifestRecords()
) {
  const root = mkdtempSync(join(tmpdir(), "v3-export-audit-"));
  roots.push(root);
  const outDir = join(root, "out");
  for (const [relative, content] of Object.entries(files)) {
    const abs = join(outDir, relative);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, content);
  }
  const manifestPath = join(root, "manifest.json");
  writeFileSync(manifestPath, `${JSON.stringify(records, null, 2)}\n`);
  const auxPath = join(root, "aux.json");
  writeFileSync(auxPath, `${JSON.stringify(AUXILIARY, null, 2)}\n`);
  return { outDir, manifestPath, auxPath };
}

function run(fixture: { outDir: string; manifestPath: string; auxPath: string }) {
  return spawnSync(
    process.execPath,
    [
      join(process.cwd(), "scripts/check-static-export.mjs"),
      fixture.outDir,
      fixture.manifestPath,
      fixture.auxPath
    ],
    { encoding: "utf8" }
  );
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("static export audit — valid baseline", () => {
  it("passes a complete, internally consistent export", () => {
    const result = run(buildExport());
    expect(result.status, result.stderr).toBe(0);
  });
});

describe("static export audit — canonical rules", () => {
  it("flags a keep page with no canonical", () => {
    const files = validFiles();
    files["blog/index.html"] = page({ canonical: null, body: "" });
    const result = run(buildExport(files));
    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/canonical/i);
    expect(result.stderr).toMatch(/\/blog\b/);
  });

  it("flags a keep page with a duplicate canonical", () => {
    const files = validFiles();
    files["blog/index.html"] = page({ canonical: [`${ORIGIN}/blog/`, `${ORIGIN}/blog/`] });
    expect(run(buildExport(files)).stderr).toMatch(/canonical/i);
  });

  it("flags a keep page whose canonical is not self", () => {
    const files = validFiles();
    files["blog/index.html"] = page({ canonical: `${ORIGIN}/work/` });
    const result = run(buildExport(files));
    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/canonical/i);
  });
});

describe("static export audit — page metadata and landmarks", () => {
  it("flags a missing lang", () => {
    const files = validFiles();
    files["about/index.html"] = page({ lang: null, canonical: `${ORIGIN}/about/` });
    expect(run(buildExport(files)).stderr).toMatch(/lang/i);
  });

  it("flags a missing title", () => {
    const files = validFiles();
    files["about/index.html"] = page({ title: null, canonical: `${ORIGIN}/about/` });
    expect(run(buildExport(files)).stderr).toMatch(/title/i);
  });

  it("flags a missing description", () => {
    const files = validFiles();
    files["about/index.html"] = page({ description: null, canonical: `${ORIGIN}/about/` });
    expect(run(buildExport(files)).stderr).toMatch(/description/i);
  });

  it("flags more than one main", () => {
    const files = validFiles();
    files["about/index.html"] = page({ canonical: `${ORIGIN}/about/`, mains: 2 });
    expect(run(buildExport(files)).stderr).toMatch(/main/i);
  });

  it("flags a page whose sole skip link does not target its main", () => {
    const files = validFiles();
    files["about/index.html"] = page({ canonical: `${ORIGIN}/about/`, skipLinks: 0 });
    expect(run(buildExport(files)).stderr).toMatch(/skip|main/i);
  });
});

describe("static export audit — internal links", () => {
  it("flags a broken internal href", () => {
    const files = validFiles();
    files["about/index.html"] = keep("/about", `<a href="/does-not-exist/">x</a>`);
    const result = run(buildExport(files));
    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/does-not-exist|broken|link/i);
  });

  it("flags an internal fragment with no matching id", () => {
    const files = validFiles();
    files["about/index.html"] = keep("/about", `<a href="#missing-anchor">x</a>`);
    expect(run(buildExport(files)).stderr).toMatch(/missing-anchor|fragment/i);
  });

  it("accepts valid cross-page and query+fragment links and flags missing or malformed ones", () => {
    const okFiles = validFiles();
    okFiles["index.html"] = page({
      canonical: `${ORIGIN}/`,
      body: `<a href="/blog/">b</a><a href="/work/">w</a><a href="/about/?ref=1#about-heading">a</a>`
    });
    okFiles["about/index.html"] = keep("/about", `<h2 id="about-heading">Обо мне</h2><a href="?tab=1#about-heading">q</a><a href="/blog/">Блог</a>`);
    expect(run(buildExport(okFiles)).status).toBe(0);

    const missingCross = validFiles();
    missingCross["index.html"] = page({
      canonical: `${ORIGIN}/`,
      body: `<a href="/blog/">b</a><a href="/work/">w</a><a href="/about/#missing-heading">a</a>`
    });
    const res1 = run(buildExport(missingCross));
    expect(res1.status).not.toBe(0);
    expect(res1.stderr).toMatch(/missing-heading|fragment/i);

    const malformed = validFiles();
    malformed["about/index.html"] = keep("/about", `<a href="#%E0%A4%A">bad</a><a href="/blog/">Блог</a>`);
    const res2 = run(buildExport(malformed));
    expect(res2.status).not.toBe(0);
    expect(res2.stderr).toMatch(/malformed|fragment/i);
  });
});

describe("static export audit — alias contract", () => {
  it("flags an alias without noindex", () => {
    const files = validFiles();
    files["writing/index.html"] = page({
      canonical: `${ORIGIN}/blog/`,
      body: `<a href="/blog/">go</a>`
    });
    expect(run(buildExport(files)).stderr).toMatch(/noindex|robots/i);
  });

  it("flags an alias marked index", () => {
    const files = validFiles();
    files["writing/index.html"] = page({
      canonical: `${ORIGIN}/blog/`,
      robots: "index, follow",
      body: `<a href="/blog/">go</a>`
    });
    expect(run(buildExport(files)).stderr).toMatch(/index|robots/i);
  });

  it("flags an alias whose canonical is not the manifest target", () => {
    const files = validFiles();
    files["writing/index.html"] = alias("/work"); // manifest says destination /blog
    const result = run(buildExport(files));
    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/canonical|target/i);
  });
});

describe("static export audit — archive contract", () => {
  it("accepts a self-canonical non-hydrated archive outside sitemap", () => {
    const result = run(buildExport());
    expect(result.status, result.stderr).toBe(0);
  });

  it("flags alias semantics, hydration assets and a missing explicit target", () => {
    const files = validFiles();
    files["old/index.html"] = page({
      canonical: `${ORIGIN}/blog/`,
      robots: "noindex, follow",
      head: '<meta http-equiv="refresh" content="0; url=/blog/"><script src="/_next/static/x.js"></script>',
      body: '<div data-archive="true"><strong>Архив</strong><time>2026-08-02</time></div>'
    });
    const result = run(buildExport(files));
    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/archive/i);
    expect(result.stderr).toMatch(/canonical|refresh|hydration|target/i);
  });
});

describe("static export audit — manifest coverage", () => {
  it("flags an exported route missing from the manifest", () => {
    const files = validFiles();
    files["contact/index.html"] = keep("/contact");
    const result = run(buildExport(files));
    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/contact|manifest/i);
  });

  it("flags a manifest source with no exported file", () => {
    const records = manifestRecords();
    records.push({ source: "/ghost", destination: null, behavior: "keep", locale: "ru" });
    expect(run(buildExport(validFiles(), records)).stderr).toMatch(/ghost|manifest|missing/i);
  });

  it("flags an unsupported behavior", () => {
    const records = manifestRecords().map((r) =>
      r.source === "/work" ? { ...r, behavior: "merge" } : r
    );
    expect(run(buildExport(validFiles(), records)).stderr).toMatch(/behavior|merge/i);
  });

  it("flags an alias whose destination is not a keep (chain)", () => {
    const records = manifestRecords().map((r) =>
      r.source === "/writing" ? { ...r, destination: "/ru" } : r
    );
    expect(run(buildExport(validFiles(), records)).stderr).toMatch(/keep|chain/i);
  });
});

describe("static export audit — sitemap", () => {
  it("flags a sitemap URL with no exported file", () => {
    const files = validFiles();
    files["sitemap.xml"] = sitemap(["/", "/blog", "/work", "/about", "/nope"]);
    expect(run(buildExport(files)).stderr).toMatch(/sitemap/i);
  });

  it("flags a sitemap URL that resolves to an alias, not a keep", () => {
    const files = validFiles();
    files["sitemap.xml"] = sitemap(["/", "/blog", "/work", "/about", "/writing"]);
    const result = run(buildExport(files));
    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/sitemap/i);
  });
});

describe("static export audit — rss", () => {
  it("flags an external RSS item not visible on any canonical page", () => {
    const files = validFiles();
    // Remove the visible Habr anchors so the external item is unbacked.
    files["blog/index.html"] = keep("/blog", `<a href="/about/">Обо мне</a>`);
    files["work/index.html"] = keep("/work");
    const result = run(buildExport(files));
    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/rss|habr/i);
  });

  it("flags a native RSS item that does not resolve to a keep", () => {
    const files = validFiles();
    files["rss.xml"] = files["rss.xml"].replace(`${ORIGIN}/blog/`, `${ORIGIN}/writing/`);
    expect(run(buildExport(files)).stderr).toMatch(/rss/i);
  });
});

describe("static export audit — robots", () => {
  it("flags robots with a Disallow", () => {
    const files = validFiles();
    files["robots.txt"] = `User-Agent: *\nAllow: /\nDisallow: /secret\n\nSitemap: ${ORIGIN}/sitemap.xml\n`;
    expect(run(buildExport(files)).stderr).toMatch(/robots|disallow/i);
  });

  it("flags robots without the sitemap URL", () => {
    const files = validFiles();
    files["robots.txt"] = `User-Agent: *\nAllow: /\n`;
    expect(run(buildExport(files)).stderr).toMatch(/robots|sitemap/i);
  });
});

describe("static export audit — JSON-LD", () => {
  it("flags a wrong @context", () => {
    const files = validFiles();
    files["index.html"] = page({
      canonical: `${ORIGIN}/`,
      head: jsonLdScript({ "@context": "http://schema.org", "@type": "WebSite", url: `${ORIGIN}/` }),
      body: `<a href="/blog/">b</a><a href="/work/">w</a>`
    });
    expect(run(buildExport(files)).stderr).toMatch(/context|json/i);
  });

  it("flags a local JSON-LD URL without an exported file", () => {
    const files = validFiles();
    files["index.html"] = page({
      canonical: `${ORIGIN}/`,
      head: jsonLdScript({ "@context": "https://schema.org", "@type": "WebSite", url: `${ORIGIN}/missing-page/` }),
      body: `<a href="/blog/">b</a><a href="/work/">w</a>`
    });
    expect(run(buildExport(files)).stderr).toMatch(/missing-page|json/i);
  });

  it("flags an external JSON-LD URL not visible on the page", () => {
    const files = validFiles();
    files["index.html"] = page({
      canonical: `${ORIGIN}/`,
      head: jsonLdScript({
        "@context": "https://schema.org",
        "@type": "Person",
        url: `${ORIGIN}/`,
        sameAs: "https://example.com/not-linked"
      }),
      body: `<a href="/blog/">b</a><a href="/work/">w</a>`
    });
    expect(run(buildExport(files)).stderr).toMatch(/example\.com|json|visible/i);
  });

  it("accepts a YouTube embed URL backed by a visible watch link with matching id", () => {
    const files = validFiles();
    files["index.html"] = page({
      canonical: `${ORIGIN}/`,
      head: jsonLdScript({
        "@context": "https://schema.org",
        "@type": "VideoObject",
        url: `${ORIGIN}/`,
        embedUrl: "https://www.youtube.com/embed/RHbbeHKGh6I",
        sameAs: "https://www.youtube.com/watch?v=RHbbeHKGh6I"
      }),
      body: `<a href="/blog/">b</a><a href="/work/">w</a><a href="https://www.youtube.com/watch?v=RHbbeHKGh6I">watch</a>`
    });
    expect(run(buildExport(files)).status).toBe(0);
  });

  it("accepts an array @context that contains schema.org", () => {
    const files = validFiles();
    files["index.html"] = page({
      canonical: `${ORIGIN}/`,
      head: jsonLdScript({ "@context": ["https://schema.org"], "@type": "WebSite", url: `${ORIGIN}/` }),
      body: `<a href="/blog/">b</a><a href="/work/">w</a>`
    });
    expect(run(buildExport(files)).status).toBe(0);
  });

  it("flags an array @context missing schema.org", () => {
    const files = validFiles();
    files["index.html"] = page({
      canonical: `${ORIGIN}/`,
      head: jsonLdScript({ "@context": ["http://schema.org"], "@type": "WebSite", url: `${ORIGIN}/` }),
      body: `<a href="/blog/">b</a><a href="/work/">w</a>`
    });
    expect(run(buildExport(files)).stderr).toMatch(/context/i);
  });

  it("accepts an array sameAs backing a YouTube embed", () => {
    const files = validFiles();
    files["index.html"] = page({
      canonical: `${ORIGIN}/`,
      head: jsonLdScript({
        "@context": "https://schema.org",
        "@type": "VideoObject",
        url: `${ORIGIN}/`,
        embedUrl: "https://www.youtube.com/embed/RHbbeHKGh6I",
        sameAs: ["https://www.youtube.com/watch?v=RHbbeHKGh6I", "https://example.com/profile"]
      }),
      body: `<a href="/blog/">b</a><a href="/work/">w</a><a href="https://www.youtube.com/watch?v=RHbbeHKGh6I">watch</a><a href="https://example.com/profile">p</a>`
    });
    expect(run(buildExport(files)).status).toBe(0);
  });

  it("flags a raw closing script sequence inside a JSON-LD payload", () => {
    const files = validFiles();
    files["index.html"] =
      `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>t</title><meta name="description" content="d"><link rel="canonical" href="${ORIGIN}/"><script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","x":"</script><script>alert(1)"}</script></head><body><a href="#main-content" class="skip-link">s</a><main id="main-content"><a href="/blog/">b</a><a href="/work/">w</a></main></body></html>`;
    const result = run(buildExport(files));
    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/json|script|truncat/i);
  });
});

describe("static export audit — auxiliary artifacts", () => {
  it("passes with both duplicate 404 artifacts present", () => {
    // validFiles already includes 404.html and 404/index.html
    expect(run(buildExport()).status).toBe(0);
  });

  it("flags an auxiliary file that appears in the sitemap", () => {
    const files = validFiles();
    files["sitemap.xml"] = files["sitemap.xml"].replace(
      "</urlset>",
      `<url><loc>${ORIGIN}/404/</loc></url></urlset>`
    );
    expect(run(buildExport(files)).stderr).toMatch(/404|sitemap|auxiliary/i);
  });
});

describe("static export audit — deterministic ordering", () => {
  it("sorts diagnostics by route then rule", () => {
    const files = validFiles();
    files["about/index.html"] = page({ title: null, canonical: `${ORIGIN}/about/` });
    files["blog/index.html"] = page({ canonical: null, body: "" });
    const result = run(buildExport(files));
    expect(result.status).not.toBe(0);
    const aboutIndex = result.stderr.indexOf("/about");
    const blogIndex = result.stderr.indexOf("/blog");
    expect(aboutIndex).toBeGreaterThanOrEqual(0);
    expect(blogIndex).toBeGreaterThan(aboutIndex);
  });
});

describe("static export audit — verification lifecycle", () => {
  it("runs the real-export integration suite after build locally and in Pages CI", () => {
    const postBuildTest =
      "V31_EXPORT_INTEGRATION=1 pnpm vitest run tests/build/static-export-contract.test.ts";
    const packageJson = JSON.parse(
      readFileSync(join(process.cwd(), "package.json"), "utf8")
    ) as { scripts?: Record<string, string> };
    const verifyScript = packageJson.scripts?.verify ?? "";
    expect(verifyScript).toContain(
      `pnpm build && ${postBuildTest} && pnpm verify:reference && pnpm verify:export`
    );

    const workflow = readFileSync(
      join(process.cwd(), ".github/workflows/pages.yml"),
      "utf8"
    );
    const buildIndex = workflow.indexOf("run: pnpm build");
    const integrationIndex = workflow.indexOf(`run: ${postBuildTest}`);
    const referenceIndex = workflow.indexOf("run: pnpm verify:reference");
    const exportIndex = workflow.indexOf("run: pnpm verify:export");
    const uploadIndex = workflow.indexOf("uses: actions/upload-pages-artifact@v3");

    expect(buildIndex).toBeGreaterThanOrEqual(0);
    expect(integrationIndex).toBeGreaterThan(buildIndex);
    expect(referenceIndex).toBeGreaterThan(integrationIndex);
    expect(exportIndex).toBeGreaterThan(referenceIndex);
    expect(uploadIndex).toBeGreaterThan(exportIndex);
  });
});

describe("static export audit — production integration", () => {
  const outDir = join(process.cwd(), "out");
  const manifestPath = join(process.cwd(), "config/v3-route-manifest.json");
  const auxPath = join(process.cwd(), "config/v3-export-auxiliary-paths.json");
  const hasExport = process.env.V31_EXPORT_INTEGRATION === "1";

  it.runIf(hasExport)("keeps the Russian 404 and its recovery links on every fallback path", () => {
    for (const path of AUXILIARY) {
      const html = readFileSync(join(outDir, path), "utf8");
      expect(html).toContain('<html lang="ru"');
      expect(html).toMatch(/<h1>Страница не\sнайдена<\/h1>/);
      expect(html).toMatch(/<meta name="robots" content="noindex"/);
      expect(html).not.toContain('rel="canonical"');
      expect(html).toMatch(/<a [^>]*href="\/"[^>]*>[^]*?На главную/);
      expect(html).toMatch(/<a [^>]*href="\/blog\/?"/);
    }
  });

  it.runIf(hasExport)("ships the full-text index separately, with only real chapter fragments", () => {
    const json = readFileSync(join(outDir, "handbook-index.json"), "utf8");
    const { book, index } = JSON.parse(json) as import("../../lib/content-v3/handbook-search").HandbookSearchData;
    const chapters = book.flatMap(part => part.chapters);
    expect(Object.keys(index).sort()).toEqual(chapters.map(chapter => chapter.id).sort());
    for (const file of ["index.html", "index.txt"]) {
      const payload = readFileSync(join(outDir, "ai-platform", file), "utf8");
      for (const passages of Object.values(index)) {
        const paragraph = passages.map(([, , text]) => text).sort((a, b) => b.length - a.length)[0].split("\n").find(text => text.length > 100);
        if (paragraph) expect(payload).not.toContain(paragraph.slice(0, 100));
      }
    }
    for (const { href, id } of chapters) {
      const chapter = readFileSync(join(outDir, href, "index.html"), "utf8");
      for (const [anchor] of index[id]) if (anchor) expect(chapter, href + "#" + anchor).toContain('id="' + anchor + '"');
    }
  });

  it.runIf(hasExport)("exports the metric references, linked meeting example and both handbook table layouts", () => {
    const book = readFileSync(join(outDir, "ai-platform/index.html"), "utf8");
    const metrics = book.match(/<details data-metric="[^"]+"[^]*?<\/details>/g) ?? [];
    expect(metrics).toHaveLength(12);
    for (const entry of metrics) {
      const anchor = entry.match(/href="(\/ai-platform\/[^#"]+)#([^"]+)"/);
      expect(anchor).toBeTruthy();
      const chapter = readFileSync(join(outDir, anchor![1], "index.html"), "utf8");
      expect(chapter).toContain('id="' + anchor![2] + '"');
    }
    const stops = [...book.matchAll(/href="(\/ai-platform\/[^"#]+\/)#meeting-step"/g)].map(match => match[1]);
    expect(stops).toHaveLength(8);
    expect(new Set(stops).size).toBe(stops.length);
    for (const [index, path] of stops.entries()) {
      const chapter = readFileSync(join(outDir, path, "index.html"), "utf8");
      const walk = chapter.match(/<section id="meeting-step"[^]*?<\/section>/g) ?? [];
      expect(walk, path).toHaveLength(1);
      const next = stops[index + 1];
      expect(walk[0]).toContain(next ? 'href="' + next + '#meeting-step"' : 'download="ai-meeting.json"');
    }

    const start = readFileSync(join(outDir, stops[0], "index.html"), "utf8");
    expect(start).toContain('<th scope="row" role="rowheader">Встречи</th>');
    expect(start).toMatch(/<td role="cell"><span aria-hidden="true"[^>]*>Что проверяем<\/span>Мог ли участник вовремя открыть протокол<\/td>/);
    const experiment = readFileSync(join(outDir, "ai-platform/components/drylay-experiment/index.html"), "utf8");
    expect(experiment).toContain('<td style="text-align:right"><strong>27,74</strong></td>');
    expect(experiment).not.toContain('role="rowheader"');
  });

  it.runIf(hasExport)("exports the Python examples and one reading list without links repeated from the text", () => {
    const lab = "files/handbook-lab.py";
    expect(readFileSync(join(outDir, lab), "utf8")).toBe(readFileSync(join("public", lab), "utf8"));
    const { book } = JSON.parse(readFileSync(join(outDir, "handbook-index.json"), "utf8")) as
      import("../../lib/content-v3/handbook-search").HandbookSearchData;
    const paths = [...book.flatMap(part => part.chapters.map(chapter => chapter.href)),
      "/ai-platform/cases/agent-session-cache-reuse"];
    let labs = 0;
    for (const path of paths) {
      const html = readFileSync(join(outDir, path, "index.html"), "utf8").split("</article>")[0];
      const body = html.split('class="reader-body"')[1];
      expect(body, path).toBeTruthy();
      expect(body.match(/class="reader-sequence"/g), path).toHaveLength(1);
      const parts = body.split('id="reference-evidence-heading"');
      expect(parts, path).toHaveLength(2);
      const used = new Set([...parts[0].matchAll(/href="([^"]+)"/g)].map(m => m[1]));
      if (used.has("/" + lab)) labs++;
      for (const [, url] of parts[1].split("</details>")[0].matchAll(/href="([^"]+)"/g)) {
        expect(used.has(url), path + " repeats " + url).toBe(false);
        used.add(url);
      }
    }
    expect(labs).toBe(8);
  });

  it.runIf(hasExport)("keeps the author credit on the cover out of the visible link preview text", () => {
    for (const path of ["", "about", "blog", "materials", "ai-platform", "ai-platform/map"]) {
      const html = readFileSync(join(outDir, path, "index.html"), "utf8");
      expect(html).toMatch(/<title>[^<]*Сергей Нотевский[^<]*<\/title>/);
      const field = (key: string) => {
        const tags = [...html.matchAll(new RegExp(`<meta (?:property|name)="${key}" content="([^"]+)"`, "g"))];
        expect(tags, `/${path} ${key}`).toHaveLength(1);
        return tags[0][1];
      };
      expect(html).not.toContain('property="og:site_name"');
      for (const key of ["title", "description"]) {
        const text = field(`og:${key}`);
        expect(text).not.toMatch(/Нотевск/);
        expect(field(`twitter:${key}`)).toBe(text);
      }
    }
  });

  it.runIf(hasExport)("passes the audit against the real export", () => {
    const result = spawnSync(
      process.execPath,
      [join(process.cwd(), "scripts/check-static-export.mjs"), outDir, manifestPath, auxPath],
      { encoding: "utf8" }
    );
    expect(result.status, result.stderr).toBe(0);
  });

  it.runIf(hasExport)("has exactly 145 records split 56 keep / 35 alias / 54 archive", () => {
    const records = JSON.parse(readFileSync(manifestPath, "utf8"));
    expect(records).toHaveLength(145);
    expect(records.filter((r: { behavior: string }) => r.behavior === "keep")).toHaveLength(56);
    expect(records.filter((r: { behavior: string }) => r.behavior === "static-alias")).toHaveLength(35);
    expect(records.filter((r: { behavior: string }) => r.behavior === "archive")).toHaveLength(54);
    expect(records).toContainEqual({
      source: "/blog/workload-shape-over-model-name",
      destination: null,
      behavior: "keep",
      locale: "ru"
    });
    expect(records).toContainEqual({
      source: "/blog/hybrid-reasoners-in-production",
      destination: null,
      behavior: "keep",
      locale: "ru"
    });
    expect(records).toContainEqual({
      source: "/blog/roles-in-llm-prompts",
      destination: null,
      behavior: "keep",
      locale: "ru"
    });
  });

  it.runIf(hasExport)("lists only keep records in the sitemap", () => {
    const sitemapXml = readFileSync(join(outDir, "sitemap.xml"), "utf8");
    const locs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const records = JSON.parse(readFileSync(manifestPath, "utf8"));
    const keeps = new Set(
      records.filter((r: { behavior: string }) => r.behavior === "keep").map((r: { source: string }) => r.source)
    );
    for (const loc of locs) {
      const path = new URL(loc).pathname.replace(/\/$/, "") || "/";
      expect(keeps.has(path), `${path} should be a keep`).toBe(true);
    }
  });

  it.runIf(hasExport)("materializes a selected legacy alias to the uniform self-contained contract", () => {
    // Locks the intended behavior: the four selected aliases ship the same
    // materialized self-contained page as the /ru set, not a nav shell.
    const html = readFileSync(join(outDir, "writing/index.html"), "utf8");
    expect((html.match(/<a\b[^>]*href=["']#main-content["']/gi) ?? []).length).toBe(1);
    expect((html.match(/<main\b[^>]*id=["']main-content["']/gi) ?? []).length).toBe(1);
    expect(html).toContain('<link rel="canonical" href="https://notevskii.tech/blog/">');
    expect(html).toMatch(/name=["']robots["'][^>]*content=["']noindex,\s*follow["']/i);
    expect(html).toMatch(/http-equiv=["']refresh["'][^>]*url=\/blog\//i);
    expect(html).not.toContain("_next"); // self-contained: no site shell / chunks
  });

  it.runIf(hasExport)("has exactly twenty-six RSS items", () => {
    const rssXml = readFileSync(join(outDir, "rss.xml"), "utf8");
    expect((rssXml.match(/<item>/g) ?? []).length).toBe(26);
  });

  it.runIf(hasExport)("connects cache explanations to exported practice anchors", () => {
    const paths: Record<string, string[]> = {
      "/blog/sticky-sessions-vs-prefix-routing": ["/ai-platform/components/prefix-cache", "/projects/audit-prompt-caching#first-audit"],
      "/blog/what-cache-router-knows": ["/ai-platform/components/prefix-cache", "/projects/audit-prompt-caching#routing-audit"],
      "/blog/kv-offload-economics": ["/projects/audit-prompt-caching#first-audit", "/projects/audit-prompt-caching#your-project"],
      "/talks/every-token-counts": ["/ai-platform/components/prefix-cache", "/projects/audit-prompt-caching#first-audit"],
      "/ai-platform/components/prefix-cache": ["/projects/audit-prompt-caching#first-audit", "/projects/audit-prompt-caching#provider-usage", "/projects/kv-handbook", "/blog/sticky-sessions-vs-prefix-routing", "/blog/what-cache-router-knows", "/blog/kv-offload-economics"],
      "/projects/audit-prompt-caching": ["/projects/audit-prompt-caching#first-audit", "/projects/audit-prompt-caching#your-project"]
    };
    for (const [route, requiredTargets] of Object.entries(paths)) {
      const html = readFileSync(join(outDir, route, "index.html"), "utf8");
      const hrefs = [...html.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map((match) => match[1]);
      const localUrls = hrefs.filter((href) => href.startsWith("/") || href.startsWith("#"))
        .map((href) => new URL(href, `${ORIGIN}${route}/`));
      const targets = localUrls.map((url) => `${url.pathname.replace(/\/$/, "")}${url.hash}`);
      for (const target of requiredTargets) expect(targets, `${route} → ${target}`).toContain(target);
      for (const url of localUrls.filter((url) => url.hash)) {
        const targetHtml = readFileSync(join(outDir, url.pathname, "index.html"), "utf8");
        const ids = [...targetHtml.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
        expect(ids, `${route} → ${url.pathname}${url.hash}`).toContain(decodeURIComponent(url.hash.slice(1)));
      }
    }
  });

  it.runIf(hasExport)("publishes each new article once with its author, canonical and feed entry", () => {
    const rssXml = readFileSync(join(outDir, "rss.xml"), "utf8");
    const sitemapXml = readFileSync(join(outDir, "sitemap.xml"), "utf8");
    for (const [slug, dateModified] of [
      ["sticky-sessions-vs-prefix-routing", "2026-09-06"],
      ["what-cache-router-knows", "2026-09-06"],
      ["kv-offload-economics", "2026-09-06"]
    ]) {
      const url = `${ORIGIN}/blog/${slug}/`;
      const html = readFileSync(join(outDir, "blog", slug, "index.html"), "utf8");
      const data = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
        .map((match) => JSON.parse(match[1]));
      expect(data.find((item) => item["@type"] === "BlogPosting")).toMatchObject({
        url, inLanguage: "ru", datePublished: "2026-09-05", dateModified,
        author: { "@id": `${ORIGIN}/about/#person` }
      });
      expect(html.split(`<link rel="canonical" href="${url}"`).length - 1).toBe(1);
      const authors = [...html.matchAll(/<a\b[^>]*href="\/about\/?"[^>]*>([\s\S]*?)<\/a>/g)]
        .map((match) => match[1]);
      expect(authors).toContain("Сергей Нотевский");
      expect(rssXml.split(`<link>${url}</link>`).length - 1).toBe(1);
      expect(sitemapXml.split(`<loc>${url}</loc>`).length - 1).toBe(1);
    }
  });

  it.runIf(hasExport)("emits exactly 45 JSON-LD scripts matching the schema matrix", () => {
    const matrix: Record<string, string[]> = {
      "index.html": ["WebSite"],
      "about/index.html": ["ProfilePage"],
      "blog/cache-locality-is-a-routing-problem/index.html": ["BlogPosting", "BreadcrumbList"],
      "blog/cost-of-a-solved-task/index.html": ["BlogPosting", "BreadcrumbList"],
      "blog/ai-platform-before-gpu/index.html": ["BlogPosting", "BreadcrumbList"],
      "blog/hybrid-reasoners-in-production/index.html": ["BlogPosting", "BreadcrumbList"],
      "blog/sticky-sessions-vs-prefix-routing/index.html": ["BlogPosting", "BreadcrumbList"],
      "blog/what-cache-router-knows/index.html": ["BlogPosting", "BreadcrumbList"],
      "blog/kv-offload-economics/index.html": ["BlogPosting", "BreadcrumbList"],
      "blog/kv-prefix-cache-handbook/index.html": ["BlogPosting", "BreadcrumbList"],
      "blog/llm-gateway-retry-storm/index.html": ["BlogPosting", "BreadcrumbList"],
      "blog/prefix-cache-without-token-price/index.html": ["BlogPosting", "BreadcrumbList"],
      "blog/roles-in-llm-prompts/index.html": ["BlogPosting", "BreadcrumbList"],
      "blog/simulate-ai-platform-before-prod/index.html": ["BlogPosting", "BreadcrumbList"],
      "blog/workload-shape-over-model-name/index.html": ["BlogPosting", "BreadcrumbList"],
      "talks/bitrix24-ai-platform-podcast/index.html": ["VideoObject", "BreadcrumbList"],
      "talks/maas-vs-self-hosted/index.html": ["VideoObject", "BreadcrumbList"],
      "talks/every-token-counts/index.html": ["BreadcrumbList"],
      "projects/audit-prompt-caching/index.html": ["SoftwareSourceCode", "BreadcrumbList"],
      "projects/drylay/index.html": ["SoftwareSourceCode", "BreadcrumbList"],
      "projects/kv-handbook/index.html": ["SoftwareSourceCode", "BreadcrumbList"],
      "ai-platform/areas/inference-plane/index.html": ["TechArticle", "BreadcrumbList"],
      "ai-platform/components/prefix-cache/index.html": ["TechArticle", "BreadcrumbList"],
      "ai-platform/cases/agent-session-cache-reuse/index.html": ["TechArticle", "BreadcrumbList"]
    };
    let total = 0;
    for (const [file, expectedTypes] of Object.entries(matrix)) {
      const html = readFileSync(join(outDir, file), "utf8");
      const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
      expect(scripts.length, file).toBe(expectedTypes.length);
      total += scripts.length;
      const topTypes = scripts.map((m) => JSON.parse(m[1])["@type"]).sort();
      expect(topTypes, file).toEqual([...expectedTypes].sort());
    }
    expect(total).toBe(45);
  });
});

import type { StructuredData } from "fumadocs-core/mdx-plugins/remark-structure";

import type { Chapter, Handbook } from "./handbook";
import { normalizeSearch } from "./search";

type Document = {
  locale: string;
  entityId: string;
  publicationStatus: string;
  structuredData: StructuredData;
};

// This payload lives in a static file. Server-rendered pages never serialize passages.
export type Passage = [anchor: string, heading: string, text: string];
export type ChapterIndex = Record<string, Passage[]>;
export type HandbookSearchData = { book: Handbook; index: ChapterIndex };

export function getChapterIndex(book: Handbook, entries: readonly Document[]): ChapterIndex {
  const ids = new Set<string>(book.flatMap(part => part.chapters.map(chapter => chapter.id)));
  const index: ChapterIndex = {};
  for (const doc of entries) {
    if (doc.locale !== "ru" || doc.publicationStatus !== "published" || !ids.has(doc.entityId)) continue;
    const { headings, contents } = doc.structuredData;
    const bySection = new Map<string, string[]>();
    for (const { heading, content } of contents) {
      const id = heading ?? "";
      const text = content.trim().replace(/\s+/g, " ");
      if (!text) continue;
      if (!bySection.has(id)) bySection.set(id, []);
      bySection.get(id)!.push(text);
    }
    const outline = [{ id: "", content: "" }, ...headings];
    index[doc.entityId] = outline.flatMap(({ id, content }): Passage[] => {
      const text = bySection.get(id)?.join("\n") ?? "";
      return text || content ? [[id, content, text]] : [];
    });
  }
  return index;
}

// Keep exact wording ahead of partial matches such as «смета» → «смету».
export function chapterTermsForQuery(phrase: string) {
  return normalizeSearch(phrase).split(" ").map(term =>
    term.replace(/^([а-я]{4,}?)(?:иями|ами|ями|ого|ому|ой|ей|ов|ам|ах|ую|ая|ия|ый|ые|ых|ие|[ауыеиюяь])$/u, "$1")
  );
}

function excerpt(text: string, term: string, roots: string[]) {
  let position = text.toLowerCase().replaceAll("ё", "е").indexOf(term);
  if (position < 0) {
    const longest = roots.reduce((a, b) => a.length >= b.length ? a : b);
    const words = text.matchAll(/[\p{L}\p{N}]+/gu);
    for (const word of words) {
      if (normalizeSearch(word[0]).includes(longest)) {
        position = word.index;
        break;
      }
    }
  }
  // A Fumadocs passage can contain several paragraphs or an entire table.
  // Show the matching paragraph or cell without splicing adjacent rows into it.
  const from = text.lastIndexOf("\n", position) + 1;
  const to = text.indexOf("\n", from);
  const block = text.slice(from, to < 0 ? undefined : to);
  if (block.length <= 172) return block;
  const offset = position - from;
  const start = offset > 65 ? block.lastIndexOf(" ", offset - 42) + 1 : 0;
  const end = block.indexOf(" ", start + 152);
  return (start ? "…" : "") + block.slice(start, end < 0 ? undefined : end).trim() + (end < 0 ? "" : "…");
}

export type Match = { chapter: Chapter; href: string; section: string; snippet: string; score: number };

/** One best passage per chapter. Do not combine terms from unrelated sections. */
export function findChapters(book: Handbook, index: ChapterIndex, query: string) {
  const phrase = normalizeSearch(query);
  if (!phrase) return [];
  const terms = chapterTermsForQuery(phrase);
  const hits: Match[] = [];
  for (const { chapters } of book) {
    for (const chapter of chapters) {
      const title = normalizeSearch(chapter.title);
      const subject = normalizeSearch([title, chapter.question, chapter.keywords].join(" "));
      const number = /^\d{1,2}$/.test(phrase) && phrase.padStart(2, "0") === chapter.number;
      const direct = terms.every(term => subject.includes(term));
      let best: Match | null = null;
      if (number || direct) {
        const score = number || title === phrase ? 100 : title.includes(phrase) ? 80 : 24;
        best = { chapter, href: chapter.href, section: "", snippet: chapter.question, score };
      }
      for (const [id, section, text] of index[chapter.id] ?? []) {
        const heading = normalizeSearch(section);
        const passage = heading + " " + normalizeSearch(text);
        if (!terms.every(term => passage.includes(term))) continue;
        const score = (direct ? 14 : 0) + (heading.includes(phrase) ? 44 : passage.includes(phrase) ? 28 : 12);
        if (best && score <= best.score) continue;
        const href = id ? chapter.href + "/#" + id : chapter.href;
        const literal = query.toLowerCase().replaceAll("ё", "е").trim();
        best = { chapter, href, section, snippet: excerpt(text, literal, terms) || chapter.question, score };
      }
      if (best) hits.push(best);
    }
  }
  return hits.sort((a, b) => b.score - a.score);
}

import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getHandbook, meetingPath } from "../../lib/content-v3/handbook";
import { answerMetric, handbookMetrics, metricTarget } from "../../lib/content-v3/handbook-metrics";
import { getChapterIndex, findChapters, type ChapterIndex } from "../../lib/content-v3/handbook-search";
import { actualV3Documents, actualV3Source } from "../fixtures/v3-source";
import results from "../../public/files/drylay/results.json";

const book = getHandbook(actualV3Source);
const chapters = book.flatMap(part => part.chapters);
const all = new Map(actualV3Documents.map(doc => [doc.data.entityId, doc]));

describe("Handbook", () => {
  it("links every opening chapter to its part and lists each public chapter once", () => {
    expect(book.map(part => part.chapters[0].id)).toEqual(book.map(part => part.id));
    expect(book).toHaveLength(7);
    expect(chapters).toHaveLength(26);
    expect(new Set(chapters.map(c => c.id)).size).toBe(chapters.length);
    expect(chapters.map(c => Number(c.number))).toEqual(chapters.map((_, i) => i + 1));
    expect(meetingPath).toHaveLength(8);
    for (const [id] of meetingPath) expect(chapters.some(c => c.id === id)).toBe(true);
  });

  it("answers metric lookups and resolves the worked example in its chapter", () => {
    expect(answerMetric("как посчитать TPOT?")?.term).toBe("TPOT");
    expect(answerMetric("что такое SLO")?.term).toBe("SLI и SLO");
    expect(answerMetric("Recall@k")?.chapter).toBe("retrieval");
    expect(answerMetric("бюджет ошибок")?.chapter).toBe("operations-economics");
    expect(answerMetric("поиск с нуля")).toBeUndefined();
    expect(answerMetric("")).toBeUndefined();
    for (const metric of handbookMetrics) {
      expect(answerMetric(metric.term)).toBe(metric);
      const { content } = all.get(metric.chapter)!;
      expect(content.replaceAll("\u00a0", " ")).toContain("## " + metric.heading);
      const index: ChapterIndex = { [metric.chapter]: [["example", metric.heading, ""]] };
      expect(metricTarget(metric, chapters, index).href).toContain("/#example");
    }
  });

  it.each(chapters)("keeps $id usable as a standalone chapter", ({ id, href }) => {
    const { data, content, sourcePath } = all.get(id)!;
    expect(href).toBe("/" + sourcePath.replace(/\.mdx$/, ""));
    const fields = ["title", "description", "section", "type", "level", "status", "audience",
      "tags", "related", "published", "updated", "sources", "applicability", "limitations"];
    for (const name of fields) expect(data[name], name).toBeTruthy();
    expect(data.published).toEqual(data.publishedAt);
    expect(data.updated).toEqual(data.updatedAt);
    for (const target of data.related as string[]) expect(all.has(target), target).toBe(true);
    expect(content.match(/<MeetingStep>/g)?.length ?? 0).toBe(meetingPath.some(([step]) => step === id) ? 1 : 0);
    expect(data.reviewStatus).toBe("reviewed");
    expect(content).not.toMatch(/^## (Проблема|Метрики|Чеклист|Связанные главы)$/mu);
    expect(content).not.toContain("<FlowDiagram");
    expect((data.related as string[]).length).toBeGreaterThan(0);
    for (const link of content.matchAll(/\/files\/([\w./-]+)/g)) {
      expect(existsSync("public" + link[0]), link[0]).toBe(true);
    }
    expect(content).not.toMatch(/\bTODO\b|Нужна проверка|Битрикс|bitrix|file:\/\/|\/Users\//iu);
  });

  it("connects each reproducible example to its command and source file", () => {
    const commands = {
      "strategy-boundaries": "meeting", "control-plane": "stream",
      admission: "admission", batching: "kv", retrieval: "retrieval",
      "tool-execution": "write", "unit-economics": "cost", incident: "incident"
    };
    const lab = readFileSync("public/files/handbook-lab.py", "utf8");
    for (const [id, command] of Object.entries(commands)) {
      const { content } = all.get(id)!;
      expect(content).toContain("](/files/handbook-lab.py)");
      expect(content).toContain("python3 handbook-lab.py " + command);
      expect(lab).toContain("def " + command + "(");
    }
  });

  it("searches by chapter number, local terminology and Russian transliteration", () => {
    expect(findChapters(book, {}, "3")[0].chapter.id).toBe("workload");
    expect(findChapters(book, {}, "Префиксный кеш")[0].chapter.id).toBe("prefix-cache");
    expect(findChapters(book, {}, "диаризация")[0].chapter.id).toBe("speech");
    expect(findChapters(book, {}, "драйлай")[0].chapter.id).toBe("drylay-experiment");
    expect(findChapters(book, {}, "/./")).toEqual([]);
  });

  it("keeps adjacent table cells out of a search excerpt", () => {
    const index = getChapterIndex(book, [{
      locale: "ru", publicationStatus: "published", entityId: "inference-plane",
      structuredData: {
        headings: [{ id: "метрики", content: "Метрики" }],
        contents: ["Время ожидания", "Проверить очередь", "Время на токен (TPOT)", "Сравнить паузы"]
          .map(content => ({ heading: "метрики", content }))
      }
    }]);
    expect(findChapters(book, index, "tpot")[0].snippet).toBe("Время на токен (TPOT)");
    expect(findChapters(book, index, "ожидание")[0].snippet).toBe("Время ожидания");
    expect(findChapters(book, index, "паузы")[0].snippet).toBe("Сравнить паузы");
  });

  it("uses real heading IDs, keeps section boundaries, ignores unpublished or non-book text", () => {
    const entry = {
      locale: "ru", publicationStatus: "published", entityId: "incident",
      structuredData: {
        headings: [{ id: "проблема", content: "Проблема" }, { id: "план-1", content: "План" }],
        contents: [
          { heading: "проблема", content: "Растёт возраст очереди" },
          { heading: "план-1", content: "Изолировать очередь, проверить смету" }
        ]
      }
    };
    const index = getChapterIndex(book, [
      entry, { ...entry, entityId: "capacity", publicationStatus: "draft" },
      { ...entry, entityId: "retries", locale: "en" },
      { ...entry, entityId: "agent-session-cache-reuse" }
    ]);
    expect(Object.keys(index)).toEqual(["incident"]);
    expect(findChapters(book, index, "возраст очереди")[0]).toMatchObject({
      href: "/ai-platform/components/incident/#проблема", section: "Проблема", snippet: "Растёт возраст очереди"
    });
    // A real chapter description can match "смета" as well. Check the specific indexed passage.
    for (const query of ["смета", "изолировать"]) {
      expect(findChapters(book, index, query)).toContainEqual(expect.objectContaining({
        href: "/ai-platform/components/incident/#план-1", section: "План", snippet: "Изолировать очередь, проверить смету"
      }));
    }
    expect(findChapters(book, index, "возраст изолировать")).toEqual([]);
  });
});

describe("Handbook data", () => {
  it("derives the drylay comparison from the downloadable per-seed measurements", () => {
    const { slots, rows, seeds } = results;
    expect(rows).toHaveLength(7);
    expect(results.basis).toBe("assumed");
    expect(existsSync("public/files/drylay/" + results.scenario)).toBe(true);
    for (const [i, run] of [slots.affinity, slots.least].entries()) {
      expect(run.tpot95BySeed).toHaveLength(seeds);
      expect(run.slotShares).toHaveLength(4);
      expect(rows[2 + i].tpot95).toBeCloseTo(run.tpot95BySeed.reduce((a, b) => a + b) / seeds, 6);
    }
    expect(rows[4].tpot95).toBeGreaterThan(32);
    expect(rows[3].tpot95).toBeLessThan(32);
    expect(rows[6].tpot95).toBeLessThan(32);
  });

  it("reverses the TTFT ranking when the same four replicas have a smaller KV cache", () => {
    const { rows, seeds, smallerCache } = results;
    const [affinity, least] = rows.slice(2, 4);
    expect(affinity.ttft95).toBeGreaterThan(least.ttft95);
    expect(smallerCache.set).toEqual([...affinity.overrides, "@llm.cacheK=50"]);
    expect(smallerCache.setB).toEqual(least.overrides.slice(affinity.overrides.length));
    const { ttft95, tpot95, hit } = smallerCache.metrics;
    expect(ttft95.pairs).toEqual(seeds);
    expect(ttft95.sameSign).toEqual(seeds);
    expect(ttft95.a).toBeLessThan(ttft95.b);
    expect(hit.a).toBeGreaterThan(hit.b);
    expect(Math.min(tpot95.a, tpot95.b)).toBeGreaterThan(32);
  });

  it("includes the operation and the writer in the rollback manifest", () => {
    const block = all.get("rollout")!.content.match(/```yaml\n([\s\S]*?)\n```/u)?.[1] ?? "";
    for (const field of ["release", "contract", "output_schema", "handler", "model", "template", "previous"]) {
      expect(block).toMatch(new RegExp("^" + field + ": \\S+$", "m"));
    }
  });

  it("keeps the meeting trace reproducible, including a duplicate attempt with one result", () => {
    const sample = JSON.parse(readFileSync("public/files/ai-meeting.json", "utf8"));
    expect(sample.synthetic).toBe(true);
    expect(sample.drafts).toHaveLength(2);
    for (const draft of sample.drafts) expect(draft).toMatchObject({ assignee: null, due: null, confirmed: false });
    for (const run of sample.cases) {
      for (const step of run.timeline) expect(sample.steps[step]).toBeTruthy();
      if (!run.timeline.includes("confirm") || run.timeline.includes("change")) expect(run.expect.writeAttempts).toBe(0);
      if (run.timeline.includes("repeat")) {
        expect(run.expect.writeAttempts).toBe(2);
        expect(run.expect.requestKeys).toEqual([sample.confirmedOperation.key, sample.confirmedOperation.key]);
        expect(run.expect.records).toHaveLength(1);
      }
    }
    const { secondsSinceMeetingEnd: elapsed, targetSeconds, expect: outcome } = sample.timingCase;
    expect(elapsed.accepted).toBeGreaterThan(0);
    expect(elapsed.readAsParticipant <= targetSeconds).toBe(outcome.availableInTime);
    expect(elapsed.tabStillProcessing).toBeGreaterThan(targetSeconds);
    expect(outcome.displayedInTime).toBe(false);
    const late = sample.lateUpload;
    expect(late.uploadSeconds + late.processingSeconds).toBe(late.secondsSinceMeetingEnd);
    expect(late.processingSeconds).toBeLessThan(targetSeconds);
    expect(late.secondsSinceMeetingEnd).toBeGreaterThan(targetSeconds);
    expect(late.availableInTime).toBe(false);
  });

  it("ships five isolated evaluation examples and checks the unit cost worksheet", () => {
    const tasks = readFileSync("public/files/ai-evals.jsonl", "utf8").trim().split("\n").map(line => JSON.parse(line));
    expect(new Set(tasks.map(task => task.id)).size).toBe(5);
    for (const task of tasks) {
      expect(task.synthetic).toBe(true);
      expect(task.required.length).toBeGreaterThan(0);
      expect(task.forbidden.length).toBeGreaterThan(0);
    }
    const csv = readFileSync("public/files/ai-costs.csv", "utf8").trim().split("\n").map(line => line.split(","));
    expect(csv.every(line => line.length === 6)).toBe(true);
    for (const column of [1, 2]) {
      const value = (i: number) => Number(csv[i][column]);
      expect(value(2) * value(3)).toBe(value(4));
      expect(value(12) / value(1) * 100).toBe(value(13));
      expect(value(4) / value(12)).toBe(value(14));
    }
  });
});

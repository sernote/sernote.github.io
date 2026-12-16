import { describe, expect, it } from "vitest";
import { observeReferenceStructure, validateReferenceStructure } from "../../lib/content-v3/reference-structure";
import { actualV3Documents } from "../fixtures/v3-source";

const documents = actualV3Documents.filter(({ sourcePath }) => sourcePath.startsWith("ai-platform/"));

describe("AI Platform editorial structure", () => {
  it.each(documents)("checks the finished article $sourcePath without prescribing its outline", ({ data, content }) => {
    const contentType = data.type;
    if (contentType !== "platform-area" && contentType !== "platform-component" && contentType !== "case") {
      throw new Error("Unexpected reference " + data.entityId);
    }
    expect(() => validateReferenceStructure({
      entityId: String(data.entityId), contentType, ...observeReferenceStructure(content)
    })).not.toThrow();
  });

  const article = { entityId: "example", contentType: "platform-component" } as const;

  it("does not count a checklist or a heading in a code block as prose", () => {
    const source = "## Что случилось\n\n```text\n## Пример\n- [ ] Текст в коде\n```";
    const outline = observeReferenceStructure(source);
    expect(outline.headings).toEqual(["Что случилось"]);
    expect(() => validateReferenceStructure({ ...article, ...outline })).toThrow(/missing.*checklist/);
  });

  it("requires a worked example, distinct headings and one shared list of links", () => {
    const base = { ...article, markers: ["checklist", "example"] };
    expect(() => validateReferenceStructure({ ...base, headings: ["Итог"], markers: ["checklist"] })).toThrow(/missing.*example/);
    expect(() => validateReferenceStructure({ ...base, headings: ["Итог", " итог"] })).toThrow(/unique/);
    expect(() => validateReferenceStructure({ ...base, headings: ["Связанные главы"] })).toThrow(/duplicates/);
  });

  it("retains the synthetic case disclosure", () => {
    const sample = documents.find(({ data }) => data.entityId === "agent-session-cache-reuse")!;
    const observed = observeReferenceStructure(sample.content.replace("> **Синтетический кейс.**", ""));
    expect(() => validateReferenceStructure({
      entityId: "agent-session-cache-reuse", contentType: "case", ...observed
    })).toThrow(/missing.*synthetic-disclosure/);
  });
});

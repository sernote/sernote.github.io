export type ReferenceStructureContentType =
  | "platform-area"
  | "platform-component"
  | "case";

export function observeReferenceStructure(content: string) {
  const prose = content.replace(/^```[^\n]*\n[\s\S]*?^```\s*$/gm, "<CodeSample />");
  return {
    headings: Array.from(prose.matchAll(/^## (.+)$/gm), match => match[1]),
    markers: [
      ...(/^> \*\*Синтетический кейс\.\*\*/m.test(prose) ? ["synthetic-disclosure"] : []),
      ...(/^- \[ \] \S/m.test(prose) ? ["checklist"] : []),
      ...(/^(?:\| |<(?:CodeSample|ChapterFlow|ChapterBars|MeetingStep|Drylay\w*|CacheRoutingLab|ToolOrderLab)\b)/m.test(prose)
        ? ["example"] : [])
    ]
  };
}

/** Require evidence and actionable checks while leaving the outline to the author. */
export function validateReferenceStructure(input: {
  entityId: string;
  contentType: ReferenceStructureContentType;
  headings: readonly string[];
  markers: readonly string[];
}): void {
  const required = ["example", "checklist"];
  if (input.contentType === "case") required.push("synthetic-disclosure");

  const missing = required.filter(marker => !input.markers.includes(marker));
  if (missing.length) {
    throw new Error(`Reference ${input.entityId} is missing ${missing.join(", ")}`);
  }

  const headings = input.headings.map(heading => heading.trim().replace(/\s+/g, " ").toLowerCase());
  if (!headings.length || headings.includes("") || new Set(headings).size !== headings.length) {
    throw new Error(`Reference ${input.entityId} needs unique section headings`);
  }
  if (headings.includes("связанные главы")) {
    throw new Error(`Reference ${input.entityId} duplicates the shared reading list`);
  }
}

export type ReferenceStructureContentType =
  | "platform-area"
  | "platform-component"
  | "case";

const chapterPlan = Object.freeze({
  headings: Object.freeze([
    "Проблема",
    "Симптомы",
    "Ментальная модель",
    "Архитектура",
    "Метрики",
    "Компромиссы",
    "Антипаттерны",
    "Чеклист",
    "Связанные главы"
  ]),
  markers: Object.freeze([] as string[])
});

const REFERENCE_STRUCTURE_PLAN = Object.freeze({
  "platform-area": chapterPlan,
  "platform-component": chapterPlan,
  case: Object.freeze({
    headings: Object.freeze([
      "Два шага агента",
      "Где обрывается совпадение",
      "Как повторить проверку",
      "Что означает AP-2",
      "Можно ли просто отсортировать список",
      "Как проверить эффект на модели"
    ]),
    markers: Object.freeze(["synthetic-disclosure"])
  })
} satisfies Record<
  ReferenceStructureContentType,
  Readonly<{ headings: readonly string[]; markers: readonly string[] }>
>);

/** Build-time gate fed by headings and semantic markers observed in actual MDX. */
export function validateReferenceStructure(input: {
  entityId: string;
  contentType: ReferenceStructureContentType;
  headings: readonly string[];
  markers: readonly string[];
}): void {
  const plan = REFERENCE_STRUCTURE_PLAN[input.contentType];
  const observedHeadings = new Set(input.headings);
  const observedMarkers = new Set(input.markers);
  const missing = [
    ...plan.headings.filter((heading) => !observedHeadings.has(heading)),
    ...plan.markers.filter((marker) => !observedMarkers.has(marker))
  ];

  if (missing.length > 0) {
    throw new Error(
      `Reference ${input.entityId} is missing required sections or markers: ${missing.join(", ")}`
    );
  }

  const headingsMatchPlan =
    input.headings.length === plan.headings.length &&
    plan.headings.every((heading, index) => input.headings[index] === heading);
  if (!headingsMatchPlan) {
    throw new Error(
      `Reference ${input.entityId} headings do not match the required order: ${plan.headings.join(" | ")}`
    );
  }
}

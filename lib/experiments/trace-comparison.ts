import { numberRu, readNumber } from "./platform-decisions";
import { stages, traces, type Stage } from "./request-path";

export type TraceInputs = [string[], string[]];
export type TimeScope = "ttft" | "total";
type Sample = (typeof traces)[number];

export const traceValues = (sample: Sample) => stages.map(({ id }) => String(sample.times[id]));
export const initialTraces: TraceInputs = [traceValues(traces[1]), traceValues(traces[2])];

export function sampleId(values: string[]) {
  return traces.find(trace => stages.every(({ id }, i) => values[i] === String(trace.times[id])))?.id ?? "custom";
}

// Accept spreadsheet selections, never a payload or a list of unrelated percentiles.
export function pastedTimes(text: string, target: 0 | 1, current: TraceInputs): TraceInputs | null {
  const rows = text.replace(/\r\n?/g, "\n").replace(/\n+$/, "").split("\n").map(row => row.split("\t"));
  if (rows.length !== stages.length || rows[0].length > 2 || rows.some(row =>
    row.length !== rows[0].length || row.some(cell => readNumber(cell, 3) === null)
  )) return null;
  const column = (i: number) => rows.map(row => row[i].trim());
  if (rows[0].length === 2) return [column(0), column(1)];
  return target === 0 ? [column(0), current[1]] : [current[0], column(0)];
}

// Use integer µs internally so fractional millisecond inputs can cancel exactly.
const micros = (value: number) => Math.round(value * 1000);
const ttftEnd = stages.findIndex(({ id }) => id === "prefill") + 1;

export function compareTraces(inputs: TraceInputs) {
  const values = inputs.map(column => stages.map((_, i) => readNumber(column[i] ?? "", 3)));
  if (values.some(column => column.includes(null))) return { values, report: null, error:
    "Длительность этапа может быть от 0 до 1 000 000 мс. Допустимо до трёх знаков после запятой." };
  if (values.some(column => column.every(time => time === 0))) return { values, report: null, error:
    "В каждой трассе хотя бы один этап должен длиться больше нуля." };
  const rows = stages.map((stage, i) => {
    const a = values[0][i]!;
    const b = values[1][i]!;
    return { ...stage, a, b, delta: (micros(b) - micros(a)) / 1000 };
  });
  function summarize(limit: number) {
    const visible = rows.slice(0, limit);
    const sum = (key: "a" | "b") => visible.reduce((sum, row) => sum + micros(row[key]), 0);
    const a = sum("a");
    const b = sum("b");
    const max = Math.max(...visible.map(row => row.delta));
    const min = Math.min(...visible.map(row => row.delta));
    return {
      a: a / 1000, b: b / 1000, delta: (b - a) / 1000, visible,
      increased: visible.filter(row => max > 0 && row.delta === max),
      decreased: visible.filter(row => min < 0 && row.delta === min)
    };
  }
  return { values, error: null, report: { rows, ttft: summarize(ttftEnd), total: summarize(stages.length) } };
}

export type TraceReport = NonNullable<ReturnType<typeof compareTraces>["report"]>;

export const ms = (value: number) => numberRu(value, 3);
export const difference = (value: number) => value > 0 ? "+" + ms(value) : ms(value);
export const timeLabels = { ttft: "Первый токен", total: "Весь ответ" };

// A comparison indicates where to look. Two traces alone cannot establish causation.
const checks: Record<Stage, string> = {
  context: "Сравните, сколько времени заняли поиск документов и сборка истории. Проверьте, сколько раз приложение вызывало поиск.",
  gateway: "Соберите попытки по ключу запроса и посчитайте, сколько времени шлюз ждал перед повтором.",
  routing: "Проверьте, сколько времени занял выбор реплики и когда маршрутизатор получил сведения о её очереди.",
  queue: "Сравните время ожидания у соседних реплик. Если задержка выросла только у одной, посмотрите, какие запросы она обрабатывала.",
  prefill: "Сверьте длину промпта и число токенов из кэша. Время обработки могло вырасти и из-за промаха кэша, и из-за того, что промпт стал длиннее.",
  decode: "Сначала проверьте длину ответа. Для ответов похожей длины сравните паузы между токенами при одинаковой нагрузке.",
  delivery: "Сравните время отправки последнего токена с моментом показа текста на клиенте. Проверьте, не буферизует ли прокси ответ."
};

export function inspectTrace(report: TraceReport, scope: TimeScope) {
  const { increased, decreased, delta } = report[scope];
  const changes = increased.length ? increased : decreased;
  const focus = changes[0];
  if (!focus) {
    const later = scope === "ttft" && report.total.visible.some(row => row.delta !== 0);
    return {
      finding: later ? "Разница после первого токена" : "Интервалы совпадают",
      check: later ? "Выберите «Весь ответ», чтобы сравнить генерацию и доставку."
        : "Если на экране ответ появился позже, уточните, в какой момент остановили таймер. Проверьте ещё несколько похожих запросов."
    };
  }
  const labels = changes.map(row => row.label).join(", ");
  const finding = `${labels} · ${difference(focus.delta)} мс${changes.length > 1 ? " на каждом этапе" : ""}`;
  const different = report[scope].visible.filter(row => row.delta !== 0);
  let offset = "";
  if (delta === 0 && different.length === 2) {
    offset = `В трассе Б этап «${decreased[0].label}» стал короче на ${ms(focus.delta)} мс. Вся разница ушла на этап «${focus.label}». `;
  } else if (delta === 0) {
    offset = "Общее время совпадает. Одни этапы прошли быстрее, другие заняли больше времени. ";
  }
  return { finding, check: offset + checks[focus.id], focus };
}

export function traceNote(report: TraceReport, scope: TimeScope) {
  const { finding, check } = inspectTrace(report, scope);
  const row = (item: { a: number; b: number; delta: number }) =>
    `${ms(item.a)} | ${ms(item.b)} | ${difference(item.delta)} |`;
  return [
    "## Две трассы запроса", "",
    "Время указано в миллисекундах, этапы идут подряд. Таймер запускаем в начале сборки контекста. Первый токен готов на сервере в конце prefill.", "",
    "| Этап | А | Б | Б − А |", "| --- | ---: | ---: | ---: |",
    ...report.rows.map(item => `| ${item.label} | ${row(item)}`),
    `| Первый токен | ${row(report.ttft)}`, `| Весь ответ | ${row(report.total)}`, "",
    `### ${timeLabels[scope]} · ${finding}`, "", check
  ].join("\n");
}

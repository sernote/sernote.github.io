/** Independent teaching examples. No traffic samples or vendor pricing. */
export const situations = [
  { id: "retries", topic: "Нагрузка", title: "Пик прошёл, очередь растёт" },
  { id: "unit-cost", topic: "Стоимость", title: "Вызов дешевле, задача дороже" },
  { id: "quality", topic: "Качество", title: "Средняя оценка скрыла ошибки" },
  { id: "tool-call", topic: "Агенты", title: "Таймаут при создании заявки" }
] as const;

export type Situation = (typeof situations)[number]["id"];

export function numberRu(value: number, digits = 2) {
  return value.toLocaleString("ru-RU", { maximumFractionDigits: digits });
}

/** Standalone non-negative decimals, including pasted RU values with grouped thousands. */
export function readNumber(input: string, precision: number, max = 1_000_000) {
  const normalized = input.trim().replace(",", ".");
  if (!/^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:\.\d+)?$/.test(normalized)) return null;
  if ((normalized.split(".")[1]?.length ?? 0) > precision) return null;
  const value = Number(normalized.replace(/[ \u00a0\u202f]/g, ""));
  return value <= max ? value : null;
}

export const load = { initial: 120, arrivals: 14, capacity: 20, seconds: 60 } as const;

// A fluid queue, not a simulation of a retry policy. Only waiting attempts are counted.
export function queueAfterPeak(retries: number, { initial, arrivals, capacity }: {
  initial: number; arrivals: number; capacity: number;
} = load) {
  const { seconds } = load;
  const rate = arrivals + retries - capacity;
  const emptyAt = rate < 0 ? initial / -rate : null;
  const pending = Math.max(0, initial + seconds * rate);
  return { rate, emptyAt, pending };
}

export function estimateQueue(fields: Record<"initial" | "arrivals" | "capacity", string>, retries: number) {
  const initial = readNumber(fields.initial, 0, 10000);
  const arrivals = readNumber(fields.arrivals, 0, 10000);
  const capacity = readNumber(fields.capacity, 0, 10000);
  if (initial === null || arrivals === null || capacity === null) return null;
  const reserve = capacity - arrivals;
  const maxRetries = Math.max(14, arrivals, reserve + 8);
  // Keep both axes fixed as the retry rate changes.
  const peak = initial + (maxRetries - reserve) * load.seconds;
  const step = 10 ** (Math.floor(Math.log10(peak)) - 1);
  const max = Math.ceil(peak / (step * 2)) * step * 2;
  const effective = Math.min(maxRetries, retries);
  return { initial, reserve, maxRetries, max, retries: effective, ...queueAfterPeak(effective, { initial, arrivals, capacity }) };
}

export const costFields = [
  { key: "price", label: "₽ за вызов", precision: 2 },
  { key: "calls", label: "Вызовов", precision: 0 },
  { key: "solved", label: "Решено задач", precision: 0 }
] as const;
type Costs = Record<(typeof costFields)[number]["key"], string>;
export const defaultCosts: [Costs, Costs] = [
  { price: "4", calls: "1200", solved: "960" },
  { price: "2,50", calls: "2040", solved: "850" }
];

export function unitCost(input: Costs) {
  const price = readNumber(input.price, 2);
  const calls = readNumber(input.calls, 0);
  const solved = readNumber(input.solved, 0);
  const invalid = {
    price: price === null, calls: calls === null,
    solved: solved === null || (calls !== null && solved > calls)
  };
  if (price === null || calls === null || solved === null) {
    return { invalid, error: "Введите числа от 0 до 1 000 000. В цене можно указать копейки. Число вызовов и задач должно быть целым." } as const;
  }
  if (solved > calls) return { invalid, error: "Решённых задач больше, чем вызовов. Здесь для каждой задачи нужен хотя бы один вызов." } as const;
  const kopecks = Math.round(price * 100) * calls;
  const spend = kopecks / 100;
  return { invalid, error: null, price, calls, solved, spend, kopecks, cost: solved ? spend / solved : null } as const;
}

export function compareCosts(before: Costs, after: Costs) {
  const a = unitCost(before);
  const b = unitCost(after);
  if (a.error !== null || b.error !== null) return { a, b, result: null };
  if (a.cost === null || b.cost === null) {
    return { a, b, result: null, reason: "Нет решённых задач. Для расчёта цены нужен хотя бы один принятый ответ." };
  }
  // Round down to a whole kopeck. Cross products can exceed Number.MAX_SAFE_INTEGER.
  const budget = BigInt(a.kopecks) * BigInt(b.solved);
  const actual = BigInt(b.kopecks) * BigInt(a.solved);
  const maxPrice = Number(budget / BigInt(a.solved * b.calls)) / 100;
  const relative = a.kopecks > 0 ? 100 * Number(actual - budget) / Number(budget) : null;
  return { a, b, result: { before: a.cost, after: b.cost, relative, maxPrice } };
}

export const slices = [
  { label: "Обычные вопросы", before: 80, after: 86 },
  { label: "Возвраты", before: 96, after: 72 }
] as const;
export const minAcceptedReturns = 90;

export function qualityAt(share: number, returns: number = slices[1].after) {
  const mean = (key: "before" | "after") =>
    ((100 - share) * slices[0][key] + share * (key === "before" ? slices[1].before : returns)) / 100;
  return { before: mean("before"), after: mean("after"), passed: returns >= minAcceptedReturns };
}

/** With deduplication, the service commits a result and its operation key atomically. */
export function retryWrite(committed: boolean, sameKey: boolean, deduplicates = true) {
  const reused = committed && sameKey && deduplicates;
  const duplicate = committed && !reused;
  return {
    first: committed ? "Создана №741" : "Не дошёл до сервиса",
    second: duplicate ? "Создана №742" : reused ? "Вернулась №741" : "Создана №741",
    count: duplicate ? 2 : 1
  };
}

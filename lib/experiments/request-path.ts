// Single, sequential, illustrative traces. Durations are in milliseconds.
// The first token leaves the model at the end of the prefill stage in this example.
export const stages = [
  {
    id: "context", label: "Контекст", heading: "Подготовить промпт",
    detail: "Человек уже ждёт ответа, пока приложение ищет документы и собирает историю разговора. Запрос к модели ещё не отправлен.",
    metric: "Время поиска и сборки промпта",
    check: "Если поиск уже закончился, а запрос ещё не ушёл, проверьте, сколько времени заняло добавление истории и описаний инструментов.",
    href: "/ai-platform/areas/context-agent-runtime", action: "Как собрать контекст агента"
  },
  {
    id: "gateway", label: "Шлюз", heading: "Принять запрос",
    detail: "Шлюз проверяет права и лимиты. За одним успешным ответом могут скрываться несколько попыток.",
    metric: "Время на шлюзе и число попыток",
    check: "Найдите все попытки по номеру запроса. Сложите время ожидания перед повторами.",
    href: "/ai-platform/areas/control-plane", action: "Чем управляет шлюз"
  },
  {
    id: "routing", label: "Маршрут", heading: "Выбрать реплику",
    detail: "У одной реплики в кэше уже есть начало промпта, у другой короче очередь. Маршрутизатор выбирает, куда направить запрос.",
    metric: "Реплика и время последнего обновления данных о кэше",
    check: "Сравните прогноз маршрутизатора с фактическим временем ожидания и числом токенов из кэша.",
    href: "/blog/what-cache-router-knows", action: "Что знает маршрутизатор"
  },
  {
    id: "queue", label: "Очередь", heading: "Дождаться места",
    detail: "Запрос ждёт, пока планировщик найдёт место в батче и выделит память. Общий префикс уже может быть в кэше этой реплики.",
    metric: "Время в очереди на выбранной реплике",
    check: "Сколько придётся ждать эту реплику и за какое время соседняя обработает промпт заново?",
    href: "/ai-platform/components/prefix-cache#experiment", action: "Сравнить два маршрута"
  },
  {
    id: "prefill", label: "Prefill", heading: "Обработать промпт",
    detail: "Модель обрабатывает ту часть промпта, которой нет в кэше, и выдаёт первый токен. В этом примере здесь заканчивается отсчёт TTFT.",
    metric: "Сколько токенов удалось взять из кэша",
    check: "Сравните начало двух соседних запросов. Из-за новой даты или перестановки инструментов общий префикс мог стать короче.",
    href: "/projects/drylay#first-dry-test", action: "Запустить пример в drylay"
  },
  {
    id: "decode", label: "Генерация", heading: "Продолжить ответ",
    detail: "На этом этапе модель генерирует оставшиеся токены. Даже если первый токен пришёл вовремя, текст может появляться рывками.",
    metric: "Число выходных токенов и время на токен",
    check: "Выберите ответы похожей длины и сравните паузы между токенами при одинаковой нагрузке.",
    href: "/ai-platform/components/batching", action: "Как делят память при генерации"
  },
  {
    id: "delivery", label: "Доставка", heading: "Показать результат",
    detail: "На сервере генерация уже закончилась. Осталось проверить, что клиент получил последнюю часть ответа и показал её человеку.",
    metric: "Время между последним токеном и показом ответа",
    check: "Сверьте число завершённых ответов на сервере и на клиенте. Отдельно посчитайте обрывы и случаи, когда текст так и не появился на экране.",
    href: "/ai-platform/areas/operations-economics", action: "Что увидел пользователь"
  }
] as const;

export type Stage = (typeof stages)[number]["id"];
const ordinary = { context: 24, gateway: 16, routing: 10, queue: 65, prefill: 185, decode: 1160, delivery: 40 };

type Trace = {
  id: string;
  label: string;
  focus: Stage;
  times: Record<Stage, number>;
  observation: string;
};

export const traces = [
  {
    id: "chat", label: "Обычный чат", focus: "prefill", times: ordinary,
    observation: "Первый токен готов через 300 мс. Ещё 1,2 с уходит на генерацию остальных токенов и показ ответа."
  },
  {
    id: "queue", label: "Длинная очередь", focus: "queue", times: { ...ordinary, queue: 965 },
    observation: "Запрос ждал места 965 мс вместо 65 мс. Все лишние 900 мс ушли на очередь. Сама модель работала с прежней скоростью."
  },
  {
    id: "miss", label: "Холодный кэш", focus: "prefill", times: { ...ordinary, prefill: 1085 },
    observation: "Первый токен снова готов через 1,2 с. Запрос ждал в очереди обычные 65 мс. Лишние 900 мс ушли на повторную обработку промпта."
  },
  {
    id: "long", label: "Длинный ответ", focus: "decode", times: { ...ordinary, decode: 3060 },
    observation: "Первый токен пришёл вовремя. На продолжение ушло 3,06 с вместо привычных 1,16 с."
  }
] as const satisfies readonly Trace[];

export function timeline(trace: Trace) {
  let elapsed = 0;
  let ttft = 0;
  const intervals = stages.map(({ id }) => {
    const start = elapsed;
    const duration = trace.times[id];
    elapsed += duration;
    if (id === "prefill") ttft = elapsed;
    return { start, duration, end: elapsed };
  });
  return { intervals, total: elapsed, ttft };
}

export function readSelection(search: string) {
  const params = new URLSearchParams(search);
  const trace = traces.find(({ id }) => id === params.get("trace")) ?? traces[0];
  const stage = stages.find(({ id }) => id === params.get("step")) ?? stages.find(({ id }) => id === trace.focus)!;
  return { trace, stage };
}

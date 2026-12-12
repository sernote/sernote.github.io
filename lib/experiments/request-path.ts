// Single, sequential, illustrative traces. Durations are in milliseconds.
// The first token leaves the model at the end of the prefill stage in this example.
export const stages = [
  {
    id: "context", label: "Контекст", heading: "Собрать вход",
    detail: "Приложение достаёт историю, документы и описания инструментов. Пока оно ждёт поиск, модель ещё не получила запрос.",
    metric: "Время поиска и сборки промпта",
    check: "Сравните время до отправки запроса с длительностью каждого вызова поиска.",
    href: "/blog/agents-built-it-users-arrived", action: "Как меняется сервис с агентами"
  },
  {
    id: "gateway", label: "Шлюз", heading: "Принять запрос",
    detail: "Шлюз проверяет доступ, применяет лимиты и передаёт запрос дальше. Повторная попытка может скрыть задержку за успешным ответом.",
    metric: "Время на шлюзе и число попыток",
    check: "Соберите все попытки одного запроса по общему идентификатору. Отделите ожидание повтора от работы модели.",
    href: "/blog/ai-platform-before-gpu", action: "С чего начинается AI-платформа"
  },
  {
    id: "routing", label: "Маршрут", heading: "Выбрать реплику",
    detail: "Маршрутизатор сравнивает доступные реплики. На одной уже есть нужный префикс, у другой короче очередь.",
    metric: "Выбор реплики и возраст данных о ней",
    check: "Сопоставьте прогноз маршрутизатора с реальной очередью и числом токенов, которые реплика прочитала из кэша.",
    href: "/blog/what-cache-router-knows", action: "Что знает маршрутизатор"
  },
  {
    id: "queue", label: "Очередь", heading: "Дождаться места",
    detail: "Планировщик ждёт, пока для запроса освободятся ресурсы. Даже готовый префикс не поможет, если реплика занята.",
    metric: "Время в очереди на выбранной реплике",
    check: "Сравните время ожидания с ценой повторной обработки входа на свободной реплике.",
    href: "/ai-platform/components/prefix-cache#experiment", action: "Сравнить два маршрута"
  },
  {
    id: "prefill", label: "Prefill", heading: "Обработать вход",
    detail: "Модель обрабатывает ту часть входа, которую не удалось взять из кэша, и выдаёт первый токен. На этом заканчивается ожидание начала ответа.",
    metric: "Входные токены, прочитанные из кэша",
    check: "Сравните начало двух соседних запросов. Текущее время или новый порядок инструментов могут оборвать совпадение.",
    href: "/projects/drylay#first-dry-test", action: "Запустить пример в drylay"
  },
  {
    id: "decode", label: "Генерация", heading: "Продолжить ответ",
    detail: "После первого токена модель генерирует остальные. Даже при быстром старте длинный ответ или большие паузы между токенами задержат завершение.",
    metric: "Число выходных токенов и время на токен",
    check: "Сначала сравните длину ответов. Затем сопоставьте паузы между токенами при одинаковой нагрузке.",
    href: "/blog/hybrid-reasoners-in-production", action: "Когда разделять пулы"
  },
  {
    id: "delivery", label: "Доставка", heading: "Показать результат",
    detail: "Последний токен уже вышел из модели. Осталось доставить его клиенту, отобразить текст и завершить поток.",
    metric: "От последнего токена до показа ответа",
    check: "Сверьте конец потока на сервере с событием на клиенте. Отдельно посчитайте обрывы и проверьте, решена ли задача пользователя.",
    href: "/ai-platform/areas/inference-plane#метрики", action: "Разобрать метрики"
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
    observation: "Первый токен готов через 300 мс. Ещё 1,2 с уходит на генерацию остальных токенов и доставку."
  },
  {
    id: "queue", label: "Длинная очередь", focus: "queue", times: { ...ordinary, queue: 965 },
    observation: "Первый токен пришёл на 900 мс позже. Дополнительные 900 мс прошли в очереди. Скорость модели осталась прежней."
  },
  {
    id: "miss", label: "Холодный кэш", focus: "prefill", times: { ...ordinary, prefill: 1085 },
    observation: "Те же 1,2 с до первого токена, что и в сценарии с очередью. Здесь дополнительные 900 мс ушли на повторную обработку входа."
  },
  {
    id: "long", label: "Длинный ответ", focus: "decode", times: { ...ordinary, decode: 3060 },
    observation: "Начало ответа пришло вовремя. На остальные токены ушло почти втрое больше времени, чем в обычном чате."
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

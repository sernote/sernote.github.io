import type { V3Source } from "./source-core";
import type { V3Frontmatter } from "./schema";
import { getCanonicalUrl } from "./registry";

// The opening chapter of each part is the corresponding area on the platform map.
// Order is editorial. Titles, destinations and publication state belong to the MDX registry.
const plan = [
  ["Продукт и стратегия", [
    ["strategy-boundaries", "На расшифровку звонка есть пять секунд. Ближайший GPU освободится через восемь. Поможет ли приоритет в очереди?"],
    ["execution-path", "Для окупаемости нужно 80 тысяч текстов в месяц. Свои серверы успевают обработать только 70 тысяч."],
    ["workload", "При одинаковом числе запросов в секунду одному сервису нужно генерировать в 150 раз больше токенов."]
  ]],
  ["Управление запросами", [
    ["control-plane", "После смены модели чат работает, а импорт актов останавливается на первой же пустой дате."],
    ["model-routing", "«Как отменить заказ?» и «Отмени заказ» требуют разных действий. Сколько стоит ошибка маршрутизатора?"],
    ["admission", "На переиндексацию ушёл всего 1% месячной квоты. Почему покупатель уже не может дождаться ответа от поиска?"],
    ["retries", "Первые слова нужно показать через 700 мс. Запасной пул обычно возвращает их через 800 мс."]
  ]],
  ["Инференс", [
    ["inference-plane", "Первый токен пришлось ждать лишние 900 мс. Как по трассе отличить очередь от долгой обработки промпта?"],
    ["batching", "Хватит ли 12 ГиБ под KV-кэш для двадцати диалогов на Mistral и Qwen? Расчёт и настройки vLLM и SGLang."],
    ["prefix-cache", "Кэш экономит 520 мс. Как долго стоит ждать занятую реплику?"],
    ["speech", "Вместо имени в расшифровке стоит «Голос 2». Что помощник может перенести в протокол?"],
    ["async-jobs", "Сбой на последней странице документа. Как продолжить с места остановки и не платить за первые 39 страниц дважды?"],
    ["drylay-experiment", "Четыре реплики с выбором по загрузке обогнали пять с привязкой по префиксу. Что изменится, если уменьшить KV-кэш?"]
  ]],
  ["Контекст и агенты", [
    ["context-agent-runtime", "Где хранить разрешение на отправку письма, если историю придётся сжать?"],
    ["retrieval", "Поиск нашёл правило и исключение. Как получилось, что модель увидела только правило?"],
    ["embeddings", "Как перестроить индекс, пока в каталоге меняют и удаляют товары?"],
    ["tool-execution", "Сервис создал задачу, но ответ потерялся. Как повторить запрос, чтобы в списке осталась одна задача?"]
  ]],
  ["Качество и выпуск", [
    ["quality-lifecycle", "Правильных ответов стало на 30 больше, но в вопросах о возврате помощник допустил 26 новых ошибок."],
    ["model-selection", "Как сравнить две модели, если промпт уже настроили под одну из них?"],
    ["rollout", "После отката модели всё ещё появляются пустые задачи. Какие версии нужно откатывать вместе?"]
  ]],
  ["Эксплуатация и экономика", [
    ["operations-economics", "Через 92 секунды протокол уже открывается по ссылке. Через десять минут во вкладке всё ещё «Обрабатываем»."],
    ["capacity", "Пять реплик на трёх серверах. Выдержит ли чат отказ одного сервера в час пик?"],
    ["unit-economics", "Вызов подешевел на 37,5%, а решённая задача подорожала на 20%."],
    ["incident", "В 10:12 новые ответы снова приходят вовремя. В 10:20 всё ещё неизвестно, что стало с двадцатью прежними запросами."]
  ]],
  ["Данные и ответственность", [
    ["security-ownership", "Участнику закрыли доступ к протоколу. Что он увидит в старом диалоге с помощником?"],
    ["ownership", "Сервис подключали пять дней. Код написали за один. Куда ушли остальные четыре?"]
  ]]
] as const;

export const platformAreaIds = plan.map(([, chapters]) => chapters[0][0]);
export const chapterIds = plan.flatMap(([, chapters]) => chapters.map(([id]) => id));
export type ChapterId = (typeof chapterIds)[number];

export type Chapter = {
  id: ChapterId;
  number: string;
  title: string;
  question: string;
  href: string;
  keywords: string;
};
export type HandbookPart = {
  id: string;
  number: string;
  title: string;
  chapters: Chapter[];
};
export type Handbook = HandbookPart[];

export const meetingPath: readonly [ChapterId, string][] = [
  ["strategy-boundaries", "Один коллега подготовит смету, второго попросили её проверить. Что запишем в черновики?"],
  ["speech", "Как по двум репликам понять, договорились ли участники о переносе срока?"],
  ["context-agent-runtime", "Участник выбрал исполнителя и дату. Что должно сохраниться, если он закроет вкладку до подтверждения?"],
  ["tool-execution", "Сервис создал задачу, но ответ потерялся. Повторяем запрос с тем же ключом."],
  ["quality-lifecycle", "Проверяем, что помощник создаёт ровно одну задачу и только после подтверждения."],
  ["operations-economics", "Протокол можно скачать через 92 секунды. Почему через десять минут во вкладке всё ещё «Обрабатываем»?"],
  ["security-ownership", "У одного участника отозвали доступ к записи. Что теперь видит каждый из двоих?"],
  ["ownership", "Что делать с поручением, которое никто не подтверждал?"]
];

export const chapterTerms: Partial<Record<ChapterId, string>> = {
  "strategy-boundaries": "с чего начать контракт сценарий зрелость граница стратегия",
  "execution-path": "свои серверы GPU стоимость владения купить аренда провайдер локально облако",
  workload: "бенчмарк нагрузочное тестирование генератор всплеск пик профиль нагрузка",
  "control-plane": "шлюз совместимость версия конфигурации реестр моделей",
  "model-routing": "маршрутизация роутер каскад классификатор",
  admission: "очередь лимит перегрузка квота приоритет бюджет отказ",
  retries: "попытки повторы ретраи таймауты отмена запасной маршрут",
  "inference-plane": "медленно тормозит задержка первый токен очередь TTFT prefill decode TPOT",
  batching: "VRAM ускоритель сколько памяти размеры ключи значения батчинг",
  "prefix-cache": "префиксный кэш промпт cache hit miss токены",
  speech: "распознавание речи голоса диаризация аудио участники транскрибация",
  "async-jobs": "очередь задачи асинхронная обработка прогресс отмена распознавание документов",
  "drylay-experiment": "драйлай симулятор скорость потока реплики",
  "context-agent-runtime": "состояние память агент сжатие истории окно контекста",
  retrieval: "поиск по базе знаний раг ранжирование источники релевантность",
  embeddings: "переиндексация векторы индексы эмбеддинги",
  "tool-execution": "повтор вызова инструмент дубли таймаут идемпотентность",
  "quality-lifecycle": "набор тесты оценка качества разметка регрессия выборка доверительный интервал",
  "model-selection": "сравнение моделей бенчмарк судья рейтинг",
  rollout: "раскатка откат канарейка релиз теневой режим",
  "operations-economics": "метрики логи наблюдаемость трассировка таймеры перцентиль",
  capacity: "сайзинг сколько GPU серверы реплики мощность запас масштабирование",
  "unit-economics": "цена стоимость задачи расходы деньги себестоимость биллинг",
  incident: "инциденты разбор аварии расследование восстановление",
  "security-ownership": "безопасность данные права доступ изоляция защита персональные данные",
  ownership: "ответственность владелец роли команда поддержка эскалация дежурство"
};

export function getHandbook(source: V3Source): Handbook {
  return orderChapters([
    ...source.listLocalCanonical("platform-area", "ru"),
    ...source.listLocalCanonical("platform-component", "ru")
  ]);
}

export function orderChapters(records: V3Frontmatter[]): Handbook {
  const entries = new Map(records.map(record => [record.entityId, record]));
  let chapterNumber = 0;
  const parts = plan.map(([title, outline], index) => {
    const area = outline[0][0];
    const chapters = outline.map(([id, question], position) => {
      const record = entries.get(id);
      const belongsHere = position === 0
        ? record?.type === "platform-area" && record.order === index + 1
        : record?.type === "platform-component" && record.primaryAreaId === area;
      if (!record || !belongsHere) throw new Error(`Handbook chapter missing, repeated or misplaced: ${id}`);
      entries.delete(id);
      const number = String(++chapterNumber).padStart(2, "0");
      const keywords = [record.description, ...record.topics, chapterTerms[id]].join(" ");
      return { id, number, title: record.title, question, href: getCanonicalUrl(record), keywords };
    });
    return { id: area, title, number: String(index + 1).padStart(2, "0"), chapters };
  });
  if (entries.size) throw new Error(`Unlisted handbook chapters: ${[...entries.keys()].join(", ")}`);
  return parts;
}

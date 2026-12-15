import Link from "next/link";
import {
  ArrowUpRight, Cpu, Gauge, ListOrdered, MemoryStick, Network, Search, Server, Workflow, Wrench,
  type LucideIcon
} from "lucide-react";
import type { ChapterId, Handbook } from "@/lib/content-v3/handbook";
import { cacheRoutingPresets, compareCacheRoutes } from "@/lib/experiments/cache-routing";
import s from "./system-map.module.css";

type Node = {
  id: string;
  label: string;
  icon: LucideIcon;
  role: string;
  symptom: string;
  diagnosis: string;
  chapters: [ChapterId, ChapterId];
};

// One possible serving path. Solid lines carry the model request.
// Dotted branches show dependencies, not additional sequential stages.
const { candidateA, candidateB, winner } = compareCacheRoutes(cacheRoutingPresets.coldWins);
const savedPrefillMs = candidateB.prefillMs - candidateA.prefillMs;
const extraWaitMs = candidateA.queueMs - candidateB.queueMs;
const nodes = [
  {
    id: "search", label: "Поиск", icon: Search,
    role: "Подбирает фрагменты документов для ответа.",
    symptom: "Поиск нашёл нужный документ, но модель пропустила исключение из правил.",
    diagnosis: "Сравните выдачу поиска с готовым промптом. Если при сокращении текста исчез соседний пункт, передавайте его вместе с основным правилом.",
    chapters: ["retrieval", "embeddings"]
  },
  {
    id: "agent", label: "Агент", icon: Workflow,
    role: "Собирает контекст и хранит состояние задачи между вызовами модели.",
    symptom: "После сжатия истории агент забыл, кому отправить письмо.",
    diagnosis: "Сохраните адресата и версию черновика отдельно от переписки. Перед отправкой проверьте, что человек одобрил именно эту версию.",
    chapters: ["context-agent-runtime", "security-ownership"]
  },
  {
    id: "tools", label: "Инструменты", icon: Wrench,
    role: "Выполняют действия во внешних сервисах.",
    symptom: "После таймаута неизвестно, успел ли сервис выполнить операцию.",
    diagnosis: "Запросите статус операции по её идентификатору. Перед повтором проверьте, защищает ли сервис от дублей и как долго хранит ключ операции.",
    chapters: ["tool-execution", "quality-lifecycle"]
  },
  {
    id: "limits", label: "Квоты", icon: Gauge,
    role: "Ограничивают потребление ресурсов каждым сервисом.",
    symptom: "Переиндексация заняла все свободные места в пуле, хотя месячная квота почти не израсходована.",
    diagnosis: "Ограничьте число одновременных фоновых запросов. Проверьте под нагрузкой, сколько времени чат ждёт свободного места.",
    chapters: ["admission", "workload"]
  },
  {
    id: "gateway", label: "Шлюз", icon: Server,
    role: "Проверяет права и направляет запрос в разрешённый пул моделей.",
    symptom: "После смены модели шлюз возвращает HTTP 200, а импорт документов останавливается.",
    diagnosis: "Отправьте документ без даты по обоим маршрутам. Если новая модель вернула строку «Дата не указана» вместо null, проверьте схему ответа и её версию на шлюзе.",
    chapters: ["control-plane", "rollout"]
  },
  {
    id: "router", label: "Маршрутизатор", icon: Network,
    role: "Выбирает реплику по времени ожидания и данным о блоках KV-кэша.",
    symptom: "У реплики с нужным префиксом длинная очередь.",
    diagnosis: `На A кэш экономит ${savedPrefillMs} мс, но ждать придётся на ${extraWaitMs} мс дольше. Для этого запроса ${winner} быстрее на ${extraWaitMs - savedPrefillMs} мс. В drylay проверьте, сохранится ли выигрыш на потоке запросов.`,
    chapters: ["prefix-cache", "drylay-experiment"]
  },
  {
    id: "cache", label: "KV-кэш", icon: MemoryStick,
    role: "Хранит ключи и значения внимания для уже обработанных токенов.",
    symptom: "Двадцать диалогов поместились в память GPU. Во время генерации места не хватило.",
    diagnosis: "На Mistral ещё по 1 024 токена на диалог увеличат KV-кэш с 10,5 до 13 ГиБ. При лимите 12 ГиБ поместятся 18 диалогов с общим префиксом. Проверьте расчёт без него в главе 09.",
    chapters: ["batching", "prefix-cache"]
  },
  {
    id: "inference", label: "Инференс", icon: Cpu,
    role: "Планировщик собирает батч, модель обрабатывает промпты и генерирует токены.",
    symptom: "Обработка промпта заняла 1 085 мс вместо 185. Время в очереди прежнее.",
    diagnosis: "Сравните начало промптов после подстановки в шаблон. Если в первой строке теперь стоит текущее время, кэш почти не поможет. Перенесите дату за общую часть и повторите замер.",
    chapters: ["inference-plane", "batching"]
  },
  {
    id: "queue", label: "Очередь", icon: ListOrdered,
    role: "На выбранной реплике запрос ждёт места в батче и памяти под KV-кэш.",
    symptom: "Ожидание внутри движка выросло с 65 до 965 мс.",
    diagnosis: "Сравните очереди на репликах. Если соседние свободны, проверьте, куда маршрутизатор отправляет запросы с одним префиксом. Если заняты все, посмотрите, какие запросы удерживают память.",
    chapters: ["inference-plane", "capacity"]
  }
] as const satisfies readonly Node[];

function ReplicaComparison() {
  return (
    <table className={s.routing} aria-label="Очередь и обработка промпта на двух репликах">
      <thead><tr><th scope="col">Реплика</th><th scope="col">Очередь</th><th scope="col">Prefill</th><th scope="col">До конца prefill</th></tr></thead>
      <tbody>
        {[candidateA, candidateB].map((entry, i) => (
          <tr key={i}>
            <th scope="row">{i ? "B · без кэша" : "A · с кэшем"}</th>
            <td>{entry.queueMs} мс</td><td>{entry.prefillMs} мс</td><td>{entry.totalMs} мс</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function SystemMap({ book }: { book: Handbook }) {
  const chapters = new Map(book.flatMap(part => part.chapters).map(ch => [ch.id, ch]));
  return (
    <div className={s.map} data-system-map="">
      <div className={s.blueprint}>
        <fieldset aria-describedby="map-legend">
          <legend><span>Схема платформы</span><small>Выберите узел</small></legend>
          <div className={s.grid}>
            {nodes.map(({ id, label, icon: Icon }) => (
              <label key={id} className={s.node} data-node={id}>
                <input type="radio" name="platform-node" value={id}
                  aria-controls={`inspect-${id}`} defaultChecked={id === "router"} />
                <Icon size={22} strokeWidth={1.65} aria-hidden />
                <span className={s.label}>{label}</span>
                {id !== "agent" && <i aria-hidden />}
              </label>
            ))}
          </div>
        </fieldset>
        <p className={s.legend} id="map-legend"><span>Запрос к модели</span><span>Зависимости</span></p>
      </div>
      <div className={s.inspector} aria-live="polite" aria-atomic="true">
        {nodes.map(({ id, label, role, symptom, diagnosis, chapters: ids }) => (
          <section id={`inspect-${id}`} key={id} data-inspect={id}>
            <h2>{label}</h2>
            <p>{role}</p>
            <div className={s.example}>
              <strong>{symptom}</strong>
              {id === "router" && <ReplicaComparison />}
              <p>{diagnosis}</p>
            </div>
            <div className={s.read}>
              {ids.map(slug => {
                const chapter = chapters.get(slug)!;
                return (
                  <Link key={slug} href={chapter.href} prefetch={false}>
                    <span>{chapter.number}</span>{chapter.title}<ArrowUpRight size={16} aria-hidden />
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

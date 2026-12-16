"use client";

import Link from "next/link";
import { useState, type CSSProperties, type ReactNode } from "react";
import {
  ArrowRight, ArrowRightLeft, BadgeRussianRuble, ChartNoAxesCombined, ChevronRight,
  ArrowUpRight, Database, Download, FileCode2, GitCompareArrows, ListChecks, Map, Network, RotateCcw, Terminal, Workflow
} from "lucide-react";
import {
  compareCosts, costFields, defaultCosts, estimateQueue, load, minAcceptedReturns, numberRu, qualityAt, readNumber,
  retryWrite, situations, slices, type Situation
} from "@/lib/experiments/platform-decisions";
import type { ChapterId, Handbook } from "@/lib/content-v3/handbook";
import type { PlatformLandingViewModel } from "@/lib/content-v3/view-models";
import { replaceExercise, useHandbookLocation } from "./handbook-location";
import { CopyNote } from "./copy-note";
import s from "./decision-lab.module.css";

const icons = { retries: ChartNoAxesCombined, "unit-cost": BadgeRussianRuble, quality: ListChecks, "tool-call": Workflow };

const experiments = {
  retries: { Example: QueueExample, chapter: "retries" },
  "unit-cost": { Example: CostExample, chapter: "unit-economics" },
  quality: { Example: QualityExample, chapter: "quality-lifecycle" },
  "tool-call": { Example: ToolExample, chapter: "tool-execution" }
} as const satisfies Record<Situation, { Example: typeof QueueExample; chapter: ChapterId }>;

export function DecisionLab({ cache, book }: Pick<PlatformLandingViewModel, "cache"> & { book: Handbook }) {
  const chapters = book.flatMap(part => part.chapters);
  const hash = useHandbookLocation();
  const tools = [
    { icon: Map, href: "/ai-platform/map/#request", title: "Путь запроса" },
    { icon: GitCompareArrows, href: "/ai-platform/map/#compare", title: "Сравнить свои трассы" },
    { icon: Network, href: "/ai-platform/map/#architecture", title: "Найти ошибку в поиске" },
    { icon: Database, href: cache.prefix.href + "/#experiment", title: "Выбрать реплику по кэшу" },
    { icon: FileCode2, href: cache.example.href + "/#tool-order", title: "Поменять порядок инструментов" },
    { icon: Terminal, href: "/ai-platform/components/drylay-experiment", title: "Повторить опыт в drylay" }
  ];
  const current = situations.find(item => item.id === hash) ?? situations[0];

  return (
    <section className={s.lab} id="situations" aria-labelledby="situations-heading">
      {situations.map(({ id }) => <span key={id} id={id} className={s.anchor} />)}
      <header>
        <h2 className="atlas-section-title" id="situations-heading">Разборы с расчётами</h2>
        <a href="#experiments" onClick={event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
          event.preventDefault();
          document.getElementById("experiments")?.focus({ preventScroll: true });
          document.getElementById("experiments")?.scrollIntoView();
        }}>Трассы, кэш и drylay <ArrowRight size={16} aria-hidden /></a>
      </header>
      <noscript>Сейчас видны расчёты для учебных данных. Чтобы подставить свои числа, включите JavaScript.</noscript>
      <div className={s.layout}>
        <nav className={s.nav} aria-label="Выберите разбор">
          {situations.map(({ id, topic, title }) => {
            const Icon = icons[id];
            return (
              <a key={id} href={`#${id}`} data-lab={id} aria-current={current.id === id ? "location" : undefined}
                onClick={event => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
                  event.preventDefault();
                  replaceExercise(id);
                }}>
                <span><Icon size={22} strokeWidth={1.75} aria-hidden /></span>
                <div><small>{topic}</small><strong>{title}</strong></div>
                <ChevronRight size={18} aria-hidden />
              </a>
            );
          })}
        </nav>
        <nav id="experiments" tabIndex={-1} className={s.tools} aria-label="Опыты на карте и в главах">
          <h3>На карте и в главах</h3>
          {tools.map(({ icon: Icon, href, title }) => (
            <Link prefetch={false} key={href} href={href}>
              <Icon size={17} aria-hidden />{title}<ArrowUpRight size={15} aria-hidden />
            </Link>
          ))}
          <a download href="/files/handbook-lab.py">
            <FileCode2 size={17} aria-hidden />Скачать примеры из 8 глав · Python<Download size={15} aria-hidden />
          </a>
        </nav>
        <div className={s.workspace}>
          {situations.map(({ id, title }) => {
            const { Example, chapter } = experiments[id];
            const item = chapters.find(entry => entry.id === chapter)!;
            return (
              <article key={id} aria-label={title} data-lab={id} data-active={current.id === id}>
                <h3>{title}</h3>
                <Example>
                  <Link prefetch={false} href={item.href}>
                    Глава {item.number} · {item.title} <ArrowRight size={16} aria-hidden />
                  </Link>
                </Example>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Conclusion({ id, summary, check, reset, children }: {
  id: Situation;
  summary?: string;
  check: string;
  reset: () => void;
  children: ReactNode;
}) {
  const title = situations.find(item => item.id === id)!.title;
  return (
    <footer className={s.conclusion}>
      <p><strong>Что проверить</strong>{check}</p>
      <div className={s.actions}>
        {children}
        <div>
          {summary && <CopyNote text={`## ${title} · учебный пример\n\n${summary}\n\nЧто проверить\n\n${check}`} />}
          <button type="button" className={s.reset} aria-label="Вернуть исходные значения" title="Вернуть исходные значения" onClick={reset}>
            <RotateCcw size={16} aria-hidden />
          </button>
        </div>
      </div>
    </footer>
  );
}

function Control({ label, value, max, unit, update }: {
  label: string; value: number; max: number; unit: string; update: (value: number) => void;
}) {
  return (
    <label className={s.control}>
      <span>{label}</span><b aria-hidden>{value}{unit}</b>
      <input type="range" min="0" max={max} value={value} aria-valuetext={`${value}${unit}`}
        style={{ "--share": `${100 * value / max}%` } as CSSProperties}
        onChange={event => update(Number(event.target.value))} />
    </label>
  );
}

function QueueGraph({ initial, max, pending, emptyAt }: {
  initial: number; max: number; pending: number; emptyAt: number | null;
}) {
  const end = Math.min(load.seconds, emptyAt ?? load.seconds);
  const position = (count: number) => 120 * (1 - count / max);
  const points = `M0 ${position(initial)} L${end * 10} ${position(pending)} H600`;
  return (
    <div className={s.plot} aria-hidden style={{ marginLeft: `${numberRu(max).length + 2}ch` }}>
      <svg viewBox="0 0 600 120" preserveAspectRatio="none">
        <defs>
          <linearGradient id="backlog-fill" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".38" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".03" />
          </linearGradient>
        </defs>
        <path d="M0 0H600 M0 60H600 M0 120H600 M0 0V120 M150 0V120 M300 0V120 M450 0V120 M600 0V120" stroke="#28364b" />
        <path d={`M0 ${position(initial)}H600`} stroke="#8291aa" strokeDasharray="5 5" />
        <path d={`${points} V120 H0 Z`} fill="url(#backlog-fill)" />
        <path d={points} fill="none" stroke="currentColor" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <b style={{ bottom: `${100 * pending / max}%` }} />
      <span>{numberRu(max)}</span><span>{numberRu(max / 2)}</span><span>0</span>
      <div><span>0 с</span><span>15 с</span><span>30 с</span><span>45 с</span><span>60 с</span></div>
    </div>
  );
}

function attempts(count: number) {
  const forms: Record<string, string> = { one: "попытка", few: "попытки" };
  return forms[new Intl.PluralRules("ru").select(count)] ?? "попыток";
}

const traffic = [
  ["initial", "Уже в очереди"],
  ["arrivals", "Новых запросов в секунду"],
  ["capacity", "Мощность пула, попыток/с"]
] as const;
const example = { initial: String(load.initial), arrivals: String(load.arrivals), capacity: String(load.capacity) };

function QueueExample({ children }: { children: ReactNode }) {
  const [requested, setRetries] = useState(10);
  const [input, setInput] = useState(example);
  const { initial, arrivals, capacity } = input;
  const queue = estimateQueue(input, requested);
  const retries = queue?.retries ?? requested;
  const max = queue?.maxRetries ?? Math.max(retries, 14);
  const change = queue && (queue.rate > 0 ? `Прирост ${numberRu(queue.rate)} в секунду`
    : !queue.initial ? "Очередь пуста"
    : queue.emptyAt ? `Опустеет за ${numberRu(queue.emptyAt, 4)} с` : "Очередь не уменьшается");
  const conditions = `Очередь на старте · ${initial}\nНовых запросов в секунду · ${arrivals}\nМощность пула · ${capacity} попыток/с`;
  const check = !queue ? "Введите исходную длину очереди, число новых запросов и мощность пула. Затем сравните, как повторы влияют на ожидание."
    : queue.reserve > 0
      ? `Установите «Повторы в секунду» на ${numberRu(queue.reserve)}. В этой точке в пул поступает ровно столько запросов, сколько он успевает обработать. Чтобы очередь сократилась, повторов должно быть меньше.`
      : "Пул работает на пределе даже без повторов. Проверьте, чем заняты реплики и какие фоновые задачи можно отложить.";
  return (
    <>
      <div className={s.heading} aria-live="polite" aria-atomic="true">
        <div>
          <p>В очереди через минуту</p>
          <strong>{queue ? numberRu(queue.pending) : "—"}</strong> <span>{attempts(queue?.pending ?? 0)}</span>
        </div>
        <span className={s.change}>{change}</span>
      </div>
      {queue ? <QueueGraph {...queue} /> :
        <p className={s.badLoad} role="alert">Введите целые числа от 0 до 10 000.</p>}
      <Control label="Повторы в секунду" value={retries} max={max} unit="" update={setRetries} />
      <div className={s.traffic}>
        {traffic.map(([key, label]) => (
          <label key={key}>
            <span>{label}</span>
            <input inputMode="numeric" value={input[key]} maxLength={10} aria-invalid={readNumber(input[key], 0, 10000) === null}
              autoComplete="off" onChange={event => setInput({ ...input, [key]: event.target.value })} />
          </label>
        ))}
      </div>
      <p className={s.hint}>В этом примере запросы идут равномерно. Отмен нет, каждый повтор занимает место в пуле.</p>
      <Conclusion id="retries" reset={() => { setRetries(10); setInput(example); }}
        summary={queue ? `${conditions}\nПовторов в секунду · ${retries}\n\nЗапросы идут равномерно, отмен нет. Через 60 с в очереди ${numberRu(queue.pending)} ${attempts(queue.pending)}. ${change}.` : undefined}
        check={check}>
        {children}
      </Conclusion>
    </>
  );
}

function money(value: number) {
  return value > 0 && value < .01 ? "< 0,01 ₽" : `${numberRu(value)} ₽`;
}

function CostExample({ children }: { children: ReactNode }) {
  const [inputs, setInputs] = useState(defaultCosts);
  const { a, b, result, reason } = compareCosts(...inputs);
  const error = a.error ?? b.error ?? reason;
  const assumption = "Оба варианта получают одни и те же обращения. Стоимость всех вызовов, включая повторы и ошибки, делим на число решённых задач.";
  const calculation = [a, b].map((run, index) => run.error === null && run.cost !== null
    ? `${index ? "После" : "До"} · ${money(run.price)} × ${numberRu(run.calls)} / ${numberRu(run.solved)} = ${money(run.cost)}` : "");
  const delta = result?.relative;
  const threshold = result ? `Чтобы решение задачи не подорожало, за один вызов можно платить не больше ${money(result.maxPrice)}.` : "";
  return (
    <>
      <div className={s.heading} aria-live="polite" aria-atomic="true">
        <div>
          <p>Цена решённой задачи</p>
          {result ? <strong>{money(result.before)} <ArrowRight aria-label="стала" /> {money(result.after)}</strong> : <span>Нет расчёта</span>}
        </div>
        {delta != null && <span className={s.change}>{delta > 0 ? "+" : ""}{numberRu(delta, 2)}%</span>}
      </div>
      <div className={s.costs}>
        <span /><span>До</span><span>После</span>
        {costFields.map(({ key, label, precision }) => (
          <div key={key}>
            <span>{label}</span>
            {inputs.map((row, i) => (
              <input key={i} aria-label={`${label}, ${i ? "после" : "до"}`} inputMode={precision ? "decimal" : "numeric"}
                autoComplete="off" value={row[key]} maxLength={15} aria-invalid={(i ? b : a).invalid[key]}
                onChange={event => {
                  const updated: typeof defaultCosts = [...inputs];
                  updated[i] = { ...row, [key]: event.target.value };
                  setInputs(updated);
                }} />
            ))}
          </div>
        ))}
      </div>
      {error && <p className={s.error} role="alert">{error}</p>}
      {threshold && <p className={s.threshold} aria-live="polite">{threshold}</p>}
      <p className={s.hint}>{assumption}</p>
      <Conclusion id="unit-cost" reset={() => setInputs(defaultCosts)}
        summary={result ? `${assumption}\n\n${calculation.join("\n")}\n\n${threshold}` : undefined}
        check="Найдите обращения, для которых понадобились повторные вызовы. Сравните, сколько времени операторы тратили на исправления в обеих версиях. Включите стоимость этого времени в расчёт.">
        {children}
      </Conclusion>
    </>
  );
}

function QualityExample({ children }: { children: ReactNode }) {
  const [share, setShare] = useState(10);
  const [returns, setReturns] = useState<number>(slices[1].after);
  const { before, after, passed } = qualityAt(share, returns);
  const runs = [slices[0], { ...slices[1], after: returns }];
  const rule = `Операторы приняли ${returns} из 100 ответов по возвратам. Для выпуска нужно хотя бы ${minAcceptedReturns}. ` +
    (passed ? "Теперь проверьте другие условия выпуска." : "Эта версия не прошла проверку.");
  return (
    <>
      <div className={s.heading} aria-live="polite" aria-atomic="true">
        <div>
          <p>Доля принятых ответов</p>
          <strong>{numberRu(before)}% <ArrowRight aria-label="стала" /> {numberRu(after)}%</strong>
        </div>
        <span className={s.change}>{passed ? "Порог пройден" : "Недостаточно верных ответов"}</span>
      </div>
      <div className={s.slices}>
        {runs.map(slice => (
          <div key={slice.label}>
            <span>{slice.label}</span>
            <span>{slice.before}% → {slice.after}%</span>
            <div aria-hidden>
              <i style={{ width: `${slice.before}%` }} />
              <i style={{ width: `${slice.after}%` }} />
            </div>
          </div>
        ))}
      </div>
      <Control label="Доля возвратов в потоке" value={share} max={100} unit="%" update={setShare} />
      <Control label="Доля принятых ответов по возвратам" value={returns} max={100} unit="%" update={setReturns} />
      <p className={s.hint}>{rule}</p>
      <Conclusion id="quality" reset={() => { setShare(10); setReturns(slices[1].after); }}
        summary={`${runs.map(slice => `${slice.label} · ${slice.before}% → ${slice.after}%`).join("\n")}\nПри доле возвратов ${share}% общая оценка меняется с ${numberRu(before)}% до ${numberRu(after)}%. ${rule}`}
        check="Сравните ответы на одни и те же обращения. Разберите с поддержкой случаи, когда прежний черновик приняли сразу, а новый пришлось исправить.">
        {children}
      </Conclusion>
    </>
  );
}

function Choice({ label, options, value, onChange }: {
  label: string; options: [string, string]; value: boolean; onChange: (value: boolean) => void;
}) {
  return (
    <div className={s.choice} role="group" aria-label={label}>
      <span>{label}</span>
      {options.map((option, index) => (
        <button key={option} type="button" aria-pressed={value === (index === 1)} onClick={() => onChange(index === 1)}>
          {option}
        </button>
      ))}
    </div>
  );
}

function ToolExample({ children }: { children: ReactNode }) {
  const [committed, setCommitted] = useState(true);
  const [sameKey, setSameKey] = useState(false);
  const [dedup, setDedup] = useState(true);
  const { count, first, second } = retryWrite(committed, sameKey, dedup);
  let assumption: string;
  if (!committed) {
    assumption = "Первый запрос до сервиса не дошёл. Сервис создал заявку при повторе. По одному таймауту нельзя было понять, нужен ли повтор.";
  } else if (!dedup) {
    assumption = "Сервис не проверяет ключ. Каждый дошедший до него запрос создаёт новую заявку.";
  } else if (sameKey) {
    assumption = "Сервис сохранил заявку и ключ вместе. По тому же ключу с теми же параметрами он вернул номер первой заявки.";
  } else {
    assumption = "Сервис проверяет ключ, но агент прислал новый. Для сервиса это две разные операции.";
  }
  return (
    <>
      <div className={s.heading} aria-live="polite" aria-atomic="true">
        <div>
          <p>После второй попытки</p>
          <strong>{count === 2 ? "Две заявки" : "Одна заявка"}</strong>
        </div>
        <span className={s.change}>У агента таймаут</span>
      </div>
      <ol className={s.writes}>
        <li><ArrowRightLeft size={19} aria-hidden /><span>Первый вызов</span><strong>{first}</strong></li>
        <li><GitCompareArrows size={19} aria-hidden /><span>Повтор</span><strong>{second}</strong></li>
      </ol>
      <Choice label="Первый вызов" options={["Потерялся", "Выполнен"]} value={committed} onChange={setCommitted} />
      <Choice label="Ключ при повторе" options={["Новый", "Тот же"]} value={sameKey} onChange={setSameKey} />
      <Choice label="Сервис учитывает ключ" options={["Нет", "Да"]} value={dedup} onChange={setDedup} />
      <p className={s.hint}>{assumption}</p>
      <Conclusion id="tool-call" reset={() => { setCommitted(true); setSameKey(false); setDedup(true); }}
        summary={`Агент не дождался ответа. ${assumption}\n\n1. Первый вызов. ${first}.\n2. Повтор (${sameKey ? "тот же" : "новый"} ключ). ${second}.\n\nВсего ${count === 1 ? "одна заявка" : "две заявки"}.`}
        check="Узнайте, как долго сервис хранит ключ и что произойдёт при двух одновременных запросах. Если нет гарантии от дублей, перед повтором проверьте, успел ли сервис создать заявку.">
        {children}
      </Conclusion>
    </>
  );
}

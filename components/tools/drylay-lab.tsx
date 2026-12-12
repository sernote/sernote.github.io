"use client";

import { useEffect, useRef, useState } from "react";
import { Activity, Play, RotateCcw, Square } from "lucide-react";

import { baseline, defaults, runs, type Comparison, type LabMessage, type DrylayInputs } from "@/lib/experiments/drylay";
import styles from "./drylay-lab.module.css";

function number(value: number, places = 1) {
  return value.toFixed(places).replace(".", ",");
}

function replicas(count: number) {
  return `${count} ${count === 5 ? "реплик" : "реплики"}`;
}

function ComparisonChart({ a, b }: Comparison) {
  const slowest = Math.max(a.ttft95, b.ttft95);
  return (
    <>
      <div className={styles.scale}>
        <strong>До первого токена · p95</strong>
        <span>с</span>
      </div>
      {([a, b] as const).map(({ ttft95 }, index) => (
        <div className={styles.row} key={index}>
          <span>{index === 0 ? "A" : "B"}</span>
          <div><div style={{ width: `${ttft95 / slowest * 100}%` }} /></div>
          <strong>{number(ttft95, 3)}</strong>
        </div>
      ))}
      <table aria-label="Сравнение вариантов A и B">
        <thead>
          <tr><th scope="col">Метрика</th><th scope="col">A</th><th scope="col">B</th></tr>
        </thead>
        <tbody>
          <tr><th scope="row">Токены из кэша</th><td>{number(a.hit * 100)} %</td><td>{number(b.hit * 100)} %</td></tr>
          <tr><th scope="row">Пик загрузки</th><td>{number(a.peak * 100)} %</td><td>{number(b.peak * 100)} %</td></tr>
          <tr><th scope="row">Успешные запросы</th><td>{number(a.okShare * 100, 2)} %</td><td>{number(b.okShare * 100, 2)} %</td></tr>
          <tr><th scope="row">Цена в час</th><td>{number(a.perHour, 2)} $</td><td>{number(b.perHour, 2)} $</td></tr>
          <tr><th scope="row">За 1000 успешных запросов</th><td>{number(a.perReq * 1000, 3)} $</td><td>{number(b.perReq * 1000, 3)} $</td></tr>
        </tbody>
      </table>
    </>
  );
}

export function DrylayLab() {
  const worker = useRef<Worker | null>(null);
  const [inputs, setInputs] = useState<DrylayInputs>(defaults);
  const [report, setReport] = useState({ comparison: baseline, inputs: defaults, preset: true });
  const [completed, setCompleted] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const busy = completed !== null;
  const changed = inputs.rps !== report.inputs.rps || inputs.replicas !== report.inputs.replicas;

  useEffect(() => () => { worker.current?.terminate(); }, []);

  function stop() {
    worker.current?.terminate();
    worker.current = null;
    setCompleted(null);
  }

  function reset() {
    stop();
    setFailed(false);
    setInputs(defaults);
    setReport({ comparison: baseline, inputs: defaults, preset: true });
  }

  function run() {
    if (worker.current) return;
    setFailed(false);
    setCompleted(0);
    const error = () => { stop(); setFailed(true); };

    try {
      const task = new Worker(new URL("./drylay.worker.ts", import.meta.url));
      worker.current = task;
      task.onerror = task.onmessageerror = () => {
        if (worker.current === task) error();
      };
      task.onmessage = ({ data }: MessageEvent<LabMessage>) => {
        if (task !== worker.current) return;
        if (data.type === "progress") {
          setCompleted(data.completed);
        } else {
          setReport({ comparison: data.comparison, inputs, preset: false });
          stop();
        }
      };
      task.postMessage(inputs);
    } catch {
      error();
    }
  }

  return (
    <section id="first-dry-test" className={`not-prose ${styles.lab}`} aria-label="Симуляция drylay" data-drylay-lab="">
      <header>
        <strong><Activity size={19} aria-hidden />drylay</strong>
        <span>Локальная симуляция</span>
      </header>
      <noscript>Для нового расчёта нужен JavaScript. Ниже приведены результаты исходного примера и команда для терминала.</noscript>
      <div className={styles.controls}>
        <label>
          <span>Запросов в секунду<strong>{number(inputs.rps)}</strong></span>
          <input type="range" min={2} max={8} step={0.5} value={inputs.rps} disabled={busy}
            aria-label="Запросов в секунду" onChange={(event) => setInputs({ ...inputs, rps: event.target.valueAsNumber })} />
        </label>
        <label>
          <span>Реплик модели<strong>{inputs.replicas}</strong></span>
          <input type="range" min={2} max={5} value={inputs.replicas} disabled={busy}
            aria-label="Реплик модели" onChange={(event) => setInputs({ ...inputs, replicas: event.target.valueAsNumber })} />
        </label>
      </div>
      <div className={styles.actions}>
        <button type="button" onClick={busy ? stop : run} className="atlas-button atlas-primary">
          {busy ? <Square size={14} aria-hidden /> : <Play size={16} aria-hidden />}
          {busy ? `Остановить · ${completed}/${runs}` : "Запустить сравнение"}
        </button>
        <button type="button" onClick={reset} className="icon-button" aria-label="Вернуть исходный пример" title="Вернуть исходный пример">
          <RotateCcw size={17} aria-hidden />
        </button>
      </div>
      {failed ? <p role="alert">Не удалось запустить расчёт. Повторите попытку или выполните команду ниже в терминале.</p> : null}
      <div className={styles.results} aria-busy={busy}>
        {busy ? <progress value={completed} max={runs} aria-label="Выполнено прогонов" /> : null}
        <p role="status">
          {report.preset ? "Исходный пример" : changed ? "Последний расчёт" : "Результат"} · {number(report.inputs.rps)} запр./с · {replicas(report.inputs.replicas)}
        </p>
        <div className={styles.legend}>
          <span><b>A</b>Стабильный префикс</span>
          <span><b>B</b>Метка в начале</span>
        </div>
        <ComparisonChart {...report.comparison} />
      </div>
    </section>
  );
}

"use client";

import Link from "next/link";
import { useState, type ClipboardEvent } from "react";
import { ArrowRight, ArrowRightLeft, RotateCcw } from "lucide-react";

import { stages, traces } from "@/lib/experiments/request-path";
import {
  compareTraces, difference, initialTraces, inspectTrace, ms, pastedTimes, sampleId,
  timeLabels, traceNote, traceValues, type TimeScope, type TraceInputs, type TraceReport
} from "@/lib/experiments/trace-comparison";
import { CopyNote } from "./copy-note";
import s from "./trace-comparison.module.css";

const sides = ["А", "Б"] as const;
const columns = [0, 1] as const;
const scopes = ["ttft", "total"] as const;

function Graph({ report, scope, onChange }: {
  report: TraceReport; scope: TimeScope; onChange: (scope: TimeScope) => void;
}) {
  const { finding, check, focus } = inspectTrace(report, scope);
  const { visible, a, b } = report[scope];
  const longest = Math.max(a, b, .001);
  return (
    <>
      <fieldset className={s.scopes}>
        <legend>Разница во времени · Б − А</legend>
        {scopes.map(key => (
          <label key={key}>
            <input type="radio" name="time-scope" checked={scope === key} onChange={() => onChange(key)} />
            {timeLabels[key]}
            <strong>{difference(report[key].delta)} мс</strong>
          </label>
        ))}
      </fieldset>
      <div className={s.graph}>
        {(["a", "b"] as const).map((key, i) => (
          <div key={key}>
            <p>Трасса {sides[i]} <strong>{ms(report[scope][key])} мс</strong></p>
            <div aria-hidden>
              {visible.map(row => (
                <span key={row.id} style={{ width: `${100 * row[key] / longest}%` }} data-phase={row.id}
                  title={`${row.label} · ${ms(row[key])} мс`} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className={s.reading} aria-live="polite" aria-atomic="true">
        <h3>{finding}</h3>
        <p>{check}</p>
        {focus && <Link prefetch={false} className="atlas-text-link" href={focus.href}>
          {focus.action} <ArrowRight size={16} aria-hidden />
        </Link>}
      </div>
    </>
  );
}

export function TraceComparison() {
  const [inputs, setInputs] = useState(initialTraces);
  const [scope, setScope] = useState<TimeScope>("ttft");
  const [pasteError, setPasteError] = useState(false);
  const { report, values, error } = compareTraces(inputs);

  function replace(column: 0 | 1, next: string[]) {
    setPasteError(false);
    const pair: TraceInputs = [...inputs];
    pair[column] = next;
    setInputs(pair);
  }

  function paste(event: ClipboardEvent<HTMLInputElement>, column: 0 | 1) {
    const text = event.clipboardData.getData("text/plain");
    if (!/[\n\r\t]/.test(text.trim())) return;
    event.preventDefault();
    const next = pastedTimes(text, column, inputs);
    setPasteError(!next);
    if (next) setInputs(next);
  }

  return (
    <section className={s.compare} aria-labelledby="compare-title" id="compare">
      <h2 id="compare-title" className="atlas-section-title">Сравнить две трассы</h2>
      <p>В обоих примерах первый токен готов через 1,2 с. Сравните время ожидания в очереди и время обработки промпта. Затем подставьте свои замеры в миллисекундах.</p>
      <noscript>Видны обе учебные трассы. Чтобы сравнить свои, включите JavaScript.</noscript>
      <div className={s.box}>
        <div className={s.editor}>
          <div className={s.presets}>
            {columns.map(index => (
              <label key={index}>
                <span>Трасса {sides[index]}</span>
                <select value={sampleId(inputs[index])} onChange={event => {
                  const sample = traces.find(t => t.id === event.target.value);
                  if (sample) replace(index, traceValues(sample));
                }}>
                  <option value="custom" disabled>Свои значения</option>
                  {traces.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select>
              </label>
            ))}
          </div>
          <table aria-label="Длительности этапов в миллисекундах">
            <thead>
              <tr>
                <th scope="col">Этап, мс</th>
                <th scope="col">А</th><th scope="col">Б</th><th scope="col">Б − А</th>
              </tr>
            </thead>
            <tbody>
              {stages.map(({ id, label }, row) => {
                const delta = report?.rows[row].delta;
                return (
                  <tr key={id}>
                    <th scope="row"><i data-phase={id} />{label}</th>
                    {columns.map(column => (
                      <td key={column}>
                        <input value={inputs[column][row]} aria-label={`${label}, трасса ${sides[column]}, мс`}
                          inputMode="decimal" autoComplete="off" maxLength={18} aria-invalid={values[column][row] === null}
                          onPaste={event => paste(event, column)}
                          onChange={event => {
                            const next = [...inputs[column]];
                            next[row] = event.target.value;
                            replace(column, next);
                          }} />
                      </td>
                    ))}
                    <td data-sign={Math.sign(delta ?? 0)}>{delta == null ? "—" : difference(delta)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {pasteError && <p role="alert">Вставьте семь строк без заголовка в один или два столбца. Значения в таблице пока не изменились.</p>}
          <p>Скопируйте из таблицы семь строк в том же порядке и вставьте их в поле любого этапа. Данные останутся в браузере.</p>
        </div>
        <div className={s.outcome}>
          {report ? <Graph report={report} scope={scope} onChange={setScope} /> : <p role="alert">{error}</p>}
          <div className={s.actions}>
            {report && <CopyNote text={traceNote(report, scope)} />}
            <div>
              <button aria-label="Поменять трассы местами" title="Поменять трассы местами" type="button"
                onClick={() => { setInputs([inputs[1], inputs[0]]); setPasteError(false); }}>
                <ArrowRightLeft size={17} aria-hidden />
              </button>
              <button aria-label="Вернуть исходные трассы" title="Вернуть исходные трассы" type="button"
                onClick={() => { setInputs(initialTraces); setScope("ttft"); setPasteError(false); }}>
                <RotateCcw size={17} aria-hidden />
              </button>
            </div>
          </div>
        </div>
      </div>
      <p className={s.limit}>Каждый столбец содержит замеры одного запроса. Складывать можно только длительности этапов, которые шли друг за другом. Сумма p95 отдельных этапов не даёт p95 всего запроса. <Link href="/ai-platform/areas/inference-plane#где-кончается-очередь">Где поставить таймеры</Link></p>
    </section>
  );
}

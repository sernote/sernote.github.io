"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type CSSProperties } from "react";
import { ArrowRight, ArrowRightLeft, Braces, Clock3, Cpu, ListOrdered, MessagesSquare, Play, Router, TextCursorInput } from "lucide-react";
import { readSelection, stages, timeline, traces, type Stage } from "@/lib/experiments/request-path";
import styles from "./request-map.module.css";

const symbols = {
  context: Braces, gateway: Router, routing: ArrowRightLeft, queue: ListOrdered,
  prefill: Cpu, decode: TextCursorInput, delivery: MessagesSquare
};
const changed = "request-map:change";
function subscribe(listener: () => void) {
  window.addEventListener("popstate", listener);
  window.addEventListener(changed, listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener(changed, listener);
  };
}

export function selectTrace(trace: string, step?: Stage) {
  const url = new URL(window.location.href);
  url.hash = "";
  url.searchParams.set("trace", trace);
  if (step) url.searchParams.set("step", step);
  else url.searchParams.delete("step");
  window.history.replaceState(window.history.state, "", url);
  window.dispatchEvent(new Event(changed));
}

function duration(ms: number) {
  return ms < 1000 ? `${ms} мс` : `${String(ms / 1000).replace(".", ",")} с`;
}

export function RequestMap() {
  const search = useSyncExternalStore(subscribe, () => location.search, () => "");
  const { trace, stage } = readSelection(search);
  const { intervals, total, ttft } = timeline(trace);
  const [replay, setReplay] = useState(0);
  const selectedIndex = stages.indexOf(stage);

  const playId = `${trace.id}-${replay}`;

  return (
    <section id="request" aria-label="Интерактивная карта AI Platform" className={styles.map}>
      <noscript>
        <div className={styles.staticMap}>
          {traces.map((item) => (
            <div key={item.id}>
              <strong>{item.label}</strong>
              <p>{item.observation}</p>
            </div>
          ))}
        </div>
      </noscript>
      <div className={styles.choices} role="group" aria-label="Сценарий">
        {traces.map(({ id, label }) => (
          <button key={id} type="button" aria-pressed={trace.id === id} onClick={() => selectTrace(id)}>
            {label}
          </button>
        ))}
      </div>
      <div className={styles.console} style={{ "--total": `${total}ms` } as CSSProperties}>
        <div className={styles.summary} aria-live="polite" aria-atomic="true">
          <div><span>Первый токен</span><strong>{duration(ttft)}</strong></div>
          <div><span>Весь ответ</span><strong>{duration(total)}</strong></div>
          <p>{trace.observation}</p>
        </div>
        <div className={styles.board}>
          <div className={styles.flow} role="group" aria-label="Этап запроса">
            {stages.map(({ id, label }, index) => {
              const Icon = symbols[id];
              const interval = intervals[index];
              const extra = interval.duration - traces[0].times[id];
              return (
                <button key={id} type="button" aria-pressed={stage.id === id} data-step={id}
                  onClick={() => selectTrace(trace.id, id)} aria-controls="stage-details"
                  style={{ "--delay": `${interval.start}ms`, "--duration": `${interval.duration}ms` } as CSSProperties}>
                  {index < stages.length - 1 && <i className={styles.signal} key={playId} aria-hidden />}
                  <span className={styles.symbol}>
                    <Icon size={23} strokeWidth={1.65} aria-hidden />
                    <i key={playId} aria-hidden />
                  </span>
                  <span>{label}</span>
                  <span>{interval.duration} мс{extra > 0 && (
                    <small title="Разница с обычным чатом">+{extra} <span className="sr-only">мс к обычному чату</span></small>
                  )}</span>
                </button>
              );
            })}
          </div>
          <div className={styles.timeline}>
            <button type="button" className={styles.replay} title="Повторить анимацию" aria-label="Повторить анимацию" onClick={() => setReplay(replay + 1)}>
              <Play size={16} aria-hidden />
            </button>
            <div className={styles.track} aria-hidden>
              {intervals.map((point, index) => (
                <span key={index} data-current={index === selectedIndex} style={{ width: `${point.duration / total * 100}%` }} />
              ))}
              <div className={styles.marker} style={{ left: `${100 * ttft / total}%` }}><b>TTFT {duration(ttft)}</b></div>
              <i key={playId} />
            </div>
            <span className={styles.endpoint}>Весь ответ <b>{duration(total)}</b></span>
          </div>
        </div>
        <div className={styles.details} id="stage-details" aria-live="polite">
          <div key={stage.id}>
            <span className="atlas-kicker">Этап 0{selectedIndex + 1} · {duration(trace.times[stage.id])}</span>
            <h2>{stage.heading}</h2>
            <p>{stage.detail}</p>
          </div>
          <div key={`metric-${stage.id}`}>
            <h3><Clock3 size={17} aria-hidden />{stage.metric}</h3>
            <p>{stage.check}</p>
            <Link prefetch={false} href={stage.href}>{stage.action}<ArrowRight size={16} aria-hidden /></Link>
          </div>
        </div>
      </div>
      <p className={styles.footnote}>
        Учебные данные. Здесь этапы идут подряд. На схеме TTFT отсчитывается от начала сборки контекста до первого токена на выходе модели. В приложении замер заканчивается позже, когда токен дошёл до клиента. Цветом отмечена разница с обычным чатом.
      </p>
    </section>
  );
}

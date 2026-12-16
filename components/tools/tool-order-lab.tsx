"use client";

import { useState } from "react";
import { ArrowLeftRight, Braces, Download } from "lucide-react";
import stable from "@/evidence/v3/agent-session-cache-reuse/step-stable.json";
import drift from "@/evidence/v3/agent-session-cache-reuse/step-drift.json";

import styles from "./tool-order-lab.module.css";

const encode = (data: unknown) => new TextEncoder().encode(JSON.stringify(data));
const first = encode(stable);
const second = encode(drift);
const difference = first.findIndex((byte, index) => second[index] !== byte);
const files = [
  { name: "step-stable.json", data: stable },
  { name: "step-drift.json", data: drift }
].map(({ name, data }) => ({
  name,
  href: "data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2) + "\n")
}));

function Order({ label, reversed = false }: { label: string; reversed?: boolean }) {
  const order = reversed ? drift.tools : stable.tools;
  return (
    <div className={styles.order}>
      <strong>{label}</strong>
      <span className="sr-only">{order.map((tool) => tool.function.name).join(", ")}</span>
      <div aria-hidden data-swapped={reversed}>
        {stable.tools.map((tool) => <span key={tool.function.name}>{tool.function.name}</span>)}
      </div>
    </div>
  );
}

/** Compare the two supplied fixtures. The browser never sends a prompt to a model. */
export function ToolOrderLab() {
  const [swapped, setSwapped] = useState(true);
  const count = swapped ? difference : first.length;
  return (
    <section id="tool-order" className={`not-prose ${styles.lab}`} aria-label="Сравнение порядка инструментов">
      <header><Braces size={20} aria-hidden />Функции в массиве tools</header>
      <div className={styles.example}>
        <Order label="Шаг 1" />
        <Order label="Шаг 2" reversed={swapped} />
        <button type="button" className="atlas-button" onClick={() => setSwapped(!swapped)}>
          <ArrowLeftRight size={17} aria-hidden />
          {swapped ? "Как на шаге 1" : "Поменять местами"}
        </button>
      </div>
      <div className={styles.result} role="status" aria-atomic>
        <strong>Общее начало</strong>
        <span>{count} из {first.length} байт</span>
        <div aria-hidden><i style={{ width: `${100 * count / first.length}%` }} /></div>
        <p>{swapped
          ? <>Первое отличие в <code>tools[0].function.name</code>. Вместо <code>lookup_policy</code> первой идёт <code>write_file</code>.</>
          : "Оба JSON совпадают до последнего байта. По файлам нельзя узнать, сохранились ли нужные блоки в кэше реплики."}</p>
      </div>
      <footer>
        {files.map(({ name, href }) => (
          <a key={name} href={href} download={name}>
            <Download size={16} aria-hidden /><span className="sr-only">Скачать </span>{name}
          </a>
        ))}
      </footer>
    </section>
  );
}

import { ArrowRight } from "lucide-react";

import results from "@/public/files/drylay/results.json";

import styles from "./chapter-figures.module.css";

/** A sequence in the worked example. Keep the labels available without JS or colour. */
export function ChapterFlow({ steps }: { steps: readonly (readonly [string, string])[] }) {
  return (
    <ol className={`not-prose ${styles.flow}`}>
      {steps.map(([title, note], i) => (
        <li key={i + "-" + title}>
          <span>{String(i + 1).padStart(2, "0")}</span>
          <strong>{title}</strong>
          <p>{note}</p>
          {i < steps.length - 1 && <ArrowRight aria-hidden size={17} />}
        </li>
      ))}
    </ol>
  );
}

const decimal = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 3 });

export function ChapterBars({ label, rows }: {
  label: string;
  rows: readonly (readonly [string, number])[];
}) {
  const max = Math.max(...rows.map(([, value]) => value));
  return (
    <figure className={`not-prose ${styles.bars}`}>
      <figcaption>{label}</figcaption>
      <dl>
        {rows.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>
              <span className={styles.track} aria-hidden>
                <span style={{ width: `${max ? (value / max) * 100 : 0}%` }} />
              </span>
              <strong>{decimal.format(value)}</strong>
            </dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}

/** Both panels use a fixed 0–100% scale and the downloadable measurements. */
export function SlotComparison() {
  return (
    <figure className={`not-prose ${styles.bars}`}>
      <figcaption>Средняя доля занятых мест на каждой реплике</figcaption>
      <div className={styles.panels}>
        {(["affinity", "least"] as const).map(key => (
          <div key={key}>
            <p>{key === "affinity" ? "По префиксу" : "По загрузке"}</p>
            <dl>
              {results.slots[key].slotShares.map((fraction, index) => (
                <div key={index}>
                  <dt>№ {index + 1}</dt>
                  <dd>
                    <span className={styles.track} aria-hidden>
                      <span style={{ width: `${fraction * 100}%` }} />
                    </span>
                    <strong>{decimal.format(Math.round(fraction * 1000) / 10)}%</strong>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </figure>
  );
}

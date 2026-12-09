"use client";

import { useId, useState } from "react";

import styles from "./retry-storm-demo.module.css";

type VariantId = "a" | "b";

type BucketPoint = readonly [t: number, util: number, okPct: number, queue: number, retries: number];

type VariantData = {
  label: string;
  status: string;
  okShare: string;
  ttft95: string;
  utilAvg: string;
  totalRetries: string;
  isStorm: boolean;
  series: readonly BucketPoint[];
};

const VARIANTS: Record<VariantId, VariantData> = {
  a: {
    label: "A · Без бюджета",
    status: "шторм не гаснет",
    okShare: "35,6 %",
    ttft95: "6,30 с",
    utilAvg: "94,2 %",
    totalRetries: "~8 259",
    isStorm: true,
    series: [
      [10, 50, 100, 0, 3],
      [20, 54, 99, 0, 7],
      [30, 56, 99, 0, 9],
      [40, 99, 37, 63, 809],
      [50, 100, 14, 64, 1111],
      [60, 100, 29, 61, 320],
      [70, 100, 28, 60, 323],
      [80, 100, 28, 62, 350],
      [90, 100, 26, 62, 343],
      [100, 100, 32, 61, 328],
      [110, 100, 29, 62, 320],
      [120, 100, 26, 63, 381],
      [130, 100, 32, 62, 287],
      [140, 100, 26, 64, 321],
      [150, 100, 25, 62, 356],
      [160, 100, 31, 62, 335],
      [170, 100, 33, 61, 299],
      [180, 100, 29, 62, 350],
      [190, 100, 30, 62, 311],
      [200, 100, 31, 62, 326],
      [210, 100, 28, 63, 315],
      [220, 100, 28, 61, 327],
      [230, 100, 29, 62, 350],
      [240, 100, 32, 63, 311]
    ]
  },
  b: {
    label: "B · Бюджет 20 %",
    status: "пул ожил за ~10 с",
    okShare: "83,2 %",
    ttft95: "1,70 с",
    utilAvg: "57,6 %",
    totalRetries: "~297",
    isStorm: false,
    series: [
      [10, 50, 100, 0, 3],
      [20, 54, 99, 0, 7],
      [30, 56, 99, 0, 9],
      [40, 99, 37, 61, 82],
      [50, 100, 17, 63, 78],
      [60, 86, 63, 0, 14],
      [70, 52, 99, 0, 6],
      [80, 60, 99, 0, 9],
      [90, 53, 98, 0, 5],
      [100, 48, 99, 0, 3],
      [110, 49, 99, 0, 6],
      [120, 59, 99, 0, 8],
      [130, 53, 98, 0, 6],
      [140, 52, 99, 0, 6],
      [150, 55, 99, 0, 8],
      [160, 49, 98, 0, 4],
      [170, 47, 99, 0, 4],
      [180, 53, 99, 0, 4],
      [190, 45, 99, 0, 3],
      [200, 47, 99, 0, 3],
      [210, 51, 99, 0, 7],
      [220, 52, 98, 0, 7],
      [230, 56, 98, 0, 7],
      [240, 54, 98, 0, 8]
    ]
  }
};

const CHART_X0 = 46;
const CHART_W = 610;
const CHART_Y0 = 48;
const CHART_H = 138;
const CHART_Y1 = CHART_Y0 + CHART_H;

const BAR_Y0 = 204;
const BAR_H = 42;
const BAR_Y1 = BAR_Y0 + BAR_H;
const MAX_RETRIES = 1120;

const X_TICKS = [0, 30, 50, 120, 180, 240] as const;

function xOf(t: number): number {
  return CHART_X0 + (t / 240) * CHART_W;
}

function yOf(pct: number): number {
  return CHART_Y1 - (pct / 100) * CHART_H;
}

function buildPolyline(series: readonly BucketPoint[], idx: 1 | 2): string {
  const firstVal = series[0][idx];
  const pts = [`${xOf(0).toFixed(1)},${yOf(firstVal).toFixed(1)}`];
  for (const row of series) {
    pts.push(`${xOf(row[0]).toFixed(1)},${yOf(row[idx]).toFixed(1)}`);
  }
  return pts.join(" ");
}

function buildArea(series: readonly BucketPoint[], idx: 1 | 2): string {
  const line = buildPolyline(series, idx);
  return `${xOf(0).toFixed(1)},${CHART_Y1.toFixed(1)} ${line} ${xOf(240).toFixed(1)},${CHART_Y1.toFixed(1)}`;
}

export function RetryStormDemo() {
  const titleId = useId();
  const [variant, setVariant] = useState<VariantId>("a");
  const [paused, setPaused] = useState(false);

  const data = VARIANTS[variant];
  const simHref = `https://drylay.tech/?lang=ru&case=retry-storm&variant=${variant}`;

  const utilPoints = buildPolyline(data.series, 1);
  const utilArea = buildArea(data.series, 1);
  const okPoints = buildPolyline(data.series, 2);

  const spikeX = xOf(30);
  const spikeW = xOf(50) - xOf(30);
  const barStepW = CHART_W / 24;

  return (
    <figure
      className={`${styles.figure} ${paused ? styles.paused : ""} not-prose`}
      aria-labelledby={titleId}
    >
      <div className={styles.header}>
        <div>
          <p className={styles.eyebrow}>DRYLAY · RETRY-STORM</p>
          <figcaption id={titleId} className={styles.caption}>
            20 секунд пика — и что происходит с пулом дальше
          </figcaption>
        </div>

        <div className={styles.controls}>
          <div className={styles.segmented} role="group" aria-label="Выбор режима ретраев на шлюзе">
            <button
              type="button"
              className={`${styles.segBtn} ${variant === "a" ? styles.segBtnDanger : ""}`}
              aria-pressed={variant === "a"}
              onClick={() => setVariant("a")}
            >
              A · Без бюджета
            </button>
            <button
              type="button"
              className={`${styles.segBtn} ${variant === "b" ? styles.segBtnActive : ""}`}
              aria-pressed={variant === "b"}
              onClick={() => setVariant("b")}
            >
              B · Бюджет 20 %
            </button>
          </div>
          <button
            type="button"
            className={styles.pauseBtn}
            aria-pressed={paused}
            onClick={() => setPaused((prev) => !prev)}
          >
            {paused ? "Запустить" : "Пауза"}
          </button>
        </div>
      </div>

      <div className={styles.canvasWrap}>
        <svg
          className={styles.svg}
          viewBox="0 0 680 288"
          role="img"
          aria-label={`Таймлайн 240 секунд для ${data.label}: успешных ${data.okShare}, TTFT p95 ${data.ttft95}, средняя загрузка ${data.utilAvg}, повторов ${data.totalRetries}`}
        >
          {/* Legend row */}
          <line
            x1="46"
            y1="21"
            x2="60"
            y2="21"
            stroke={data.isStorm ? "var(--destructive)" : "var(--primary)"}
            strokeWidth="2"
          />
          <text x="66" y="24.5" fill="var(--foreground)" fontSize="10" fontFamily="var(--font-mono)">
            Загрузка слотов
          </text>

          <line
            x1="194"
            y1="21"
            x2="208"
            y2="21"
            stroke="var(--foreground)"
            strokeWidth="1.75"
            strokeDasharray="4 3"
          />
          <text x="214" y="24.5" fill="var(--muted-foreground)" fontSize="10" fontFamily="var(--font-mono)">
            Успешные
          </text>

          <rect
            x="292"
            y="16"
            width="10"
            height="10"
            rx="1.5"
            fill={data.isStorm ? "color-mix(in srgb, var(--destructive) 55%, transparent)" : "color-mix(in srgb, var(--primary) 55%, transparent)"}
          />
          <text x="308" y="24.5" fill="var(--muted-foreground)" fontSize="10" fontFamily="var(--font-mono)">
            Повторы / 10 с
          </text>

          <text
            x="656"
            y="24.5"
            textAnchor="end"
            fill={data.isStorm ? "var(--destructive)" : "var(--primary)"}
            fontSize="10"
            fontWeight="600"
            fontFamily="var(--font-mono)"
          >
            {data.status}
          </text>

          {/* 20-second 3x spike band */}
          <rect
            x={spikeX}
            y={CHART_Y0}
            width={spikeW}
            height={BAR_Y1 - CHART_Y0}
            fill="color-mix(in srgb, var(--destructive) 10%, transparent)"
          />
          <line
            x1={spikeX}
            y1={CHART_Y0}
            x2={spikeX}
            y2={BAR_Y1}
            stroke="color-mix(in srgb, var(--destructive) 35%, transparent)"
            strokeDasharray="3 3"
          />
          <line
            x1={spikeX + spikeW}
            y1={CHART_Y0}
            x2={spikeX + spikeW}
            y2={BAR_Y1}
            stroke="color-mix(in srgb, var(--destructive) 35%, transparent)"
            strokeDasharray="3 3"
          />
          <text
            x={spikeX + spikeW / 2}
            y={CHART_Y0 - 6}
            textAnchor="middle"
            fill="var(--destructive)"
            fontSize="9"
            fontFamily="var(--font-mono)"
          >
            пик ×3
          </text>

          {/* Horizontal percentage grid */}
          {[0, 50, 100].map((pct) => {
            const y = yOf(pct);
            return (
              <g key={pct}>
                <line
                  x1={CHART_X0}
                  y1={y}
                  x2={CHART_X0 + CHART_W}
                  y2={y}
                  stroke="color-mix(in srgb, var(--foreground) 14%, transparent)"
                  strokeWidth="1"
                />
                <text
                  x={CHART_X0 - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="var(--muted-foreground)"
                  fontSize="9"
                  fontFamily="var(--font-mono)"
                >
                  {pct}%
                </text>
              </g>
            );
          })}

          {/* Utilization area + line */}
          <polygon
            points={utilArea}
            fill={data.isStorm ? "color-mix(in srgb, var(--destructive) 14%, transparent)" : "color-mix(in srgb, var(--primary) 14%, transparent)"}
          />
          <polyline
            points={utilPoints}
            fill="none"
            stroke={data.isStorm ? "var(--destructive)" : "var(--primary)"}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />

          {/* Success share dashed line */}
          <polyline
            points={okPoints}
            fill="none"
            stroke="var(--foreground)"
            strokeWidth="1.75"
            strokeDasharray="5 3"
            strokeLinejoin="round"
          />

          {/* Sub-track: Retries per 10 s */}
          <line
            x1={CHART_X0}
            y1={BAR_Y1}
            x2={CHART_X0 + CHART_W}
            y2={BAR_Y1}
            stroke="color-mix(in srgb, var(--foreground) 18%, transparent)"
            strokeWidth="1"
          />
          <text
            x={CHART_X0 - 8}
            y={BAR_Y0 + 11}
            textAnchor="end"
            fill="var(--muted-foreground)"
            fontSize="8.5"
            fontFamily="var(--font-mono)"
          >
            1100
          </text>
          <text
            x={CHART_X0 - 8}
            y={BAR_Y1 + 2}
            textAnchor="end"
            fill="var(--muted-foreground)"
            fontSize="8.5"
            fontFamily="var(--font-mono)"
          >
            0
          </text>

          {data.series.map(([t, , , , retries]) => {
            const h = Math.max(1.5, Math.round((retries / MAX_RETRIES) * BAR_H));
            const x = xOf(t - 10) + 3;
            const w = Math.max(4, barStepW - 6);
            return (
              <rect
                key={t}
                x={x}
                y={BAR_Y1 - h}
                width={w}
                height={h}
                rx="1.5"
                fill={data.isStorm ? "color-mix(in srgb, var(--destructive) 62%, transparent)" : "color-mix(in srgb, var(--primary) 58%, transparent)"}
              />
            );
          })}

          {/* Animated scanline */}
          <line
            x1={CHART_X0}
            y1={CHART_Y0}
            x2={CHART_X0}
            y2={BAR_Y1}
            className={styles.scanline}
          />

          {/* X-axis ticks */}
          {X_TICKS.map((t) => (
            <text
              key={t}
              x={xOf(t)}
              y="268"
              textAnchor={t === 0 ? "start" : t === 240 ? "end" : "middle"}
              fill={t === 30 || t === 50 ? "var(--destructive)" : "var(--muted-foreground)"}
              fontSize="9.5"
              fontFamily="var(--font-mono)"
            >
              {t} с
            </text>
          ))}
        </svg>
      </div>

      <div className={styles.kpis}>
        <div className={styles.kpiCard}>
          <p className={styles.kpiLabel}>Успешных</p>
          <p className={`${styles.kpiValue} ${data.isStorm ? styles.kpiDanger : styles.kpiAccent}`}>
            {data.okShare}
          </p>
        </div>
        <div className={styles.kpiCard}>
          <p className={styles.kpiLabel}>TTFT p95</p>
          <p className={`${styles.kpiValue} ${data.isStorm ? styles.kpiDanger : ""}`}>
            {data.ttft95}
          </p>
        </div>
        <div className={styles.kpiCard}>
          <p className={styles.kpiLabel}>Загрузка пула</p>
          <p className={`${styles.kpiValue} ${data.isStorm ? styles.kpiDanger : ""}`}>
            {data.utilAvg}
          </p>
        </div>
        <div className={styles.kpiCard}>
          <p className={styles.kpiLabel}>Повторы (4 мин)</p>
          <p className={`${styles.kpiValue} ${data.isStorm ? styles.kpiDanger : ""}`}>
            {data.totalRetries}
          </p>
        </div>
      </div>

      <div className={styles.footer}>
        <p className={styles.footerNote}>
          Интерактивный срез кейса drylay (240 с, условные скорости и тарифы).
        </p>
        <a
          href={simHref}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.simLink}
        >
          Открыть вариант {variant.toUpperCase()} в drylay.tech ↗
        </a>
      </div>
    </figure>
  );
}

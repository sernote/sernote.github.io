"use client";

import { useId, useState } from "react";

import styles from "./kv-memory-wall-demo.module.css";

type VariantId = "a" | "b";

type NodeStats = {
  id: string;
  slot: number;
  prefill: number;
  load: number;
  hit: string;
};

type VariantData = {
  label: string;
  bottleneck: string;
  okShare: string;
  cacheShare: string;
  slotsVsLoad: string;
  throughput: string;
  isKvBound: boolean;
  nodes: readonly [NodeStats, NodeStats, NodeStats];
};

const VARIANTS: Record<VariantId, VariantData> = {
  a: {
    label: "A · KV 400 000",
    bottleneck: "слоты",
    okShare: "100,0 %",
    cacheShare: "86,4 %",
    slotsVsLoad: "52,1 / 52,1 %",
    throughput: "1 609 ток/с",
    isKvBound: false,
    nodes: [
      { id: "LLM-1", slot: 53.0, prefill: 26.5, load: 53.0, hit: "86,3 %" },
      { id: "LLM-2", slot: 53.1, prefill: 26.3, load: 53.1, hit: "86,4 %" },
      { id: "LLM-3", slot: 50.2, prefill: 25.4, load: 50.2, hit: "86,3 %" }
    ]
  },
  b: {
    label: "B · KV 20 000",
    bottleneck: "KV-память",
    okShare: "1,20 %",
    cacheShare: "31,1 %",
    slotsVsLoad: "15,0 / 91,4 %",
    throughput: "413 ток/с",
    isKvBound: true,
    nodes: [
      { id: "LLM-1", slot: 15.0, prefill: 45.6, load: 91.4, hit: "31,5 %" },
      { id: "LLM-2", slot: 15.0, prefill: 45.7, load: 91.6, hit: "31,4 %" },
      { id: "LLM-3", slot: 15.0, prefill: 45.8, load: 91.3, hit: "30,5 %" }
    ]
  }
};

const NODE_Y = [14, 92, 170] as const;

export function KvMemoryWallDemo() {
  const titleId = useId();
  const [variant, setVariant] = useState<VariantId>("b");
  const [paused, setPaused] = useState(false);

  const data = VARIANTS[variant];
  const simHref = `https://drylay.tech/?lang=ru&case=agent-tight-cache&variant=${variant}`;

  return (
    <figure
      className={`${styles.figure} ${paused ? styles.paused : ""} not-prose`}
      aria-labelledby={titleId}
    >
      <div className={styles.header}>
        <div>
          <p className={styles.eyebrow}>DRYLAY · AGENT-TIGHT-CACHE</p>
          <figcaption id={titleId} className={styles.caption}>
            Как KV-память останавливает пул при пустых слотах
          </figcaption>
        </div>

        <div className={styles.controls}>
          <div className={styles.segmented} role="group" aria-label="Выбор варианта KV-пула">
            <button
              type="button"
              className={`${styles.segBtn} ${variant === "a" ? styles.segBtnActive : ""}`}
              aria-pressed={variant === "a"}
              onClick={() => setVariant("a")}
            >
              A · KV 400 000
            </button>
            <button
              type="button"
              className={`${styles.segBtn} ${variant === "b" ? styles.segBtnDanger : ""}`}
              aria-pressed={variant === "b"}
              onClick={() => setVariant("b")}
            >
              B · KV 20 000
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
          viewBox="0 0 680 264"
          role="img"
          aria-label={`Схема пула из трёх LLM-нод для ${data.label}: успешных ${data.okShare}, слоты и загрузка ${data.slotsVsLoad}, узкое место — ${data.bottleneck}`}
        >
          {/* Edge: Agent -> Router */}
          <line x1="132" y1="125" x2="174" y2="125" className={styles.edgeBase} />
          <line x1="132" y1="125" x2="174" y2="125" className={styles.edgeFlow} />

          {/* Edges: Router -> 3 LLM nodes */}
          {NODE_Y.map((y, index) => {
            const targetY = y + 33;
            const pathD = `M 292 125 C 326 125, 326 ${targetY}, 372 ${targetY}`;
            return (
              <g key={data.nodes[index].id}>
                <path d={pathD} className={styles.edgeBase} />
                <path
                  d={pathD}
                  className={data.isKvBound ? styles.edgeFlowSlow : styles.edgeFlow}
                />
                {data.isKvBound && (
                  <>
                    {/* Congested queue bars & dropped request indicator before node */}
                    <line
                      x1="346"
                      y1={targetY - 7}
                      x2="346"
                      y2={targetY + 7}
                      stroke="var(--destructive)"
                      strokeOpacity="0.45"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <line
                      x1="352"
                      y1={targetY - 7}
                      x2="352"
                      y2={targetY + 7}
                      stroke="var(--destructive)"
                      strokeOpacity="0.72"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <line
                      x1="358"
                      y1={targetY - 7}
                      x2="358"
                      y2={targetY + 7}
                      stroke="var(--destructive)"
                      strokeWidth="2"
                      strokeLinecap="round"
                      className={styles.kvPulse}
                    />
                    <circle cx="352" cy={targetY + 11} r="2" className={styles.dropDot} />
                  </>
                )}
              </g>
            );
          })}

          {/* Agent node */}
          <g transform="translate(16, 92)">
            <rect
              width="116"
              height="66"
              rx="4"
              fill="var(--surface-raised)"
              stroke="color-mix(in srgb, var(--foreground) 20%, transparent)"
              strokeWidth="1"
            />
            <text
              x="12"
              y="24"
              fill="var(--foreground)"
              fontSize="12"
              fontWeight="600"
              fontFamily="var(--font-sans)"
            >
              Агент ×6
            </text>
            <text
              x="12"
              y="41"
              fill="var(--muted-foreground)"
              fontSize="9"
              fontFamily="var(--font-mono)"
            >
              6 шагов / запрос
            </text>
            <text
              x="12"
              y="55"
              fill={data.isKvBound ? "var(--destructive)" : "var(--primary)"}
              fontSize="10"
              fontFamily="var(--font-mono)"
            >
              {data.isKvBound ? "ok 1,2 %" : "ok 100 %"}
            </text>
          </g>

          {/* Router node */}
          <g transform="translate(174, 92)">
            <rect
              width="118"
              height="66"
              rx="4"
              fill="var(--surface-raised)"
              stroke="color-mix(in srgb, var(--foreground) 20%, transparent)"
              strokeWidth="1"
            />
            <text
              x="12"
              y="24"
              fill="var(--foreground)"
              fontSize="12"
              fontWeight="600"
              fontFamily="var(--font-sans)"
            >
              Роутер
            </text>
            <text
              x="12"
              y="41"
              fill="var(--muted-foreground)"
              fontSize="9"
              fontFamily="var(--font-mono)"
            >
              session affinity
            </text>
            <text
              x="12"
              y="55"
              fill="var(--primary)"
              fontSize="10"
              fontFamily="var(--font-mono)"
            >
              3 реплики
            </text>
          </g>

          {/* Queue legend in Variant B */}
          {data.isKvBound && (
            <text
              x="352"
              y="250"
              textAnchor="middle"
              fill="var(--destructive)"
              fontSize="9.5"
              fontFamily="var(--font-mono)"
            >
              очередь / таймауты
            </text>
          )}

          {/* 3 LLM replica nodes */}
          {data.nodes.map((node, index) => {
            const y = NODE_Y[index];
            const barMax = 152;
            const slotW = Math.round((node.slot / 100) * barMax);
            const prefillW = Math.round((node.prefill / 100) * barMax);
            const loadW = Math.round((node.load / 100) * barMax);

            return (
              <g key={node.id} transform={`translate(372, ${y})`}>
                <rect
                  width="290"
                  height="66"
                  rx="4"
                  fill="var(--surface-raised)"
                  stroke={data.isKvBound ? "color-mix(in srgb, var(--destructive) 45%, transparent)" : "color-mix(in srgb, var(--foreground) 20%, transparent)"}
                  strokeWidth="1"
                />
                <text
                  x="12"
                  y="19"
                  fill="var(--foreground)"
                  fontSize="11.5"
                  fontWeight="600"
                  fontFamily="var(--font-mono)"
                >
                  {node.id}
                </text>
                <text
                  x="70"
                  y="19"
                  fill="var(--muted-foreground)"
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                >
                  кэш {node.hit}
                </text>
                <text
                  x="278"
                  y="19"
                  textAnchor="end"
                  fill={data.isKvBound ? "var(--destructive)" : "var(--primary)"}
                  fontSize="9.5"
                  fontFamily="var(--font-mono)"
                >
                  {data.isKvBound ? "потолок: KV" : "потолок: слоты"}
                </text>

                {/* Row 1: Decode slots */}
                <text x="12" y="34" fill="var(--muted-foreground)" fontSize="9.5" fontFamily="var(--font-mono)">
                  Слоты
                </text>
                <rect x="70" y="27" width={barMax} height="6" rx="2" fill="color-mix(in srgb, var(--foreground) 8%, transparent)" />
                <rect
                  x="70"
                  y="27"
                  width={slotW}
                  height="6"
                  rx="2"
                  fill={data.isKvBound ? "color-mix(in srgb, var(--muted-foreground) 55%, transparent)" : "var(--primary)"}
                />
                <text x="278" y="34" textAnchor="end" fill="var(--foreground)" fontSize="9.5" fontFamily="var(--font-mono)">
                  {node.slot.toFixed(0)} %
                </text>

                {/* Row 2: Prefill */}
                <text x="12" y="47" fill="var(--muted-foreground)" fontSize="9.5" fontFamily="var(--font-mono)">
                  Prefill
                </text>
                <rect x="70" y="40" width={barMax} height="6" rx="2" fill="color-mix(in srgb, var(--foreground) 8%, transparent)" />
                <rect
                  x="70"
                  y="40"
                  width={prefillW}
                  height="6"
                  rx="2"
                  fill="color-mix(in srgb, var(--primary) 50%, transparent)"
                />
                <text x="278" y="47" textAnchor="end" fill="var(--muted-foreground)" fontSize="9.5" fontFamily="var(--font-mono)">
                  {node.prefill.toFixed(0)} %
                </text>

                {/* Row 3: KV / Total load */}
                <text
                  x="12"
                  y="60"
                  fill={data.isKvBound ? "var(--destructive)" : "var(--muted-foreground)"}
                  fontSize="9.5"
                  fontFamily="var(--font-mono)"
                >
                  {data.isKvBound ? "KV-пул" : "Загрузка"}
                </text>
                <rect x="70" y="53" width={barMax} height="6" rx="2" fill="color-mix(in srgb, var(--foreground) 8%, transparent)" />
                <rect
                  x="70"
                  y="53"
                  width={loadW}
                  height="6"
                  rx="2"
                  fill={data.isKvBound ? "var(--destructive)" : "var(--primary)"}
                  className={data.isKvBound ? styles.kvPulse : undefined}
                />
                <text
                  x="278"
                  y="60"
                  textAnchor="end"
                  fill={data.isKvBound ? "var(--destructive)" : "var(--foreground)"}
                  fontSize="9.5"
                  fontWeight={data.isKvBound ? "600" : "400"}
                  fontFamily="var(--font-mono)"
                >
                  {node.load.toFixed(1).replace(".", ",")} %
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className={styles.kpis}>
        <div className={styles.kpiCard}>
          <p className={styles.kpiLabel}>Успешных</p>
          <p className={`${styles.kpiValue} ${data.isKvBound ? styles.kpiDanger : styles.kpiAccent}`}>
            {data.okShare}
          </p>
        </div>
        <div className={styles.kpiCard}>
          <p className={styles.kpiLabel}>Кэш входа</p>
          <p className={styles.kpiValue}>{data.cacheShare}</p>
        </div>
        <div className={styles.kpiCard}>
          <p className={styles.kpiLabel}>{data.isKvBound ? "Слоты / KV-пул" : "Слоты / загрузка"}</p>
          <p className={`${styles.kpiValue} ${data.isKvBound ? styles.kpiDanger : ""}`}>
            {data.slotsVsLoad}
          </p>
        </div>
        <div className={styles.kpiCard}>
          <p className={styles.kpiLabel}>Генерация</p>
          <p className={styles.kpiValue}>{data.throughput}</p>
        </div>
      </div>

      <div className={styles.footer}>
        <p className={styles.footerNote}>
          Интерактивный срез кейса drylay (условные скорости и тарифы).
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

import { ArrowUpRight, Plus } from "lucide-react";
import Link from "next/link";
import { handbookMetrics, type MetricDestinations, type HandbookMetric } from "@/lib/content-v3/handbook-metrics";
import s from "./metric-reference.module.css";

function Explanation({ metric, target }: { metric: HandbookMetric; target: MetricDestinations[string] }) {
  const { chapter, href } = target;
  return (
    <div className={s.body}>
      <p>{metric.calculation}</p>
      <p className={s.example}>{metric.example}</p>
      <p>{metric.caution}</p>
      <Link href={href} prefetch={false}>
        <span>Глава {chapter.number}</span>
        {chapter.title}
        <ArrowUpRight size={17} aria-hidden />
      </Link>
      {metric.source && <a href={metric.source.href} target="_blank" rel="noreferrer">
        <span>Источник</span>{metric.source.name}<ArrowUpRight size={17} aria-hidden />
        <span className="sr-only">В новой вкладке</span>
      </a>}
    </div>
  );
}

export function MetricReference({ destinations }: { destinations: MetricDestinations }) {
  return (
    <section id="metrics" aria-labelledby="metrics-heading" className={s.reference}>
      <h2 id="metrics-heading">Как считать метрики</h2>
      <p>Если самые медленные запросы оборвались до первого токена, на графике TTFT задержка может снизиться. В каждом примере разберём, какие запросы попали в расчёт и как прочитать результат.</p>
      {handbookMetrics.map(metric => (
        <details key={metric.term} data-metric={metric.term}>
          <summary>
            <strong>{metric.term}</strong><span>{metric.label}</span><Plus size={20} aria-hidden />
          </summary>
          <Explanation target={destinations[metric.term]} metric={metric} />
        </details>
      ))}
    </section>
  );
}

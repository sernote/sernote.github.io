import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { TerrainMotion } from "./terrain-motion";

const peaks = [
  { label: "Routing", href: "/ai-platform/map?trace=chat&step=routing#request", position: "west", title: "Как выбирается реплика" },
  { label: "Inference", href: "/ai-platform/map?trace=queue#request", position: "summit", title: "Что задерживает первый токен" },
  { label: "KV Cache", href: "/ai-platform/map?trace=miss#request", position: "east", title: "Что меняет холодный кэш" }
];

export function Terrain() {
  return (
    <div className="terrain">
      <picture>
        <source media="(max-width: 760px)" srcSet="/media/atlas/terrain-small.avif" />
        <Image src="/media/atlas/terrain.avif" alt="" width={2160} height={1152} loading="eager" fetchPriority="high" />
      </picture>
      <TerrainMotion />
      <div className="terrain-guides" aria-hidden>
        <i /><i /><i /><i />
      </div>
      {peaks.map(({ label, href, position, title }) => (
        <Link
          key={position}
          className={`summit-link ${position}`}
          href={href}
          aria-label={`${label} · ${title}`}
        >
          <span className="summit-label">{label}<ArrowUpRight aria-hidden size={13} /></span>
          <span className="summit-point" />
          <span className="summit-preview">{title}</span>
        </Link>
      ))}
    </div>
  );
}

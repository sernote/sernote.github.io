"use client";

import Image from "next/image";
import { ArrowUpRight, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { selectTrace } from "./request-map";
import { drawFabric, type Port } from "./draw-fabric";
import styles from "./fabric.module.css";

const nodes = [
  { id: "gateway", title: "Шлюз", trace: "chat", label: "Что делает шлюз" },
  { id: "queue", title: "Очередь", trace: "queue", label: "Где запрос ждёт" },
  { id: "prefill", title: "Инференс", trace: "miss", label: "Что меняется при холодном кэше" }
] as const;

export function Fabric() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const active = useRef<Port | undefined>(undefined);
  const elapsed = useRef(0);
  const [paused, setPaused] = useState(false);
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let frame = 0;
    let previous = 0;

    function paint(now: number) {
      frame = requestAnimationFrame(paint);
      if (previous && now - previous < 1000 / 30 - 1) return;
      if (previous) elapsed.current += Math.min(64, now - previous) / 1000;
      previous = now;
      drawFabric(ctx!, elapsed.current, active.current);
    }
    function sync() {
      setAvailable(!reduce.matches);
      cancelAnimationFrame(frame);
      previous = 0;
      if (reduce.matches) ctx!.clearRect(0, 0, 900, 600);
      else if (visible && !paused && !document.hidden) frame = requestAnimationFrame(paint);
    }
    const resize = new ResizeObserver(() => {
      const scale = Math.min(2, window.devicePixelRatio || 1) * el.clientWidth / 900;
      if (!scale) return;
      el.width = Math.round(900 * scale);
      el.height = Math.round(600 * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      if (!reduce.matches && visible) drawFabric(ctx, elapsed.current, active.current);
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(el);
    resize.observe(el);
    document.addEventListener("visibilitychange", sync);
    reduce.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      resize.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", sync);
      reduce.removeEventListener("change", sync);
    };
  }, [paused]);

  return (
    <div className={styles.figure} data-fabric="">
      <div className={styles.scene}>
        <picture>
          <source media="(max-width: 640px)" srcSet="/media/platform/fabric-sm.avif" />
          <Image src="/media/platform/fabric.avif" width={1800} height={1200} alt="" loading="eager" fetchPriority="high" />
        </picture>
        <canvas ref={canvas} aria-hidden />
        {nodes.map(({ id, title, trace, label }) => (
          <a key={id} href={`?trace=${trace}&step=${id}#request`}
            onClick={event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
              event.preventDefault();
              selectTrace(trace, id);
              document.getElementById("request")?.scrollIntoView({ behavior: "auto" });
            }} aria-label={`${title} · ${label}. Показать этот этап на карте`}
            className={`${styles.port} ${styles[id]}`}
            onFocus={() => { active.current = id; }} onBlur={() => { active.current = undefined; }}
            onPointerEnter={() => { active.current = id; }} onPointerLeave={() => { active.current = undefined; }}>
            <span>{title}<ArrowUpRight aria-hidden size={13} /></span>
            <i className={styles.hit} aria-hidden />
          </a>
        ))}
      </div>
      {available && (
        <button className={styles.pause} type="button" onClick={() => setPaused(!paused)}
          aria-label={paused ? "Продолжить анимацию схемы" : "Остановить анимацию схемы"}>
          {paused ? <Play size={16} fill="currentColor" aria-hidden /> : <Pause size={15} fill="currentColor" aria-hidden />}
        </button>
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

type Scene = NonNullable<ReturnType<typeof import("./landscape").landscape>>;

function animate(canvas: HTMLCanvasElement, scene: Scene) {
  const root = canvas.parentElement!;
  const hero = root.closest("section")!;
  const pins = Array.from(root.querySelectorAll<HTMLElement>(".summit-link"));
  const routes = Array.from(root.querySelectorAll<SVGPathElement>(".summit-route path"));
  let width = 0, height = 0;
  let frame = 0, last = 0, seconds = 0;
  let visible = false, paused = false;
  let x = 755, y = 235, targetX = x, targetY = y;
  let power = 0, targetPower = 0, cameraX = 0, cameraY = 0;
  const touch = matchMedia("(pointer: coarse)");

  function draw(now: number) {
    const dt = Math.min((now - last) * .001, .05);
    // Cap motion at 60 fps, 30 on touch devices. Keep phase across a pause.
    if (dt >= (touch.matches ? .031 : .015) || !frame) {
      last = now;
      seconds += dt;
      const ease = 1 - Math.exp(-dt * 7);
      x += (targetX - x) * ease;
      y += (targetY - y) * ease;
      power += (targetPower - power) * ease;
      cameraX += (Math.max(-1, (x - 780) / 380) * power - cameraX) * ease;
      cameraY += ((y - 320) / 320 * power - cameraY) * ease;
      scene.draw(seconds, x, y, power, cameraX, cameraY);
    }
    if (visible && !paused && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function sync() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    const active = visible && !paused && !document.hidden;
    root.toggleAttribute("data-playing", active);
    if (active) {
      last = performance.now();
      frame = requestAnimationFrame(draw);
    }
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    scene.resize(width, height);
    if (pins.length === 3) {
      const [[ax, ay], [bx, by], [cx, cy]] = pins.map((pin) => {
        const radius = pin.querySelector<HTMLElement>(".summit-point")!.offsetHeight / 2;
        return [1200 * pin.offsetLeft / width, 640 * (pin.offsetTop - radius) / height];
      });
      // Draw through the actual DOM pins on every breakpoint.
      const path = `M${ax} ${ay} C${ax + 96} ${ay - 76},${bx - 85} ${by + 104},${bx} ${by} C${bx + 81} ${by + 75},${cx - 87} ${cy - 66},${cx} ${cy}`;
      routes.forEach((line) => line.setAttribute("d", path));
    }
    scene.draw(seconds, x, y, power, cameraX, cameraY);
  }

  function move(event: PointerEvent) {
    if (paused) return;
    const rect = canvas.getBoundingClientRect();
    targetX = (event.clientX - rect.left) * 1200 / width;
    targetY = (event.clientY - rect.top) * 640 / height;
    targetPower = Math.max(0, Math.min(1, (targetX - 330) / 160));
  }

  function leave() { targetPower = 0; }
  function endTouch(event: PointerEvent) { if (event.pointerType === "touch") leave(); }

  const resizeObserver = new ResizeObserver(resize);
  const viewport = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
  resizeObserver.observe(canvas);
  viewport.observe(canvas);
  hero.addEventListener("pointermove", move, { passive: true });
  hero.addEventListener("pointerdown", move, { passive: true });
  hero.addEventListener("pointerleave", leave);
  hero.addEventListener("pointercancel", leave);
  hero.addEventListener("pointerup", endTouch);
  document.addEventListener("visibilitychange", sync);
  resize();
  root.setAttribute("data-live", "");

  return {
    setPaused(value: boolean) {
      paused = value;
      leave();
      sync();
    },
    destroy() {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      viewport.disconnect();
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerdown", move);
      hero.removeEventListener("pointercancel", leave);
      hero.removeEventListener("pointerleave", leave);
      hero.removeEventListener("pointerup", endTouch);
      document.removeEventListener("visibilitychange", sync);
      root.removeAttribute("data-playing");
      root.removeAttribute("data-live");
      scene.dispose();
    }
  };
}

export function TerrainMotion() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const motion = useRef<ReturnType<typeof animate> | null>(null);
  const userPaused = useRef(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const element = canvas.current!;
    const image = element.parentElement!.querySelector("img")!;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let version = 0;

    function stop() {
      version++;
      motion.current?.destroy();
      motion.current = null;
    }
    async function start() {
      stop();
      if (preference.matches) return;
      const id = version;
      try {
        await image.decode();
        const { landscape, prepareMesh } = await import("./landscape");
        if (version !== id) return;
        const mesh = await prepareMesh();
        if (version !== id) return;
        const scene = landscape(element, image, mesh);
        if (scene) {
          motion.current = animate(element, scene);
          motion.current.setPaused(userPaused.current);
        }
      } catch {
        // Leave the pre-rendered cover and its ordinary links in place.
      }
    }
    function lost(event: Event) { event.preventDefault(); stop(); }
    function preferenceChanged() {
      if (preference.matches) stop();
      else void start();
    }

    if (image.complete) void start();
    image.addEventListener("load", start);
    preference.addEventListener("change", preferenceChanged);
    element.addEventListener("webglcontextlost", lost);
    element.addEventListener("webglcontextrestored", start);

    return () => {
      stop();
      image.removeEventListener("load", start);
      preference.removeEventListener("change", preferenceChanged);
      element.removeEventListener("webglcontextlost", lost);
      element.removeEventListener("webglcontextrestored", start);
    };
  }, []);

  const label = paused ? "Включить движение" : "Остановить движение";

  return (
    <>
      <canvas className="terrain-canvas" ref={canvas} aria-hidden />
      <svg className="summit-route" viewBox="0 0 1200 640" preserveAspectRatio="none" fill="none" aria-hidden>
        <path pathLength={1} />
        <path pathLength={1} />
        <path pathLength={1} />
      </svg>
      <button
        type="button"
        className="terrain-toggle"
        onClick={() => {
          userPaused.current = !paused;
          motion.current?.setPaused(!paused);
          setPaused(!paused);
        }}
        aria-label={label}
        title={label}
      >
        {paused ? <Play size={15} aria-hidden /> : <Pause size={15} aria-hidden />}
      </button>
    </>
  );
}

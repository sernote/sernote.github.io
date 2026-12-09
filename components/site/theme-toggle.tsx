"use client";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "fumadocs-ui/provider/base";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
export function ThemeToggle() {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const { resolvedTheme, setTheme } = useTheme();
  const light = mounted && resolvedTheme === "light";
  const Icon = light ? Moon : Sun;
  return <button className="inline-grid min-h-11 min-w-11 place-items-center hover:text-primary" aria-label={light ? "Переключить на тёмную тему" : "Переключить на светлую тему"} onClick={() => setTheme(light ? "dark" : "light")}><Icon aria-hidden="true" size={18} /></button>;
}

"use client";

import { useSyncExternalStore } from "react";
import { platformAreaIds } from "@/lib/content-v3/handbook";

const changed = "handbook:select";

function subscribe(listener: () => void) {
  window.addEventListener("hashchange", listener);
  window.addEventListener("popstate", listener);
  window.addEventListener(changed, listener);
  return () => {
    window.removeEventListener("hashchange", listener);
    window.removeEventListener("popstate", listener);
    window.removeEventListener(changed, listener);
  };
}

export function useHandbookLocation() {
  return useSyncExternalStore(subscribe, () => location.hash.slice(1), () => null);
}

export function replaceExercise(id: string) {
  window.history.replaceState(window.history.state, "", "#" + id);
  window.dispatchEvent(new Event(changed));
}

export function activeBookPart(
  parts: readonly { id: string; top: number }[],
  headerBottom: number,
  atBottom: boolean,
  fragment: string | null,
) {
  // On a tall screen several final headings share the same maximum scroll position.
  if (atBottom) {
    return parts.find(part => part.id === fragment && part.top >= headerBottom - 1)?.id ?? parts.at(-1)?.id;
  }
  return parts.findLast(part => part.top <= headerBottom + 58)?.id ?? parts[0]?.id;
}

export function modeFor(id: string) {
  if (id === "contents" || id === "current-vertical" || id === "handbook-questions" ||
    platformAreaIds.some(area => area === id)) return "contents";
  if (id === "meeting" || id === "metrics" || id === "templates") return id;
  if (id === "start") return "templates";
  return "situations";
}

"use client";

import { useState, useEffect } from "react";
import { Check, Link2 } from "lucide-react";

export function CopyLink() {
  const [state, setState] = useState<"ready" | "copied" | "manual">("ready");
  useEffect(() => {
    if (state !== "copied") return;
    const timer = window.setTimeout(() => setState("ready"), 2500);
    return () => window.clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(location.href);
      setState("copied");
    } catch {
      setState("manual");
    }
  }

  if (state === "manual") {
    return (
      <input className="reader-link-fallback" aria-label="Ссылка для копирования" value={location.href} readOnly
        autoFocus onFocus={(event) => event.target.select()} onBlur={() => setState("ready")} />
    );
  }

  return (
    <button type="button" onClick={copy} className="reader-copy" aria-live="polite">
      {state === "copied" ? <><Check size={16} aria-hidden />Ссылка скопирована</> : <><Link2 size={16} aria-hidden />Скопировать ссылку</>}
    </button>
  );
}

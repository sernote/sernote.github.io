"use client";

import { useEffect, useRef, useState, type ComponentPropsWithoutRef } from "react";
import { Check, Clipboard } from "lucide-react";

/** A single keyboard-scrollable viewport. Copy the literal Shiki text, including newlines. */
export function ReaderCode({ title, ...props }: ComponentPropsWithoutRef<"pre">) {
  const code = useRef<HTMLPreElement>(null);
  const [status, setStatus] = useState<"ready" | "copied" | "selected">("ready");
  useEffect(() => {
    if (status === "ready") return;
    const timer = window.setTimeout(() => setStatus("ready"), 2400);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copy() {
    const block = code.current;
    if (!block) return;
    try {
      await navigator.clipboard.writeText(block.textContent ?? "");
      setStatus("copied");
    } catch {
      const selection = window.getSelection();
      if (!selection || !block.isConnected) return;
      const range = document.createRange();
      range.selectNodeContents(block);
      selection.removeAllRanges();
      selection.addRange(range);
      setStatus("selected");
    }
  }

  return (
    <figure className="reader-code not-prose">
      <figcaption>
        {title ? <span>{title}</span> : null}
        <button type="button" aria-live="polite" onClick={copy}>
          {status === "copied" ? <Check size={15} aria-hidden /> : <Clipboard size={15} aria-hidden />}
          {status === "copied" ? "Скопировано" : status === "selected" ? "Выделено для копирования" : "Скопировать код"}
        </button>
      </figcaption>
      <pre {...props} ref={code} tabIndex={0} dir="ltr" />
    </figure>
  );
}

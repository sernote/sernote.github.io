"use client";

import { useEffect, useState } from "react";
import { Check, Copy, X } from "lucide-react";
import styles from "./copy-note.module.css";

export function CopyNote({ text }: { text: string }) {
  const [last, setLast] = useState("");
  const [manual, setManual] = useState(false);
  const copied = last === text;

  useEffect(() => {
    if (!last) return;
    const timer = window.setTimeout(() => setLast(""), 2400);
    return () => window.clearTimeout(timer);
  }, [last]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setLast(text);
    } catch {
      setManual(true);
    }
  }

  return (
    <>
      <button type="button" onClick={manual ? () => setManual(false) : copy} className={styles.copy} aria-live="polite">
        {manual ? <><X size={16} aria-hidden />Закрыть</>
          : copied ? <><Check size={16} aria-hidden />Скопировано</>
          : <><Copy size={16} aria-hidden />Скопировать разбор</>}
      </button>
      {manual && <textarea aria-label="Разбор для копирования" readOnly value={text} rows={7}
        autoFocus onFocus={event => event.target.select()} className={styles.manual} />}
    </>
  );
}

"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";

import styles from "./drylay-embed.module.css";

type Variant = "a" | "b";

const BASE_CASE_URL = "https://drylay.tech/?lang=ru&case=timestamp-in-prompt";

function buildEmbedUrl(variant: Variant) {
  const variantParam = variant === "b" ? "&variant=b" : "";
  return `${BASE_CASE_URL}${variantParam}&embed=1&theme=dark&speed=4`;
}

function buildEditorUrl(variant: Variant) {
  return variant === "b" ? `${BASE_CASE_URL}&variant=b` : BASE_CASE_URL;
}

export function DrylayEmbed() {
  const [variant, setVariant] = useState<Variant>("a");
  const embedSrc = buildEmbedUrl(variant);
  const editorHref = buildEditorUrl(variant);

  return (
    <section
      id="first-dry-test"
      className={`not-prose ${styles.frame}`}
      aria-label="Интерактивный пример drylay"
      data-drylay-embed=""
    >
      <div className={styles.mobileBar}>
        <span className={styles.mobileLabel}>Вариант сценария</span>
        <div className={styles.variantToggle} role="group" aria-label="Вариант сценария">
          <button
            type="button"
            className={styles.variantButton}
            aria-pressed={variant === "a"}
            onClick={() => setVariant("a")}
          >
            A: префикс
          </button>
          <button
            type="button"
            className={styles.variantButton}
            aria-pressed={variant === "b"}
            onClick={() => setVariant("b")}
          >
            B: метка
          </button>
        </div>
      </div>

      <iframe
        src={embedSrc}
        title="Интерактивный симулятор drylay — кейс «Метка времени в начале промпта»"
        loading="lazy"
        referrerPolicy="no-referrer"
        className={styles.iframe}
      />

      <footer className={styles.caption}>
        <span>
          Встроенный кейс <code>timestamp-in-prompt</code> — нажмите «Пуск» и сравните варианты A и B.
        </span>
        <a
          href={editorHref}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.editorLink}
        >
          Открыть в drylay.tech
          <ArrowUpRight size={14} aria-hidden />
          <span className="sr-only">Откроется в новой вкладке</span>
        </a>
      </footer>

      <noscript>
        <p className={styles.noscript}>
          Для интерактивного стенда нужен JavaScript. Откройте кейс напрямую на{" "}
          <a href={BASE_CASE_URL} target="_blank" rel="noopener noreferrer">
            drylay.tech
          </a>{" "}
          или воспроизведите его в Node.js командой{" "}
          <code>npx @ser_no/drylay --lang ru case run timestamp-in-prompt</code>.
        </p>
      </noscript>
    </section>
  );
}

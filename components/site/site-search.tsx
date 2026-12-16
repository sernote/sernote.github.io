"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Command as CommandPrimitive } from "cmdk";
import { ArrowRight, ArrowUpRight, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { Command, CommandEmpty, CommandItem, CommandList } from "@/components/ui/command";
import { chapterTermsForQuery, type HandbookSearchData } from "@/lib/content-v3/handbook-search";
import { normalizeSearch, type SearchEntry } from "@/lib/content-v3/search";
import { getSearchResults, type MetricLinks, type SearchScope } from "@/lib/content-v3/search-results";
import s from "./site-search.module.css";

const OpenSearch = createContext<(scope: SearchScope) => void>(() => {});
let cached: HandbookSearchData | undefined;

type SearchIndex = { entries: SearchEntry[]; metricLinks: MetricLinks };

export function SearchIndexProvider({ entries, metricLinks, children }: SearchIndex & { children: ReactNode }) {
  const [scope, setScope] = useState<SearchScope | null>(null);
  const previous = useRef<HTMLElement | null>(null);
  function open(initial: SearchScope) {
    previous.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setScope(initial);
  }
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.code === "KeyK" && !event.repeat) {
        event.preventDefault();
        if (scope) setScope(null);
        else open(location.pathname.startsWith("/ai-platform") ? "book" : "site");
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [scope]);

  return (
    <OpenSearch.Provider value={open}>
      {children}
      <Dialog.Root open={!!scope} onOpenChange={visible => { if (!visible) setScope(null); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/65" />
          <Dialog.Content className={s.dialog} onCloseAutoFocus={event => {
            event.preventDefault();
            previous.current?.focus({ preventScroll: true });
          }}>
            <Dialog.Title className="sr-only">Поиск по сайту</Dialog.Title>
            <Dialog.Description className="sr-only">По названиям материалов, формулам и тексту глав.</Dialog.Description>
            {scope && <SearchResults initial={scope} entries={entries} metricLinks={metricLinks} close={() => setScope(null)} />}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </OpenSearch.Provider>
  );
}

export function SiteSearch() {
  const open = useContext(OpenSearch);
  return (
    <button type="button" aria-label="Найти на сайте" title="Найти на сайте (⌘ K / Ctrl K)" aria-haspopup="dialog"
      aria-keyshortcuts="Meta+k Control+k" className={`icon-button ${s.trigger}`} onClick={() => open("site")}>
      <Search size={20} strokeWidth={1.8} aria-hidden />
    </button>
  );
}

export function HandbookSearch({ className }: { className?: string }) {
  const open = useContext(OpenSearch);
  return (
    <button type="button" className={`${s.trigger} ${className ?? ""}`} aria-haspopup="dialog"
      aria-keyshortcuts="Meta+k Control+k" onClick={() => open("book")}>
      <Search size={18} aria-hidden />Поиск по хэндбуку <kbd aria-hidden data-shortcut="⌘ K" />
    </button>
  );
}

function Snippet({ text, query }: { text: string; query: string }) {
  const terms = chapterTermsForQuery(query).filter(term => term.length > 1);
  return text.split(/([\p{L}\p{N}]+)/gu).map((word, index) =>
    terms.some(term => normalizeSearch(word).includes(term)) ? <mark key={index}>{word}</mark> : word
  );
}

function visitFragment(href: string) {
  const target = new URL(href, location.origin);
  if (!target.hash || target.pathname.replace(/\/$/, "") !== location.pathname.replace(/\/$/, "")) return false;
  // Fragment-only changes must notify the handbook, including when a search reselects the active exercise.
  if (location.hash === target.hash) document.getElementById(decodeURIComponent(target.hash.slice(1)))?.scrollIntoView();
  else location.hash = target.hash;
  return true;
}

function SearchResults({ entries, metricLinks, initial, close }: SearchIndex & { initial: SearchScope; close: () => void }) {
  const router = useRouter();
  const field = useRef<HTMLInputElement>(null);
  const [scope, setScope] = useState(initial);
  const [query, setQuery] = useState("");
  const [data, setData] = useState(cached);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const results = useMemo(() => getSearchResults(entries, query, scope, data, metricLinks), [entries, scope, query, data, metricLinks]);

  // The dialog is mounted on demand. Closing it cancels the fetch, reopening reuses a successful load.
  useEffect(() => {
    if (data) return;
    const abort = new AbortController();
    fetch("/handbook-index.json", { signal: abort.signal })
      .then(async response => {
        if (!response.ok) throw new Error(String(response.status));
        const payload: HandbookSearchData = await response.json();
        if (!payload.book?.length || !payload.index || abort.signal.aborted) throw new Error("Invalid index");
        cached = payload;
        setData(payload);
      })
      .catch(() => { if (!abort.signal.aborted) setError(true); });
    return () => abort.abort();
  }, [attempt, data]);

  function select(href: string) {
    close();
    if (href.startsWith("https://")) window.open(href, "_blank", "noopener,noreferrer");
    else if (!visitFragment(href)) router.push(href);
  }

  return (
    <Command shouldFilter={false} label="Материалы сайта">
      <div className={s.input}>
        <Search aria-hidden size={20} />
        <CommandPrimitive.Input ref={field} value={query} onValueChange={setQuery}
          placeholder={scope === "book" ? "Глава, метрика или фраза…" : "Статья, тема, проект…"}
          aria-label="Запрос" spellCheck={false} />
        <Dialog.Close aria-label="Закрыть" className="icon-button"><X aria-hidden size={20} /></Dialog.Close>
      </div>
      <div className={s.scopes} role="group" aria-label="Где искать">
        {(["site", "book"] as const).map(value => (
          <button type="button" key={value} aria-pressed={scope === value}
            onClick={() => { setScope(value); field.current?.focus(); }}>
            {value === "book" ? "В хэндбуке" : "Весь сайт"}
          </button>
        ))}
        {!error && !data && <span role="status">Загружается текст глав…</span>}
      </div>
      {error && <div className={s.retry} role="status">
        Доступен поиск по заголовкам и описаниям.
        <button type="button" onClick={() => { setError(false); setAttempt(i => i + 1); field.current?.focus(); }}>
          Загрузить главы ещё раз
        </button>
      </div>}
      <CommandList className={s.list}>
        {(error || data) && <CommandEmpty>Совпадений нет. Попробуйте другое слово.</CommandEmpty>}
        {results.map(({ href, category, title, snippet, metric }) => {
          const external = href.startsWith("https://");
          const body = (
            <>
              <span className={s.content}>
                <small>{category}</small>
                <strong>{title}</strong>
                {snippet && <span><Snippet text={snippet} query={query} /></span>}
                {metric && <span className={s.answer}>
                  <span>{metric.calculation}</span>
                  <span>{metric.example}</span>
                  <span>{metric.caution}</span>
                </span>}
              </span>
              {external ? <><ArrowUpRight aria-hidden size={16} /><span className="sr-only">В новой вкладке</span></> : <ArrowRight aria-hidden size={16} />}
            </>
          );
          return (
            <CommandItem key={href} value={href} className={s.result} onSelect={() => select(href)} asChild={!external}>
              {external ? body : (
                <Link href={href} prefetch={false} tabIndex={-1} onClickCapture={event => {
                  // Cmdk handles ordinary clicks and Enter. Let the browser open modified clicks.
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) event.stopPropagation();
                  else event.preventDefault();
                }}>{body}</Link>
              )}
            </CommandItem>
          );
        })}
      </CommandList>
      <div className={s.hints}>
        <span>↑ ↓ &nbsp; Выбрать</span><span>Enter &nbsp; Открыть</span><span>Esc &nbsp; Закрыть</span>
      </div>
    </Command>
  );
}

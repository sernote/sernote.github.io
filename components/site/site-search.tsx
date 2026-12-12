"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Command as CommandPrimitive } from "cmdk";
import { ArrowRight, ArrowUpRight, Search, X } from "lucide-react";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { Command, CommandEmpty, CommandItem, CommandList } from "@/components/ui/command";
import { searchEntries, type SearchEntry } from "@/lib/content-v3/search";

const SearchIndex = createContext<SearchEntry[]>([]);

export function SearchIndexProvider({ entries, children }: { entries: SearchEntry[]; children: ReactNode }) {
  return <SearchIndex.Provider value={entries}>{children}</SearchIndex.Provider>;
}

function SearchResults({ close }: { close: () => void }) {
  const entries = useContext(SearchIndex);
  const [query, setQuery] = useState("");
  const results = searchEntries(entries, query);

  return (
    <Command shouldFilter={false} label="Материалы сайта">
      <div className="flex items-center gap-1 border-b border-border px-4">
        <Search aria-hidden className="size-5 shrink-0 text-primary" />
        <CommandPrimitive.Input
          value={query}
          onValueChange={setQuery}
          placeholder="Найти статью, тему, проект…"
          aria-label="Запрос"
          className="h-16 min-w-0 flex-1 bg-transparent px-3 text-base outline-none placeholder:text-muted-foreground"
        />
        <Dialog.Close aria-label="Закрыть" className="icon-button"><X aria-hidden size={20} /></Dialog.Close>
      </div>
      <CommandList className="max-h-[min(58dvh,30rem)] space-y-1 p-2">
        <CommandEmpty>Ничего не найдено. Попробуйте другое слово.</CommandEmpty>
        {results.map(({ href, category, title }) => {
          const external = href.startsWith("https://");
          return (
            <CommandItem
              key={href}
              value={href}
              className="cursor-pointer gap-3 rounded-lg px-4 py-3"
              onSelect={() => {
                close();
                if (external) window.open(href, "_blank", "noopener,noreferrer");
                else window.location.assign(href);
              }}
            >
              <span className="flex-1">
                <span className="mb-1 block text-xs text-muted-foreground">{category}</span>
                {title}
              </span>
              {external ? <><ArrowUpRight aria-hidden size={16} /><span className="sr-only">В новой вкладке</span></> : <ArrowRight aria-hidden size={16} />}
            </CommandItem>
          );
        })}
      </CommandList>
      <div className="hidden gap-5 border-t border-border px-6 py-3 text-xs text-muted-foreground sm:flex">
        <span>↑ ↓ &nbsp; Выбрать</span><span>Enter &nbsp; Открыть</span><span>Esc &nbsp; Закрыть</span>
      </div>
    </Command>
  );
}

export function SiteSearch() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.code === "KeyK" && !event.repeat) {
        event.preventDefault();
        setOpen((visible) => !visible);
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger aria-label="Найти на сайте" title="Найти на сайте (⌘ K / Ctrl K)" aria-keyshortcuts="Meta+k Control+k" className="icon-button">
        <Search size={20} strokeWidth={1.8} aria-hidden />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm" />
        <Dialog.Content className="fixed inset-x-3 top-[8dvh] z-50 mx-auto max-w-xl overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-card shadow-2xl sm:top-[15dvh]">
          <Dialog.Title className="sr-only">Поиск по сайту</Dialog.Title>
          <Dialog.Description className="sr-only">По названиям, темам, подзаголовкам и описаниям.</Dialog.Description>
          <SearchResults close={() => setOpen(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

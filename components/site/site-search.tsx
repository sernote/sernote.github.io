"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Command, CommandInput, CommandList, CommandItem, CommandEmpty } from "@/components/ui/command";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { getSearchIndex } from "@/lib/content-v3/search-index";

const SearchContext = createContext<() => void>(() => {});
export function SearchTrigger() {
  const open = useContext(SearchContext);
  return <button onClick={open} className="min-h-11 min-w-11 text-sm hover:text-primary">Поиск <kbd aria-hidden="true">⌘K</kbd></button>;
}
export function SiteSearch({ entries, children }: { entries: ReturnType<typeof getSearchIndex>; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const previousFocus = useRef<HTMLElement | null>(null);
  const show = useCallback(() => {
    if (open) return;
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setOpen(true);
  }, [open]);
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) setOpen(false);
        else show();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [open, show]);
  return <SearchContext.Provider value={show}>{children}
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent aria-describedby={undefined} onCloseAutoFocus={e => { e.preventDefault(); previousFocus.current?.focus(); }} className="rounded-none border-[var(--border-strong)] bg-card">
        <DialogTitle>Поиск по сайту</DialogTitle>
        <Command label="Поиск по сайту" className="h-auto rounded-none bg-card">
          <CommandInput className="rounded-none" placeholder="Название или тема" />
          <CommandList><CommandEmpty>Ничего не найдено</CommandEmpty>
            {entries.map(item => <CommandItem key={item.href} value={item.href} keywords={[item.title,item.description,item.category,...item.topics]} className="flex-col items-start rounded-none" onSelect={() => window.location.assign(item.href)}>
              <small className="text-primary">{item.category}</small>{item.title}
            </CommandItem>)}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  </SearchContext.Provider>;
}

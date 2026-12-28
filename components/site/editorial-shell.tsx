import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUp, ArrowUpRight, Rss } from "lucide-react";

import { MobileNavigation } from "@/components/site/mobile-navigation";
import { SiteBrand, TelegramIcon } from "@/components/site/site-brand";
import { SiteSearch } from "@/components/site/site-search";
import { AUTHOR_PROFILE } from "@/lib/author-profile";
import { siteLinks } from "@/lib/i18n";
import { RU_PRIMARY_NAV, isActiveNavItem } from "@/lib/site-routes";
import { cn } from "@/lib/utils";

type EditorialShellProps = {
  children: ReactNode;
  currentPath?: string;
  mainClassName?: string;
};

export function EditorialShell({
  children,
  currentPath = "/",
  mainClassName
}: EditorialShellProps) {
  return (
    <div id="site-top" className="editorial-shell flex min-h-screen flex-col bg-background text-foreground">
      <a href="#main-content" className="skip-link">Перейти к содержанию</a>
      <header className="site-header">
        <div className="atlas-frame header-inner">
          <SiteBrand />
          <nav aria-label="Основная навигация" className="editorial-desktop-nav">
            {RU_PRIMARY_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActiveNavItem(currentPath, item.href) ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="header-actions">
            <SiteSearch />
            <a
              href={siteLinks.telegramDm}
              target="_blank"
              rel="noreferrer"
              className="atlas-button telegram-button"
              aria-label="Написать в Telegram (откроется в новой вкладке)"
            >
              <TelegramIcon />Telegram<ArrowUpRight aria-hidden size={14} />
            </a>
            <MobileNavigation currentPath={currentPath} contactHref={siteLinks.telegramDm} />
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className={cn("content-safe min-w-0 flex-1", mainClassName)}>
        {children}
      </main>

      <footer className="site-footer">
        <div className="atlas-frame">
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-8 md:py-10">
            <SiteBrand />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:gap-x-7">
              <a href={siteLinks.telegram} target="_blank" rel="noreferrer">Telegram-канал<span className="sr-only"> (откроется в новой вкладке)</span></a>
              <a href={siteLinks.habr} target="_blank" rel="noreferrer">Хабр<span className="sr-only"> (откроется в новой вкладке)</span></a>
              <a href={siteLinks.github} target="_blank" rel="noreferrer">GitHub<span className="sr-only"> (откроется в новой вкладке)</span></a>
              <a href="/rss.xml"><Rss size={15} aria-hidden />RSS</a>
            </div>
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-border py-4 text-xs text-muted-foreground">
            <p>© 2026 {AUTHOR_PROFILE.name}</p>
            <a href="#site-top">Наверх<ArrowUp size={15} aria-hidden /></a>
          </div>
        </div>
      </footer>
    </div>
  );
}

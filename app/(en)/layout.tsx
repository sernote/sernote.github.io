import { SiteSearch } from "@/components/site/site-search";
import { getSearchIndex } from "@/lib/content-v3/search-index";
import { v3Source } from "@/lib/content-v3/source";
import "../globals.css";
import "@fontsource-variable/onest";

import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { RootProvider } from "fumadocs-ui/provider/next";

import { getSiteConfig } from "@/lib/i18n";

const siteConfig = getSiteConfig("ru");

export const metadata: Metadata = {
  alternates: { types: { "application/rss+xml": [{ url: "/rss.xml", title: "Материалы Сергея Нотевского (RSS)" }] } },
  icons: {
    icon: [{ url: "/favicon.ico", sizes: "any" }, { url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }]
  },
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`
  },
  description: siteConfig.description,
  openGraph: {
    title: siteConfig.name,
    description: siteConfig.description,
    url: siteConfig.url,
    siteName: siteConfig.name,
    type: "website"
  }
};

export const viewport: Viewport = {
  colorScheme: "dark light",
  themeColor: "#0b0d10"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru" className="dark" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col antialiased">
        <RootProvider search={{ enabled: false }} theme={{ defaultTheme: "dark", enableSystem: false, attribute: "class" }}>
          <SiteSearch entries={getSearchIndex(v3Source)}>{children}</SiteSearch>
        </RootProvider>
      </body>
    </html>
  );
}

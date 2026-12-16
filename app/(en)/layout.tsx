import "../globals.css";
import "@fontsource-variable/onest";
import "./atlas.css";
import "./platform.css";
import "./reader.css";
import "./collections.css";

import { SearchIndexProvider } from "@/components/site/site-search";
import { metricLinks } from "@/lib/content-v3/handbook-source";
import { getSearchEntries } from "@/lib/content-v3/search";
import { v3Source } from "@/lib/content-v3/source";

import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { RootProvider } from "fumadocs-ui/provider/next";

import { getSiteConfig } from "@/lib/i18n";

const siteConfig = getSiteConfig("ru");

export const metadata: Metadata = {
  alternates: { types: { "application/rss+xml": [{ url: "/rss.xml", title: "Материалы Сергея Нотевского (RSS)" }] } },
  icons: {
    icon: [{ url: "/favicon.ico", sizes: "any" }, { url: "/mark.svg", type: "image/svg+xml" }],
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
    type: "website"
  }
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#06090f"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru" className="dark" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col antialiased">
        <RootProvider search={{ enabled: false }} theme={{ defaultTheme: "dark", enableSystem: false, forcedTheme: "dark" }}>
          <SearchIndexProvider entries={getSearchEntries(v3Source)} metricLinks={metricLinks}>
            {children}
          </SearchIndexProvider>
        </RootProvider>
      </body>
    </html>
  );
}

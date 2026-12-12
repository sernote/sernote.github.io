import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";
import { EditorialShell } from "@/components/site/editorial-shell";
import { Terrain } from "@/components/terrain/terrain";
import RootLayout, { viewport as siteViewport } from "./(en)/layout";

export const metadata: Metadata = {
  title: "Страница не найдена | notevskii.tech",
  icons: { icon: "/mark.svg" }
};

export const viewport: Viewport = siteViewport;

export default function GlobalNotFound() {
  return (
    <RootLayout>
      <EditorialShell currentPath="/404" mainClassName="grid grid-cols-1">
        <section className="author-hero recovery-hero">
          <div className="atlas-frame">
            <header className="author-intro">
              <p className="author-role"><span aria-hidden />Ошибка 404</p>
              <h1>Страница не найдена</h1>
              <p className="author-deck">
                Ссылка могла устареть. Попробуйте найти статью в блоге или вернитесь на главную.
              </p>
              <div className="author-actions">
                <Link href="/" className="atlas-button atlas-primary">
                  <ArrowLeft aria-hidden size={18} />На главную
                </Link>
                <Link href="/blog" className="atlas-button">
                  <BookOpen aria-hidden size={18} />Читать блог
                </Link>
              </div>
            </header>
            <Terrain />
          </div>
        </section>
      </EditorialShell>
    </RootLayout>
  );
}

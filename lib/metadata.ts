import type { Metadata } from "next";

import shareImages from "@/config/share-images.json";
import imageKeys from "@/config/og-images.json";
import { AUTHOR_PROFILE } from "@/lib/author-profile";
import { getCanonicalUrl } from "@/lib/content-v3/registry";
import type {
  V3Article,
  V3Case,
  V3PlatformArea,
  V3PlatformComponent,
  V3Project,
  V3Talk
} from "@/lib/content-v3/schema";
import { getDictionary, localizedPath, type Locale } from "@/lib/i18n";
import { canonicalUrl, publicFileUrl } from "@/lib/seo/urls";
import { getActualAlternate } from "@/lib/site-routes";

type PageKey = keyof ReturnType<typeof getDictionary>["pages"];
type ToolKey = "prefix" | "cost" | "quality";
type V3MarketingPageKey =
  | "home"
  | "blog"
  | "materials"
  | "work"
  | "talks"
  | "projects"
  | "aiPlatform"
  | "aiPlatformMap"
  | "about"
  | "contact";

function absoluteUrl(locale: Locale, path: string) {
  return canonicalUrl(localizedPath(path, locale));
}

const coverForPath: Readonly<Record<string, string>> = shareImages;
const availableImages = new Set(imageKeys);
const OG_IMAGE = {
  url: publicFileUrl("/media/share/notevskii-v2.png"),
  width: 1200,
  height: 630,
  alt: "Сергей Нотевский — AI Platform Lead в Битрикс24"
};

type MarketingPage = {
  path: string;
  alternatePath: string | null;
  title: string;
  description: string;
  preview?: { title: string; description: string };
};

const V3_RU_MARKETING_PAGES: Record<V3MarketingPageKey, MarketingPage> = {
  home: {
    path: "/",
    alternatePath: null,
    title: "Сергей Нотевский — AI Platform Lead",
    preview: {
      title: "Как устроена AI-платформа",
      description: "Проследите путь запроса на карте и проверьте в drylay, как одна строка в промпте меняет время ответа модели."
    },
    description:
      "Сергей Нотевский разбирает работу AI-платформ на примерах. Пройдите путь запроса, найдите задержку и сравните решения в симуляторе drylay."
  },
  blog: {
    path: "/blog",
    alternatePath: null,
    title: "Блог — Сергей Нотевский",
    preview: {
      title: "Блог об AI-платформах",
      description: "Почему растёт очередь к модели, когда помогает кэш и сколько стоит ответ? Разбираю на примерах."
    },
    description:
      "Авторские разборы и короткие инженерные заметки о production AI-платформах. Внешние материалы ведут прямо на исходную площадку."
  },
  materials: {
    path: "/materials",
    alternatePath: null,
    title: "Материалы — Сергей Нотевский",
    preview: {
      title: "Доклады, интервью и проекты",
      description: "Как выбрать модель для продукта, когда выгоднее свой сервер и на чём можно сэкономить при разработке AI-агентов."
    },
    description:
      "Выступления, интервью, открытые проекты и внешние публикации Сергея Нотевского о production AI-платформах."
  },
  work: {
    path: "/work",
    alternatePath: null,
    title: "Материалы — Сергей Нотевский",
    description:
      "Выступления, открытые инженерные проекты и внешние публикации Сергея Нотевского о production AI-платформах."
  },
  talks: {
    path: "/talks",
    alternatePath: null,
    title: "Выступления — Сергей Нотевский",
    description:
      "Записи выступлений Сергея Нотевского о production AI-платформах с краткими выжимками, таймкодами и связанными материалами."
  },
  projects: {
    path: "/projects",
    alternatePath: null,
    title: "Проекты — Сергей Нотевский",
    description:
      "Открытые инженерные проекты Сергея Нотевского для диагностики и эксплуатации production AI-платформ."
  },
  aiPlatform: {
    path: "/ai-platform",
    alternatePath: null,
    title: "Хэндбук AI Platform — Сергей Нотевский",
    preview: {
      title: "Хэндбук по AI-платформам",
      description: "Схема AI-платформы и 26 глав об архитектуре и эксплуатации. Как распределить нагрузку, рассчитать размер KV-кэша и найти причину задержки по трассе."
    },
    description:
      "26 глав о том, как устроена AI-платформа. Как оценить нагрузку на GPU, проверить действия агента и сравнить модели на задачах продукта. Расчёты, код и эксперименты в drylay."
  },
  aiPlatformMap: {
    path: "/ai-platform/map",
    alternatePath: null,
    title: "Путь запроса · Карта AI Platform — Сергей Нотевский",
    preview: {
      title: "Путь запроса к модели",
      description: "Вместо 300 мс первый токен пришлось ждать 1,2 секунды. Как по трассе понять, где запрос потерял 900 мс?"
    },
    description:
      "Как запрос проходит через шлюз, очередь и модель. Сравните две трассы, найдите задержку до первого токена и проверьте свои замеры."
  },
  about: {
    path: "/about",
    alternatePath: null,
    title: "Обо мне — Сергей Нотевский",
    preview: {
      title: "Как я пришёл к AI Platform",
      description: "Чем я занимаюсь в Битрикс24, о чём пишу и как со мной связаться."
    },
    description:
      "Сергей Нотевский — AI Platform Lead в Битрикс24: инженерная практика и публичные материалы."
  },
  contact: {
    path: "/contact",
    alternatePath: null,
    title: "Контакт — Сергей Нотевский",
    description:
      "Связаться с Сергеем Нотевским по вопросам архитектуры ИИ-платформ, выступлений и открытых проектов."
  }
};

export function createPageMetadata({
  locale,
  path,
  alternatePath,
  imageKey,
  title,
  description
}: {
  locale: Locale;
  path: string;
  imageKey?: string;
  alternatePath?: string | null;
  title: string;
  description: string;
}): Metadata {
  const cover = locale === "ru" ? coverForPath[path] ?? (path.startsWith("/ai-platform/") ? coverForPath["/ai-platform"] : undefined) : undefined;
  const imagePath = cover ? `/media/share/${cover}.jpg`
    : imageKey && availableImages.has(imageKey) ? `/og/${imageKey}.png` : null;
  const image = imagePath ? { ...OG_IMAGE, url: publicFileUrl(imagePath), alt: title } : OG_IMAGE;
  const canonical = absoluteUrl(locale, path);
  const alternateLocale = locale === "ru" ? "en" : "ru";
  let alternateUrl: string | null = null;

  if (alternatePath !== null && alternatePath !== undefined) {
    const currentPath = localizedPath(path, locale);
    const expectedAlternate = getActualAlternate(currentPath, locale);

    if (alternatePath !== expectedAlternate) {
      throw new Error(
        `alternatePath ${JSON.stringify(alternatePath)} does not match the locale route policy for ${currentPath}`
      );
    }

    alternateUrl = canonicalUrl(alternatePath);
  }

  return {
    title,
    description,
    alternates: {
      types: { "application/rss+xml": [{ url: "/rss.xml", title: "Материалы Сергея Нотевского (RSS)" }] },
      canonical,
      ...(alternateUrl
        ? {
            languages: {
              [locale]: canonical,
              [alternateLocale]: alternateUrl
            }
          }
        : {})
    },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
      locale: locale === "ru" ? "ru_RU" : "en_US",
      images: [image]
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image.url]
    }
  };
}

export function v3MarketingMetadata(key: V3MarketingPageKey): Metadata {
  const page = V3_RU_MARKETING_PAGES[key];
  if (page === undefined) {
    throw new Error(`Unknown v3 marketing page: ${String(key)}`);
  }

  // The cover already credits the author. Keep the personal title for the document.
  const { preview, ...details } = page;
  return {
    ...createPageMetadata({ locale: "ru", ...details, ...preview }),
    title: { absolute: page.title },
    description: page.description
  };
}

export function articleMetadata(article: V3Article): Metadata {
  if (
    article.kind !== "native" ||
    article.slug === null ||
    article.publicationStatus !== "published" ||
    article.publishedAt === null
  ) {
    throw new Error(`Article metadata requires a published native article: ${article.entityId}`);
  }

  const canonicalPath = getCanonicalUrl(article);
  const unprefixedPath =
    article.locale === "en" ? canonicalPath.replace(/^\/en(?=\/|$)/, "") || "/" : canonicalPath;
  const baseMetadata = createPageMetadata({
    imageKey: article.entityId,
    locale: article.locale,
    path: unprefixedPath,
    alternatePath: null,
    title: article.title,
    description: article.description
  });
  const authorUrl = AUTHOR_PROFILE.url;

  return {
    ...baseMetadata,
    authors: [{ name: AUTHOR_PROFILE.name, url: authorUrl }],
    keywords: article.topics,
    openGraph: {
      ...baseMetadata.openGraph,
      type: "article",
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt,
      authors: [authorUrl],
      tags: article.topics
    }
  };
}

function localEditorialMetadata(
  record: V3Talk | V3Project,
  expectedType: "talk" | "project"
): Metadata {
  if (
    record.type !== expectedType ||
    record.publicationStatus !== "published" ||
    record.publishedAt === null
  ) {
    throw new Error(
      `${expectedType} metadata requires a published local record: ${record.entityId}`
    );
  }

  const canonicalPath = getCanonicalUrl(record);
  const unprefixedPath =
    record.locale === "en"
      ? canonicalPath.replace(/^\/en(?=\/|$)/, "") || "/"
      : canonicalPath;
  const metadata = createPageMetadata({
    imageKey: record.entityId,
    locale: record.locale,
    path: unprefixedPath,
    alternatePath: null,
    title: record.title,
    description: record.description
  });

  return {
    ...metadata,
    authors: [
      {
        name: AUTHOR_PROFILE.name,
        url: AUTHOR_PROFILE.url
      }
    ],
    keywords: record.topics
  };
}

export function talkMetadata(talk: V3Talk): Metadata {
  return localEditorialMetadata(talk, "talk");
}

export function projectMetadata(project: V3Project): Metadata {
  return localEditorialMetadata(project, "project");
}

type V3Reference = V3PlatformArea | V3PlatformComponent | V3Case;

export function referenceMetadata(record: V3Reference): Metadata {
  if (
    record.publicationStatus !== "published" ||
    (record.reviewStatus !== "reviewed" && record.reviewStatus !== "stale") ||
    record.publishedAt === null ||
    record.reviewedAt === null
  ) {
    throw new Error(`Reference metadata requires a published reviewed record: ${record.entityId}`);
  }

  const canonicalPath = getCanonicalUrl(record);
  const unprefixedPath =
    record.locale === "en"
      ? canonicalPath.replace(/^\/en(?=\/|$)/, "") || "/"
      : canonicalPath;
  const synthetic = record.type === "case" && record.caseKind === "synthetic";
  const title = synthetic ? `${record.title} — синтетический кейс` : `${record.title} — AI Platform`;
  const metadata = createPageMetadata({
    imageKey: record.entityId,
    locale: record.locale,
    path: unprefixedPath,
    alternatePath: null,
    title,
    description: synthetic ? `Синтетический пример. ${record.description}` : record.description
  });

  return {
    ...metadata,
    title: { absolute: title },
    authors: [
      {
        name: AUTHOR_PROFILE.name,
        url: AUTHOR_PROFILE.url
      }
    ],
    keywords: record.topics
  };
}

export function homeMetadata(locale: Locale): Metadata {
  const dictionary = getDictionary(locale);
  const title = locale === "ru" ? "Сергей Нотевский - AI Platform Lead" : "Sergei Notevskii - AI Platform Lead";
  const path = "/";

  return createPageMetadata({
    locale,
    path,
    alternatePath: getActualAlternate(localizedPath(path, locale), locale),
    title,
    description: dictionary.home.hero.copy
  });
}

export function marketingMetadata(locale: Locale, key: PageKey): Metadata {
  const page = getDictionary(locale).pages[key];
  const path = `/${key}`;

  return createPageMetadata({
    locale,
    path,
    alternatePath: getActualAlternate(localizedPath(path, locale), locale),
    title: page.title,
    description: page.copy
  });
}

export function staticAliasMetadata(destination: string, locale: Locale): Metadata {
  const canonical = canonicalUrl(destination);
  const copy =
    locale === "ru"
      ? {
          title: "Страница переехала — Сергей Нотевский",
          description:
            "Этот адрес сохранён для старых ссылок. Актуальная версия материала доступна по канонической ссылке."
        }
      : {
          title: "This page has moved — Sergei Notevskii",
          description:
            "This address is kept for older links. The current version of the material is at the canonical URL."
        };

  return {
    title: { absolute: copy.title },
    description: copy.description,
    alternates: { canonical },
    robots: { index: false, follow: true }
  };
}

export function toolsIndexMetadata(locale: Locale): Metadata {
  const path = "/tools";

  return createPageMetadata({
    locale,
    path,
    alternatePath: getActualAlternate(localizedPath(path, locale), locale),
    title: locale === "ru" ? "Инструменты" : "Tools",
    description:
      locale === "ru"
        ? "Локальные инструменты для проверки кеша, стоимости и готовности ИИ-сценариев к выкатке."
        : "Client-side tools for cache, cost and rollout readiness in production AI platform work."
  });
}

export function toolMetadata(locale: Locale, key: ToolKey, path: string): Metadata {
  const page = getDictionary(locale).tools[key];

  return createPageMetadata({
    locale,
    path,
    alternatePath: getActualAlternate(localizedPath(path, locale), locale),
    title: page.title,
    description: page.copy
  });
}

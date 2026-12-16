# notevskii.tech

Личный сайт Сергея Нотевского и инженерный справочник AI Platform. В версии v2 можно проследить путь запроса к модели, сравнить причины задержек и проверить гипотезу в симуляторе drylay. Существующие адреса и схема контента `content/v3` сохранены.

## Стек

Next.js App Router, React, TypeScript, Fumadocs MDX и Tailwind CSS. Сайт экспортируется в статические файлы для GitHub Pages. Нужны Node.js 22 или новее и pnpm 10.19.0.

## Публичные маршруты

- `/` — главная с интерактивным рельефом и последними статьями
- `/blog` — авторские статьи, заметки и подборка для первого знакомства
- `/ai-platform` — справочник и подборки по инженерным вопросам
- `/ai-platform/map` — четыре сценария прохождения запроса и семь областей ответственности
- `/projects/drylay` — разбор симулятора и эксперимент с порядком частей промпта
- `/materials` — выступления, проекты и публикации на внешних площадках
- `/about` — биография, роль и контакты

Локальные страницы блога создаются для записей `kind: native`. Внешние публикации открываются на исходных площадках.

## Как устроены интерактивные примеры

На главной `components/terrain` накладывает текстуру на анимированную сетку WebGL 2. При уменьшении движения или отсутствии WebGL остаётся статичная обложка с тремя рабочими ссылками. Пауза, сворачивание вкладки и прокрутка за пределы сцены останавливают отрисовку.

У карты есть прямые ссылки на этапы, например `/ai-platform/map/?trace=miss&step=prefill`. Учебные значения и вычисление интервалов лежат в `lib/experiments/request-path.ts`.

- `/ai-platform/areas/inference-plane` — разбор времени запроса
- `/ai-platform/components/prefix-cache#experiment` — расчёт выбора между двумя репликами
- `/ai-platform/cases/agent-session-cache-reuse` — перестановка инструментов в двух синтетических запросах из `evidence/v3`
- `/projects/audit-prompt-caching` — воспроизведение проверки в терминале

В `/projects/drylay#first-dry-test` встроен интерактивный стенд `drylay.tech` (`?embed=1`) с кейсом `timestamp-in-prompt`. Выполнить исходный пример отдельно в Node.js можно командой

```bash
npx @ser_no/drylay --lang ru case run timestamp-in-prompt
```

## Контент

Типизированные записи находятся в `content/v3`, схема — в `lib/content-v3/schema.ts`.

1. Создайте MDX в подходящем каталоге `content/v3`.
2. Заполните frontmatter согласно типу записи.
3. Для внешней публикации оставьте `slug: null` и укажите подтверждённые источник, URL, тип участия и вклад автора.
4. Для reference-материала используйте только публичные, проверяемые источники и явно задайте применимость и ограничения.
5. При наличии обложки добавьте её в `public/media/atlas` и свяжите с материалом в `components/editorial/article-art.tsx`. Для превью ссылки сохраните JPEG 1200 × 630 в `public/media/share` и укажите путь страницы в `config/share-images.json`. По умолчанию используется `public/media/share/notevskii-v2.png`.
6. Запустите `corepack pnpm verify`.

Перевод не создаётся автоматически: русский материал не подразумевает английскую копию.

## Старые URL

`config/v3-route-manifest.json` задаёт решение для каждого прежнего маршрута:

- `keep` — каноническая страница;
- `static-alias` — совместимая страница с канонической ссылкой на новый адрес;
- `archive` — сохранённая страница с self-canonical и `noindex,follow`, исключённая из навигации, sitemap, RSS и связей.

Например, `/work` ведёт на `/materials`, `/writing` — на `/blog`, `/handbook` — на `/ai-platform`, а снятые с публикации разделы остаются доступными как архив.

Для архивов и перенаправлений сборка встраивает стили из `scripts/static-documents.css`. Эти страницы работают без JavaScript. Для неизвестного адреса GitHub Pages отдаёт `404.html`. Проект использует несколько корневых макетов, поэтому общая страница ошибки находится в `app/global-not-found.tsx`. При обновлении Next.js проверьте флаг `experimental.globalNotFound` и тест трёх служебных файлов 404 в `pnpm verify`.

## Локальная разработка

```bash
corepack pnpm install --frozen-lockfile
corepack pnpm dev
```

Полная проверка перед выпуском:

```bash
corepack pnpm verify
```

Она включает lint, typecheck, тесты, static build, проверку reference-путей и контракт экспортированных страниц. Результат сборки находится в `out/`.

## Ограничения

Сайт остаётся полностью статическим: без backend, auth, базы данных, аналитики, server actions и API routes. Не публикуйте внутреннюю архитектуру, закрытые числа, договоры или данные компании; используйте обезличенные production-like примеры.

## Документы проекта

- нормативная спецификация: `docs/superpowers/specs/2026-07-27-notevskii-tech-v3-1-correction-design.md`;
- решения по маршрутам: `docs/superpowers/specs/2026-07-27-notevskii-tech-v3-1-route-decisions.md`;
- план реализации: `docs/superpowers/plans/2026-08-02-notevskii-tech-v3-1-implementation.md`;
- текущий статус: `.agent/STATUS.md`.

Деплой выполняет `.github/workflows/pages.yml`; custom domain хранится в `public/CNAME`.

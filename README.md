# Plain Science

Портал научных статей **Plain Science**: научные исследования — понятным языком, от «Простыми словами» до метаданных, с графиками, тултипами терминов, словарём и поиском.

**Стек:** Astro 5 (content collections + MDX), свой лёгкий клиентский слой (без фреймворка), поиск по JSON-индексу, собираемому на билде. Хостинг — GitHub Pages.

## Команды

```bash
npm install
npm run dev            # http://localhost:4321
npm run check          # сборка + проверка ссылок/терминов/DOI (короткий вывод)
npm run build          # сборка в dist/
npm run preview        # посмотреть собранное
npm run new -- <slug>  # создать скелет статьи (см. ниже)
npm run source -- <slug> [query] [--top N] [--abstract]  # посмотреть источники
npm run meta -- <slug> # обновить подписи таблицы метаданных
```

Правила для агентов и карта документации — в `AGENTS.md`, детали по контенту/исследованиям/дизайну — в `docs/` (`content.md`, `research.md`, `design.md`), история — `docs/history.md`.

## Как добавить статью

Статья — это папка с `index.mdx`:

```
src/content/landings/
  trenirovki/index.mdx          → /l/trenirovki/          (родительская)
  trenirovki/sila/index.mdx     → /l/trenirovki/sila/     (дочерняя)
  trenirovki/sila/…/index.mdx   → третий уровень (максимум)
```

Иерархия выводится из пути и больше нигде не дублируется. Меню, хлебные крошки, главная и поиск подхватывают новую папку сами — роутинг править не нужно.

```bash
npm run new -- gipetrofiya --parent trenirovki --title "Нарастить мышцы" --subtitle "гипертрофия"
```

### Frontmatter статьи

| Поле | Что это |
| --- | --- |
| `title` | Заголовок (человеческое название) |
| `subtitle` | Научный термин подзаголовком (необязательно) |
| `hook` | Одна фраза для карточки и лида |
| `summary` | Описание для поиска и meta |
| `tags` | Массив тегов |
| `status` | `draft` / `review` / `published` |
| `unlisted` | `true` — страница доступна по адресу, но скрыта из меню и с главной (служебные страницы) |
| `order` | Порядок сортировки среди соседей |
| `readingTime` | Минут на чтение (если не задано — оценивается) |
| `theme` | Стиль статьи: `accent`, `accent2`, `bg`, `surface`, `text`, `fontDisplay`, `fontBody`, `radius` |

### Компоненты (доступны в MDX без импорта)

```mdx
<Depth n={1} title="Простыми словами">…</Depth>            <!-- слой 1–4, заголовок попадает в TOC -->
<Term id="gipetrofiya">гипертрофия</Term>             <!-- тултип + переход в словарь -->
<Chart title="…" unit="%" note="…" caption="…" data={[{ label, value, display? }]} />
<Source title="…" authors="…" year={2024} journal="…" doi="…" cites={123} badge="метаанализ" />
<Quote author="…" year={2024} source="…" href="…">дословная цитата (перевод — с пометкой)</Quote>
<Callout type="myth|fact|note|warn" title="…">…</Callout>
<GoalSwitcher />                                      <!-- свитчер целей: Сила / Мышцы / Выносливость / Мощность / Здоровье -->
```

Также в `src/pages/l/[...slug].astro` зарегистрированы `Scheme` (HTML/CSS-схемы из `src/data/schemes/`), `HowToTrain`, `TrainingCalculator`, `TableNote` (общий хвост «Как читать эту таблицу») и `MetaTable` (таблица метаданных из `research/<slug>/meta.json` + `sources.json`).

Слои `Depth`: 1 — «Простыми словами», 2 — «Что показали данные», 3 — «Как это изучали», 4 — «Метаданные». Заголовки слоёв складываются в оглавление автоматически.

Свой стиль сверх токенов можно добавить, импортировав CSS прямо в MDX: `import './theme.css'`.

## Иллюстрации

- **Схемы механизмов** — адаптивный HTML/CSS через `Scheme.astro` + `src/data/schemes/`, подписи в HTML; не SVG-картинки и без текста на изображениях.
- **Иллюстрации из открытых источников** — только CC0 / CC-BY / public domain, с подписью.

## Словарь

Термин — файл `src/content/glossary/<id>.md`, где `id` совпадает с `id` в `<Term id="…">`.

```md
---
term: Гипертрофия
short: "Краткое определение до 220 знаков — показывается в тултипе."
aka: ["мышечный рост"]
tags: ["мышцы"]
seeAlso: ["mps", "doza-otvet"]
---

Подробное объяснение (Markdown). Оно откроется по кнопке «Подробнее в словаре».
```

Страница термина сама показывает, в каких статьях он встречается.

## Поиск

Индекс собирается на билде: `src/pages/search-index.json.ts` (статьи + словарь). Клиент (`src/scripts/ui.ts`) нормализует запрос, грубо стеммит русские окончания и ищет по заголовку, тегам, описанию и тексту. Открывается из меню, из шапки или по `Ctrl+K`. Бэкенд не нужен.

## Исследование и провенанс

Материалы по теме складываются в `research/<slug>/`:
- `sources.json` — отобранные статьи с метаданными (OpenAlex: цитирования, авторы, h-index, журнал и квартиль, ретракции);
- `meta.json` — русские подписи строк для `<MetaTable slug="…" />` (`doi`, `author`, `work`);
- `dossier.md` — заметки, что показали статьи и какие мифы они опровергают.

Просмотр источников без чтения гигантского JSON: `npm run source -- <slug> [query] [--top N] [--abstract]`.

Харвест кандидатов: `node scripts/research-harvest.mjs` (пишет в `research/_candidates/`, кэш — `research/_cache/`, лог — `research/_harvest.log`). Если дневной бюджет OpenAlex на IP исчерпан, скрипт сразу останавливается с подсказкой: получить бесплатный ключ на `openalex.org/settings/api` и вписать `OPENALEX_API_KEY` в `.env`.

Обогащение отобранных статей: `node scripts/research-enrich.mjs <slug>` читает `research/<slug>/doi-list.txt` (DOI | заметка), берёт у OpenAlex работу, авторов (h-index), журнал, у Crossref — ретракции/исправления, подмешивает квартили SCImago из `research/<slug>/quartiles.json` и пишет `sources.json`. Ответы кэшируются в `research/_http_cache/`.

## Деплой на GitHub Pages

Workflow: `.github/workflows/deploy.yml`. В настройках репозитория: **Settings → Pages → Source: GitHub Actions**, ветка `main`.

- Для проектной страницы `user.github.io/repo` сборка должна идти с `BASE_PATH=/repo` — это уже прокинуто в workflow.
- Если репозиторий называется `user.github.io` (корневая страница), поставь `BASE_PATH: /`.
- Локально: `BASE_PATH=/repo SITE_URL=https://user.github.io npm run build`.

Все внутренние ссылки обязаны идти через `url()` из `src/lib/url.ts` — иначе на проектной странице они сломаются.

## Структура

```
src/
  content.config.ts        схемы коллекций (landings, glossary)
  content/landings/…       статьи
  content/glossary/…       словарь
  components/              Depth, Term, Chart, Source, Quote, Callout, Scheme, GoalSwitcher, HowToTrain, TrainingCalculator, TableNote, MetaTable, Menu, NavTree, SiteFooter, Search, LandingCard
  data/schemes/            схемы по темам (trenirovki, vynoslivost) + types/index
  layouts/Base.astro       шапка, меню, поиск, подвал
  pages/                   index, l/[...slug], glossary/…, about, *-index.json
  scripts/ui.ts            меню-ящик, поиск, тултипы, прогресс чтения, TOC
  scripts/calculator.ts    логика калькулятора тренировки
  styles/                  global.css + tokens/base/home/article/schemes/components/calculator.css
  lib/                     nav (дерево, крошки), url (base-путь), slug, plural
scripts/                   research-harvest.mjs, research-enrich.mjs, fetch-europepmc.mjs, new-landing.mjs, source.mjs, check.mjs, meta-from-sources.mjs, gen-image.mjs
design/                    референсы (references.html)
research/                  sources.json, meta.json, dossier.md, doi-list.txt, quartiles.json
docs/                      content.md, research.md, design.md, history.md
```

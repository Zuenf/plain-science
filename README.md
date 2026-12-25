# Plain Science

Портал научных лэндингов **Plain Science**: сложные статьи — понятным языком, от «Простыми словами» до метаданных, с графиками, тултипами терминов, словарём и поиском.

**Стек:** Astro 5 (content collections + MDX), свой лёгкий клиентский слой (без фреймворка), поиск по JSON-индексу, собираемому на билде. Хостинг — GitHub Pages.

## Команды

```bash
npm install
npm run dev            # http://localhost:4321
npm run build          # сборка в dist/
npm run preview        # посмотреть собранное
npm run new -- <slug>  # создать скелет лэндинга (см. ниже)
```

## Как добавить лэндинг

Лэндинг — это папка с `index.mdx`:

```
src/content/landings/
  trenirovki/index.mdx          → /l/trenirovki/          (родитель)
  trenirovki/sila/index.mdx     → /l/trenirovki/sila/     (ребёнок)
  trenirovki/sila/…/index.mdx   → третий уровень (максимум)
```

Иерархия выводится из пути и больше нигде не дублируется. Меню, хлебные крошки, главная и поиск подхватывают новую папку сами — роутинг править не нужно.

```bash
npm run new -- gipetrofiya --parent trenirovki --title "Нарастить мышцы" --subtitle "гипертрофия"
```

### Frontmatter лэндинга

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
| `theme` | Стиль лэндинга: `accent`, `accent2`, `bg`, `surface`, `text`, `fontDisplay`, `fontBody`, `radius` |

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

Иллюстрации-схемы кладутся в `src/assets/illustrations/<тема>/` и подключаются в MDX импортом:

```mdx
import mechanism from '../../../assets/illustrations/trenirovki/mechanism.svg';
<figure class="illustration">
  <img src={mechanism.src} alt="…" width="640" height="570" loading="lazy" />
  <figcaption>Подпись. Схема: Plain Science, SVG.</figcaption>
</figure>
```

Слои `Depth`: 1 — «Простыми словами», 2 — «Что показали данные», 3 — «Как это изучали», 4 — «Метаданные». Заголовки слоёв складываются в оглавление автоматически.

Свой стиль сверх токенов можно добавить, импортировав CSS прямо в MDX: `import './theme.css'`.

## Иллюстрации

- **Схемы и диаграммы** — SVG кодом (пример: `design/illustrations/sample-mechanism.svg`), точные подписи на русском, без лицензий. Основной инструмент для механизмов и анатомии.
- Картинки из открытых источников — только CC0 / CC-BY / public domain, с подписью и записью на странице «Источники изображений».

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

Страница термина сама показывает, в каких лэндингах он встречается.

## Поиск

Индекс собирается на билде: `src/pages/search-index.json.ts` (лэндинги + словарь). Клиент (`src/scripts/ui.ts`) нормализует запрос, грубо стеммит русские окончания и ищет по заголовку, тегам, описанию и тексту. Открывается из меню, из шапки или по `Ctrl+K`. Бэкенд не нужен.

## Исследование и провенанс

Материалы по теме складываются в `research/<slug>/`:
- `sources.json` — отобранные статьи с метаданными (OpenAlex: цитирования, авторы, h-index, журнал и квартиль, ретракции);
- `dossier.md` — заметки, что показали статьи и какие мифы они опровергают.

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
  content/landings/…       лэндинги
  content/glossary/…       словарь
  components/              Depth, Term, Chart, Source, Quote, Callout, Menu, NavTree, SiteFooter, Search, LandingCard
  layouts/Base.astro       шапка, меню, поиск, подвал
  pages/                   index, l/[...slug], glossary/…, about, *-index.json
  scripts/ui.ts            меню-ящик, поиск, тултипы, прогресс чтения, TOC
  styles/global.css        токены и компоненты
  lib/                     nav (дерево, крошки), url (base-путь), slug, plural
scripts/                   research-harvest.mjs, new-landing.mjs
design/                    референсы (references.html)
research/                  досье и кандидаты
```

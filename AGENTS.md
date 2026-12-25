# AGENTS.md — Plain Science

Портал научных статей: переводит исследования на понятный русский — от «Простыми словами» до метаанализа с цифрами, метаданными и провенансом. Astro (content collections + MDX), статика, GitHub Pages, без бэкенда.

## Команды

```bash
npm install
npm run dev            # http://localhost:4321
npm run check          # сборка + проверка ссылок/терминов/DOI; печатает только итог
npm run build          # полная сборка в dist/ (если нужен только статус — check)
npm run preview        # посмотреть собранное
npm run new -- <slug> [--parent <parentId>] [--title "..."] [--subtitle "..."] [--accent "#hex"]
npm run source -- <slug> [query] [--top N] [--abstract]   # просмотр research/<slug>/sources.json
npm run meta -- <slug> # обновить research/<slug>/meta.json для <MetaTable>
```

Тестов и линтера нет. Типы строгие (`astro/tsconfigs/strict`). После правок контента/кода — `npm run check`; браузер (headless Chrome, DOM-замеры вместо скриншотов) — только при изменениях вёрстки/интерактива.

## Главные правила

- **Экономия контекста:** файлы >10 КБ не читать целиком без нужды — сначала `grep`/поиск, затем нужный диапазон строк. `research/*/sources.json`, `quartiles.json`, `_candidates` — только через `npm run source`. Механические замены по многим файлам — скриптом.
- **Статьи:** `src/content/landings/<slug>/index.mdx`; дочерняя — `<parent>/<slug>/index.mdx`, максимум 3 уровня. **Иерархия выводится из пути** (поля `parent` нет): меню, крошки, главная и поиск подхватывают папку автоматически.
- **Frontmatter статьи:** обязательны `title`, `hook`, `summary`; остальное — по схеме в `src/content.config.ts` (дефолты: `status: draft`, `unlisted: false`). `sources` — путь к `sources.json`.
- **Заголовки `Depth`** попадают в TOC: 1 «Простыми словами», 2 «Что показали данные», 3 «Как это изучали», 4 «Метаданные».
- **MDX-компоненты** из `src/components/` зарегистрированы глобально в `src/pages/l/[...slug].astro` (без импорта): `Depth`, `Term`, `Chart`, `Source`, `Quote`, `Callout`, `Scheme`, `GoalSwitcher`, `HowToTrain`, `TrainingCalculator`, `TableNote`, `MetaTable`. Новый компонент — добавить в импорт и в `components` там же.
- **Словарь:** `src/content/glossary/<id>.md`, `id` = имя файла = `<Term id="…">`; `short` ≤220. Определение живёт только в словаре.
- **Таблицы метаданных** — только `<MetaTable slug="…" />` (данные в `research/<slug>/meta.json` + `sources.json`); общий хвост «Как читать эту таблицу» — `<TableNote slug="…" />`.
- **Провенанс:** каждая цифра и цитата в статье опирается на работы из `research/<slug>/sources.json`; ничего не выдумывать. Промежуточные `research/_*`, `_candidates`, `_cache` не коммитить.
- **Язык контента — только русский.** Внутренние ссылки — только через `url()` (`withBase` в MDX) из `src/lib/url.ts`: прямые `/path` ломаются на GitHub Pages с `BASE_PATH=/repo`.
- **Схемы** — адаптивный HTML/CSS через `Scheme` + `src/data/schemes/` (по темам), не SVG-картинки; подписи в HTML.
- **Родительская статья** читается самостоятельно, а не является оглавлением; каждый тезис — в одном месте (общие куски — фрагменты/компоненты).
- **Стили:** `src/styles/global.css` только импортирует файлы; правь нужный (`tokens/base/home/article/schemes/components/calculator`). Логика калькулятора — `src/scripts/calculator.ts`.
- **Поиск:** индекс на билде (`src/pages/search-index.json.ts`), нормализация/стемминг в `src/scripts/ui.ts`; бэкенд не добавлять.
- **localStorage:** новые ключи `plain-science:*`; старые `easy-since:*` читать как fallback. Упоминаний старого имени не добавлять.
- **Изображения** из открытых источников — только CC0 / CC-BY / public domain, с подписью.

## Детали — в `docs/` (открывай только нужный файл)

| Файл | О чём |
| --- | --- |
| `docs/content.md` | статьи, frontmatter, компоненты, словарь, проверка |
| `docs/research.md` | харвест, обогащение, провенанс, `meta.json`, `npm run source` |
| `docs/design.md` | стили, схемы, калькулятор, поиск, DOM-проверки |
| `docs/history.md` | хронология волн и решений |

## Новая статья

1. Исследование: `node scripts/research-harvest.mjs` → отбор в `doi-list.txt` → `node scripts/research-enrich.mjs <slug>` → `sources.json`; добор абстрактов — `fetch-europepmc.mjs`, квартили — `quartiles.json`, подписи таблицы — `npm run meta -- <slug>` (детали — `docs/research.md`).
2. Скелет: `npm run new -- <slug> --parent <parent> --title "…" --subtitle "…"`.
3. Текст по слоям `Depth` с `<Source>`/`<Chart>`; новые термины — в словарь; таблица метаданных — `<MetaTable>`.
4. Проверка: `npm run check`; вёрстка — headless Chrome/DOM-замеры на 320/390/768/1280 px.

## Коммит и деплой

- Перед коммитом проверить `git status`: только относящиеся к задаче файлы. Один коммит = одна логическая задача.
- Сообщение — по-английски, conventional commits: `<type>: <imperative summary>` (`feat`, `fix`, `docs`, `content`, `refactor`, `chore`); запрещены машинные/UUID-сообщения вроде «update files».
- После каждого коммита сразу пушить свою ветку (`git push -u origin <branch>`); в `main` напрямую не пушить — работать в своей ветке и предлагать PR/слияние. Push в `main` запускает GitHub Actions (`.github/workflows/deploy.yml`) → GitHub Pages (`BASE_PATH` из имени репо; локально `BASE_PATH=/repo SITE_URL=https://user.github.io npm run build`).
- Ключи API — только в `.env` (не коммитится).

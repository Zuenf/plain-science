# AGENTS.md — Plain Science

Портал научных лэндингов: переводит научные статьи на понятный русский язык. Каждый лэндинг ведёт читателя от «Простыми словами» до метаанализа с цифрами и метаданными. Статический сайт на Astro, хостинг — GitHub Pages, бэкенда нет.

## Команды

```bash
npm install
npm run dev            # http://localhost:4321 (dev-сервер Astro)
npm run build          # сборка в dist/ (прогонять после любых правок контента/кода)
npm run preview        # посмотреть собранное
npm run new -- <slug> [--parent <parentId>] [--title "..."] [--subtitle "..."] [--accent "#hex"]
                       # создать скелет лэндинга в src/content/landings/
node scripts/gen-image.mjs --check   # проверка ключей/достижимости провайдеров картинок
```

Тестового раннера и линтера в проекте нет. Типы строгие: `astro/tsconfigs/strict` (см. tsconfig.json), алиас `@/*` → `src/*`. Минимальная проверка правок — успешная сборка + просмотр в браузере/dev-сервере.

## Структура проекта

- `src/content/landings/<slug>/index.mdx` — лэндинги. Дочерний: `<parent>/<slug>/index.mdx`, максимум 3 уровня. **Иерархия выводится из пути** — поля `parent` нет, адрес и есть истина. Меню, крошки, главная и поиск подхватывают новую папку автоматически, роутинг (`src/pages/l/[...slug].astro`) править не нужно.
- `src/content/glossary/<id>.md` — термины словаря; `id` = имя файла = `<Term id="…">`. Определение живёт только здесь, в лэндингах — тултип.
- `src/components/` — лэндинговые: Depth, Term, Chart, Source, Quote, Callout, Scheme, GoalSwitcher, HowToTrain, TrainingCalculator (все они зарегистрированы как глобальные MDX-компоненты в `src/pages/l/[...slug].astro` — используются в MDX без импорта); портал: Menu, NavTree, Search, LandingCard. Новая схема механизма = запись в `src/data/schemes.ts` + `<Scheme name="…" />`.
- `src/layouts/Base.astro` — шапка, меню, подвал; `src/styles/global.css` — токены; `src/scripts/ui.ts` — клиентский слой (vanilla TS, без фреймворка): меню-ящик, поиск, тултипы, прогресс чтения, TOC, переключатель темы.
- `src/lib/` — nav (дерево/крошки), url, slug, plural; `src/data/schemes.ts` — данные HTML/CSS-схем.
- `research/<slug>/` — провенанс: `sources.json` (метаданные статей), `dossier.md` (заметки), `doi-list.txt`, `quartiles.json` (SCImago). Кэши (`_cache`, `_http_cache`, `_harvest.log`) в .gitignore.
- `scripts/` — research-harvest.mjs (кандидаты из OpenAlex → `research/_candidates/`), research-enrich.mjs (DOI-лист → sources.json через OpenAlex+Crossref), fetch-europepmc.mjs (добор абстрактов), meta-table.mjs / dump-sources.mjs / peek.mjs (помощники по sources.json), gen-image.mjs (генерация иллюстраций), new-landing.mjs (скелет лэндинга).
- `design/` — референсы стилей (`references.html`, `refs/`, `illustrations/`).

## Ключевые правила

### Ссылки и base-путь
Все внутренние ссылки — **только через `url()` из `src/lib/url.ts`**. Прямые `/path` сломаются на проектной странице GitHub Pages (`/repo/`). В workflow BASE_PATH задаётся из имени репозитория; локально: `BASE_PATH=/repo SITE_URL=https://user.github.io npm run build`.

### Контент
- Язык контента — **только русский**.
- Каждая цифра и цитата в лэндинге обязана иметь провенанс: `sourceId` из `research/<slug>/sources.json`. Ничего не выдумывать — брать из досье/источников.
- Слои сложности `Depth`: 1 «Простыми словами», 2 «Что показали данные», 3 «Как это изучали», 4 «Метаданные». Заголовки слоёв автоматически попадают в TOC.
- Frontmatter лэндинга: `title`, `subtitle` (научный термин), `hook`, `summary`, `tags`, `status` (draft/review/published — по умолчанию draft), `unlisted` (служебные страницы), `order`, `theme` (accent/accent2/bg/… — CSS-токены лэндинга). Схема — в `src/content.config.ts`.
- Родительский лэндинг обязан читаться самостоятельно, а не быть оглавлением; общий текст между лэндингами — переиспользуемые MDX-фрагменты (каждый тезис существует в одном месте).
- Текст на генерируемых картинках не размещать — подписи в HTML/SVG. Схемы механизмов — адаптивный HTML/CSS через `Scheme.astro` + `src/data/schemes.ts`, не SVG-картинки.
- Изображения из открытых источников — только CC0 / CC-BY / public domain, с подписью.

### Поиск
Индекс собирается на билде (`src/pages/search-index.json.ts`), работает и в dev, и на Pages. Правки поиска — там же + нормализация/стемминг в `src/scripts/ui.ts`. Бэкенд не добавлять.

### localStorage-ключи
Новые ключи — с префиксом `plain-science:` (например `plain-science:theme`). Старые `easy-since:*` читаются как legacy-fallback — не удалять эту логику без необходимости.

## Рабочий процесс для нового лэндинга

1. Исследование: `node scripts/research-harvest.mjs` → отбор кандидатов (`research/_candidates/`) → `doi-list.txt` → `node scripts/research-enrich.mjs <slug>` → `sources.json`; абстракты без OpenAlex — `fetch-europepmc.mjs`; квартили — SCImago в `quartiles.json`. OpenAlex отдаёт 429 — скрипты делают backoff и кэшируют; при исчерпании бюджета нужен `OPENALEX_API_KEY` в `.env`.
2. Скелет: `npm run new -- <slug> --parent <parent> --title "…" --subtitle "…"`.
3. Наполнение MDX по слоям Depth с ссылками на sourceId; словарь — новые термины в `src/content/glossary/`.
4. Проверка: `npm run build`; в браузере — отсутствие горизонтального переполнения на 320/390/768/1280 px, чистая консоль, живые ссылки, работающие тултипы/поиск/тема. Принято проверять headless Chrome DOM-замерами (scrollWidth == clientWidth), скриншоты не требуются.

## Финал задачи: commit

После выполненной задачи — закоммитить изменения. Правила:

- Перед коммитом проверить `git diff` и `git status`: в коммит должны попасть только файлы, относящиеся к задаче (не тащить мусорные/случайные правки).
- Один коммит = одна логическая задача; не смешивать, например, контент и инфраструктуру.
- **Сообщение коммита — человекопонятное, на английском языке**, в формате конвенциональных коммитов: `<type>: <imperative summary>` (например `docs: add AGENTS.md with project conventions`, `feat(glossary): add tooltips for lipid terms`, `fix(search): debounce input handler`). Типы: `feat`, `fix`, `docs`, `content`, `refactor`, `chore`. Запрещены машинные/UUID-подобные сообщения вида «task snapshot c911b457-…», «update files» и т.п. — по сообщению должно быть понятно, *что* и *зачем* изменено.
- Не делать `git push` без явной просьбы пользователя; не пушить в `main` напрямую (деплой триггерится push в main) — работать в своей ветке (для этой среды — `agent/qwen`) и предлагать PR/слияние.

## Деплой

GitHub Actions (`.github/workflows/deploy.yml`), push в `main` → GitHub Pages. В настройках репо: Settings → Pages → Source: GitHub Actions. Отдельного продакшен-билда вручную не делать.

## Прочее

- Ключи API — только в `.env` (не коммитится; шаблон `.env.example` с комментариями, где взять каждый ключ). Провайдеры картинок перечислены там же и в README.
- Документация состояния и зафиксированные решения — в `PROJECT.md` (читать перед крупными правками; туда же добавлять итоги работы).
- Проект переименован из Easy Since в Plain Science (24.12.2026) — новых упоминаний «Easy Since» не добавлять, кроме fallback-логики ключей.

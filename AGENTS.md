# AGENTS.md — Plain Science

Портал научных статей: переводит исследования на понятный русский — от «Простыми словами» до метаанализа с цифрами, метаданными и провенансом. Astro (content collections + MDX), статика, GitHub Pages, без бэкенда.

## Команды

```bash
npm install
npm run dev            # http://localhost:4321
npm run build          # сборка в dist/ — обязательна после любых правок контента/кода
npm run preview        # посмотреть собранное
npm run new -- <slug> [--parent <parentId>] [--title "..."] [--subtitle "..."] [--accent "#hex"]
```

Тестов и линтера нет. Типы строгие (`astro/tsconfigs/strict`). Проверка правок — успешный `npm run build` + браузер/dev-сервер.

## Структура и правила

- `src/content/landings/<slug>/index.mdx` — статьи; дочерняя: `<parent>/<slug>/index.mdx`, максимум 3 уровня. **Иерархия выводится из пути** (поля `parent` нет): меню, крошки, главная и поиск подхватывают новую папку автоматически, роутинг править не нужно.
- Словарь: `src/content/glossary/<id>.md`, `id` = имя файла = `<Term id="…">`. Frontmatter: `term`, `short` (≤220), `aka`, `tags`, `seeAlso`. Определение живёт только в словаре, в статьях — тултип `<Term>`.
- MDX-компоненты из `src/components/` зарегистрированы глобально в `src/pages/l/[...slug].astro` (без импорта): `Depth`, `Term`, `Chart`, `Source`, `Quote`, `Callout`, `Scheme`, `GoalSwitcher`, `HowToTrain`, `TrainingCalculator`. Новый компонент — добавить в импорт и в `components` там же.
- Схемы механизмов — адаптивный HTML/CSS через `Scheme` + `src/data/schemes.ts` (`<Scheme name="…" />`), не SVG-картинки. Подписи — в HTML, не на самой картинке.
- Провенанс: `research/<slug>/` (`sources.json`, `dossier.md`, `doi-list.txt`, `quartiles.json`; кэши в `.gitignore`). Каждая цифра и цитата в статье имеет `sourceId` из `sources.json`; ничего не выдумывать.
- Frontmatter статьи: обязательны `title`, `hook`, `summary`; остальное — по схеме в `src/content.config.ts` (дефолты: `status: draft`, `unlisted: false`). Заголовки `Depth` попадают в TOC: 1 «Простыми словами», 2 «Что показали данные», 3 «Как это изучали», 4 «Метаданные».
- Язык контента — только русский. Внутренние ссылки — только через `url()` из `src/lib/url.ts`: прямые `/path` ломаются на GitHub Pages с `BASE_PATH=/repo`.
- Родительская статья обязана читаться самостоятельно, а не быть оглавлением; общий текст — переиспользуемые MDX-фрагменты (каждый тезис в одном месте).
- Изображения из открытых источников — только CC0 / CC-BY / public domain, с подписью.
- Поиск: индекс на билде (`src/pages/search-index.json.ts`), нормализация/стемминг в `src/scripts/ui.ts`; бэкенд не добавлять.
- localStorage: новые ключи `plain-science:*`; старые `easy-since:*` читать как fallback. Проект переименован из Easy Since в Plain Science — новых упоминаний старого имени не добавлять.

## Новая статья

1. Исследование: `node scripts/research-harvest.mjs` → отбор в `research/_candidates/` → `doi-list.txt` → `node scripts/research-enrich.mjs <slug>` → `sources.json`; добор абстрактов — `fetch-europepmc.mjs`, квартили — `quartiles.json`. Подробности — в `README.md`/`PROJECT.md`, ключи — в `.env` (шаблон `.env.example`).
2. Скелет: `npm run new -- <slug> --parent <parent> --title "…" --subtitle "…"`.
3. Текст по слоям `Depth` с `sourceId`; новые термины — в словарь.
4. Проверка: `npm run build`; в браузере (headless Chrome, DOM-замеры вместо скриншотов) — нет горизонтального переполнения на 320/390/768/1280 px, чистая консоль, живые ссылки, тултипы/поиск/тема.

## Коммит и деплой

- Перед коммитом проверить `git diff`/`git status`: только относящиеся к задаче файлы. Один коммит = одна логическая задача.
- Сообщение — по-английски, conventional commits: `<type>: <imperative summary>` (`feat`, `fix`, `docs`, `content`, `refactor`, `chore`); например `feat(search): debounce input handler`. Запрещены машинные/UUID-сообщения вроде «update files» — должно быть понятно, что и зачем изменено.
- После каждого коммита сразу пушить свою ветку (`git push -u origin <branch>`); в `main` напрямую не пушить — работать в своей ветке и предлагать PR/слияние. Push в `main` запускает GitHub Actions (`.github/workflows/deploy.yml`) → GitHub Pages (`BASE_PATH` из имени репо; локально `BASE_PATH=/repo SITE_URL=https://user.github.io npm run build`).
- Документация состояния и решений — `PROJECT.md`; ключи API — только в `.env` (не коммитится).

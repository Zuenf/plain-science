# Plain Science — портал научных статей

## Идея

Портал переводит научные исследования на понятный русский: каждая статья ведёт читателя от «Простыми словами» до метаанализа с цифрами, ссылками и метаданными. Статьи имеют собственные темы оформления, но общую библиотеку компонентов.

## Актуальная архитектура

- **Стек:** Astro 5 (content collections + MDX), статика, GitHub Pages, без бэкенда.
- **Контент:** `src/content/landings/<slug>/index.mdx` (статьи, иерархия из пути, максимум 3 уровня) и `src/content/glossary/<id>.md` (словарь).
- **Routing:** `/l/<slug>/`; меню, крошки, главная и поиск строятся из пути автоматически (`src/lib/nav.ts`).
- **Поиск:** свой JSON-индекс на билде (`src/pages/search-index.json.ts`), клиентская нормализация/стемминг в `src/scripts/ui.ts`, `Ctrl+K`.
- **Темы:** светлая/тёмная (`:root[data-theme='dark']` + системная), токены статьи `--landing-*` из frontmatter `theme`; выбор в `localStorage` (`plain-science:theme`, legacy `easy-since:theme`).
- **Слои статьи:** `Depth` 1 «Простыми словами», 2 «Что показали данные», 3 «Как это изучали», 4 «Метаданные»; заголовки попадают в TOC.
- **Иллюстрации:** схемы механизмов — адаптивный HTML/CSS (`Scheme` + `src/data/schemes/`), подписи в HTML; внешние иллюстрации — только CC0 / CC-BY / public domain с подписью.
- **Словарь:** определения только в `src/content/glossary/`, в статьях — тултип `<Term id="…">`.
- **Провенанс:** `research/<slug>/` (`sources.json`, `meta.json`, `dossier.md`, `doi-list.txt`, `quartiles.json`); каждая цифра/цитата опирается на `sources.json`; промежуточные файлы (`_candidates`, `_cache`, `_http_cache`, `_*`) в git не входят.

## Карта темы «Эффективные тренировки»

```
Эффективные тренировки              /l/trenirovki/
├── Стать сильнее (сила)            /l/trenirovki/sila/
├── Нарастить мышцы (гипертрофия)   /l/trenirovki/gipetrofiya/
├── Дольше не уставать              /l/trenirovki/vynoslivost/
│   ├── Не задыхаться (аэробная)    /l/trenirovki/vynoslivost/aerobnaya/
│   └── Не закисляться (силовая)    /l/trenirovki/vynoslivost/silovaya/
├── Двигаться мощнее (мощность)     /l/trenirovki/moshchnost/
└── Жить дольше и лучше (здоровье)  /l/trenirovki/zdorove/
```

Родитель читается самостоятельно; свитчер целей (`GoalSwitcher`), калькулятор (`TrainingCalculator`) и практический блок (`HowToTrain`) — на родителе/в статьях.

## Оптимизация структуры под экономию токенов

- Документация разделена: `AGENTS.md` — короткая карта и правила; детали — `docs/content.md`, `docs/research.md`, `docs/design.md`, история — `docs/history.md`.
- `global.css` разбит по смыслу (токены, база, главная, статья, схемы, компоненты, калькулятор).
- Логика калькулятора вынесена в `src/scripts/calculator.ts`; схемы — в `src/data/schemes/` по темам.
- Общий хвост «Как читать эту таблицу» — компонент `<TableNote>`; таблицы метаданных — `<MetaTable slug="…">` из `research/<slug>/meta.json` + `sources.json`.
- `npm run check` — тихая проверка (сборка + ссылки/термины/DOI); `npm run source -- <slug>` — компактный просмотр источников без чтения `sources.json` целиком.
- Большие файлы (`sources.json`, `global.css`, статьи) читаются точечно (grep + диапазон строк), а не целиком.

## Проверка и деплой

- Перед коммитом: `npm run check`; для вёрстки — headless Chrome/DOM-замеры на 320/390/768/1280 px без скриншотов.
- Коммит в свою ветку и сразу `git push -u origin <branch>`; в `main` напрямую не пушить. Push в `main` запускает `.github/workflows/deploy.yml` → GitHub Pages (`BASE_PATH` из имени репо).
- Ключи API — только в `.env` (не коммитится); шаблон `.env.example` — `OPENALEX_API_KEY`.

## Документация

- `README.md` — обзор для людей, команды, деплой.
- `AGENTS.md` — краткие правила для агента и указатели на `docs/`.
- `docs/content.md` — статьи, frontmatter, компоненты, словарь.
- `docs/research.md` — харвест, обогащение, провенанс, `npm run source`.
- `docs/design.md` — стили, схемы, калькулятор, поиск, проверка вёрстки.
- `docs/history.md` — хронология волн и принятых решений.

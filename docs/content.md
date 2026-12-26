# Контент: статьи и словарь

## Где лежит статья

`src/content/landings/<slug>/index.mdx` — корневая статья; дочерняя — `<parent>/<slug>/index.mdx`; максимум 3 уровня. Иерархия выводится из пути (поля `parent` нет): меню, крошки, главная и поиск сами подхватывают новую папку, роутинг править не нужно.

Скелет: `npm run new -- <slug> [--parent <parentId>] [--title "..."] [--subtitle "..."] [--accent "#hex"]`.

Правила:
- родительская статья читается самостоятельно, а не служит оглавлением;
- каждый тезис — в одном месте, дубли выносятся в переиспользуемые MDX-фрагменты или компоненты (`TableNote`, `MetaTable`);
- язык контента — только русский;
- внутренние ссылки — только через `url()` (`withBase` в MDX) из `src/lib/url.ts`: прямые `/path` ломаются на GitHub Pages с `BASE_PATH=/repo`.

Автономный лендинг «Гороскопы под микроскопом» (`/l/goroskopy/`) — исключение: он не в коллекции `landings`, а отдельной страницей `src/pages/l/goroskopy/index.astro`; стили — `src/styles/astrology-landing.css` (`.astro-landing`, палитра лендинга) и `src/styles/astrology.css` (оболочка портала в той же палитре + якорная навигация `.horoscope-nav`), данные и скрипты — `public/horoscope/`. Шапка, подвал, поиск, меню и тема — общие портальные (`Base.astro`, `body.page-horoscope`); ссылка на обзор — в меню-ящике (группа «Статьи») и в поиске.

## Frontmatter

Обязательны `title`, `hook`, `summary`. Остальное — по схеме в `src/content.config.ts`:

| Поле | Назначение |
| --- | --- |
| `subtitle` | научный термин подзаголовком |
| `tags` | массив тегов |
| `status` | `draft` / `review` / `published` (дефолт `draft`) |
| `unlisted` | скрыть из меню и с главной, но оставить страницу (дефолт `false`) |
| `order` | порядок среди соседей (дефолт `100`) |
| `updated` | дата обновления |
| `readingTime` | минуты чтения (иначе оценка по тексту) |
| `sources` | путь к `research/<slug>/sources.json` — нужен для проверки DOI |
| `theme` | `accent`, `accent2`, `bg`, `surface`, `text`, `fontDisplay`, `fontBody`, `radius` |

## Слои `Depth`

Заголовки `Depth` попадают в TOC (id `d<номер>-<slug заголовка>`). Стандартные названия:
1. «Простыми словами»
2. «Что показали данные»
3. «Как это изучали»
4. «Метаданные»

## Глобальные MDX-компоненты

Зарегистрированы в `src/pages/l/[...slug].astro`, импортировать в MDX не нужно: `Depth`, `Term`, `Chart`, `Source`, `Quote`, `Callout`, `Scheme`, `GoalSwitcher`, `HowToTrain`, `TrainingCalculator`, `TableNote`, `MetaTable`. Новый компонент — добавить в импорт и в объект `components` там же.

- `<Source title authors year journal doi cites badge note />` — карточка работы; DOI обязан быть в `sources.json` из frontmatter `sources`.
- `<Term id="…">слово</Term>` — тултип + переход в словарь; `id` = имя файла в `src/content/glossary/`. Определения живут только в словаре.
- `<MetaTable slug="…" />` — таблица метаданных из `research/<slug>/meta.json` (автор/подпись работы) + `sources.json` (журнал, квартиль, цитирования). Руками такие таблицы не пишем.
- `<TableNote slug="…" related={…} labels="…" />` — общий хвост «Как читать эту таблицу»; по умолчанию ведёт к родителю `trenirovki`. Для вложенных статей список соседей передаётся через `related`.
- `<Scheme name="…" />` — схема из `src/data/schemes/`; `<TrainingCalculator />`, `<HowToTrain />`, `<GoalSwitcher />` — интерактив и практические блоки.

## Словарь

`src/content/glossary/<id>.md`: frontmatter `term`, `short` (≤220 знаков), `aka`, `tags`, `seeAlso`; тело — подробное объяснение. `id` совпадает с именем файла и с `<Term id="…">`.

## Проверка

`npm run check` — сборка + проверка внутренних ссылок в `dist/`, существования терминов, DOI карточек `<Source>` и `<MetaTable>` в соответствующих `sources.json`. В браузере (headless Chrome, DOM-замеры вместо скриншотов) проверяются только вёрсточные правки: нет горизонтального переполнения на 320/390/768/1280 px, чистая консоль, живые ссылки, тултипы/поиск/тема.

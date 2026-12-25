# Устройство кода и дизайн

## Стили

`src/styles/global.css` разделён на небольшие файлы, подключаемые из него через `@import`:
- `tokens.css` — CSS-переменные, светлая/тёмная тема, сброс, базовая типографика;
- `base.css` — `.themed`, skip-link, оболочка, шапка, меню-ящик, поиск;
- `home.css` — главная и карточки статей;
- `article.css` — статья, `.prose`, `Depth`, `Term`, источники/цитаты/графики;
- `schemes.css` — HTML/CSS-схемы (`Scheme`), факты, сноски;
- `components.css` — свитчер целей, словарь, подвал, `HowToTrain`;
- `calculator.css` — калькулятор тренировки и адаптивные правила.

Правь нужный файл, а не общий `global.css`. Токены темы статьи — `--landing-*` (задаются в `src/layouts/Base.astro` из `theme`), тёмная тема — `:root[data-theme='dark']` и системная при отсутствии выбора.

## Схемы

`src/data/schemes/` — данные схем (`SchemeData`), общий тип в `types.ts`, индекс с реестром `schemes` и типом `SchemeName` — в `index.ts`. Тематические файлы: `trenirovki.ts` (родитель и корневые разборы), `vynoslivost.ts` (аэробная и силовая выносливость). В статьях — `<Scheme name="…" />`; это адаптивный HTML/CSS (`src/components/Scheme.astro`), а не SVG-картинка; подписи — в HTML.

## Калькулятор

`src/components/TrainingCalculator.astro` — разметка и стили-хуки; вся логика (модель, состояния, 1ПМ по Эпли, URL/`localStorage`, шеринг/сброс) — в `src/scripts/calculator.ts`. Ключи хранилища `plain-science:*`, читаются legacy-ключи `easy-since:*`; актуальный ключ калькулятора — `plain-science:calc:trenirovki:v3`.

## Поиск, меню, тема

`src/pages/search-index.json.ts` собирает индекс на билде (статьи + словарь), клиент `src/scripts/ui.ts` нормализует/стеммит запрос и ищет по заголовку, тегам, описанию и тексту. Бэкенда нет. Ключи localStorage — `plain-science:*` (старые `easy-since:*` читаются как fallback).

## Проверка вёрстки

После правок вёрстки: `npm run check` (сборка + ссылки/термины/DOI). В браузере — headless Chrome, DOM-замеры вместо скриншотов: на 320/390/768/1280 px `scrollWidth == clientWidth` (у мета-таблиц допустим собственный горизонтальный скролл-контейнер), консоль без ошибок, тултипы/поиск/переключатель темы работают.

## Изображения

Иллюстрации из открытых источников — только CC0 / CC-BY / public domain, с подписью. Генератор `scripts/gen-image.mjs` в проекте оставлен, но статьи его не требуют.

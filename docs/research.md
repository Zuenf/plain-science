# Исследование и провенанс

## Где что лежит

`research/<slug>/` (slug совпадает с папкой статьи, для дочерних — свой slug, например `research/sila/`):
- `sources.json` — отобранные работы: OpenAlex + Crossref-метаданные, авторы с h-index, журнал и квартиль, абстракт, цитирования, ретракции;
- `meta.json` — русские подписи строк таблицы метаданных: `[{ doi, author, work }]`; остальные колонки компонент `<MetaTable>` берёт из `sources.json`;
- `dossier.md` — конспект выводов и разбор мифов;
- `doi-list.txt` — исходный отбор `DOI | заметка`;
- `quartiles.json` — квартили SCImago по ISSN.

`research/_candidates/`, `research/_cache/`, `research/_http_cache/`, `research/*/_*` — промежуточные файлы, в git не входят (`.gitignore`).

## Пайплайн

1. Харвест кандидатов: `node scripts/research-harvest.mjs` (OpenAlex, пишет в `research/_candidates/`, кэш — `research/_cache/`, лог — `research/_harvest.log`). При 429 с паузами; если дневной бюджет IP исчерпан — скрипт подскажет про `OPENALEX_API_KEY` в `.env`.
2. Отбор: свежесть, цитирования в год, качество журнала, размер выборки, дизайн, репликации; отобранное — в `research/<slug>/doi-list.txt`.
3. Обогащение: `node scripts/research-enrich.mjs <slug>` → `sources.json` (кэш — `research/_http_cache/`).
4. Добор абстрактов: `node scripts/fetch-europepmc.mjs <slug>` (если OpenAlex не отдал абстракт).
5. Квартили: `quartiles.json` по SCImago (SJR, 2025).
6. Подписи таблицы: `npm run meta -- <slug>` — собрать/обновить `research/<slug>/meta.json` из `sources.json` (существующие подписи сохраняются, новые работы добавляются с англ. названием для ручного перевода), затем статья использует `<MetaTable slug="<slug>" />`.

Ключи API — только в `.env` (шаблон `.env.example`: `OPENALEX_API_KEY`).

## Просмотр источников

`research/*/sources.json` целиком не читать. Используй:
```bash
npm run source -- <slug> [query] [--top N] [--abstract]
```
Скрипт печатает компактные строки (год, цитирования, квартиль, автор, журнал, DOI, название), ищет по названию/авторам/журналу/DOI/абстракту. `--abstract` добавляет абстракт.

## Провенанс

Каждая цифра и цитата в статье опирается на работы из `research/<slug>/sources.json` (DOI в `<Source>` и `meta.json`); ничего не выдумывать. Для статей с `unlisted`/шаблонов (`demo-shablon`) заглушечные DOI не проверяются.

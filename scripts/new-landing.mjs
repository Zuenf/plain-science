// Генератор скелета нового лэндинга.
//   npm run new -- <slug> [--parent <parentId>] [--title "Заголовок"] [--subtitle "термин"] [--accent "#c2410c"]
// Примеры:
//   npm run new -- gipetrofiya --parent trenirovki --title "Нарастить мышцы" --subtitle "гипертрофия"
//   npm run new -- son --title "Сон" --accent "#2563eb"
import fs from 'node:fs/promises';
import path from 'node:path';

const args = process.argv.slice(2);
const flag = (name, fallback = undefined) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const slug = args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1]?.startsWith('--') !== true);
if (!slug) {
  console.error('Укажи slug: npm run new -- <slug> [--parent <parentId>] [--title "..."] [--subtitle "..."] [--accent "#xxxxxx"]');
  process.exit(1);
}

const parent = flag('parent');
const title = flag('title', slug);
const subtitle = flag('subtitle', '');
const accent = flag('accent', '#c2410c');
const accent2 = flag('accent2', '#7c5cc4');

const id = parent ? `${parent}/${slug}` : slug;
const dir = path.join('src', 'content', 'landings', ...id.split('/'));
const file = path.join(dir, 'index.mdx');

try {
  await fs.access(file);
  console.error(`Уже существует: ${file}`);
  process.exit(1);
} catch {
  // ok
}

const body = `---
title: "${title}"
${subtitle ? `subtitle: "${subtitle}"\n` : ''}hook: "Одна фраза, зачем читать этот разбор."
summary: "О чём лэндинг — для карточки, поиска и мета-описания."
tags: ["черновик"]
status: draft
order: 100
theme:
  accent: "${accent}"
  accent2: "${accent2}"
---

<Depth n={1} title="Простыми словами">
Одна мысль простыми словами. Сложные термины оформляй так: <Term id="metaanaliz">метаанализ</Term>.
</Depth>

<Depth n={2} title="Что показали данные">
Ключевые числа и первые графики.

<Chart
  title="Заголовок графика"
  note="Что на графике и в каких единицах"
  unit="%"
  data={[
    { label: "Вариант А", value: 10, display: "10%" },
    { label: "Вариант Б", value: 20, display: "20%" },
  ]}
  caption="Подпись: откуда данные."
/>
</Depth>

<Depth n={3} title="Как это изучали">
Дизайн исследований, размер эффекта, ограничения.

<Source title="Название статьи" authors="Авторы" year={2024} journal="Журнал" doi="10.xxxx/xxxxx" cites={10} badge="метаанализ" />
</Depth>

<Depth n={4} title="Метаданные">
Журналы, авторы, цитирования, ретракции и разбор мифов.

<Callout type="myth" title="Миф">
Формулировка мифа и что говорят данные.
</Callout>
</Depth>
`;

await fs.mkdir(dir, { recursive: true });
await fs.writeFile(file, body, 'utf8');
console.log(`Создан ${file}`);
console.log('Дальше: заполни контент, поставь status: published (или оставь draft) и проверь http://localhost:4321/l/' + id + '/');

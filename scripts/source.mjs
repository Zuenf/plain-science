// Компактный просмотр источников статьи без чтения research/<slug>/sources.json целиком.
//   npm run source -- <slug> [query] [--top N] [--abstract]
// query ищет по названию, авторам, журналу, DOI, году и абстракту.
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
if (!args.length || args.includes('--help') || args.includes('-h')) {
  console.log('Использование: npm run source -- <slug> [query] [--top N] [--abstract]');
  process.exit(args.length ? 0 : 1);
}

let top = 50;
let withAbstract = false;
const positional = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--abstract') {
    withAbstract = true;
  } else if (a === '--top') {
    top = Number(args[++i]);
  } else if (a.startsWith('--top=')) {
    top = Number(a.slice(6));
  } else if (a.startsWith('--')) {
    console.error(`Неизвестный флаг: ${a}`);
    process.exit(1);
  } else {
    positional.push(a);
  }
}

const slug = positional[0];
const query = positional.slice(1).join(' ').trim().toLowerCase();
if (!Number.isFinite(top) || top < 1) top = 50;

const file = path.join('research', slug, 'sources.json');
if (!fs.existsSync(file)) {
  console.error(`Нет файла ${file}. Укажи slug из research/<slug>/.`);
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(file, 'utf8'));
const all = data.sources ?? [];
const norm = (s) => String(s ?? '').toLowerCase();

const rows = all
  .map((s) => {
    const authors = (s.authors ?? []).map((a) => a.name).filter(Boolean);
    const first = authors[0] ?? '';
    const authorLabel = authors.length > 1 ? `${first} и др.` : first;
    const hay = [
      s.title,
      s.doi,
      s.year,
      s.venue?.name,
      s.abstract,
      ...authors,
    ].map(norm).join(' ');
    return { s, authors, authorLabel, hay };
  })
  .filter((x) => !query || x.hay.includes(query))
  .sort((a, b) => (b.s.year ?? 0) - (a.s.year ?? 0) || (b.s.cites ?? 0) - (a.s.cites ?? 0));

const shown = rows.slice(0, top);
console.log(`${slug}: ${all.length} источников, найдено ${rows.length}, показано ${shown.length}`);
for (const { s, authorLabel } of shown) {
  const flags = [s.isRetracted ? 'ОТОЗВАН' : '', s.openAccess?.isOa ? 'OA' : ''].filter(Boolean).join(' ');
  console.log(
    `${s.year ?? '—'} | ${s.cites ?? 0} цит. | ${s.venue?.quartile ?? '—'} | ${authorLabel || '—'} | ${s.venue?.name ?? '—'} | ${s.doi ?? 'no-doi'}${flags ? ` | ${flags}` : ''}`,
  );
  console.log(`   ${s.title ?? ''}`);
  if (withAbstract) console.log(`   ${(s.abstract ?? '(нет абстракта)').replace(/\s+/g, ' ')}`);
}
if (rows.length > shown.length) console.log(`… ещё ${rows.length - shown.length} (увеличь --top)`);

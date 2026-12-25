// Синхронизирует research/<slug>/meta.json (подписи строк таблицы метаданных) с sources.json.
//   npm run meta -- <slug>
// Если meta.json ещё нет, подписи (author, work) берутся из рукописной markdown-таблицы статьи;
// новые источники добавляются автосгенерированной подписью (англ. название — перевести вручную).
import fs from 'node:fs';
import path from 'node:path';

const slug = process.argv[2];
if (!slug) {
  console.error('Укажи slug: npm run meta -- <slug>');
  process.exit(1);
}

const root = process.cwd();
const sourcesFile = path.join(root, 'research', slug, 'sources.json');
const metaFile = path.join(root, 'research', slug, 'meta.json');
if (!fs.existsSync(sourcesFile)) {
  console.error(`Нет файла research/${slug}/sources.json`);
  process.exit(1);
}

const normDoi = (d) => String(d ?? '').trim().toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, '');
const sources = JSON.parse(fs.readFileSync(sourcesFile, 'utf8')).sources ?? [];
const byDoi = new Map(sources.map((s) => [normDoi(s.doi), s]));

function findArticle(dir) {
  if (!fs.existsSync(dir)) return null;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === slug) {
        const f = path.join(p, 'index.mdx');
        if (fs.existsSync(f)) return f;
      }
      const hit = findArticle(p);
      if (hit) return hit;
    }
  }
  return null;
}

function parseMdxTable(file) {
  if (!file) return [];
  const lines = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').split('\n');
  const start = lines.findIndex((l) => l.startsWith('|') && l.includes('Автор, год') && l.includes('DOI'));
  if (start < 0) return [];
  const rows = [];
  for (let i = start + 2; i < lines.length && lines[i].startsWith('|'); i++) {
    const cells = lines[i].split('|').slice(1, -1).map((c) => c.trim());
    if (cells.length < 5) continue;
    const doi = (cells[4].match(/doi\.org\/(.+)\)\s*$/) ?? [])[1] ?? cells[4];
    rows.push({ doi: normDoi(doi), author: cells[0], work: cells[1] });
  }
  return rows;
}

function autoAuthor(s) {
  const names = (s.authors ?? []).map((a) => a.name).filter(Boolean);
  const surname = (n) => n.trim().split(/\s+/).pop();
  const year = s.year ?? '—';
  if (!names.length) return `—, ${year}`;
  if (names.length === 1) return `${surname(names[0])}, ${year}`;
  if (names.length === 2) return `${surname(names[0])} и ${surname(names[1])}, ${year}`;
  return `${surname(names[0])} et al., ${year}`;
}

const prev = fs.existsSync(metaFile) ? JSON.parse(fs.readFileSync(metaFile, 'utf8')) : null;
const rows = prev ?? parseMdxTable(findArticle(path.join(root, 'src', 'content', 'landings')));

const seen = new Set();
const out = [];
for (const r of rows) {
  const doi = normDoi(r.doi);
  if (!doi || seen.has(doi) || !byDoi.has(doi)) continue;
  seen.add(doi);
  out.push({ doi, author: r.author, work: r.work });
}
let added = 0;
for (const s of [...sources].sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || (b.cites ?? 0) - (a.cites ?? 0))) {
  const doi = normDoi(s.doi);
  if (!doi || seen.has(doi)) continue;
  seen.add(doi);
  out.push({ doi, author: autoAuthor(s), work: s.title ?? '(без названия)' });
  added++;
}

fs.writeFileSync(metaFile, JSON.stringify(out, null, 2) + '\n', 'utf8');
console.log(
  `research/${slug}/meta.json: ${out.length} строк (источников ${sources.length}, из них без meta.json ранее: ${added})`,
);
if (added) console.log('Новые строки получили английские названия — переведи work вручную.');

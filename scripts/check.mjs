// Тихая проверка проекта: сборка + ссылки в dist + термины +DOIs/источники + таблицы метаданных.
//   npm run check            — собрать и проверить, печатается только итог
//   npm run check -- --verbose
//   npm run check -- --no-build
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const verbose = args.includes('--verbose');
const noBuild = args.includes('--no-build');

const errors = [];
const fail = (msg) => errors.push(msg);
const read = (p) => fs.readFileSync(p, 'utf8');
const normDoi = (d) => String(d ?? '').trim().toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, '');

function walkFiles(dir, filter = () => true) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walkFiles(p, filter));
    else if (filter(p)) out.push(p);
  }
  return out;
}

// 1. Сборка
const dist = path.join(root, 'dist');
if (!noBuild) {
  const astro = path.join(root, 'node_modules', 'astro', 'astro.js');
  const res = spawnSync(process.execPath, [astro, 'build'], { cwd: root, encoding: 'utf8' });
  const out = `${res.stdout ?? ''}${res.stderr ?? ''}`;
  if (verbose) console.log(out);
  if (res.status !== 0) {
    console.error('✗ Сборка упала:');
    console.error(out.split(/\r?\n/).slice(-60).join('\n'));
    process.exit(1);
  }
  const built = out.match(/Complete!/) ? 'ok' : 'ok';
  const pages = out.match(/(\d+)\s+page\(s\) built/);
  console.log(`✓ сборка: ${pages ? pages[1] + ' страниц' : built}`);
} else {
  if (!fs.existsSync(path.join(dist, 'index.html'))) {
    console.error('✗ Нет dist/index.html — сначала выполни сборку.');
    process.exit(1);
  }
  console.log('✓ сборка пропущена (--no-build)');
}

// 2. Внутренние ссылки в собранном HTML
let base = process.env.BASE_PATH || '/';
if (!base.startsWith('/')) base = '/' + base;
if (!base.endsWith('/')) base += '/';
let linkCount = 0;
for (const file of walkFiles(dist, (p) => p.endsWith('.html'))) {
  const html = read(file);
  const re = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m;
  while ((m = re.exec(html))) {
    let href = (m[1] ?? m[2] ?? '').trim().replace(/&amp;/g, '&');
    if (!href || href.startsWith('#') || href.startsWith('//')) continue;
    if (/^(https?:|mailto:|tel:|javascript:|data:)/i.test(href)) continue;
    if (!href.startsWith('/')) continue;
    href = href.split('#')[0].split('?')[0];
    if (!href) continue;
    if (base !== '/') {
      if (!href.startsWith(base)) {
        fail(`ссылка без BASE_PATH (${base}): ${href} в ${path.relative(root, file)}`);
        continue;
      }
      href = '/' + href.slice(base.length);
    }
    linkCount++;
    let rel;
    try {
      rel = decodeURIComponent(href.slice(1));
    } catch {
      rel = href.slice(1);
    }
    const resolved = path.resolve(dist, rel);
    if (!resolved.startsWith(path.resolve(dist))) {
      fail(`подозрительная ссылка: ${href} в ${path.relative(root, file)}`);
      continue;
    }
    const exists =
      fs.existsSync(resolved) && fs.statSync(resolved).isFile()
        ? true
        : rel.endsWith('/') || rel === ''
          ? fs.existsSync(path.join(resolved, 'index.html'))
          : fs.existsSync(resolved + '.html') || fs.existsSync(path.join(resolved, 'index.html'));
    if (!exists) fail(`битая ссылка: ${href} в ${path.relative(root, file)}`);
  }
}

// 3. Термины, источники и таблицы метаданных в MDX
const glossaryDir = path.join(root, 'src', 'content', 'glossary');
const termIds = new Set(fs.readdirSync(glossaryDir).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, '')));
let termRefs = 0;
const sourceCache = new Map();
function loadSources(p) {
  if (!sourceCache.has(p)) {
    const file = path.join(root, p);
    if (!fs.existsSync(file)) {
      fail(`нет файла источников: ${p}`);
      sourceCache.set(p, null);
    } else {
      const j = JSON.parse(read(file));
      sourceCache.set(p, new Set((j.sources ?? []).map((s) => normDoi(s.doi)).filter(Boolean)));
    }
  }
  return sourceCache.get(p);
}

const mdxFiles = [
  ...walkFiles(path.join(root, 'src', 'content', 'landings'), (p) => p.endsWith('.mdx')),
  ...walkFiles(path.join(root, 'src', 'content', 'for-sudents'), (p) => p.endsWith('.mdx')),
];
let sourceCards = 0;
let metaTables = 0;
let metaRows = 0;
for (const file of mdxFiles) {
  const rel = path.relative(root, file);
  const text = read(file);

  for (const m of text.matchAll(/<Term\b[^>]*\bid\s*=\s*["']([^"']+)["'][^>]*>/g)) {
    termRefs++;
    if (!termIds.has(m[1])) fail(`неизвестный термин <Term id="${m[1]}"> в ${rel}`);
  }

  const front = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
  const sourcesPath = front.match(/^sources:\s*["']?([^"'\r\n]+)["']?\s*$/m)?.[1]?.trim();
  const doiSet = sourcesPath ? loadSources(sourcesPath) : null;

  // demo-shablon — шаблон с заглушечным DOI, его источники не проверяем.
  const isTemplate = rel.includes('demo-shablon');
  for (const m of text.matchAll(/<Source\b[\s\S]*?\/>/g)) {
    const block = m[0];
    if (!/\bdoi\s*=/.test(block)) continue;
    if (isTemplate) continue;
    sourceCards++;
    const doi = block.match(/\bdoi\s*=\s*["']([^"']+)["']/)?.[1];
    if (!doi) continue;
    if (!doiSet) {
      fail(`<Source> с DOI вне статьи с frontmatter sources: в ${rel}`);
    } else if (!doiSet.has(normDoi(doi))) {
      fail(`DOI ${doi} из <Source> отсутствует в ${sourcesPath} (${rel})`);
    }
  }

  for (const m of text.matchAll(/<MetaTable\b[^>]*\bslug\s*=\s*["']([^"']+)["'][^>]*\/?>/g)) {
    const slug = m[1];
    metaTables++;
    const metaFile = path.join(root, 'research', slug, 'meta.json');
    if (!fs.existsSync(metaFile)) {
      fail(`нет research/${slug}/meta.json для <MetaTable> в ${rel}`);
      continue;
    }
    const rows = JSON.parse(read(metaFile));
    if (!Array.isArray(rows) || rows.length === 0) {
      fail(`пустой или неверный meta.json для ${slug}`);
      continue;
    }
    const set = loadSources(`research/${slug}/sources.json`);
    for (const row of rows) {
      metaRows++;
      const doi = normDoi(row.doi);
      if (!doi) fail(`строка без DOI в research/${slug}/meta.json`);
      else if (set && !set.has(doi)) fail(`DOI ${row.doi} из research/${slug}/meta.json отсутствует в sources.json`);
    }
  }
}

// 4. Итог
console.log(`✓ ссылки: ${linkCount} внутренних проверено`);
console.log(`✓ термины: ${termIds.size} в словаре, ${termRefs} ссылок`);
console.log(`✓ источники: ${mdxFiles.length} MDX, ${sourceCards} карточек с DOI`);
if (metaTables) console.log(`✓ таблицы метаданных: ${metaTables} шт., ${metaRows} строк`);
if (errors.length) {
  console.error(`\n✗ Найдено ошибок: ${errors.length}`);
  for (const e of errors.slice(0, 50)) console.error(`  - ${e}`);
  if (errors.length > 50) console.error(`  … ещё ${errors.length - 50}`);
  process.exit(1);
}
console.log('Проверка пройдена.');

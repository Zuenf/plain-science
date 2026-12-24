// Обогащение отобранных статей метаданными: OpenAlex (работа, авторы + h-index, журнал) и Crossref (ретракции/обновления).
//   node scripts/research-enrich.mjs trenirovki
// Читает research/<slug>/doi-list.txt, пишет research/<slug>/sources.json.
// Квартили SCImago подмешиваются из research/<slug>/quartiles.json (если файл есть): { "<issn>": { quartile: "Q1", year: 2025, cats: [...] } }.
// Кэш сырых ответов: research/_http_cache/<hash>.json — повторный запуск бесплатный и быстрый.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

/* .env */
try {
  const env = await fs.readFile('.env', 'utf8');
  for (const line of env.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch {}

const slug = process.argv[2];
if (!slug) {
  console.error('Укажи slug: node scripts/research-enrich.mjs trenirovki');
  process.exit(1);
}

const API_KEY = process.env.OPENALEX_API_KEY || '';
const MAILTO = 'plain-science@example.com';
const CACHE = 'research/_http_cache';
const dir = path.join('research', slug);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function cachedGet(url, headers = {}) {
  await fs.mkdir(CACHE, { recursive: true });
  const file = path.join(CACHE, `${crypto.createHash('sha1').update(url).digest('hex').slice(0, 20)}.json`);
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'));
  } catch {}
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': `plain-science/0.1 (mailto:${MAILTO})`, ...headers } });
    if (res.status === 404) {
      const miss = { __status: 404 };
      await fs.writeFile(file, JSON.stringify(miss), 'utf8');
      return miss;
    }
    if (res.status === 429 || res.status === 503) {
      const wait = Math.max(Number(res.headers.get('retry-after')) * 1000 || 0, 3000 * (attempt + 1));
      console.warn(`  ${res.status} — жду ${Math.round(wait / 1000)} с…`);
      await sleep(Math.min(wait, 90_000));
      continue;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status} для ${url.slice(0, 120)}`);
    const data = await res.json();
    await fs.writeFile(file, JSON.stringify(data), 'utf8');
    await sleep(160);
    return data;
  }
  throw new Error(`Не удалось получить ${url.slice(0, 120)}`);
}

function oaUrl(pathname) {
  const u = new URL(`https://api.openalex.org${pathname}`);
  if (API_KEY) u.searchParams.set('api_key', API_KEY);
  else u.searchParams.set('mailto', MAILTO);
  return u.toString();
}

function invertAbstract(inv) {
  if (!inv) return '';
  const words = [];
  for (const [word, positions] of Object.entries(inv)) {
    for (const p of positions) words[p] = word;
  }
  return words.filter((w) => w !== undefined).join(' ');
}

const authorCache = new Map();
async function getAuthor(id) {
  const key = id.replace('https://openalex.org/', '');
  if (authorCache.has(key)) return authorCache.get(key);
  let data = null;
  try {
    data = await cachedGet(oaUrl(`/authors/${key}?select=id,display_name,summary_stats,works_count,cited_by_count,last_known_institutions`));
  } catch (e) {
    console.warn(`  автор ${key}: ${e.message}`);
  }
  const out = data && !data.__status
    ? {
        hIndex: data.summary_stats?.h_index ?? null,
        worksCount: data.works_count ?? null,
        cites: data.cited_by_count ?? null,
        institution: data.last_known_institutions?.[0]?.display_name ?? null,
      }
    : null;
  authorCache.set(key, out);
  return out;
}

const sourceCache = new Map();
async function getSource(id) {
  if (!id) return null;
  const key = id.replace('https://openalex.org/', '');
  if (sourceCache.has(key)) return sourceCache.get(key);
  let data = null;
  try {
    data = await cachedGet(oaUrl(`/sources/${key}`));
  } catch (e) {
    console.warn(`  журнал ${key}: ${e.message}`);
  }
  const out = data && !data.__status
    ? {
        id: data.id,
        name: data.display_name,
        issnL: data.issn_l,
        issns: data.issn ?? [],
        type: data.type ?? null,
        isOa: !!data.is_oa,
        inDoaj: !!data.is_in_doaj,
        publisher: data.publisher ?? data.host_organization_name ?? null,
        country: data.country_code ?? null,
        hIndex: data.summary_stats?.h_index ?? null,
        twoYrMeanCitedness: data.summary_stats?.['2yr_mean_citedness'] ?? null,
        worksCount: data.works_count ?? null,
        cites: data.cited_by_count ?? null,
      }
    : null;
  sourceCache.set(key, out);
  return out;
}

function crossrefUpdates(cr) {
  const m = cr?.message;
  if (!m) return { updates: [], relations: {}, citedBy: null, publisher: null };
  const updates = (m['update-to'] || []).map((u) => ({
    type: u.type,
    doi: u.DOI,
    label: u.label || null,
    updated: u.updated?.['date-time'] || null,
  }));
  const relations = {};
  for (const [rel, val] of Object.entries(m.relation || {})) {
    if (/replicat|retract|correct|errat|concern|comment/i.test(rel)) relations[rel] = val;
  }
  return { updates, relations, citedBy: m['is-referenced-by-count'] ?? null, publisher: m.publisher ?? null };
}

const quartiles = await fs.readFile(path.join(dir, 'quartiles.json'), 'utf8').then(JSON.parse).catch(() => ({}));

const lines = (await fs.readFile(path.join(dir, 'doi-list.txt'), 'utf8'))
  .split(/\r?\n/)
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith('#'));
const wanted = lines.map((l) => {
  const [doi, ...note] = l.split('|').map((s) => s.trim());
  return { doi: doi.replace(/^https?:\/\/(dx\.)?doi\.org\//, '').toLowerCase(), note: note.join(' | ') };
});

const sources = [];
for (const { doi, note } of wanted) {
  try {
    const w = await cachedGet(oaUrl(`/works/https://doi.org/${doi}`));
    if (w.__status === 404 || !w.id) {
      console.warn(`✗ не найдено в OpenAlex: ${doi}`);
      continue;
    }
    // Авторы: все до 10, с h-index для первых трёх и последнего
    const authorships = w.authorships ?? [];
    const authors = [];
    for (let i = 0; i < Math.min(authorships.length, 10); i++) {
      const a = authorships[i];
      const aId = a.author?.id;
      const info = aId && (i < 3 || i === authorships.length - 1) ? await getAuthor(aId) : null;
      authors.push({
        name: a.author?.display_name ?? a.raw_author_name ?? '—',
        id: aId ?? null,
        position: a.author_position ?? null,
        corresponding: !!a.is_corresponding,
        institutions: (a.institutions ?? []).map((x) => x.display_name).filter(Boolean).slice(0, 2),
        hIndex: info?.hIndex ?? null,
        worksCount: info?.worksCount ?? null,
      });
    }

    const sourceId = w.primary_location?.source?.id ?? null;
    const venue = await getSource(sourceId);
    // ISSN для SCImago: сначала journal issnL из OpenAlex source, иначе issn из work-локации
    const issnL = venue?.issnL ?? (w.primary_location?.source?.issn_l ?? null);
    const issns = [issnL, ...(venue?.issns ?? []), w.primary_location?.source?.issn].filter(Boolean);
    let q = null;
    for (const issn of issns) {
      const key = String(issn).replace(/-/g, '').toLowerCase();
      const alt = String(issn).toLowerCase();
      if (quartiles[key]) { q = quartiles[key]; break; }
      if (quartiles[alt]) { q = quartiles[alt]; break; }
    }

    const cr = await cachedGet(`https://api.crossref.org/works/${encodeURIComponent(doi)}`).catch(() => null);
    const crx = crossrefUpdates(cr && !cr.__status ? cr : null);

    sources.push({
      doi,
      note,
      openalexId: w.id,
      title: w.display_name,
      year: w.publication_year,
      date: w.publication_date ?? null,
      type: w.type,
      cites: w.cited_by_count ?? 0,
      isRetracted: !!w.is_retracted,
      abstract: invertAbstract(w.abstract_inverted_index),
      biblio: { volume: w.biblio?.volume ?? null, issue: w.biblio?.issue ?? null, firstPage: w.biblio?.first_page ?? null, lastPage: w.biblio?.last_page ?? null },
      authors,
      venue: venue
        ? {
            ...venue,
            quartile: q?.quartile ?? null,
            quartileYear: q?.year ?? null,
            quartileSource: q ? 'SCImago (SJR)' : null,
            quartileCategories: q?.cats ?? null,
          }
        : null,
      openAccess: {
        status: w.open_access?.oa_status ?? null,
        url: w.best_oa_location?.landing_page_url ?? w.best_oa_location?.pdf_url ?? w.open_access?.oa_url ?? null,
        pdf: w.best_oa_location?.pdf_url ?? null,
      },
      primaryUrl: w.primary_location?.landing_page_url ?? `https://doi.org/${doi}`,
      crossref: crx,
      abstractSource: 'OpenAlex (реконструкция из abstract_inverted_index)',
    });
    console.log(`✓ ${w.publication_year} | ${String(w.cited_by_count).padStart(5)} | ${w.display_name.slice(0, 70)} | ${venue?.name ?? '—'} | Q ${q?.quartile ?? '—'}${w.is_retracted ? ' | RETRACTED' : ''}`);
  } catch (e) {
    console.warn(`✗ ${doi}: ${e.message}`);
  }
}

await fs.writeFile(path.join(dir, 'sources.json'), JSON.stringify({ slug, generatedAt: new Date().toISOString(), count: sources.length, sources }, null, 2), 'utf8');
console.log(`\nСохранено: research/${slug}/sources.json (${sources.length})`);

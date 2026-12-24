// Добирает абстракты из Europe PMC для источников без abstract в OpenAlex.
// node scripts/fetch-europepmc.mjs <slug>
import fs from 'node:fs/promises';
import path from 'node:path';
const slug = process.argv[2];
if (!slug) { console.error('Укажи slug'); process.exit(1); }
const file = path.join('research', slug, 'sources.json');
const j = JSON.parse(await fs.readFile(file, 'utf8'));
const pending = j.sources.filter(s => !s.abstract || s.abstract.trim().length <= 50);
if (!pending.length) {
  console.log('все абстракты уже на месте — нечего добирать');
  process.exit(0);
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let out = `# Europe PMC abstracts для ${slug}\n`;
let found = 0, missing = 0, merged = 0;
for (const s of j.sources) {
  if (s.abstract && s.abstract.trim().length > 50) continue;
  const url = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(`DOI:"${s.doi}"`)}&resultType=core&format=json&pageSize=1`;
  let abs = '';
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'plain-science/0.1 (mailto:plain-science@example.com)' } });
    if (res.ok) {
      const data = await res.json();
      const hit = data.resultList?.result?.[0];
      abs = hit?.abstractText || '';
      if (abs) abs = abs.replace(/<\/?[a-zA-Z][^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    } else {
      out += `\n[HTTP ${res.status}]\n`;
    }
  } catch (e) { out += `\n[ERR ${e.message}]\n`; }
  out += `\n## ${s.year} | ${s.title}\nDOI: ${s.doi}\n`;
  if (abs) {
    out += `${abs}\n`; found++;
    if (!s.abstract || s.abstract.trim().length <= 50) {
      s.abstract = abs;
      s.abstractSource = 'Europe PMC';
      merged++;
    }
  } else { out += `(не найдено в Europe PMC)\n`; missing++; }
  await sleep(250);
}
await fs.writeFile(path.join('research', slug, '_europepmc.txt'), out, 'utf8');
if (merged) await fs.writeFile(file, JSON.stringify(j, null, 2) + '\n', 'utf8');
console.log(`found ${found}, missing ${missing}, merged ${merged}`);


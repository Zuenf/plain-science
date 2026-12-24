import fs from 'node:fs/promises';
const slug = process.argv[2];
const j = JSON.parse(await fs.readFile(`research/${slug}/sources.json`,'utf8'));
let out = `# ${slug}: ${j.sources.length} sources\n`;
for (const s of j.sources) {
  out += `\n## ${s.year} | ${s.title}\n`;
  out += `DOI: ${s.doi} | cites: ${s.citations ?? s.cites} | journal: ${s.venue?.name} | issnL: ${s.venue?.issnL} | quartile: ${s.venue?.quartile ?? '—'} | OA: ${s.oa?.isOa ?? s.oa ?? ''} | retracted: ${s.retracted ?? ''}\n`;
  out += `Authors: ${(s.authors||[]).slice(0,6).map(a=>`${a.name} (h=${a.hIndex ?? '?'})`).join(', ')}\n`;
  out += `Abstract: ${s.abstract || '(NO ABSTRACT)'}\n`;
}
await fs.writeFile(`research/${slug}/_abstracts-read.txt`, out, 'utf8');
console.log('written', j.sources.length);

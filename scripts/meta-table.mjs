import fs from 'node:fs/promises';
const slug = process.argv[2];
const j = JSON.parse(await fs.readFile(`research/${slug}/sources.json`,'utf8'));
let out = '';
for (const s of [...j.sources].sort((a,b)=> (b.year||0)-(a.year||0) || (b.cites||0)-(a.cites||0))) {
  const a = s.authors?.[0]?.name?.split(' ').slice(-1)[0] ?? '—';
  out += `${s.year} | ${s.cites} | ${s.venue?.quartile ?? '—'} | ${s.venue?.name} | ${a} | ${(s.authors||[]).map(x=>x.name).join('; ')} | ${s.doi} | retracted:${s.isRetracted} | OA:${s.openAccess?.isOa} | abs:${(s.abstract||'').length}\n`;
}
console.log('written');
await fs.writeFile(`research/${slug}/_meta.txt`, out, 'utf8');

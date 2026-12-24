import fs from 'node:fs/promises';
const slug = process.argv[2] || 'sila';
const j = JSON.parse(await fs.readFile(`research/_candidates/${slug}.json`,'utf8'));
const all = j.all;
let out = `# ${slug} — total ${j.total}, all ${all.length}\n`;
out += 'format: year | cites | type | venue | doi | title\n\n';
const sorted = [...all].sort((a,b)=> (b.cites||0)-(a.cites||0));
for (const x of sorted) out += `${x.year||'?'} | ${x.cites||0} | ${x.type||''} | ${x.venue||''} | ${x.doi||'no-doi'} | ${(x.title||'').slice(0,150)}\n`;
await fs.writeFile(`research/_candidates/_${slug}_peek.txt`, out, 'utf8');

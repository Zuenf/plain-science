// Stage 1: harvest candidate papers per landing from OpenAlex.
// Точный поиск по названию+абстракту, сортировка по релевантности,
// затем локальный фильтр по теме и переранжирование по цитированиям в год.
// Usage: node scripts/research-harvest.mjs [--only <slug>]
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

// .env (OPENALEX_API_KEY и др.) — простой парсер без зависимостей
try {
  const env = await fs.readFile('.env', 'utf8');
  for (const line of env.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch {
  // .env нет — работаем без него
}

const MAILTO = 'plain-science@example.com';
const API_KEY = process.env.OPENALEX_API_KEY || '';
const CACHE_DIR = 'research/_cache';
const LOG_FILE = 'research/_harvest.log';
const log = async (msg) => {
  console.log(msg);
  await fs.appendFile(LOG_FILE, `${msg}\n`, 'utf8').catch(() => {});
};
const BASE = 'https://api.openalex.org';
const YEAR = 2026;

const DOMAIN =
  /(training|exercise|strength|hypertroph|muscle|endurance|aerobic|anaerobic|vo2|power|physical activity|protein|stretch|sprint|resistance|athlet|fatigue|recovery|mortality|health|fitness|load|repetition|set|reps|periodi[sz]ation|concurrent|mitochondri|fat oxidation|lactate|jump|plyometric|grip|walking|steps|sedentary|cardiorespiratory|injur|range of motion|warm-?up|cool-?down|sleep|nutrition)/i;

const OFFTOPIC =
  /(deep learning|neural network|language model|image (data|segmentation|analysis)|cancer statistics|genome|gene expression|sequenc|echocardiograph|heart failure|atrial fibrillation|arterial hypertension|valvular|coronary|antimicrobial resistance|protein structure|phylogen|microbiome|transcriptom|single-cell|machine learning|algorithm|software)/i;

const LANDINGS = [
  {
    slug: 'trenirovki',
    title: 'Эффективные тренировки',
    queries: [
      'progressive overload resistance training',
      'resistance training volume dose-response',
      'training frequency resistance training',
      'periodization resistance training',
      'rest interval between sets resistance training',
      'static stretching before exercise performance',
      'stretching flexibility performance',
      'warm-up exercise performance',
      'protein intake resistance training',
      'protein timing anabolic window',
      'sleep deprivation exercise performance',
      'concurrent training interference effect',
      'exercise order resistance training',
      'individual responses resistance training',
      'resistance training progression position stand',
      'delayed onset muscle soreness',
      'range of motion resistance training',
      'technique exercise execution',
    ],
  },
  {
    slug: 'sila',
    title: 'Стать сильнее',
    queries: [
      'strength training intensity load',
      'resistance training frequency strength',
      'periodization strength',
      'velocity based training strength',
      'autoregulation resistance training RPE',
      'training to failure strength',
      'eccentric training strength',
      'one repetition maximum reliability',
      'neural adaptations strength training',
      'maximal strength determinants',
    ],
  },
  {
    slug: 'gipetrofiya',
    title: 'Нарастить мышцы',
    queries: [
      'resistance training volume hypertrophy',
      'dose-response resistance training hypertrophy',
      'proximity to failure hypertrophy',
      'load range hypertrophy low versus high load',
      'training frequency hypertrophy',
      'lengthened partials hypertrophy',
      'muscle protein synthesis resistance training',
      'regional hypertrophy exercise selection',
      'satellite cells muscle hypertrophy',
      'mTOR muscle hypertrophy resistance training',
      'muscle memory myonuclei',
      'stretch-mediated hypertrophy',
      'effective repetitions hypertrophy',
      'exercise variation hypertrophy',
    ],
  },
  {
    slug: 'vynoslivost',
    title: 'Дольше не уставать',
    queries: [
      'muscular endurance resistance training',
      'aerobic versus resistance training adaptations',
      'endurance training mitochondrial adaptations',
      'central versus peripheral fatigue exercise',
      'determinants maximal oxygen uptake',
      'lactate threshold endurance performance',
      'concurrent training endurance strength',
      'muscle fatigue mechanisms',
    ],
  },
  {
    slug: 'aerobnaya',
    title: 'Не задыхаться',
    queries: [
      'high intensity interval training VO2max',
      'moderate intensity continuous training VO2max',
      'polarized training endurance',
      'zone 2 training mitochondrial',
      'cardiorespiratory fitness mortality',
      'exercise intensity domains',
      'endurance training volume response',
      'interval training protocol',
    ],
  },
  {
    slug: 'silovaya',
    title: 'Не закисляться',
    queries: [
      'muscular endurance high repetitions resistance training',
      'resistance training muscular endurance',
      'metabolic stress hypertrophy',
      'blood flow restriction training',
      'lactate resistance training fatigue',
      'repetitions to failure muscular endurance',
    ],
  },
  {
    slug: 'moshchnost',
    title: 'Двигаться мощнее',
    queries: [
      'plyometric training meta-analysis',
      'power training older adults',
      'rate of force development',
      'jump training vertical jump',
      'ballistic training power',
      'explosive strength training',
      'velocity loss threshold power',
      'post-activation performance enhancement',
    ],
  },
  {
    slug: 'zdorove',
    title: 'Жить дольше и лучше',
    queries: [
      'physical activity all-cause mortality',
      'resistance training mortality',
      'muscle strength all-cause mortality',
      'daily steps mortality',
      'exercise depression',
      'resistance training cognitive function',
      'grip strength mortality',
      'sedentary behavior mortality',
      'exercise cancer risk',
      'cardiorespiratory fitness all-cause mortality',
    ],
  },
  {
    slug: 'mozg',
    title: 'Тренировки и мозг',
    // Тема шире: работы о мозге часто называют бегом/колёсами, а не «exercise».
    domain:
      /(exercise|physical activity|training|aerobic|resistance|running|treadmill|wheel running|strength|fitness|sport|locomotor|sedentary|walking|dance|balance|neuroplastic|brain|neuron|cognitive|memory|cognition|hippocamp|dementia|alzheimer|neurogenesis|bdnf|synap|myokine|prefrontal|cerebr|white matter)/i,
    offtopic:
      /(deep learning|neural network|language model|image (data|segmentation|analysis)|machine learning|algorithm|software|gene expression|transcriptom|single-cell|microbiome|sequence|phylogen|remote sensing|autonomous)/i,
    queries: [
      'exercise cognitive function meta-analysis',
      'physical exercise cognition systematic review',
      'aerobic exercise hippocampal volume',
      'exercise adult hippocampal neurogenesis',
      'exercise BDNF brain',
      'exercise neuroplasticity plasticity',
      'resistance training cognitive function',
      'resistance exercise cognitive function older adults',
      'physical activity dementia risk',
      'exercise Alzheimer disease cognitive',
      'exercise executive function',
      'exercise memory older adults',
      'physical activity brain volume MRI',
      'exercise white matter integrity',
      'exercise cerebral blood flow',
      'acute exercise cognitive performance',
      'high intensity interval training cognitive function',
      'exercise children cognition academic performance',
      'exercise neuroinflammation microglia',
      'exercise synaptic plasticity',
      'resistance training BDNF myokine',
      'muscle brain crosstalk exercise',
      'exercise IGF-1 VEGF angiogenesis brain',
      'exercise mild cognitive impairment',
      'exercise Parkinson neuroprotection',
      'physical fitness cognitive performance',
      'exercise prefrontal cortex activation',
      'exercise aging brain cognitive decline',
      'exercise attention processing speed',
      'exercise brain metabolism',
      'running adult neurogenesis',
      'voluntary wheel running hippocampus',
    ],
  },
  {
    slug: 'kosti',
    title: 'Тренировки и кости',
    // Тема шире: работы о костях часто называют нагрузку impact/loading, а не «exercise».
    domain:
      /(exercise|training|physical activity|physical exercise|resistance|aerobic|running|jogging|walking|jump|plyometric|impact|loading|weight-bearing|weight bearing|strength|athlet|sport|bone|osteopor|osteopen|skeletal|fracture|mineral density|bone mass|trabecular|cortical|remodeling|turnover)/i,
    offtopic:
      /(deep learning|neural network|language model|machine learning|algorithm|software|gene expression|transcriptom|single-cell|microbiome|sequence|phylogen|remote sensing|autonomous|osteosarcoma|sarcoma|metasta|tumou?r|neoplas|carcinoma|implant|arthroplast|prosthe|dental|periodont|orthodont|maxillofacial|cement|graft|scaffold|tissue engineering|stem cell|drug delivery|nanoparticle)/i,
    queries: [
      'exercise bone mineral density meta-analysis',
      'physical activity bone mineral density systematic review',
      'resistance training bone mineral density',
      'resistance training bone mineral density meta-analysis',
      'exercise osteoporosis meta-analysis',
      'exercise postmenopausal women bone mineral density',
      'physical activity bone mass children adolescents',
      'exercise bone mineral accrual adolescence',
      'high impact exercise bone mineral density',
      'jumping exercise bone mineral density',
      'plyometric training bone mineral density',
      'aerobic exercise bone mineral density',
      'resistance training bone turnover markers',
      'exercise bone formation resorption markers',
      'mechanical loading bone adaptation',
      'exercise bone geometry strength',
      'exercise bone strength pQCT HR-pQCT',
      'physical activity fracture risk',
      'exercise fall prevention fracture',
      'exercise osteopenia older adults',
      'resistance training osteoporosis',
      'exercise bone mineral density men',
      'exercise bone health review',
      'whole body vibration bone mineral density',
      'exercise osteocytes mechanotransduction',
      'exercise sclerostin bone',
      'exercise osteocalcin bone',
      'exercise bone remodeling',
      'swimming cycling bone mineral density',
      'physical activity bone mineral density cohort',
      'resistance training bone mineral density older adults',
      'exercise bone mechanostat',
    ],
  },
  {
    slug: 'serdtse',
    title: 'Тренировки и сердце',
    // Тема шире: кардиология говорит о cardiac/vascular, а не только «exercise».
    domain:
      /(exercise|training|physical activity|physical fitness|aerobic|resistance|running|endurance|strength|athlet|sport|walking|cycling|swimming|sedentary|cardiac|cardiovascular|heart|vascular|arterial|artery|arteries|endotheli|blood pressure|hypertens|hypotens|stroke|infarction|coronary|stroke volume|cardiac output|vo2|cardiorespiratory|heart rate|arrhythmia|atrial fibrillation|atheroscler|calcification|stiffness|flow-mediated|vasodilat|angiogenesis|capillarization|capillarisation|microvascular|myocardial|ventric|ejection fraction|perfusion|rehabilitation|mortality|circulation)/i,
    offtopic:
      /(deep learning|neural network|language model|image (data|segmentation|analysis)|machine learning|algorithm|software|gene expression|transcriptom|single-cell|microbiome|sequence|phylogen|remote sensing|autonomous|tumou?r|neoplas|carcinoma|sarcoma|metasta|implant|prosthe|scaffold|tissue engineering|stem cell|drug delivery|nanoparticle|statin|case report|cardiac surgery|transcatheter|valve replacement)/i,
    queries: [
      'exercise training cardiac remodeling',
      'athlete heart left ventricular hypertrophy',
      'exercise training stroke volume cardiac output',
      'aerobic exercise left ventricular function',
      'resistance training cardiac function',
      'exercise training plasma volume blood volume',
      'lifelong exercise cardiac remodeling masters athletes',
      'high intensity interval training cardiac function',
      'exercise training resting heart rate bradycardia',
      'exercise heart rate variability meta-analysis',
      'detraining cardiac adaptations',
      'exercise endothelial function flow-mediated dilation meta-analysis',
      'aerobic exercise arterial stiffness meta-analysis',
      'resistance training arterial stiffness',
      'exercise vascular function nitric oxide',
      'exercise shear stress endothelial function',
      'exercise capillarization skeletal muscle angiogenesis',
      'exercise microvascular function',
      'exercise arterial stiffness older adults',
      'exercise training blood pressure meta-analysis',
      'aerobic exercise hypertension blood pressure',
      'resistance training blood pressure meta-analysis',
      'isometric exercise blood pressure',
      'exercise blood pressure response cardiovascular risk',
      'exercise training resistant hypertension',
      'exercise training blood pressure older adults',
      'exercise-based cardiac rehabilitation coronary heart disease meta-analysis',
      'exercise training heart failure meta-analysis',
      'high intensity interval training heart failure',
      'exercise training atrial fibrillation',
      'physical activity cardiovascular disease risk',
      'physical activity stroke risk meta-analysis',
      'resistance training cardiovascular disease risk',
      'cardiorespiratory fitness cardiovascular mortality',
      'exercise training coronary artery disease',
      'exercise training endothelial dysfunction',
      'atrial fibrillation endurance athletes exercise',
      'physical activity atrial fibrillation risk',
      'exercise myocardial fibrosis athletes',
      'strenuous exercise cardiovascular risk',
      'sudden cardiac death athletes',
      'long-distance cross-country skiing arrhythmia',
    ],
  },
  {
    slug: 'svyazki',
    title: 'Тренировки и связки',
    // Тема шире: работы о связках говорят о травмах, нагрузке и реабилитации, а не только об «exercise».
    domain:
      /(exercise|training|physical activity|physical exercise|rehabilitation|rehab|strengthening|strength|resistance|plyometric|neuromuscular|balance|propriocept|stretch|loading|mechanical|mechano|mobilization|mobilisation|running|jump|sport|athlet|injur|prevention|recovery|return to sport|anterior cruciate|acl|medial collateral|mcl|ligament|ankle|sprain|instability|tendon|connective|collagen|joint|laxity|quality of life|osteoarthr|knee|graft|healing|remodeling)/i,
    offtopic:
      /(deep learning|neural network|language model|machine learning|algorithm|software|gene expression|transcriptom|single-cell|microbiome|sequence|phylogen|remote sensing|autonomous|tumou?r|neoplas|carcinoma|sarcoma|metasta|implant|prosthe|scaffold|tissue engineering|stem cell|drug delivery|nanoparticle|case report|finite element|segmentation|radiomic|suture|anesthetic|arthroscop|cartilage repair|meniscus transplant|shoulder|rotator cuff|elbow|wrist|hip arthroplasty|spine|spinal|dental|periodont|ocular|cornea|skin)/i,
    queries: [
      'ligament mechanical loading adaptation',
      'ligament mechanotransduction exercise',
      'ligament collagen synthesis exercise',
      'ligament healing mobilization immobilization',
      'ligament remodeling mechanical load',
      'anterior cruciate ligament mechanobiology',
      'medial collateral ligament healing exercise',
      'ligament injury rehabilitation exercise',
      'eccentric exercise tendon ligament collagen',
      'anterior cruciate ligament injury prevention program',
      'neuromuscular training ACL injury prevention',
      'FIFA 11+ injury prevention',
      'plyometric training ACL injury prevention',
      'exercise-based prevention ACL injury meta-analysis',
      'warm-up program knee injury prevention',
      'ACL injury prevention female athletes',
      'balance training ankle sprain prevention',
      'proprioceptive training ankle sprain prevention',
      'ACL reconstruction rehabilitation exercise',
      'ACL reconstruction return to sport',
      'ACL injury quality of life',
      'ACL reconstruction quality of life',
      'ACL injury osteoarthritis risk',
      'ACL injury physical activity',
      'ACL rehabilitation neuromuscular training',
      'ACL reconstruction graft ligamentization',
      'chronic ankle instability exercise therapy',
      'ankle sprain rehabilitation exercise',
      'ankle instability quality of life',
      'balance training chronic ankle instability',
      'ankle sprain prevention program effectiveness',
      'tendon stiffness resistance training',
      'exercise tendon collagen synthesis',
      'plyometric training tendon stiffness',
      'stretching tendon stiffness',
      'tendinopathy exercise loading',
      'collagen supplementation exercise tendon',
      'physical activity ligament injury risk',
      'exercise connective tissue aging',
      'stretching joint laxity injury risk',
      'ligament injury long-term health outcomes',
      'exercise joint health quality of life',
    ],
  },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(url, attempt = 0) {
  let res;
  try {
    res = await fetch(url, { headers: { 'User-Agent': `plain-science/0.1 (mailto:${MAILTO})` } });
  } catch (err) {
    if (attempt < 6) {
      await sleep(2000 * (attempt + 1));
      return api(url, attempt + 1);
    }
    throw err;
  }

  if (res.status === 429 || res.status === 503) {
    const retryAfter = Number(res.headers.get('retry-after')) || 0;
    const bodyText = await res.text().catch(() => '');
    if (/budget|api key/i.test(bodyText) && !API_KEY) {
      throw new Error(`OpenAlex: дневной бюджет IP исчерпан (сброс примерно через ${Math.max(1, Math.round(retryAfter / 3600))} ч). Получи бесплатный ключ на https://openalex.org/settings/api и впиши OPENALEX_API_KEY в .env, либо запусти позже`);
    }
    const wait = Math.max(retryAfter * 1000, 3000 * (attempt + 1));
    if (wait > 180_000) throw new Error(`OpenAlex: слишком долгий лимит (${Math.round(wait / 1000)} сек) — прерываю`);
    if (attempt < 6) {
      await sleep(wait);
      return api(url, attempt + 1);
    }
    throw new Error(`HTTP ${res.status} after ${attempt} retries: ${bodyText.slice(0, 120)}`);
  }

  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}

const SELECT = 'id,doi,display_name,publication_year,cited_by_count,type,is_retracted,primary_location,authorships';

async function searchWorks(query, perPage = 30, from = '2008-01-01') {
  // Кэш по запросу: перезапуск харвеста не теряет уже полученные ответы и не долбит OpenAlex повторно.
  await fs.mkdir(CACHE_DIR, { recursive: true });
  const cacheFile = path.join(CACHE_DIR, `${crypto.createHash('sha1').update(`${query}|${perPage}|${from}`).digest('hex').slice(0, 16)}.json`);
  try {
    return JSON.parse(await fs.readFile(cacheFile, 'utf8'));
  } catch {
    // кэша нет
  }
  const params = new URLSearchParams({
    filter: `title_and_abstract.search:${query},from_publication_date:${from},type:article|review`,
    sort: 'relevance_score:desc',
    per_page: String(perPage),
    select: SELECT,
    mailto: MAILTO,
  });
  if (API_KEY) params.set('api_key', API_KEY);
  const data = await api(`${BASE}/works?${params}`);
  const results = data.results ?? [];
  await fs.writeFile(cacheFile, JSON.stringify(results), 'utf8');
  return results;
}

function score(w) {
  const age = Math.max(1, YEAR - (w.publication_year ?? YEAR));
  const title = (w.display_name ?? '').toLowerCase();
  let s = (w.cited_by_count ?? 0) / (1 + 0.12 * age);
  if (/meta-analysis|systematic review|position stand|umbrella review/.test(title)) s *= 1.35;
  if (/randomized|randomised|controlled trial/.test(title)) s *= 1.1;
  return s;
}

const normTitle = (t) =>
  (t ?? '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

const norm = (w) => ({
  id: w.id,
  doi: w.doi ? w.doi.replace('https://doi.org/', '') : null,
  title: w.display_name,
  year: w.publication_year,
  cites: w.cited_by_count ?? 0,
  type: w.type,
  venue: w.primary_location?.source?.display_name ?? null,
  authors: (w.authorships ?? []).slice(0, 6).map((a) => a.author?.display_name).filter(Boolean),
  score: Math.round(score(w)),
  queries: [],
});

await fs.mkdir('research/_candidates', { recursive: true });

const summary = [];

await log(`\n=== harvest start ${new Date().toISOString()} ===`);

const onlyIdx = process.argv.indexOf('--only');
const onlySlug = onlyIdx >= 0 ? process.argv[onlyIdx + 1] : null;
const landings = onlySlug ? LANDINGS.filter((l) => l.slug === onlySlug) : LANDINGS;
if (!landings.length) {
  console.error(`Неизвестная тема: ${onlySlug}`);
  process.exit(1);
}

for (const landing of landings) {
  const domain = landing.domain ?? DOMAIN;
  const offtopic = landing.offtopic ?? OFFTOPIC;
  const pool = new Map();
  for (const q of landing.queries) {
    let results = [];
    try {
      results = await searchWorks(q, 30);
    } catch (err) {
      const msg = String(err.message);
      if (/дневной бюджет|слишком долгий/.test(msg)) {
        await log(`  [${landing.slug}] ${msg} — останавливаю харвест`);
        process.exit(1);
      }
      await log(`  [${landing.slug}] ошибка запроса «${q}»: ${msg.slice(0, 120)} — пропускаю`);
    }
    let added = 0;
    for (const w of results) {
      if (!w.doi || w.is_retracted || !w.display_name) continue;
      const title = w.display_name;
      if (!domain.test(title) || offtopic.test(title)) continue;
      if (/preprint/i.test(w.primary_location?.source?.display_name ?? '')) continue;
      const key = normTitle(title).slice(0, 90);
      if (pool.has(key)) {
        pool.get(key).queries.push(q);
        continue;
      }
      const item = norm(w);
      item.queries.push(q);
      pool.set(key, item);
      added++;
    }
    await log(`  [${landing.slug}] ${q} → ${results.length} работ, +${added} в пул (всего ${pool.size})`);
    await sleep(420);
  }

  const all = [...pool.values()].sort((a, b) => b.score - a.score);
  const picked = all.slice(0, 16);

  await fs.writeFile(
    path.join('research/_candidates', `${landing.slug}.json`),
    JSON.stringify({ slug: landing.slug, title: landing.title, queries: landing.queries, total: all.length, picked, all }, null, 2),
    'utf8'
  );

  summary.push({ slug: landing.slug, title: landing.title, found: all.length, picked });
}

await fs.writeFile('research/_candidates/_summary.json', JSON.stringify(summary, null, 2), 'utf8');

for (const s of summary) {
  await log(`\n### ${s.slug} — ${s.title}  (в пуле ${s.found}, отобрано ${s.picked.length})`);
  for (const p of s.picked) {
    const t = p.title.length > 88 ? p.title.slice(0, 88) + '…' : p.title;
    await log(`${String(p.score).padStart(4)} | ${p.year} | ${String(p.cites).padStart(5)} | ${t} | ${p.venue ?? '—'} | ${p.doi}`);
  }
}

await log(`\n=== harvest done ${new Date().toISOString()} ===`);

console.log('\nSaved: research/_candidates/*.json');

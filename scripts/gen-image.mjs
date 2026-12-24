// Генератор иллюстраций для лэндингов.
//
//   node scripts/gen-image.mjs --prompt "barbell back squat, athlete silhouette" --style c --aspect 4:3 --out design/illustrations/squat
//   node scripts/gen-image.mjs --check          # какие провайдеры готовы и достижимы из твоей сети
//
// Провайдеры (--provider):
//   kandinsky     — РФ, FusionBrain (Сбер). Бесплатно 100 запросов/мес. Нужны KANDINSKY_API_KEY + KANDINSKY_SECRET_KEY.
//   yandexart     — РФ, Yandex AI Studio. Пробный грант. Нужны YANDEX_FOLDER_ID + YANDEX_API_KEY (или YANDEX_IAM_TOKEN).
//   gigachat      — РФ, Sber. Нужен GIGACHAT_AUTH_KEY. Если TLS-ошибка — запусти с --use-system-ca.
//   local         — без интернета: Automatic1111 / Forge с --api на http://127.0.0.1:7860 (SD_URL). Нужен GPU.
//   horde         — без ключа (публичный 0000000000). SDXL / FLUX, но очередь 10–40 минут.
//   pollinations  — без ключа. 1 картинка / 45 сек, модель sana, водяной знак, качество скромное.
//   hf            — Hugging Face Inference. Нужен HF_TOKEN (из РФ сайт доступен).
//   cloudflare    — Cloudflare Workers AI. Нужны CLOUDFLARE_ACCOUNT_ID и CLOUDFLARE_API_TOKEN.
//   gemini        — Google AI Studio. Нужен GEMINI_API_KEY (из РФ обычно недоступен).
//
// Всё, что с ключами, кладётся в .env в корне проекта (см. .env.example). Переменные окружения тоже работают.

import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

/* ---------- .env ---------- */
try {
  const env = await fs.readFile('.env', 'utf8');
  for (const line of env.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch {
  // .env нет — ок
}

/* ---------- аргументы ---------- */
const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- --check ---------- */
const CHECK = {
  kandinsky: { title: 'Kandinsky / FusionBrain (РФ)', need: [['KANDINSKY_API_KEY', 'KANDINSKY_SECRET_KEY']], probe: 'https://api-key.fusionbrain.ai/key/api/v1/pipelines', note: 'бесплатно 100 запросов/мес' },
  yandexart: { title: 'YandexART / AI Studio (РФ)', need: [['YANDEX_FOLDER_ID'], ['YANDEX_API_KEY', 'YANDEX_IAM_TOKEN']], probe: 'https://llm.api.cloud.yandex.net/operations/', note: 'пробный грант' },
  gigachat: { title: 'GigaChat (РФ, Сбер)', need: [['GIGACHAT_AUTH_KEY']], probe: 'https://api.giga.chat/v1/models', note: 'при TLS-ошибке запусти с --use-system-ca' },
  local: { title: 'Локальный SD (A1111/Forge --api)', need: [], probe: () => `${(process.env.SD_URL || 'http://127.0.0.1:7860').replace(/\/$/, '')}/sdapi/v1/sd-models`, note: 'без интернета, нужен GPU' },
  pollinations: { title: 'Pollinations', need: [], probe: 'https://image.pollinations.ai/models', note: '1 картинка / 45 сек, sana, водяной знак' },
  horde: { title: 'AI Horde', need: [], probe: 'https://aihorde.net/api/v2/status/heartbeat', note: 'без ключа, очередь 10–40 мин' },
  hf: { title: 'Hugging Face Inference', need: [['HF_TOKEN']], probe: 'https://huggingface.co/api/models?limit=1', note: 'бесплатный аккаунт: только чтение и скачивание моделей; генерация — с PRO/кредитами' },
  cloudflare: { title: 'Cloudflare Workers AI', need: [['CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN']], probe: 'https://api.cloudflare.com/client/v4/', note: '' },
  gemini: { title: 'Google AI Studio (Gemini)', need: [['GEMINI_API_KEY']], probe: 'https://generativelanguage.googleapis.com/v1beta/models', note: 'из РФ обычно недоступен' },
};

if (argv.includes('--check')) {
  console.log('Проверка провайдеров (ключи + доступность сети). Ключи не выводятся.\n');
  for (const [id, c] of Object.entries(CHECK)) {
    const missing = c.need.flat().filter((k) => !process.env[k]);
    const ready = missing.length === 0;
    const url = typeof c.probe === 'function' ? c.probe() : c.probe;
    let net = 'недоступен';
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
      await r.arrayBuffer().catch(() => {});
      net = r.status < 500 ? 'доступен' : `HTTP ${r.status}`;
    } catch (e) {
      net = e?.name === 'TimeoutError' ? 'таймаут' : 'нет соединения';
    }
    console.log(`${id.padEnd(13)} ${ready ? 'ключи: ок      ' : 'нет: ' + missing.join(', ')}`);
    console.log(`${''.padEnd(13)} сеть: ${net.padEnd(14)} ${c.title}. ${c.note}`);
  }
  console.log('\nЕсли из РФ не открывается Gemini и т.п. — это ожидаемо; kandinsky / yandexart / gigachat / local работают без VPN.');
  process.exit(0);
}

/* ---------- промпт и размер ---------- */
const prompt = flag('prompt');
if (!prompt) {
  console.error('Нужен --prompt "...". Подсказка: node scripts/gen-image.mjs --check');
  process.exit(1);
}

const provider = flag('provider', 'kandinsky');
const style = flag('style', '');
const aspect = flag('aspect', '4:3');
const seed = Number(flag('seed', Math.floor(Math.random() * 1_000_000)));
const model = flag('model', '');
const out = flag('out', `design/illustrations/gen-${Date.now()}`);
const negative = flag('negative', 'text, letters, words, watermark, logo, signature, blurry, deformed');
const waitMinutes = Number(flag('wait', '45'));

const STYLES = {
  c: ', editorial scientific illustration, flat vector style, palette: deep violet #7C5CC4, soft lilac #E9DDF7, charcoal #2B2B2B, white, fine dark line-work, subtle paper grain, lots of white space, medical journal and data report aesthetic, clean composition, no text, no letters, no numbers, no logo, no watermark',
};
const fullPrompt = prompt + (STYLES[style] ?? '');

// Стороны кратны 64 — требование части провайдеров (Horde, локальные SD).
const SIZES = {
  '1:1': [1024, 1024],
  '4:3': [1024, 768],
  '3:4': [768, 1024],
  '16:9': [1024, 576],
  '9:16': [576, 1024],
  '3:2': [1024, 704],
  '2:3': [704, 1024],
};
let [W, H] = SIZES[aspect] ?? SIZES['4:3'];
if (!SIZES[aspect] && /^\d+:\d+$/.test(aspect)) {
  const [a, b] = aspect.split(':').map(Number);
  [W, H] = a >= b ? [1024, Math.round(1024 * b / a / 64) * 64] : [Math.round(1024 * a / b / 64) * 64, 1024];
}

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const typeFromBuffer = (buf) =>
  buf[0] === 0x89 && buf[1] === 0x50 ? 'image/png' : buf[8] === 0x57 && buf[9] === 0x45 ? 'image/webp' : 'image/jpeg';

/* ---------- РФ-провайдеры ---------- */

// FusionBrain (Сбер): Kandinsky 3.1, пара ключей X-Key / X-Secret, бесплатный тариф 100 запросов в месяц.
async function kandinsky(log) {
  const apiKey = process.env.KANDINSKY_API_KEY;
  const secretKey = process.env.KANDINSKY_SECRET_KEY;
  if (!apiKey || !secretKey) throw new Error('Нужны KANDINSKY_API_KEY и KANDINSKY_SECRET_KEY (fusionbrain.ai → раздел API → создать ключ и секрет)');
  const base = (process.env.KANDINSKY_BASE_URL || 'https://api-key.fusionbrain.ai').replace(/\/$/, '');
  const headers = { 'X-Key': `Key ${apiKey}`, 'X-Secret': `Secret ${secretKey}` };

  const plRes = await fetch(`${base}/key/api/v1/pipelines`, { headers, signal: AbortSignal.timeout(30_000) });
  if (!plRes.ok) throw new Error(`Kandinsky pipelines HTTP ${plRes.status}: ${(await plRes.text()).slice(0, 160)}`);
  const pipelines = await plRes.json();
  const pipeline = Array.isArray(pipelines) ? pipelines[0] : null;
  if (!pipeline?.id) throw new Error(`Kandinsky не вернул пайплайн: ${JSON.stringify(pipelines).slice(0, 160)}`);
  log(`  Kandinsky: ${[pipeline.name, pipeline.version].filter(Boolean).join(' ') || pipeline.id}`);

  const params = {
    type: 'GENERATE',
    style: 'DEFAULT',
    width: W,
    height: H,
    numImages: 1,
    generateParams: { query: fullPrompt },
  };
  if (negative) params.negativePromptDecoder = negative;

  const form = new FormData();
  form.append('pipeline_id', pipeline.id);
  form.append('params', JSON.stringify(params));
  const run = await fetch(`${base}/key/api/v1/pipeline/run`, { method: 'POST', headers, body: form, signal: AbortSignal.timeout(60_000) });
  const runData = await run.json().catch(() => ({}));
  if (!run.ok || !runData.uuid) throw new Error(`Kandinsky run HTTP ${run.status}: ${JSON.stringify(runData).slice(0, 200)}`);
  log('  Kandinsky: генерация…');

  const deadline = Date.now() + 6 * 60_000;
  for (;;) {
    await sleep(4000);
    const stRes = await fetch(`${base}/key/api/v1/pipeline/status/${runData.uuid}`, { headers, signal: AbortSignal.timeout(30_000) });
    const st = await stRes.json().catch(() => ({}));
    if (st.status === 'DONE') {
      let b64 = st.result?.files?.[0];
      if (!b64) throw new Error('Kandinsky: пустой результат');
      let type = null;
      const m = b64.match(/^data:(image\/[\w+.-]+);base64,(.*)$/s);
      if (m) { type = m[1]; b64 = m[2]; }
      const buf = Buffer.from(b64, 'base64');
      return { buf, type: type ?? typeFromBuffer(buf) };
    }
    if (st.status === 'FAIL') throw new Error(`Kandinsky отклонил запрос: ${st.errorDescription || st.errorCode || 'FAIL'}`);
    if (Date.now() > deadline) throw new Error('Kandinsky: таймаут 6 минут');
  }
}

// Yandex AI Studio: YandexART. Сервисный аккаунт, API-ключ (или IAM-токен) и folder_id.
async function yandexart(log) {
  const apiKey = process.env.YANDEX_API_KEY;
  const iam = process.env.YANDEX_IAM_TOKEN;
  const folder = process.env.YANDEX_FOLDER_ID;
  if ((!apiKey && !iam) || !folder) throw new Error('Нужны YANDEX_FOLDER_ID и YANDEX_API_KEY (или YANDEX_IAM_TOKEN) — Yandex AI Studio → сервисный аккаунт с ролью ai.languageModels.user');
  const auth = apiKey ? `Api-key ${apiKey}` : `Bearer ${iam}`;
  const base = (process.env.YANDEX_ART_URL || 'https://llm.api.cloud.yandex.net').replace(/\/$/, '');
  const headers = { Authorization: auth, 'Content-Type': 'application/json', 'x-folder-id': folder };
  const g = gcd(W, H);
  const body = {
    modelUri: `art://${folder}/yandex-art/latest`,
    generationOptions: {
      seed: String(seed % 2_147_483_647),
      aspectRatio: { widthRatio: String(W / g), heightRatio: String(H / g) },
    },
    messages: [{ weight: '1', text: fullPrompt }],
  };
  const r = await fetch(`${base}/foundationModels/v1/imageGenerationAsync`, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(60_000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.id) throw new Error(`YandexART HTTP ${r.status}: ${JSON.stringify(j).slice(0, 240)}`);
  log(`  YandexART: операция ${j.id}`);

  const deadline = Date.now() + 6 * 60_000;
  for (;;) {
    await sleep(3000);
    const pr = await fetch(`${base}/operations/${j.id}`, { headers: { Authorization: auth }, signal: AbortSignal.timeout(30_000) });
    const p = await pr.json().catch(() => ({}));
    if (p.error) throw new Error(`YandexART: ${p.error.message || JSON.stringify(p.error).slice(0, 200)}`);
    if (p.done) {
      const img = p.response?.image;
      if (!img) throw new Error(`YandexART: нет картинки в ответе: ${JSON.stringify(p).slice(0, 200)}`);
      const buf = Buffer.from(img, 'base64');
      return { buf, type: typeFromBuffer(buf) };
    }
    if (Date.now() > deadline) throw new Error('YandexART: таймаут 6 минут');
  }
}

// GigaChat (Сбер): OAuth по ключу авторизации, затем chat/completions с function_call: auto → <img src="uuid"> → /files/{uuid}/content.
async function gigachat(log) {
  const authKey = process.env.GIGACHAT_AUTH_KEY;
  if (!authKey) throw new Error('Нужен GIGACHAT_AUTH_KEY (developers.sber.ru → GigaChat API → ключ авторизации)');
  const base = (process.env.GIGACHAT_BASE_URL || 'https://api.giga.chat/v1').replace(/\/$/, '');
  const oauthUrl = process.env.GIGACHAT_OAUTH_URL || 'https://ngw.devices.sberbank.ru:9443/api/v2/oauth';
  const scope = process.env.GIGACHAT_SCOPE || 'GIGACHAT_API_PERS';

  const certHint = (e) => /certificate|self.signed|UNABLE_TO_VERIFY/i.test(String(e)) ? ' — TLS-сертификат: попробуй запустить «node --use-system-ca scripts/gen-image.mjs …»' : '';
  let oa, oj;
  try {
    oa = await fetch(oauthUrl, {
      method: 'POST',
      headers: { Authorization: `Basic ${authKey}`, RqUID: crypto.randomUUID(), 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams({ scope }),
      signal: AbortSignal.timeout(30_000),
    });
    oj = await oa.json().catch(() => ({}));
  } catch (e) {
    throw new Error(`GigaChat OAuth: ${e.cause?.code || e.message}${certHint(e)}`);
  }
  if (!oa.ok || !oj.access_token) throw new Error(`GigaChat OAuth HTTP ${oa.status}: ${JSON.stringify(oj).slice(0, 200)}`);
  const token = oj.access_token;
  const modelId = model || process.env.GIGACHAT_MODEL || 'GigaChat-2-Max';

  const chat = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      model: modelId,
      messages: [
        { role: 'system', content: 'Ты — иллюстратор научного журнала. По запросу пользователя вызови встроенную функцию text2image и сгенерируй одно изображение. Не задавай вопросов и не уточняй.' },
        { role: 'user', content: `Нарисуй: ${fullPrompt}` },
      ],
      function_call: 'auto',
    }),
    signal: AbortSignal.timeout(120_000),
  });
  const cj = await chat.json().catch(() => ({}));
  if (!chat.ok) throw new Error(`GigaChat HTTP ${chat.status}: ${JSON.stringify(cj).slice(0, 240)}`);
  const content = cj.choices?.[0]?.message?.content ?? '';
  const fileId = typeof content === 'string' ? content.match(/<img[^>]+src=["']([0-9a-f-]{36})["']/i)?.[1] : null;
  if (!fileId) throw new Error(`GigaChat не вернул картинку: ${String(content).slice(0, 200)}`);
  log(`  GigaChat: картинка ${fileId}`);

  const fr = await fetch(`${base}/files/${fileId}/content`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/jpg, image/*, */*' },
    signal: AbortSignal.timeout(60_000),
  });
  if (!fr.ok) throw new Error(`GigaChat файл HTTP ${fr.status}: ${(await fr.text()).slice(0, 160)}`);
  const ct = fr.headers.get('content-type') || '';
  if (ct.includes('json')) {
    const fj = await fr.json();
    const b64 = String(fj.content ?? fj.content_base64 ?? '').replace(/^data:image\/[\w+.-]+;base64,/, '');
    const buf = Buffer.from(b64, 'base64');
    return { buf, type: typeFromBuffer(buf) };
  }
  const buf = Buffer.from(await fr.arrayBuffer());
  return { buf, type: typeFromBuffer(buf) };
}

// Локальный Stable Diffusion (Automatic1111 / Forge с флагом --api). Работает без интернета.
async function local(log) {
  const base = (process.env.SD_URL || 'http://127.0.0.1:7860').replace(/\/$/, '');
  const steps = Number(flag('steps', '28'));
  log(`  Local SD: ${base} (${W}x${H}, ${steps} шагов)…`);
  const r = await fetch(`${base}/sdapi/v1/txt2img`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: fullPrompt,
      negative_prompt: negative,
      width: W,
      height: H,
      steps,
      cfg_scale: 6,
      sampler_name: 'DPM++ 2M',
      seed,
    }),
    signal: AbortSignal.timeout(10 * 60_000),
  });
  if (!r.ok) throw new Error(`Local SD HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = await r.json();
  const b64 = j.images?.[0];
  if (!b64) throw new Error('Local SD не вернул картинку (проверь, что запущен с --api)');
  const buf = Buffer.from(b64.replace(/^data:image\/[\w+.-]+;base64,/, ''), 'base64');
  return { buf, type: typeFromBuffer(buf) };
}

/* ---------- остальные провайдеры ---------- */

async function pollinations(log) {
  const u = new URL(`https://image.pollinations.ai/prompt/${encodeURIComponent(fullPrompt)}`);
  u.searchParams.set('width', String(W));
  u.searchParams.set('height', String(H));
  if (model) u.searchParams.set('model', model);
  u.searchParams.set('seed', String(seed));
  u.searchParams.set('nologo', 'true');
  if (negative) u.searchParams.set('negative_prompt', negative);

  let res = await fetch(u, { headers: { 'User-Agent': 'plain-science/0.1', Accept: 'image/*' }, signal: AbortSignal.timeout(120_000) });
  if (res.status === 402 || res.status === 429) {
    log('  лимит Pollinations (1 картинка / 45 сек) — жду 50 сек…');
    await sleep(50_000);
    res = await fetch(u, { headers: { 'User-Agent': 'plain-science/0.1', Accept: 'image/*' }, signal: AbortSignal.timeout(120_000) });
  }
  if (!res.ok) throw new Error(`Pollinations HTTP ${res.status}: ${(await res.text()).slice(0, 160)}`);
  return { buf: Buffer.from(await res.arrayBuffer()), type: res.headers.get('content-type') || 'image/jpeg' };
}

async function horde(log) {
  const key = process.env.HORDE_API_KEY || '0000000000'; // 0000000000 — публичный анонимный ключ
  const headers = { apikey: key, 'Client-Agent': 'plain-science:0.1:local', 'Content-Type': 'application/json' };
  // Сетевые сбои при опросе не должны создавать новое задание — повторяем запрос к тому же job id.
  const hget = async (url) => {
    let lastErr;
    for (let i = 0; i < 10; i++) {
      try {
        const r = await fetch(url, { headers, signal: AbortSignal.timeout(40_000) });
        if (r.status >= 500) throw new Error(`HTTP ${r.status}`);
        return await r.json();
      } catch (e) {
        lastErr = e;
        await sleep(6000);
      }
    }
    throw lastErr ?? new Error('сеть недоступна');
  };
  const models = model ? [model] : ['Flux.1-Schnell fp8 (Compact)', 'SDXL 1.0', 'AlbedoBase XL (SDXL)'];
  const res = await fetch('https://aihorde.net/api/v2/generate/async', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      prompt: fullPrompt,
      negative_prompt: negative,
      models,
      params: {
        width: W,
        height: H,
        steps: models[0].startsWith('Flux') ? 4 : 25,
        cfg_scale: models[0].startsWith('Flux') ? 1 : 6,
        sampler_name: 'k_euler',
        karras: true,
        seed: String(seed),
      },
      n: 1,
      r2: true,
      shared: false,
      slow_workers: true,
      censor_nsfw: true,
    }),
    signal: AbortSignal.timeout(40_000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.id) throw new Error(`Horde HTTP ${res.status}: ${JSON.stringify(data).slice(0, 240)}`);
  const id = data.id;
  log(`  Horde: задание ${id}`);
  const deadline = Date.now() + waitMinutes * 60_000;
  let lastLog = 0;
  for (;;) {
    await sleep(8000);
    const c = await hget(`https://aihorde.net/api/v2/generate/check/${id}`);
    if (c.faulted) throw new Error('Horde: задание отклонено (faulted)');
    if (c.done) {
      const s = await hget(`https://aihorde.net/api/v2/generate/status/${id}`);
      const gen = s.generations?.[0];
      if (!gen?.img) throw new Error(`Horde не вернул картинку: ${JSON.stringify(s).slice(0, 240)}`);
      const buf = gen.img.startsWith('http')
        ? Buffer.from(await (await fetch(gen.img, { signal: AbortSignal.timeout(120_000) })).arrayBuffer())
        : Buffer.from(gen.img, 'base64');
      return { buf, type: typeFromBuffer(buf) };
    }
    if (Date.now() > deadline) throw new Error(`Horde: не дождались за ${waitMinutes} мин (позиция ${c.queue_position}, осталось ~${c.wait_time} сек)`);
    if (Date.now() - lastLog > 60_000) {
      log(`  Horde: в очереди ${c.queue_position ?? '?'}, ждать ещё ~${Math.round((c.wait_time ?? 0) / 60)} мин…`);
      lastLog = Date.now();
    }
  }
}

async function gemini() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('Нужен GEMINI_API_KEY (https://aistudio.google.com/apikey)');
  const m = model || 'gemini-2.5-flash-image';
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${key}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: fullPrompt }] }],
      generationConfig: { responseModalities: ['IMAGE'] },
    }),
    signal: AbortSignal.timeout(180_000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}: ${JSON.stringify(data).slice(0, 240)}`);
  const part = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData || p.inline_data);
  const inline = part?.inlineData ?? part?.inline_data;
  if (!inline) throw new Error(`Gemini не вернул картинку: ${JSON.stringify(data).slice(0, 240)}`);
  return { buf: Buffer.from(inline.data, 'base64'), type: inline.mimeType ?? inline.mime_type ?? 'image/png' };
}

async function hf() {
  const token = process.env.HF_TOKEN;
  if (!token) throw new Error('Нужен HF_TOKEN (https://huggingface.co/settings/tokens; права: Make calls to Inference Providers)');
  // На hf-inference из text-to-image сейчас живёт только SD3-medium; FLUX отдаётся через fal-ai / replicate и требует кредитов/Pro.
  const m = model || 'stabilityai/stable-diffusion-3-medium-diffusers';
  const steps = m.includes('FLUX') ? 4 : 28;
  const res = await fetch(`https://router.huggingface.co/hf-inference/models/${m}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'image/*' },
    body: JSON.stringify({ inputs: fullPrompt, parameters: { width: W, height: H, num_inference_steps: steps, guidance_scale: 7 } }),
    signal: AbortSignal.timeout(180_000),
  });
  const type = res.headers.get('content-type') || '';
  if (!res.ok) {
    const body = await res.text();
    if (res.status === 402) throw new Error('HF: у бесплатного аккаунта нет кредитов Inference Providers (нужен PRO или предоплаченные кредиты). Токен при этом годится для скачивания моделей и локальной генерации');
    if (res.status === 410) throw new Error(`HF HTTP 410: модель «${m}» больше не обслуживается провайдером hf-inference: ${body.slice(0, 140)}`);
    throw new Error(`HF HTTP ${res.status}: ${body.slice(0, 200)}`);
  }
  if (!type.startsWith('image/')) throw new Error(`HF вернул не картинку: ${(await res.text()).slice(0, 200)}`);
  return { buf: Buffer.from(await res.arrayBuffer()), type };
}

async function cloudflare() {
  const acc = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!acc || !token) throw new Error('Нужны CLOUDFLARE_ACCOUNT_ID и CLOUDFLARE_API_TOKEN');
  const m = model || '@cf/black-forest-labs/flux-1-schnell';
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${acc}/ai/run/${m}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: fullPrompt, steps: 4, width: W, height: H }),
    signal: AbortSignal.timeout(180_000),
  });
  const type = res.headers.get('content-type') || '';
  if (!res.ok) throw new Error(`Cloudflare HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  if (type.startsWith('image/')) return { buf: Buffer.from(await res.arrayBuffer()), type };
  const data = await res.json().catch(() => ({}));
  const b64 = data.result?.image;
  if (!b64) throw new Error(`Cloudflare не вернул картинку: ${JSON.stringify(data).slice(0, 240)}`);
  return { buf: Buffer.from(b64, 'base64'), type: 'image/jpeg' };
}

/* ---------- запуск ---------- */
const runners = { kandinsky, yandexart, gigachat, local, pollinations, horde, gemini, hf, cloudflare };
const run = runners[provider];
if (!run) {
  console.error(`Неизвестный провайдер: ${provider}. Доступны: ${Object.keys(runners).join(', ')}`);
  process.exit(1);
}

console.log(`Генерирую (${provider}, ${W}x${H}, seed ${seed})…`);
// Задания с очередью / локальные не повторяем целиком, чтобы не создавать дубли в очереди.
const attempts = provider === 'pollinations' ? 1 : provider === 'horde' || provider === 'local' ? 1 : 2;
let result;
for (let attempt = 1; attempt <= attempts; attempt++) {
  try {
    result = await run((msg) => console.log(msg));
    break;
  } catch (err) {
    console.error(`  попытка ${attempt}: ${err.message}`);
    if (attempt === attempts) process.exit(1);
    await sleep(4000 * attempt);
  }
}

const extFromType = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }[result.type.split(';')[0]] ?? '.png';
let outPath = out;
if (!path.extname(outPath)) outPath += extFromType;

await fs.mkdir(path.dirname(outPath), { recursive: true });
await fs.writeFile(outPath, result.buf);
console.log(`Готово: ${outPath} (${(result.buf.length / 1024).toFixed(0)} КБ, ${result.type})`);
console.log(`seed: ${seed}`);

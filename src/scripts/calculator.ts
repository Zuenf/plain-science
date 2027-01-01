// Логика калькулятора тренировки (компонент TrainingCalculator.astro).
// Шкалы-индикаторы: минимум, рабочая зона и метка режима.
(() => {
  const root = document.querySelector('[data-calc]');
  if (!root) return;

  const q = (sel) => root.querySelector(sel);
  const qa = (sel) => Array.from(root.querySelectorAll(sel));

  const setsEl = q('[data-prop="sets"]');
  const repsEl = q('[data-prop="reps"]');
  const loadEl = q('[data-prop="load"]');
  const restEl = q('[data-prop="rest"]');
  const expEl = q('[data-profile="exp"]');
  const ageEl = q('[data-profile="age"]');
  const outSets = q('[data-out="sets"]');
  const outReps = q('[data-out="reps"]');
  const outLoad = q('[data-out="load"]');
  const outRest = q('[data-out="rest"]');
  const timeEl = q('[data-time]');
  const verdictEl = q('[data-verdict]');
  const hintEl = q('[data-hint]');
  const statusEl = q('[data-save-status]');
  const shareBtn = q('[data-share]');
  const resetBtn = q('[data-reset]');
  const wEl = q('[data-onerm-weight]');
  const rEl = q('[data-onerm-reps]');
  const applyEl = q('[data-onerm-apply]');
  const onermOut = q('[data-onerm-out]');
  const repsTicksEl = q('[data-ticks="reps"]');

  const STORAGE_KEY = 'plain-science:calc:trenirovki:v4';
  const FALLBACK_KEYS = [
    'easy-since:calc:trenirovki:v4',
    'plain-science:calc:trenirovki:v3',
    'easy-since:calc:trenirovki:v3',
  ];
  const URL_KEYS = ['sets', 'reps', 'load', 'rest', 'exp', 'age'];

  const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
  const bell = (x, mu, sigma) => Math.exp(-((x - mu) ** 2) / (2 * sigma * sigma));

  // Формула Эпли: 1ПМ = вес × (1 + повторы / 30) → максимум повторов для доли от 1ПМ.
  const maxRepsForLoad = (p) => Math.max(1, Math.min(30, Math.round(30 * (100 / p - 1))));

  // Насыщение по недельным подходам; 20 подходов — верх рабочего диапазона (= 1).
  const satAtRef = (s, k) => (s / (s + k)) / (20 / (20 + k));

  const QUALITIES = [
    {
      id: 'sila',
      name: 'Сила',
      advice: '80–90% 1ПМ, 3–6 повторов, 2–5 минут отдыха и полная амплитуда.',
    },
    {
      id: 'gip',
      name: 'Объём мышц',
      advice: '10–20 подходов на группу в неделю, 6–15 повторов, 1–3 повтора в запасе; отказ не обязателен.',
    },
    {
      id: 'end',
      name: 'Выносливость',
      advice: '40–60% 1ПМ, 15–25 повторов и короткий отдых; силовая выносливость растёт от объёма повторов.',
    },
  ];

  function compute(s, r, p, rest, profile) {
    if (s <= 0) return { sila: 0, gip: 0, end: 0, cost: 0 };

    const maxReps = maxRepsForLoad(p);
    const e = clamp(r / maxReps, 0, 1); // близость к отказу при данной нагрузке

    const stageK = profile.exp === 'novice' ? 0.78 : 1;
    const ageK = profile.age === 'senior' ? 0.9 : 1;
    const km = stageK * ageK;

    // Сила: тяжёлая нагрузка — главный рычаг (ACSM 2026; Carvalho 2022),
    // но умеренные и лёгкие нагрузки с работой близко к отказу тоже дают вклад.
    const ls = 0.55 + 0.45 * bell(p, 88, 22);
    // Гипертрофия: при равном объёме нагрузка не главный фактор (ACSM 2026; Carvalho 2022).
    // Специфика создаётся объёмом подходов и близостью к отказу, а не «идеальным» весом.
    const lh = 1;
    // Силовая выносливость: умеренно-лёгкая нагрузка и много повторов (ACSM 2009; Hammert 2025).
    const le = 0.35 + 0.65 * bell(p, 50, 24);

    // Близость к отказу: для силы почти не важна (Robinson 2024),
    // для гипертрофии — умеренно, для выносливости важнее число повторов.
    const effS = 0.35 + 0.65 * e;
    const effH = 0.3 + 0.7 * e;
    const effE = 0.85 + 0.15 * e;

    // Мягкие поправки на специфику повторов: без жёстких «окон»,
    // чтобы лёгкая нагрузка с 25–30 повторами не обнуляла гипертрофию.
    const rs = 0.75 + 0.25 * bell(r, 5, 10);
    const rh = 0.65 + 0.35 * Math.min(1, r / 6);
    const re = 0.08 + 0.92 * clamp((r - 2) / 18, 0, 1);

    // Объём подходов: убывающая отдача; у силы насыщение раньше, у гипертрофии — позже.
    const ss = satAtRef(s, 6 * km);
    const sh = satAtRef(s, 10 * km);
    const se = satAtRef(s, 8 * km);

    // Отдых: 3–5 минут для силы (de Salles 2009), для мышц важен в основном
    // через сохранение объёма нагрузки — штрафуем только совсем короткие паузы.
    const restS = clamp(0.6 + (0.4 * (rest - 30)) / 150, 0.6, 1);
    const restH = rest >= 60 ? 1 : 0.8 + (0.2 * (rest - 30)) / 30;
    const restE = rest <= 90 ? 1 : Math.max(0.82, 1 - (rest - 90) / 600);

    let sila = 100 * ls * effS * rs * ss * restS;
    let gip = 100 * lh * effH * rh * sh * restH;
    let end = 100 * le * effE * re * se * restE;

    // Ненулевая работа не может дать строго нулевой стимул: минимальный фон есть всегда.
    sila = Math.max(sila, 3);
    gip = Math.max(gip, 3);
    end = Math.max(end, 3);

    // Цена восстановления: условный индекс нагрузки на восстановление.
    const intensity = p / 70;
    const setLoad = 0.25 + 0.23 * r * intensity;
    let cost = 4 + (p - 30) * 0.2 + s * setLoad;
    if (profile.exp === 'novice' && s > 12) cost += (s - 12) * 0.55;
    if (profile.age === 'senior' && s > 14) cost += (s - 14) * 1.0;

    return { sila: clamp(sila), gip: clamp(gip), end: clamp(end), cost: clamp(cost) };
  }

  function fmtRest(rest) {
    return rest >= 120 ? (rest % 60 === 0 ? rest / 60 : (rest / 60).toFixed(1).replace('.', ',')) + ' мин' : rest + ' с';
  }

  function fmtNum(n, digits = 1) {
    return Number(n.toFixed(digits)).toString().replace('.', ',');
  }

  function clearPreset() {
    qa('[data-preset]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
  }

  function updateRepsLimit(maxReps) {
    if (Number(repsEl.max) !== maxReps) {
      repsEl.max = String(maxReps);
      if (repsTicksEl) {
        const count = Math.min(4, maxReps);
        const vals = [];
        for (let i = 0; i < count; i++) {
          vals.push(Math.round(1 + ((maxReps - 1) * i) / Math.max(1, count - 1)));
        }
        repsTicksEl.innerHTML = Array.from(new Set(vals))
          .map((v) => '<span>' + v + '</span>')
          .join('');
      }
    }
    if (Number(repsEl.value) > maxReps) repsEl.value = String(maxReps);
  }

  function render() {
    const s = Number(setsEl.value);
    const p = Number(loadEl.value);
    const maxReps = maxRepsForLoad(p);
    updateRepsLimit(maxReps);
    const r = Number(repsEl.value);
    const rest = Number(restEl.value);
    outSets.textContent = String(s);
    outReps.textContent = String(r);
    outLoad.textContent = p + '% 1ПМ';
    outRest.textContent = fmtRest(rest);

    // Заливка трека ползунка следует за значением
    const setFill = (el, min, max) => {
      const ratio = max === min ? 1 : (Number(el.value) - min) / (max - min);
      const pct = clamp(ratio, 0, 1) * 100;
      el.style.setProperty('--val', pct.toFixed(1) + '%');
    };
    setFill(setsEl, 0, 30);
    setFill(repsEl, 1, maxReps);
    setFill(loadEl, 30, 100);
    setFill(restEl, 30, 300);

    const profile = { exp: expEl.value, age: ageEl.value };
    const scores = compute(s, r, p, rest, profile);

    // Оценка времени: 3 секунды на повтор + отдых между подходами (s − 1), без разминки
    const weeklyMin = s > 0 ? Math.round((s * r * 3 + Math.max(0, s - 1) * rest) / 60) : 0;
    if (timeEl) {
      timeEl.textContent = s > 0
        ? '≈ ' + weeklyMin + ' мин в неделю на эту группу — оценка без разминки (3 с на повтор + отдых)'
        : 'Подходов пока нет — время не считается.';
    }

    const empty = s <= 0;
    const labels = {
      sila: 'Сила',
      gip: 'Объём мышц',
      end: 'Силовая выносливость',
      cost: 'Цена восстановления',
    };
    ['sila', 'gip', 'end', 'cost'].forEach((key) => {
      const val = Math.round(scores[key]);
      const out = q('[data-score="' + key + '"]');
      const bar = q('[data-bar="' + key + '"]');
      const marker = q('[data-marker="' + key + '"]');
      const track = q('[data-track="' + key + '"]');
      if (out) out.textContent = empty ? '—' : '≈ ' + val;
      if (bar) bar.dataset.empty = empty ? 'true' : 'false';
      if (marker) marker.style.setProperty('--pos', String(clamp(val / 100, 0, 1)));
      if (track) {
        track.setAttribute('aria-valuenow', String(empty ? 0 : val));
        track.setAttribute(
          'aria-valuetext',
          empty
            ? 'Нет стимула'
            : labels[key] + ': условный индекс ' + val + ' из 100'
        );
      }
    });

    const top = QUALITIES.slice().sort((a, b) => scores[b.id] - scores[a.id])[0];
    const best = Math.round(scores[top.id]);
    const hasTop = s > 0 && best >= 25;

    let verdict;
    if (s === 0) {
      verdict = 'Подходов нет — стимула тоже. Добавьте хотя бы 4–6 подходов в неделю.';
    } else if (best >= 70) {
      verdict = 'Сильнее всего отзывается «' + top.name + '» — ≈' + best + ', режим в рабочей зоне шкалы.';
    } else if (best >= 35) {
      verdict = 'Заметнее всего режим работает на «' + top.name + '» — ≈' + best + '; до рабочей зоны можно добрать нагрузкой или объёмом.';
    } else {
      verdict = 'Стимул пока минимальный для всех целей (лучшая — «' + top.name + '», ≈' + best + '). Это не ноль, но пользу легко усилить.';
    }
    verdictEl.textContent = verdict;

    const hints = [];
    if (hasTop) hints.push('<strong>' + top.name + '.</strong> ' + top.advice);
    if (s > 0) {
      if (profile.exp !== 'novice' && s < 10) {
        hints.push('С опытом первых подходов уже мало: рабочий диапазон для роста обычно выше — 12–20 подходов на группу в неделю.');
      }
      if (profile.age === 'senior') {
        hints.push('60+: 8–14 подходов на группу и 2 занятия в неделю — уже рабочий ориентир; после 15 подходов цена восстановления растёт быстрее. Сила хорошо отвечает на 70–85% 1ПМ.');
      }
    }

    // Согласованность «вес ↔ повторы»: максимум повторов уже задан формулой Эпли,
    // подсказываем, если на лёгком весе выбрано слишком мало повторов.
    const possible = maxReps;
    if (s > 0 && p <= 70 && r <= 5 && r < possible) {
      hints.push('Нагрузка ' + p + '% 1ПМ обычно позволяет сделать до ' + possible + ' повторов: ' + r + ' — мало для стимула. Поднимите вес или добавьте повторы.');
    }
    if (s > 0 && p <= 50 && r >= 15 && scores.gip >= 50) {
      hints.push('На лёгкой нагрузке мышцы растут не хуже, если подход близок к отказу: оставляйте 1–3 повтора в запасе, а не работайте «вполсилы».');
    }
    if (scores.cost > 72) {
      hints.push('Цена восстановления высокая: такой объём и тяжесть трудно восстанавливать. Снизьте число подходов, повторов или нагрузку.');
    }
    if (s > 0 && p >= 75 && rest < 120) {
      hints.push('Для тяжёлых подходов пауза меньше 2 минут часто снижает качество следующих подходов: добавьте отдых до 2–5 минут или чуть снизьте вес.');
    }
    hintEl.innerHTML = hints.map((h) => '<span>' + h + '</span>').join('');

    qa('[data-link]').forEach((a) => {
      const on = hasTop && a.dataset.link === top.id;
      a.setAttribute('data-recommended', on ? 'true' : 'false');
    });
  }

  /* ---------- Состояние: ссылка и localStorage ---------- */

  function hasValue(v) {
    return v !== null && v !== undefined && v !== '';
  }

  function snap(v, fallback, lo, hi, step) {
    if (!hasValue(v)) return fallback;
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(lo, Math.min(hi, Math.round(n / step) * step));
  }

  function normalizeState(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const load = snap(src.load, 70, 30, 100, 5);
    const maxReps = maxRepsForLoad(load);
    return {
      sets: snap(src.sets, 10, 0, 30, 1),
      reps: Math.min(snap(src.reps, 8, 1, 30, 1), maxReps),
      load,
      rest: snap(src.rest, 90, 30, 300, 15),
      exp: src.exp === 'exp' ? 'exp' : 'novice',
      age: src.age === 'senior' ? 'senior' : 'adult',
    };
  }

  function readStateFromDom() {
    return normalizeState({
      sets: setsEl.value,
      reps: repsEl.value,
      load: loadEl.value,
      rest: restEl.value,
      exp: expEl.value,
      age: ageEl.value,
    });
  }

  function applyState(state) {
    loadEl.value = String(state.load);
    updateRepsLimit(maxRepsForLoad(state.load));
    repsEl.value = String(state.reps);
    setsEl.value = String(state.sets);
    restEl.value = String(state.rest);
    expEl.value = state.exp;
    ageEl.value = state.age;
    clearPreset();
    render();
  }

  function stateToParams(state) {
    const p = new URLSearchParams();
    p.set('sets', String(state.sets));
    p.set('reps', String(state.reps));
    p.set('load', String(state.load));
    p.set('rest', String(state.rest));
    p.set('exp', state.exp);
    p.set('age', state.age);
    return p;
  }

  function syncUrl() {
    const state = readStateFromDom();
    const u = new URL(window.location.href);
    u.search = stateToParams(state).toString();
    try {
      history.replaceState(history.state, '', u);
    } catch {}
  }

  function writeStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(readStateFromDom()));
    } catch {}
  }

  function persist() {
    writeStorage();
    syncUrl();
  }

  function loadInitial() {
    const params = new URLSearchParams(window.location.search);
    if (URL_KEYS.some((key) => params.has(key))) {
      return normalizeState({
        sets: params.get('sets'),
        reps: params.get('reps'),
        load: params.get('load'),
        rest: params.get('rest'),
        exp: params.get('exp'),
        age: params.get('age'),
      });
    }
    try {
      for (const key of [STORAGE_KEY].concat(FALLBACK_KEYS)) {
        const saved = localStorage.getItem(key);
        if (saved) return normalizeState(JSON.parse(saved));
      }
    } catch {}
    return normalizeState({});
  }

  /* ---------- Калькулятор 1ПМ ---------- */

  function calcOnerm() {
    const w = parseFloat(String(wEl.value).replace(',', '.'));
    const rawR = Number(rEl.value);
    const valid = Number.isFinite(w) && w > 0 && w <= 500 && Number.isFinite(rawR) && rawR >= 1;
    if (!valid) {
      applyEl.disabled = true;
      applyEl.textContent = 'В нагрузку';
      delete applyEl.dataset.pct;
      onermOut.textContent = 'Введите рабочий вес и число повторов — покажем оценку 1ПМ и долю этого веса от 1ПМ.';
      return;
    }
    const rFloat = Math.round(rawR);
    const r = Math.max(1, Math.min(30, rFloat));
    const onerm = w * (1 + r / 30);
    const rawPct = (w / onerm) * 100;
    const pct = snap(rawPct, 70, 30, 100, 5);
    applyEl.disabled = false;
    applyEl.dataset.pct = String(pct);
    applyEl.textContent = 'Подставить ' + pct + '%';
    let text = '1ПМ ≈ <strong>' + fmtNum(onerm) + ' кг</strong> · рабочий вес — <strong>' + fmtNum(rawPct) + '%</strong> 1ПМ';
    if (rawR > 15) text += ' · больше 15 повторов — оценка Эпли очень грубая';
    else if (rawR > 10) text += ' · на 10+ повторах оценка грубее';
    if (rawPct < 30) text += ' · ниже 30% калькулятор не считает — подставим 30%';
    onermOut.innerHTML = text + '.';
  }

  function calcHint() {
    statusEl.textContent = 'Нагрузка обновлена: ' + loadEl.value + '% 1ПМ.';
  }

  wEl.addEventListener('input', calcOnerm);
  rEl.addEventListener('input', calcOnerm);
  applyEl.addEventListener('click', () => {
    const pct = Number(applyEl.dataset.pct);
    if (!pct) return;
    loadEl.value = String(pct);
    clearPreset();
    render();
    persist();
    calcHint();
  });

  /* ---------- Пресеты и обработчики ---------- */

  // Готовые режимы: подходы, повторы, % 1ПМ, отдых (с)
  const presets = {
    sila: [10, 4, 85, 180],
    gip: [16, 10, 70, 90],
    end: [10, 20, 50, 45],
    defaults: [10, 8, 70, 90],
  };
  qa('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = presets[btn.dataset.preset];
      if (!preset) return;
      loadEl.value = String(preset[2]);
      const maxReps = maxRepsForLoad(preset[2]);
      updateRepsLimit(maxReps);
      setsEl.value = String(preset[0]);
      repsEl.value = String(Math.min(preset[1], maxReps));
      restEl.value = String(preset[3]);
      clearPreset();
      btn.setAttribute('aria-pressed', 'true');
      render();
      persist();
      statusEl.textContent = 'Применён пресет «' + btn.textContent.trim() + '».';
    });
  });

  [setsEl, repsEl, loadEl, restEl].forEach((el) =>
    el.addEventListener('input', () => {
      clearPreset();
      render();
      persist();
    })
  );
  [expEl, ageEl].forEach((el) =>
    el.addEventListener('change', () => {
      render();
      persist();
    })
  );

  resetBtn.addEventListener('click', () => {
    const state = normalizeState({});
    applyState(state);
    try {
      localStorage.removeItem(STORAGE_KEY);
      FALLBACK_KEYS.forEach((key) => localStorage.removeItem(key));
    } catch {}
    const u = new URL(window.location.href);
    u.search = '';
    try {
      history.replaceState(history.state, '', u);
    } catch {}
    wEl.value = '';
    rEl.value = '8';
    calcOnerm();
    statusEl.textContent = 'Настройки сброшены полностью.';
  });

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {}
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }

  shareBtn.addEventListener('click', async () => {
    syncUrl();
    writeStorage();
    const ok = await copyText(window.location.href);
    statusEl.textContent = ok
      ? 'Ссылка с настройками скопирована.'
      : 'Ссылка в адресной строке уже с настройками — скопируйте её.';
  });

  const initial = loadInitial();
  applyState(initial);
  writeStorage();
  calcOnerm();
})();

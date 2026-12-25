// Логика калькулятора тренировки (компонент TrainingCalculator.astro).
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

    const STORAGE_KEY = 'plain-science:calc:trenirovki:v3';
    const LEGACY_STORAGE_KEY = 'easy-since:calc:trenirovki:v3';
    const URL_KEYS = ['sets', 'reps', 'load', 'rest', 'exp', 'age'];

    const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
    const bell = (x, mu, sigma) => Math.exp(-((x - mu) ** 2) / (2 * sigma * sigma));

    // Формула Эпли: 1ПМ = вес × (1 + повторы / 30) → максимум повторов для доли от 1ПМ.
    const maxRepsForLoad = (p) => Math.max(1, Math.min(30, Math.round(30 * (100 / p - 1))));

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
      const stageK = profile.exp === 'novice' ? 0.78 : 1;
      const ageK = profile.age === 'senior' ? 0.9 : 1;
      const km = stageK * ageK;

      // Сила: тяжёлая нагрузка, мало повторов, объём с убывающей отдачей, длинный отдых
      const ls = 0.15 + 0.85 * bell(p, 88, 14);
      const rs = Math.max(0.04, bell(r, 4, 4.5));
      const ss = s / (s + 6 * km) / 0.833;
      // de Salles 2009: 3–5 минут; короче 2 минут качество следующих подходов падает
      const restS = clamp(0.6 + (0.4 * (rest - 30)) / 120, 0.6, 1);
      let sila = 100 * ls * rs * ss * restS;

      // Объём мышц: широкая зона нагрузки, средние повторы, главный рычаг — недельные подходы.
      // Longo 2020: при равном объёме нагрузки пауза почти не важна; штрафуем только совсем короткую.
      const lh = 0.25 + 0.75 * bell(p, 72, 26);
      const rh = Math.max(0.04, bell(r, 11, 7));
      const sh = s / (s + 10 * km) / 0.75;
      const restH = rest >= 60 ? 1 : 0.85 + (0.15 * (rest - 30)) / 30;
      let gip = 100 * lh * rh * sh * restH;

      // Силовая выносливость: умеренный вес, много повторов; короткий отдых уместнее
      const le = 0.15 + 0.85 * bell(p, 50, 18);
      const re = Math.max(0.04, bell(r, 20, 9));
      const se = s / (s + 8 * km) / 0.789;
      const restE = rest <= 90 ? 1 : Math.max(0.82, 1 - (rest - 90) / 600);
      let end = 100 * le * re * se * restE;

      // Цена восстановления: базовый фон + вклад каждого подхода (тяжесть × число повторов)
      // + цена высокой нагрузки. Один повтор на подходе почти не добавляет объёма,
      // поэтому максимум подходов с минимумом повторов не даёт огромной цены.
      let cost = 0;
      if (s > 0) {
        const intensity = p / 70;
        const setLoad = 0.25 + 0.23 * r * intensity;
        cost = 4 + (p - 30) * 0.2 + s * setLoad;
        // Новичку высокий объём даётся дороже; после 60 лет порог восстановления ниже.
        if (profile.exp === 'novice' && s > 12) cost += (s - 12) * 0.55;
        if (profile.age === 'senior' && s > 14) cost += (s - 14) * 1.0;
      }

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

      // Оценка времени: 3 секунды на повтор + отдых между подходами, без разминки
      const weeklyMin = Math.round((s * (r * 3 + rest)) / 60);
      if (timeEl) {
        timeEl.textContent = s > 0
          ? '≈ ' + weeklyMin + ' мин в неделю на эту группу — оценка без разминки (3 с на повтор + отдых)'
          : 'Подходов пока нет — время не считается.';
      }

      ['sila', 'gip', 'end', 'cost'].forEach((key) => {
        const val = Math.round(scores[key]);
        const out = q('[data-score="' + key + '"]');
        const fill = q('[data-fill="' + key + '"]');
        if (out) out.textContent = String(val);
        if (fill) fill.style.width = val + '%';
      });

      const top = QUALITIES.slice().sort((a, b) => scores[b.id] - scores[a.id])[0];
      const best = Math.round(scores[top.id]);
      const hasTop = s > 0 && best >= 25;

      let verdict;
      if (s === 0) {
        verdict = 'Подходов нет — стимула тоже. Добавьте хотя бы 4–6 подходов в неделю.';
      } else if (!hasTop) {
        verdict = 'Пока режим не попадает в оптимум ни для одной цели (лучшая — «' + top.name + '», ' + best + ' из 100). Попробуйте пресет или подсказки ниже.';
      } else {
        verdict = 'Сильнее всего отзывается «' + top.name + '» — ' + best + ' из 100.';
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
        const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
        if (saved) return normalizeState(JSON.parse(saved));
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
      const r = Math.max(1, Math.min(15, Math.round(rawR)));
      const onerm = w * (1 + r / 30);
      const rawPct = (w / onerm) * 100;
      const pct = snap(rawPct, 70, 30, 100, 5);
      applyEl.disabled = false;
      applyEl.dataset.pct = String(pct);
      applyEl.textContent = 'Подставить ' + pct + '%';
      let text = '1ПМ ≈ <strong>' + fmtNum(onerm) + ' кг</strong> · рабочий вес — <strong>' + fmtNum(rawPct) + '%</strong> 1ПМ';
      if (rawR > 15) text += ' · больше 15 повторов — оценка грубее';
      else if (rawR > 12) text += ' · на 13+ повторах оценка грубее';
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
      base: [10, 8, 70, 90],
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
        localStorage.removeItem(LEGACY_STORAGE_KEY);
      } catch {}
      const u = new URL(window.location.href);
      u.search = '';
      try {
        history.replaceState(history.state, '', u);
      } catch {}
      wEl.value = '';
      rEl.value = '8';
      calcOnerm();
      statusEl.textContent = 'Настройки сброшены к базовым.';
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

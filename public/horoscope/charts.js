/* ============================================================
   Графики (чистый SVG, без библиотек) + тултипы
   ============================================================ */
const NS = "http://www.w3.org/2000/svg";
/* Цвета задаются классами в styles.css и меняются вместе с темой */
const VCLASS = { contra: "fill-contra", pro: "fill-pro", mechanism: "fill-mech" };
const SEGCLASS = { contra: "seg-contra", pro: "seg-pro", mechanism: "seg-mech" };
const VRU = { contra: "Против", pro: "За", mechanism: "Механизм" };

function esc(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function nfmt(n) { return Number(n).toLocaleString("ru-RU"); }
function s(tag, attrs, text) {
  const el = document.createElementNS(NS, tag);
  if (attrs) for (const k in attrs) if (attrs[k] !== null && attrs[k] !== undefined) el.setAttribute(k, attrs[k]);
  if (text !== undefined) el.textContent = text;
  return el;
}
function svgRoot(w, h) {
  return s("svg", { viewBox: `0 0 ${w} ${h}`, width: "100%", role: "img" });
}
function bindTip(el, html) {
  const tip = document.getElementById("tooltip");
  if (!tip) return;
  const move = (e) => {
    const r = tip.getBoundingClientRect();
    let x = e.clientX, y = e.clientY - 16;
    x = Math.max(r.width / 2 + 8, Math.min(window.innerWidth - r.width / 2 - 8, x));
    y = Math.max(r.height + 12, y);
    tip.style.left = x + "px"; tip.style.top = y + "px";
  };
  el.addEventListener("mouseenter", (e) => { tip.innerHTML = html; tip.classList.add("show"); move(e); });
  el.addEventListener("mousemove", move);
  el.addEventListener("mouseleave", () => tip.classList.remove("show"));
}
function cpy(p) { return p.citesOA / Math.max(1, 2026.9 - p.year); }

/* ---------- Donut в герое ---------- */
function drawDonut() {
  const svg = document.getElementById("donut");
  if (!svg) return;
  const counts = { contra: 0, pro: 0, mechanism: 0 };
  PAPERS.forEach(p => counts[p.verdict]++);
  const total = PAPERS.length, cx = 110, cy = 110, r = 76, C = 2 * Math.PI * r, gap = 4;
  svg.replaceChildren();
  svg.appendChild(s("circle", { cx, cy, r, fill: "none", "stroke-width": 20, class: "donut-track" }));
  let offset = 0, delay = 0;
  ["contra", "pro", "mechanism"].forEach(k => {
    const frac = counts[k] / total;
    const len = Math.max(0, C * frac - gap);
    const c = s("circle", {
      cx, cy, r, fill: "none", class: SEGCLASS[k], "stroke-width": 20, "stroke-linecap": "round",
      "stroke-dasharray": `${len} ${C - len}`, "stroke-dashoffset": -offset,
      transform: `rotate(-90 ${cx} ${cy})`
    });
    c.style.opacity = "0";
    c.style.transition = `opacity .6s ease ${delay}ms`;
    svg.appendChild(c);
    requestAnimationFrame(() => { c.style.opacity = "1"; });
    offset += C * frac; delay += 160;
  });
}

/* ---------- 1. Цитирования: OpenAlex vs Crossref ---------- */
function drawCitations() {
  const host = document.getElementById("chartCitations");
  if (!host) return;
  host.replaceChildren();
  const data = [...PAPERS].sort((a, b) => b.citesOA - a.citesOA);
  const W = 980, rowH = 30, m = { l: 186, r: 92, t: 32, b: 22 };
  const H = m.t + m.b + data.length * rowH, max = 220, plotW = W - m.l - m.r;
  const svg = svgRoot(W, H);

  svg.appendChild(s("rect", { x: m.l, y: 8, width: 10, height: 10, rx: 2, class: "fill-contra" }));
  svg.appendChild(s("text", { x: m.l + 16, y: 17, class: "grid-label" }, "OpenAlex"));
  svg.appendChild(s("rect", { x: m.l + 100, y: 8, width: 10, height: 10, rx: 2, class: "fill-pro" }));
  svg.appendChild(s("text", { x: m.l + 116, y: 17, class: "grid-label" }, "Crossref"));
  svg.appendChild(s("text", { x: W - m.r, y: 17, class: "grid-label", "text-anchor": "end" }, "цитирований"));

  [0, 50, 100, 150, 200].forEach(t => {
    const x = m.l + (t / max) * plotW;
    svg.appendChild(s("line", { x1: x, x2: x, y1: m.t - 6, y2: H - m.b, class: t === 0 ? "axis-line" : "tick-line" }));
    svg.appendChild(s("text", { x, y: H - m.b + 15, class: "grid-label", "text-anchor": "middle" }, String(t)));
  });

  data.forEach((p, i) => {
    const y = m.t + i * rowH;
    svg.appendChild(s("text", { x: m.l - 10, y: y + 13, class: "cat-label", "text-anchor": "end" }, `${p.short} · ${p.year}`));
    const wOA = Math.max(2, (p.citesOA / max) * plotW);
    svg.appendChild(s("rect", { x: m.l, y: y + 2, width: wOA, height: 9, rx: 2.5, class: "fill-contra", opacity: 0.92 }));
    svg.appendChild(s("text", { x: m.l + wOA + 6, y: y + 10, class: "bar-label" }, String(p.citesOA)));
    if (p.citesCR !== null && p.citesCR !== undefined && p.citesCR > 0) {
      const wCR = Math.max(2, (p.citesCR / max) * plotW);
      svg.appendChild(s("rect", { x: m.l, y: y + 13, width: wCR, height: 8, rx: 2.5, class: "fill-pro", opacity: 0.9 }));
      svg.appendChild(s("text", { x: m.l + wCR + 6, y: y + 20.5, class: "bar-label fill-pro" }, String(p.citesCR)));
    }
    const hit = s("rect", { x: 0, y: y - 2, width: W, height: rowH - 2, fill: "transparent" });
    bindTip(hit, `<b>${esc(p.authors)}</b> (${p.year})<br><span class="tt-muted">${esc(p.titleRu)}</span><br>OpenAlex: <b>${p.citesOA}</b> · Crossref: <b>${p.citesCR ?? "—"}</b><br>В год: <b>${cpy(p).toFixed(1)}</b> · Ссылок: <b>${p.refsOA ?? p.refsCR ?? "—"}</b><br>Вывод: <b>${VRU[p.verdict]}</b>`);
    svg.appendChild(hit);
  });
  host.appendChild(svg);
}

/* ---------- 2. Авторитетность журналов (bubble) ---------- */
function drawJournals() {
  const host = document.getElementById("chartJournals");
  if (!host) return;
  host.replaceChildren();
  const meta = {
    nature: { label: "Nature", dx: -26, dy: 4, anchor: "end" },
    pia: { label: "PIA*", dx: -8, dy: -18, anchor: "end" },
    bjsm: { label: "BJSM", dx: 17, dy: 4, anchor: "start" },
    jgp: { label: "J. Gen. Psychol.", dx: -15, dy: 4, anchor: "end" },
    jpsychol: { label: "J. Psychology", dx: 16, dy: 4, anchor: "start" },
    psychreports: { label: "Psychological Reports", dx: -18, dy: 4, anchor: "end" },
    jpa: { label: "J. Psychol. Africa", dx: -13, dy: 4, anchor: "end" },
    jse: { label: "JSE", dx: 0, dy: -15, anchor: "middle" },
    ijar: { label: "IJAR", dx: 0, dy: -20, anchor: "middle" },
    kyklos: { label: "Kyklos", dx: 14, dy: 16, anchor: "start" },
    jcs: { label: "J. Consc. Studies", dx: -13, dy: 4, anchor: "end" },
    jpa_assess: { label: "J. Pers. Assess.", dx: -12, dy: -8, anchor: "end" },
    apfm: { label: "Asia-Pac. Fin. Markets", dx: 13, dy: 4, anchor: "start" }
  };
  const kindClass = { mainstream: "fill-contra", contested: "fill-mech", fringe: "fill-pro", predatory: "fill-red" };
  const W = 1000, H = 480, m = { l: 64, r: 34, t: 30, b: 56 };
  const pw = W - m.l - m.r, ph = H - m.t - m.b;
  const xd = [-0.7, 1.5], yd = [1.15, 3.45];
  const X = v => m.l + ((Math.log10(v) - xd[0]) / (xd[1] - xd[0])) * pw;
  const Y = v => m.t + ((yd[1] - Math.log10(v)) / (yd[1] - yd[0])) * ph;
  const svg = svgRoot(W, H);

  [0.3, 0.5, 1, 2, 5, 10, 20].forEach(t => {
    const x = X(t);
    svg.appendChild(s("line", { x1: x, x2: x, y1: m.t, y2: H - m.b, class: "tick-line" }));
    svg.appendChild(s("text", { x, y: H - m.b + 19, class: "grid-label", "text-anchor": "middle" }, String(t).replace(".", ",")));
  });
  [20, 50, 100, 200, 500, 1000, 2000].forEach(t => {
    const y = Y(t);
    svg.appendChild(s("line", { x1: m.l, x2: W - m.r, y1: y, y2: y, class: "tick-line" }));
    svg.appendChild(s("text", { x: m.l - 9, y: y + 4, class: "grid-label", "text-anchor": "end" }, nfmt(t)));
  });
  svg.appendChild(s("line", { x1: m.l, x2: W - m.r, y1: H - m.b, y2: H - m.b, class: "axis-line" }));
  svg.appendChild(s("line", { x1: m.l, x2: m.l, y1: m.t, y2: H - m.b, class: "axis-line" }));
  svg.appendChild(s("text", { x: m.l + pw / 2, y: H - 10, class: "axis-label", "text-anchor": "middle" }, "2-летняя средняя цитируемость статьи (лог. шкала) →"));
  const yl = s("text", { x: 16, y: m.t + ph / 2, class: "axis-label", "text-anchor": "middle", transform: `rotate(-90 16 ${m.t + ph / 2})` }, "h-индекс журнала (лог. шкала) →");
  svg.appendChild(yl);

  // сначала круги, затем подписи поверх
  const placed = [];
  Object.entries(JOURNALS).forEach(([id, j]) => {
    const px = X(j.metric2y), py = Y(j.h);
    const r = 7 + (Math.log10(j.works) - 2.8) * 4.4;
    const isPro = ["jse", "bjsm"].includes(id);
    const c = s("circle", {
      cx: px, cy: py, r, class: "dot dot-ring " + (kindClass[j.kind] || "fill-blue") + (isPro ? " dot-pro" : ""), opacity: 0.86
    });
    c.style.cursor = "pointer";
    bindTip(c, `<b>${esc(j.name)}</b><br><span class="tt-muted">${esc(j.status)}</span><br>2yr citedness: <b>${String(j.metric2y).replace(".", ",")}</b> · h-index: <b>${nfmt(j.h)}</b><br>Работ: <b>${nfmt(j.works)}</b><br>${esc(j.flags)}`);
    svg.appendChild(c);
    placed.push({ id, j, px, py });
  });
  placed.forEach(({ id, j, px, py }) => {
    const pm = meta[id] || { label: j.name, dx: 0, dy: -16, anchor: "middle" };
    svg.appendChild(s("text", { x: px + pm.dx, y: py + pm.dy, class: "point-label", "text-anchor": pm.anchor }, pm.label));
  });
  host.appendChild(svg);

  const leg = document.getElementById("journalLegend");
  if (leg) {
    leg.innerHTML = `
      <span><i class="sw sw-contra"></i>мейнстрим</span>
      <span><i class="sw sw-mech"></i>PIA* — Personality and Individual Differences (оспоренная репутация)</span>
      <span><i class="sw sw-pro"></i>маргинальный (JSE)</span>
      <span><i class="sw sw-red"></i>слабая репутация (IJAR)</span>
      <span><i class="sw sw-ring"></i>обведены журналы с «за»-статьями</span>`;
  }
}

/* ---------- 3. Размер выборки и результат ---------- */
function drawSamples() {
  const host = document.getElementById("chartSamples");
  if (!host) return;
  host.replaceChildren();
  const data = PAPERS.filter(p => p.sample).sort((a, b) => b.sample - a.sample);
  const W = 1000, rowH = 32, m = { l: 200, r: 112, t: 16, b: 40 };
  const H = m.t + m.b + data.length * rowH, pw = W - m.l - m.r;
  const lo = 1, hi = 5; // log10(10) .. log10(100000)
  const X = v => m.l + ((Math.log10(v) - lo) / (hi - lo)) * pw;
  const svg = svgRoot(W, H);

  [10, 100, 1000, 10000, 100000].forEach(t => {
    const x = X(t);
    svg.appendChild(s("line", { x1: x, x2: x, y1: m.t, y2: H - m.b, class: "tick-line" }));
    svg.appendChild(s("text", { x, y: H - m.b + 19, class: "grid-label", "text-anchor": "middle" }, nfmt(t)));
  });
  svg.appendChild(s("line", { x1: m.l, x2: W - m.r, y1: H - m.b, y2: H - m.b, class: "axis-line" }));
  svg.appendChild(s("text", { x: m.l + pw / 2, y: H - 8, class: "axis-label", "text-anchor": "middle" }, "размер выборки, человек (лог. шкала) →"));

  data.forEach((p, i) => {
    const y = m.t + i * rowH;
    const x0 = X(10), x1 = X(p.sample);
    const col = p.verdict === "pro" ? "fill-pro" : "fill-contra";
    svg.appendChild(s("text", { x: m.l - 12, y: y + 15, class: "cat-label", "text-anchor": "end" }, `${p.short} · ${p.year}`));
    svg.appendChild(s("rect", { x: x0, y: y + 4, width: Math.max(2, x1 - x0), height: 15, rx: 4, class: col, opacity: 0.88 }));
    svg.appendChild(s("text", { x: x1 + 8, y: y + 16, class: "bar-label" }, nfmt(p.sample)));
    const hit = s("rect", { x: 0, y: y - 2, width: W, height: rowH, fill: "transparent" });
    bindTip(hit, `<b>${esc(p.authors)}</b> (${p.year})<br>Выборка: <b>${nfmt(p.sample)}</b> · ${esc(p.sampleLabel)}<br>Вывод: <b>${VRU[p.verdict]}</b><br><span class="tt-muted">${esc(p.finding)}</span>`);
    svg.appendChild(hit);
  });
  host.appendChild(svg);
}

/* ---------- 4. Хронология ---------- */
function drawTimeline() {
  const host = document.getElementById("chartTimeline");
  if (!host) return;
  host.replaceChildren();
  const data = PAPERS.map(p => ({ ...p, yv: cpy(p) }));
  const W = 980, H = 470, m = { l: 58, r: 40, t: 26, b: 54 };
  const pw = W - m.l - m.r, ph = H - m.t - m.b;
  const xd = [1972, 2027], yd = [-1.85, 0.95];
  const X = v => m.l + ((v - xd[0]) / (xd[1] - xd[0])) * pw;
  const Y = v => m.t + ((yd[1] - Math.log10(v)) / (yd[1] - yd[0])) * ph;
  const svg = svgRoot(W, H);

  [1975, 1985, 1995, 2005, 2015, 2025].forEach(t => {
    const x = X(t);
    svg.appendChild(s("line", { x1: x, x2: x, y1: m.t, y2: H - m.b, class: "tick-line" }));
    svg.appendChild(s("text", { x, y: H - m.b + 18, class: "grid-label", "text-anchor": "middle" }, String(t)));
  });
  [0.03, 0.1, 0.3, 1, 3, 6].forEach(t => {
    const y = Y(t);
    svg.appendChild(s("line", { x1: m.l, x2: W - m.r, y1: y, y2: y, class: "tick-line" }));
    svg.appendChild(s("text", { x: m.l - 8, y: y + 4, class: "grid-label", "text-anchor": "end" }, String(t).replace(".", ",")));
  });
  svg.appendChild(s("line", { x1: m.l, x2: W - m.r, y1: H - m.b, y2: H - m.b, class: "axis-line" }));
  svg.appendChild(s("text", { x: m.l + pw / 2, y: H - 10, class: "axis-label", "text-anchor": "middle" }, "год публикации →"));
  const yl = s("text", { x: 14, y: m.t + ph / 2, class: "axis-label", "text-anchor": "middle", transform: `rotate(-90 14 ${m.t + ph / 2})` }, "цитирований в год (лог. шкала) →");
  svg.appendChild(yl);

  const labels = {
    silverman1974: { dx: 9, dy: 4, anchor: "start", text: "Сильверман, 1974" },
    fichten1983: { dx: 0, dy: -16, anchor: "middle", text: "Фихтен, 1983" },
    carlson1985: { dx: 0, dy: -20, anchor: "middle", text: "Карлсон, 1985" },
    nienhuys1993: { dx: 9, dy: 4, anchor: "start", text: "Ньенхёйс, 1993" },
    verhulst2000: { dx: 0, dy: 22, anchor: "middle", text: "Верхулст, 2000" },
    dean2003: { dx: 0, dy: -14, anchor: "middle", text: "Дин и Келли, 2003" },
    hartmann2006: { dx: 10, dy: -10, anchor: "start", text: "Хартманн и др., 2006" },
    wyman2008: { dx: -10, dy: 20, anchor: "end", text: "Уайман и Вайз, 2008" },
    ertel2010: { dx: -12, dy: 4, anchor: "end", text: "Эртель, 2010" },
    steyn2011: { dx: 0, dy: 22, anchor: "middle", text: "Стейн, 2011" },
    bhandary2018: { dx: -10, dy: 4, anchor: "end", text: "Бхандари и др., 2018" },
    mahendra2020: { dx: 6, dy: -12, anchor: "end", text: "Махендра, 2020" },
    rajopadhye2021: { dx: 0, dy: 24, anchor: "middle", text: "Раджопадье, 2021" },
    mcRitchie2023: { dx: 9, dy: 4, anchor: "start", text: "Макричи, 2023" },
    joshanloo2024: { dx: 8, dy: -12, anchor: "end", text: "Джошанлу, 2024" }
  };

  data.forEach(p => {
    const px = X(p.year), py = Y(p.yv);
    const r = 4 + Math.sqrt(p.citesOA) * 0.56;
    const c = s("circle", { cx: px, cy: py, r, class: "dot dot-ring " + VCLASS[p.verdict], opacity: 0.86 });
    c.style.cursor = "pointer";
    bindTip(c, `<b>${esc(p.authors)}</b> (${p.year})<br><span class="tt-muted">${esc(p.titleRu)}</span><br>${esc(JOURNALS[p.journal].name)}<br>Цитирований: <b>${p.citesOA}</b> · в год: <b>${p.yv.toFixed(2).replace(".", ",")}</b><br>Вывод: <b>${VRU[p.verdict]}</b>`);
    svg.appendChild(c);
  });
  data.forEach(p => {
    const lb = labels[p.id];
    if (lb) svg.appendChild(s("text", { x: X(p.year) + lb.dx, y: Y(p.yv) + lb.dy, class: "point-label", "text-anchor": lb.anchor }, lb.text));
  });
  host.appendChild(svg);
}

/* ---------- 5. Счётчики цитирований ---------- */
function drawCounters() {
  const host = document.getElementById("chartCounters");
  if (!host) return;
  host.replaceChildren();
  const data = [
    { label: "OpenAlex", v: 214, c: "fill-contra" },
    { label: "Nature / Web of Science", v: 103, c: "fill-mech" },
    { label: "Crossref", v: 42, c: "fill-pro" }
  ];
  const W = 900, rowH = 66, m = { l: 250, r: 100, t: 12, b: 12 };
  const H = m.t + m.b + data.length * rowH, pw = W - m.l - m.r, max = 220;
  const svg = svgRoot(W, H);
  data.forEach((d, i) => {
    const y = m.t + i * rowH;
    const w = Math.max(2, (d.v / max) * pw);
    svg.appendChild(s("text", { x: m.l - 14, y: y + 34, class: "cat-label", "text-anchor": "end" }, d.label));
    svg.appendChild(s("rect", { x: m.l, y: y + 13, width: w, height: 30, rx: 6, class: d.c, opacity: 0.9 }));
    svg.appendChild(s("text", { x: m.l + w + 10, y: y + 34, class: "bar-label", "font-size": "15" }, String(d.v)));
  });
  host.appendChild(svg);
}

function drawAllCharts() {
  /* При перерисовке (в т.ч. при смене темы) старый тултип мог остаться висеть */
  const tip = document.getElementById("tooltip");
  if (tip) tip.classList.remove("show");
  drawDonut();
  drawCitations();
  drawJournals();
  drawSamples();
  drawTimeline();
  drawCounters();
}

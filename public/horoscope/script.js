/* ============================================================
   Рендер лендинга: карточки, таблицы, зашквары, источники,
   навигация, фильтры, анимации. Графики — в charts.js.
   ============================================================ */

function escHtml(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function fmtNum(n) {
  return n === null || n === undefined ? "—" : Number(n).toLocaleString("ru-RU");
}
function valOrDash(v) {
  return v === null || v === undefined || v === "" ? "—" : escHtml(v);
}

/* ---------- Карточки «За» и «Против» ---------- */
function quoteBlock(quote, quoteRu, quoteSrc) {
  if (!quote) return "";
  return `<blockquote class="quote">
    <p>“${escHtml(quote)}”</p>
    <p class="quote-ru">${escHtml(quoteRu)}</p>
    <cite>${escHtml(quoteSrc)}</cite>
  </blockquote>`;
}

function renderCards() {
  const proHost = document.getElementById("proList");
  const contraHost = document.getElementById("contraList");
  if (proHost) {
    proHost.innerHTML = PRO_CARDS.map(c => `
      <article class="arg-card">
        <div class="arg-tag">${escHtml(c.tag)}</div>
        <h4>${escHtml(c.title)}</h4>
        <p class="arg-body">${escHtml(c.body)}</p>
        ${quoteBlock(c.quote, c.quoteRu, c.src)}
        <span class="arg-chip ${escHtml(c.chipClass || "")}">${escHtml(c.chip)}</span>
        <div class="counter"><b>Контраргумент</b><p>${escHtml(c.counter)}</p></div>
        <div class="arg-src"><span>${escHtml(c.src)}</span><a href="${escHtml(c.url)}" target="_blank" rel="noopener">Источник ↗</a></div>
      </article>`).join("");
  }
  if (contraHost) {
    contraHost.innerHTML = CONTRA_CARDS.map(c => `
      <article class="arg-card">
        <div class="arg-tag">${escHtml(c.tag)}</div>
        <h4>${escHtml(c.title)}</h4>
        <p class="arg-body">${escHtml(c.body)}</p>
        ${quoteBlock(c.quote, c.quoteRu, c.src)}
        <span class="arg-chip ${escHtml(c.chipClass || "")}">${escHtml(c.chip)}</span>
        ${c.extra ? `<div class="counter"><b>Что важно знать</b><p>${escHtml(c.extra)}</p></div>` : ""}
        <div class="arg-src"><span>${escHtml(c.src)}</span><a href="${escHtml(c.url)}" target="_blank" rel="noopener">Источник ↗</a></div>
      </article>`).join("");
  }
}

/* ---------- Таблица статей ---------- */
const VERDICT_LABEL = { contra: "Против", pro: "За", mechanism: "Механизм" };
const OA_LABEL = { green: "green OA", diamond: "diamond OA", closed: "закрыт" };
let currentFilter = "all";

function papersSorted() {
  return [...PAPERS].sort((a, b) => a.year - b.year || a.short.localeCompare(b.short, "ru"));
}

function flagLevelForAuthor(p) {
  // уровень репутационного шлейфа автора статьи
  if (p.authorFlag && /Ниборг|недобросовестн/i.test(p.authorFlag)) return "bad";
  return "ok";
}
function flagLevelForJournal(p) {
  const k = JOURNALS[p.journal].kind;
  if (k === "mainstream") return "ok";
  if (k === "contested") return "warn";
  return "bad";
}

function renderPapersTable() {
  const body = document.getElementById("papersBody");
  if (!body) return;
  const rows = papersSorted().filter(p => currentFilter === "all" || p.verdict === currentFilter);
  body.innerHTML = rows.map(p => {
    const j = JOURNALS[p.journal];
    const aLevel = flagLevelForAuthor(p);
    const jLevel = flagLevelForJournal(p);
    return `
      <tr class="paper-row" data-id="${escHtml(p.id)}" data-verdict="${escHtml(p.verdict)}" tabindex="0" aria-expanded="false">
        <td class="c-year">${p.year}</td>
        <td class="c-authors">${escHtml(p.short)}<small>${escHtml(p.affil)}</small></td>
        <td class="c-journal"><b>${escHtml(j.name)}</b><small>${escHtml(OA_LABEL[p.oa] || p.oa)}</small></td>
        <td>${escHtml(p.sampleLabel)}</td>
        <td><span class="badge-sm ${escHtml(p.verdict)}">${VERDICT_LABEL[p.verdict]}</span></td>
        <td class="c-num">${p.citesOA}<br><small>${valOrDash(p.citesCR)}</small></td>
        <td class="c-num">${valOrDash(p.refsOA)}<br><small>${valOrDash(p.refsCR)}</small></td>
        <td class="c-num">${String(j.metric2y).replace(".", ",")}<br><small>h ${fmtNum(j.h)}</small></td>
        <td>
          <span class="flag-dot ${aLevel === "bad" ? "bad" : ""}">автор</span><br>
          <span class="flag-dot ${jLevel === "bad" ? "bad" : jLevel === "warn" ? "warn" : ""}">журнал</span>
        </td>
      </tr>`;
  }).join("");

  applyGlossaryTo(body);

  if (!rows.length) {
    body.innerHTML = `<tr><td colspan="9" style="padding:24px;text-align:center">Нет статей в этой категории.</td></tr>`;
    return;
  }

  body.querySelectorAll("tr.paper-row").forEach(tr => {
    const toggle = () => {
      const id = tr.dataset.id;
      const next = tr.nextElementSibling;
      const isOpen = next && next.classList.contains("detail-row");
      // закрыть все открытые
      body.querySelectorAll("tr.detail-row").forEach(d => d.remove());
      body.querySelectorAll("tr.paper-row.open").forEach(r => { r.classList.remove("open"); r.setAttribute("aria-expanded", "false"); });
      if (isOpen) return;
      const p = PAPERS.find(x => x.id === id);
      if (!p) return;
      const j = JOURNALS[p.journal];
      const detail = document.createElement("tr");
      detail.className = "detail-row";
      detail.innerHTML = `<td colspan="9">
        <div class="detail-inner">
          <div>
            <h5>Статья</h5>
            <p class="detail-title">${escHtml(p.title)}</p>
            <p style="margin-top:4px">${escHtml(p.titleRu)}</p>
            ${p.quote ? `<h5 style="margin-top:14px">Цитата</h5>
              <p class="d-quote">“${escHtml(p.quote)}”</p>
              <p style="margin-top:6px">${escHtml(p.quoteRu)}</p>
              <p class="detail-meta">${escHtml(p.quoteSrc)}</p>` : ""}
            <div class="detail-links">
              <a href="${escHtml(p.url)}" target="_blank" rel="noopener">Открыть статью ↗</a>
              ${p.doi ? `<a href="https://doi.org/${escHtml(p.doi)}" target="_blank" rel="noopener">DOI: ${escHtml(p.doi)}</a>` : ""}
            </div>
          </div>
          <div>
            <h5>Дизайн</h5>
            <p>${escHtml(p.design)}</p>
            <h5 style="margin-top:12px">Результат</h5>
            <p>${escHtml(p.finding)}</p>
            <h5 style="margin-top:12px">Опровержения и репликации</h5>
            <p>${escHtml(p.refuted)}</p>
            <h5 style="margin-top:12px">Репутация автора</h5>
            <p>${escHtml(p.authorFlag)}</p>
            <h5 style="margin-top:12px">Журнал: ${escHtml(j.name)}</h5>
            <p>${escHtml(p.journalFlag)}</p>
          </div>
        </div>
      </td>`;
      tr.after(detail);
      tr.classList.add("open");
      tr.setAttribute("aria-expanded", "true");
      if (window.Glossary) window.Glossary.apply(detail);
    };
    tr.addEventListener("click", toggle);
    tr.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
    });
  });
}

function setupFilters() {
  document.querySelectorAll(".filter").forEach(btn => {
    btn.addEventListener("click", () => {
      currentFilter = btn.dataset.filter;
      document.querySelectorAll(".filter").forEach(b => b.classList.toggle("active", b === btn));
      renderPapersTable();
    });
  });
}

/* ---------- Журналы ---------- */
function renderJournalTable() {
  const body = document.getElementById("journalBody");
  if (!body) return;
  const kindLabel = { mainstream: "мейнстрим", contested: "оспоренная репутация", fringe: "маргинальный", predatory: "слабая репутация" };
  body.innerHTML = Object.values(JOURNALS).map(j => `
    <tr>
      <td style="color:var(--text);font-weight:600">${escHtml(j.name)}<br><small style="font-weight:400;color:var(--dim)">${escHtml(j.status)}</small></td>
      <td style="font-family:var(--mono)">${String(j.metric2y).replace(".", ",")}</td>
      <td style="font-family:var(--mono)">${fmtNum(j.h)}</td>
      <td><span class="badge-sm ${j.kind === "mainstream" ? "contra" : j.kind === "contested" ? "mechanism" : "pro"}">${kindLabel[j.kind] || j.kind}</span></td>
      <td>${escHtml(j.flags)}</td>
    </tr>`).join("");
}

/* ---------- Зашквары ---------- */
function renderAuthorFlags() {
  const host = document.getElementById("authorFlags");
  if (!host) return;
  host.innerHTML = AUTHOR_FLAGS.map(a => `
    <article class="author-flag reveal" data-level="${escHtml(a.level)}">
      <div class="author-flag-head">
        <div><h4>${escHtml(a.name)}</h4><div class="role">${escHtml(a.role)}</div></div>
        <span class="level">${escHtml(a.levelText)}</span>
      </div>
      <ul>${a.bullets.map(b => `<li>${escHtml(b)}</li>`).join("")}</ul>
    </article>`).join("");
}

function renderChain() {
  const host = document.getElementById("chainList");
  if (!host) return;
  host.innerHTML = REFUTATION_CHAIN.map(c => `
    <article class="chain-item reveal">
      <div class="chain-top">
        <span>${escHtml(c.left)}</span>
        <span class="arrow">${escHtml(c.arrow)}</span>
        <span class="right">${escHtml(c.right)}</span>
      </div>
      <p>${escHtml(c.note)}</p>
    </article>`).join("");
}

/* ---------- Доп. метрики ---------- */
function renderExtra() {
  const host = document.getElementById("extraGrid");
  if (!host) return;
  host.innerHTML = EXTRA_ANALYSES.map(e => `
    <article class="extra-card reveal">
      <div class="extra-metric">${escHtml(e.metric)}</div>
      <h4>${escHtml(e.title)}</h4>
      <p>${escHtml(e.text)}</p>
    </article>`).join("");
}

/* ---------- Источники ---------- */
function renderSources() {
  const host = document.getElementById("sourceList");
  if (!host) return;
  host.innerHTML = SOURCES.map(s => `<li><a href="${escHtml(s.url)}" target="_blank" rel="noopener">${escHtml(s.label)}</a></li>`).join("");
  const sum = document.querySelector(".sources summary");
  if (sum && SOURCES.length) sum.textContent = `Источники и ссылки (${SOURCES.length})`;
}

/* ---------- Сноски-подсказки для сложных слов ---------- */
function applyGlossaryTo(root) {
  if (window.Glossary && root) window.Glossary.apply(root);
}
function renderGlossaryDictionary() {
  const host = document.getElementById("glossaryGrid");
  if (host && window.Glossary) window.Glossary.renderDictionary(host);
}

/* ---------- Синхронизация неба с общей темой портала ---------- */
function setupThemeSync() {
  const root = document.documentElement;
  const apply = () => {
    const t = root.dataset.theme === "light" ? "light" : "dark";
    if (window.Sky && typeof window.Sky.setTheme === "function") window.Sky.setTheme(t);
  };
  if (window.MutationObserver) {
    new MutationObserver(apply).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  }
  apply();
}

/* ---------- Навигация по разделам, reveal, счётчики ---------- */
function setupChrome() {
  // активный пункт якорной навигации портала
  const links = Array.from(document.querySelectorAll(".horoscope-nav a"));
  const sections = links.map(a => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window && sections.length) {
    const navIO = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const id = "#" + en.target.id;
        links.forEach(l => l.classList.toggle("active", l.getAttribute("href") === id));
      });
    }, { rootMargin: "-40% 0px -55% 0px", threshold: 0 });
    sections.forEach(sec => navIO.observe(sec));
  }

  // reveal
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add("in"));
  }

  // count-up для статов
  const counters = document.querySelectorAll("[data-count]");
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const animate = (el) => {
    const target = Number(el.dataset.count);
    if (reduce || target === 0) { el.textContent = fmtNum(target); return; }
    const dur = 1200, start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const ease = 1 - Math.pow(1 - t, 3);
      el.textContent = fmtNum(Math.round(target * ease));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if ("IntersectionObserver" in window) {
    const cio = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) { animate(en.target); cio.unobserve(en.target); }
      });
    }, { threshold: 0.4 });
    counters.forEach(c => cio.observe(c));
  } else {
    counters.forEach(animate);
  }
}

/* ---------- Запуск ---------- */
function init() {
  if (window.Sky && typeof window.Sky.init === "function") window.Sky.init();
  setupThemeSync();
  renderCards();
  renderPapersTable();
  setupFilters();
  renderJournalTable();
  renderAuthorFlags();
  renderChain();
  renderExtra();
  renderSources();
  renderGlossaryDictionary();
  applyGlossaryTo(document.querySelector("main"));
  if (window.Glossary) window.Glossary.init();
  if (typeof drawAllCharts === "function") drawAllCharts();
  document.querySelectorAll(".chart").forEach(c => {
    const p = document.createElement("p");
    p.className = "scroll-hint";
    p.textContent = "← график можно прокручивать по горизонтали →";
    c.insertAdjacentElement("afterend", p);
  });
  setupChrome();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}

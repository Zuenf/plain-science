/* Plain Science — клиентский слой: меню, поиск, подсказки терминов, прогресс чтения. */

const BASE = import.meta.env.BASE_URL || '/';
const withBase = (p: string) => (BASE.endsWith('/') ? BASE : BASE + '/') + p.replace(/^\//, '');
const THEME_KEY = 'plain-science:theme';
const LEGACY_THEME_KEY = 'easy-since:theme';
const readSavedTheme = () => {
  try {
    return localStorage.getItem(THEME_KEY) ?? localStorage.getItem(LEGACY_THEME_KEY);
  } catch {
    return null;
  }
};

/* ---------------- Тема оформления ---------------- */

function initTheme() {
  const root = document.documentElement;
  const buttons = document.querySelectorAll<HTMLElement>('[data-theme-toggle]');
  if (!buttons.length) return;

  const apply = (theme: 'light' | 'dark', persist = false) => {
    root.dataset.theme = theme;
    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch {}
    }
    const dark = theme === 'dark';
    buttons.forEach((b) => {
      b.setAttribute('aria-pressed', String(dark));
      b.setAttribute('aria-label', dark ? 'Включить светлую тему' : 'Включить тёмную тему');
      b.setAttribute('title', dark ? 'Светлая тема' : 'Тёмная тема');
    });
  };

  const current = (): 'light' | 'dark' => (root.dataset.theme === 'dark' ? 'dark' : 'light');
  apply(current());

  buttons.forEach((b) =>
    b.addEventListener('click', () => apply(current() === 'dark' ? 'light' : 'dark', true))
  );

  // Если пользователь ещё не выбирал тему вручную — следуем за системой.
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const onSystem = (e: MediaQueryListEvent) => {
    const saved = readSavedTheme();
    if (saved !== 'light' && saved !== 'dark') apply(e.matches ? 'dark' : 'light');
  };
  if (mq.addEventListener) mq.addEventListener('change', onSystem);
  else if (mq.addListener) mq.addListener(onSystem);
}

/* ---------------- Меню-ящик ---------------- */

function initDrawer() {
  const drawer = document.querySelector<HTMLElement>('[data-drawer]');
  const scrim = document.querySelector<HTMLElement>('[data-scrim]');
  if (!drawer || !scrim) return;

  const openers = document.querySelectorAll<HTMLElement>('[data-drawer-open]');
  const closers = document.querySelectorAll<HTMLElement>('[data-drawer-close]');
  let lastFocus: HTMLElement | null = null;

  const setOpen = (open: boolean) => {
    drawer.dataset.open = String(open);
    scrim.dataset.open = String(open);
    drawer.setAttribute('aria-hidden', String(!open));
    openers.forEach((b) => b.setAttribute('aria-expanded', String(open)));
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) {
      lastFocus = document.activeElement as HTMLElement;
      drawer.querySelector<HTMLElement>('a, button')?.focus();
    } else {
      lastFocus?.focus();
    }
  };

  openers.forEach((b) => b.addEventListener('click', () => setOpen(true)));
  closers.forEach((b) => b.addEventListener('click', () => setOpen(false)));
  scrim.addEventListener('click', () => setOpen(false));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.dataset.open === 'true') setOpen(false);
  });
}

/* ---------------- Поиск ---------------- */

type IndexEntry = {
  kind: 'landing' | 'term';
  title: string;
  url: string;
  path: string;
  summary: string;
  tags: string[];
  text: string;
};

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Грубая основа: отрезаем частые русские окончания, чтобы «гипертрофии» и «гипертрофия» совпали. */
const stem = (w: string) => {
  if (w.length <= 4) return w;
  return w.replace(/(ями|ами|ов|ев|ей|ой|ый|ий|ая|ые|ие|ую|юю|ах|ях|ам|ям|ом|ем|а|я|ы|и|е|у|о|ь)$/u, '') || w;
};

function initSearch() {
  const dialog = document.querySelector<HTMLDialogElement>('[data-search-dialog]');
  if (!dialog) return;

  const input = dialog.querySelector<HTMLInputElement>('[data-search-input]');
  const list = dialog.querySelector<HTMLUListElement>('[data-search-results]');
  const empty = dialog.querySelector<HTMLElement>('[data-search-empty]');
  if (!input || !list) return;

  let index: IndexEntry[] | null = null;
  let loading: Promise<IndexEntry[]> | null = null;
  let selected = -1;

  const load = () => {
    if (index) return Promise.resolve(index);
    if (!loading) {
      loading = fetch(withBase('search-index.json'))
        .then((r) => (r.ok ? r.json() : []))
        .then((data: IndexEntry[]) => {
          index = data;
          return data;
        })
        .catch(() => {
          index = [];
          return [];
        });
    }
    return loading;
  };

  const open = () => {
    if (dialog.open) return;
    dialog.showModal();
    input.value = '';
    list.innerHTML = '';
    if (empty) empty.hidden = true;
    load();
    requestAnimationFrame(() => input.focus());
  };

  document.querySelectorAll<HTMLElement>('[data-search-open]').forEach((b) => b.addEventListener('click', open));

  document.addEventListener('keydown', (e) => {
    const tag = (e.target as HTMLElement)?.tagName;
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable;
    if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
      e.preventDefault();
      open();
    }
  });

  const escapeHtml = (s: string) =>
    s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

  const highlight = (text: string, tokens: string[]) => {
    let out = escapeHtml(text);
    for (const t of tokens) {
      if (t.length < 2) continue;
      const re = new RegExp(`(${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'giu');
      out = out.replace(re, '<mark>$1</mark>');
    }
    return out;
  };

  const snippet = (text: string, tokens: string[]) => {
    const low = normalize(text);
    let at = -1;
    for (const t of tokens) {
      at = low.indexOf(t);
      if (at >= 0) break;
    }
    if (at < 0) return text.slice(0, 150) + (text.length > 150 ? '…' : '');
    const start = Math.max(0, at - 60);
    return (start > 0 ? '…' : '') + text.slice(start, start + 170).trim() + '…';
  };

  const search = (query: string): IndexEntry[] => {
    const q = normalize(query);
    if (!q || !index) return [];
    const tokens = q.split(' ').filter((t) => t.length > 1).map(stem);
    if (!tokens.length) return [];

    const scored = index.map((entry) => {
      const title = normalize(entry.title);
      const tags = normalize(entry.tags.join(' '));
      const summary = normalize(entry.summary);
      const path = normalize(entry.path);
      const body = normalize(entry.text);

      let score = 0;
      let matched = 0;
      for (const t of tokens) {
        let hit = 0;
        if (title.includes(t)) hit += 14;
        if (title.startsWith(t)) hit += 6;
        if (tags.includes(t)) hit += 7;
        if (path.includes(t)) hit += 4;
        if (summary.includes(t)) hit += 4;
        if (body.includes(t)) hit += 2;
        if (hit > 0) matched++;
        score += hit;
      }
      if (matched < tokens.length) return { entry, score: 0 };
      if (entry.kind === 'term') score += 2;
      return { entry, score };
    });

    return scored
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map((s) => s.entry);
  };

  const render = (results: IndexEntry[], query: string) => {
    const tokens = normalize(query).split(' ').filter((t) => t.length > 1);
    selected = -1;
    list.innerHTML = results
      .map(
        (r) => `
      <li role="option" aria-selected="false">
        <a href="${withBase(r.url)}">
          <span class="kind">${r.kind === 'term' ? 'Словарь' : 'Лэндинг'}</span>
          <div><strong>${highlight(r.title, tokens)}</strong></div>
          ${r.path ? `<div class="path">${escapeHtml(r.path)}</div>` : ''}
          <span class="snip">${highlight(snippet(r.summary || r.text, tokens), tokens)}</span>
        </a>
      </li>`
      )
      .join('');
    if (empty) empty.hidden = results.length > 0;
  };

  const move = (dir: number) => {
    const items = [...list.querySelectorAll<HTMLElement>('li')];
    if (!items.length) return;
    selected = (selected + dir + items.length) % items.length;
    items.forEach((li, i) => {
      li.setAttribute('aria-selected', String(i === selected));
      if (i === selected) li.scrollIntoView({ block: 'nearest' });
    });
  };

  input.addEventListener('input', () => {
    load().then(() => render(search(input.value), input.value));
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      move(1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      move(-1);
    } else if (e.key === 'Enter') {
      const items = [...list.querySelectorAll<HTMLAnchorElement>('a')];
      const target = items[selected >= 0 ? selected : 0];
      if (target) {
        e.preventDefault();
        window.location.href = target.href;
      }
    }
  });

  dialog.addEventListener('close', () => {
    document.body.style.overflow = '';
  });
}

/* ---------------- Подсказки терминов ---------------- */

type TermInfo = { term: string; short: string; url: string };

function initTerms() {
  const buttons = document.querySelectorAll<HTMLElement>('.term[data-term]');
  if (!buttons.length) return;

  let glossary: Record<string, TermInfo> | null = null;
  let pop: HTMLElement | null = null;
  let hideTimer = 0;
  let current: HTMLElement | null = null;

  const load = async () => {
    if (glossary) return glossary;
    try {
      const res = await fetch(withBase('glossary-index.json'));
      glossary = res.ok ? await res.json() : {};
    } catch {
      glossary = {};
    }
    return glossary!;
  };

  const ensurePop = () => {
    if (pop) return pop;
    pop = document.createElement('div');
    pop.className = 'term-pop';
    pop.hidden = true;
    pop.setAttribute('role', 'dialog');
    document.body.appendChild(pop);
    pop.addEventListener('mouseenter', () => clearTimeout(hideTimer));
    pop.addEventListener('mouseleave', () => hide());
    return pop;
  };

  const place = (el: HTMLElement) => {
    const p = ensurePop();
    const r = el.getBoundingClientRect();
    const top = r.bottom + window.scrollY + 8;
    const width = Math.min(352, window.innerWidth - 24);
    let left = r.left + window.scrollX;
    if (left + width > window.scrollX + window.innerWidth - 12) {
      left = window.scrollX + window.innerWidth - width - 12;
    }
    p.style.left = `${Math.max(12, left)}px`;
    p.style.top = `${top}px`;
    p.style.width = `${width}px`;
  };

  const show = async (el: HTMLElement) => {
    clearTimeout(hideTimer);
    const id = el.dataset.term!;
    const data = await load();
    const info = data[id];
    if (!info) return;
    current = el;
    const p = ensurePop();
    p.innerHTML = `<strong>${info.term}</strong><p style="margin:0">${info.short}</p><a href="${withBase(info.url)}">Подробнее в словаре →</a>`;
    p.hidden = false;
    place(el);
    el.setAttribute('aria-expanded', 'true');
  };

  const hide = () => {
    hideTimer = window.setTimeout(() => {
      if (pop) pop.hidden = true;
      current?.setAttribute('aria-expanded', 'false');
      current = null;
    }, 160);
  };

  buttons.forEach((el) => {
    el.setAttribute('aria-expanded', 'false');
    el.addEventListener('mouseenter', () => show(el));
    el.addEventListener('mouseleave', hide);
    el.addEventListener('focus', () => show(el));
    el.addEventListener('blur', hide);
    el.addEventListener('click', (e) => {
      e.preventDefault();
      if (pop && !pop.hidden && current === el) {
        pop.hidden = true;
        el.setAttribute('aria-expanded', 'false');
        current = null;
      } else {
        show(el);
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && pop && !pop.hidden) {
      pop.hidden = true;
      current?.setAttribute('aria-expanded', 'false');
      current = null;
    }
  });

  window.addEventListener('scroll', () => {
    if (pop && !pop.hidden) pop.hidden = true;
  }, { passive: true });
}

/* ---------------- Прогресс чтения ---------------- */

function initProgress() {
  const bar = document.querySelector<HTMLElement>('[data-progress]');
  if (!bar) return;
  const update = () => {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    bar.style.width = max > 0 ? `${(h.scrollTop / max) * 100}%` : '0%';
  };
  update();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
}

/* ---------------- Свитчер целей ---------------- */

function initSwitchers() {
  document.querySelectorAll<HTMLElement>('[data-switcher]').forEach((root) => {
    const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    if (tabs.length < 2) return;
    const panels = new Map(
      Array.from(root.querySelectorAll<HTMLElement>('[role="tabpanel"]')).map((p) => [p.id, p])
    );

    const select = (tab: HTMLButtonElement, focus = false) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = panels.get(t.getAttribute('aria-controls') ?? '');
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    };

    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', (e) => {
        let next = -1;
        if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        if (next >= 0) {
          e.preventDefault();
          select(tabs[next], true);
        }
      });
    });
  });
}

/* ---------------- Оглавление ---------------- */

function initToc() {
  const links = document.querySelectorAll<HTMLAnchorElement>('.toc a[href^="#"]');
  if (!links.length) return;
  const map = new Map<Element, HTMLAnchorElement>();
  links.forEach((a) => {
    const el = document.getElementById(decodeURIComponent(a.hash.slice(1)));
    if (el) map.set(el, a);
  });
  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const link = map.get(entry.target);
        if (!link) return;
        if (entry.isIntersecting) {
          links.forEach((l) => l.removeAttribute('data-active'));
          link.setAttribute('data-active', 'true');
        }
      });
    },
    { rootMargin: '-20% 0px -70% 0px' }
  );
  map.forEach((_, el) => obs.observe(el));
}

const boot = () => {
  initTheme();
  initDrawer();
  initSearch();
  initTerms();
  initProgress();
  initSwitchers();
  initToc();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}

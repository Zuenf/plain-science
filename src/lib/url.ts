/**
 * Ссылки внутри сайта должны учитывать base-путь GitHub Pages
 * (например /plain-science/). Всегда используй url() для внутренних ссылок.
 */
const BASE = import.meta.env.BASE_URL;

export const url = (path: string): string => {
  const b = BASE.endsWith('/') ? BASE : `${BASE}/`;
  return b + path.replace(/^\//, '');
};

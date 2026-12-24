import type { CollectionEntry } from 'astro:content';

export type Landing = CollectionEntry<'landings'>;

export type NavNode = {
  id: string;
  title: string;
  subtitle?: string;
  hook: string;
  order: number;
  status: string;
  accent: string;
  children: NavNode[];
};

export const landingUrl = (id: string) => `/l/${id}/`;

export function buildTree(entries: Landing[]): NavNode[] {
  const nodes = new Map<string, NavNode>();

  for (const entry of entries) {
    if (entry.data.unlisted) continue;
    nodes.set(entry.id, {
      id: entry.id,
      title: entry.data.title,
      subtitle: entry.data.subtitle,
      hook: entry.data.hook,
      order: entry.data.order,
      status: entry.data.status,
      accent: entry.data.theme?.accent ?? '#1f6feb',
      children: [],
    });
  }

  const roots: NavNode[] = [];

  for (const [id, node] of nodes) {
    const slash = id.lastIndexOf('/');
    const parentId = slash > 0 ? id.slice(0, slash) : null;
    const parent = parentId ? nodes.get(parentId) : undefined;
    if (parent) parent.children.push(node);
    else roots.push(node);
  }

  const sort = (a: NavNode, b: NavNode) => a.order - b.order || a.title.localeCompare(b.title, 'ru');
  const walk = (list: NavNode[]) => {
    list.sort(sort);
    list.forEach((n) => walk(n.children));
  };
  walk(roots);

  return roots;
}

export type Crumb = { title: string; url: string };

export function breadcrumbs(id: string, entries: Landing[]): Crumb[] {
  const byId = new Map(entries.map((e) => [e.id, e]));
  const parts = id.split('/');
  const crumbs: Crumb[] = [];
  let acc = '';
  for (const part of parts) {
    acc = acc ? `${acc}/${part}` : part;
    const entry = byId.get(acc);
    crumbs.push({ title: entry?.data.title ?? part, url: landingUrl(acc) });
  }
  return crumbs;
}

export function descendants(id: string, tree: NavNode[]): NavNode[] {
  const find = (list: NavNode[]): NavNode | undefined => {
    for (const n of list) {
      if (n.id === id) return n;
      const found = find(n.children);
      if (found) return found;
    }
    return undefined;
  };
  return find(tree)?.children ?? [];
}

export function ancestors(id: string, tree: NavNode[]): NavNode[] {
  const path: NavNode[] = [];
  const find = (list: NavNode[]): boolean => {
    for (const n of list) {
      if (n.id === id) return true;
      path.push(n);
      if (find(n.children)) return true;
      path.pop();
    }
    return false;
  };
  find(tree);
  return path;
}

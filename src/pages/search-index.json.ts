import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

const clean = (md: string) =>
  md
    .replace(/^---[\s\S]*?---/, '')
    .replace(/^import .*$/gm, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*_`{}[\]()|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const GET: APIRoute = async () => {
  const landings = await getCollection('landings');
  const glossary = await getCollection('glossary');
  const titleById = new Map(landings.map((l) => [l.id, l.data.title]));

  const items = [
    {
      kind: 'landing',
      title: 'Гороскопы под микроскопом',
      url: '/l/goroskopy/',
      path: 'Наука',
      summary:
        'Научный обзор 18 статей об астрологии и гороскопах: что показали контролируемые тесты, аргументы за и против, цитирования, журналы и словарь терминов.',
      tags: ['астрология', 'гороскопы', 'зодиак', 'натальная карта', 'психология', 'наука'],
      text: 'астрология гороскопы знаки зодиака натальные карты эффект Барнума научные исследования астрологов эксперимент Nature статистика цитирования',
    },
    ...landings.map((l) => {
      const parts = l.id.split('/');
      const path = parts
        .slice(0, -1)
        .map((_, i) => titleById.get(parts.slice(0, i + 1).join('/')) ?? '')
        .filter(Boolean)
        .join(' → ');
      return {
        kind: 'landing',
        title: l.data.title,
        url: `/l/${l.id}/`,
        path,
        summary: `${l.data.hook} ${l.data.summary}`.trim(),
        tags: [l.data.subtitle, ...l.data.tags].filter(Boolean),
        text: clean((l as unknown as { body?: string }).body ?? ''),
      };
    }),
    ...glossary.map((g) => ({
      kind: 'term',
      title: g.data.term,
      url: `/glossary/${g.id}/`,
      path: 'Словарь',
      summary: g.data.short,
      tags: [...g.data.aka, ...g.data.tags],
      text: `${g.data.short} ${clean((g as unknown as { body?: string }).body ?? '')}`.trim(),
    })),
  ];

  return new Response(JSON.stringify(items), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};

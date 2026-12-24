import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

export const GET: APIRoute = async () => {
  const glossary = await getCollection('glossary');
  const data: Record<string, { term: string; short: string; url: string }> = {};

  for (const g of glossary) {
    data[g.id] = { term: g.data.term, short: g.data.short, url: `/glossary/${g.id}/` };
  }

  return new Response(JSON.stringify(data), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};

import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * Статья = папка src/content/landings/<slug>/index.mdx
 * Дочерняя статья = src/content/landings/<parent>/<slug>/index.mdx
 * Иерархия выводится из пути, отдельного поля parent нет — адрес и есть истина.
 */
const landingSchema = z.object({
  title: z.string(),
  subtitle: z.string().optional(),
  hook: z.string(),
  summary: z.string(),
  tags: z.array(z.string()).default([]),
  status: z.enum(['draft', 'review', 'published']).default('draft'),
  unlisted: z.boolean().default(false),
  order: z.number().default(100),
  updated: z.coerce.date().optional(),
  readingTime: z.number().optional(),
  cover: z.string().optional(),
  sources: z.string().optional(),
  theme: z
    .object({
      accent: z.string().default('#1f6feb'),
      accent2: z.string().optional(),
      bg: z.string().optional(),
      surface: z.string().optional(),
      text: z.string().optional(),
      fontDisplay: z.string().optional(),
      fontBody: z.string().optional(),
      radius: z.string().optional(),
    })
    .default({ accent: '#1f6feb' }),
});

const landings = defineCollection({
  loader: glob({
    pattern: '**/index.mdx',
    base: './src/content/landings',
    generateId: ({ entry }) => entry.replace(/\\/g, '/').replace(/\/index\.mdx$/, ''),
  }),
  schema: landingSchema,
});

/** Версия статей для студентов: отдельная коллекция, публикуется в корне /trenirovki/. */
const studentLandings = defineCollection({
  loader: glob({
    pattern: '**/index.mdx',
    base: './src/content/for-sudents',
    generateId: ({ entry }) => entry.replace(/\\/g, '/').replace(/\/index\.mdx$/, ''),
  }),
  schema: landingSchema,
});

/**
 * Термин словаря = src/content/glossary/<id>.md
 * id совпадает с именем файла и используется в <Term id="...">.
 */
const glossary = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/glossary',
    generateId: ({ entry }) => entry.replace(/\\/g, '/').replace(/\.md$/, ''),
  }),
  schema: z.object({
    term: z.string(),
    short: z.string().max(220),
    aka: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
    seeAlso: z.array(z.string()).default([]),
  }),
});

export const collections = { landings, studentLandings, glossary };

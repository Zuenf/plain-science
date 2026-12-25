// Типы данных схем-иллюстраций («Простыми словами»).
// Сами схемы — адаптивный HTML/CSS (components/Scheme.astro), а не SVG.


export type Tone = 'accent' | 'accent2' | 'neutral';

export interface SchemeItem {
  num?: number | string;
  title?: string;
  chip?: string;
  lines?: string[];
  source?: string;
  tone?: Tone;
}

export type SchemeBlock =
  | { kind: 'steps'; kicker?: string; tone?: Tone; items: SchemeItem[] }
  | { kind: 'cards'; kicker?: string; tone?: Tone; cols?: 2 | 3 | 4; items: SchemeItem[] }
  | { kind: 'chain'; kicker?: string; tone?: Tone; items: SchemeItem[] }
  | { kind: 'chips'; label?: string; tone?: Tone; items: SchemeItem[] }
  | { kind: 'note'; num?: number | string; title?: string; text: string; tone?: Tone }
  | { kind: 'formula'; text: string };

export interface SchemeFact {
  kicker: string;
  lines: string[];
  source?: string;
  tone?: Tone;
}

export interface SchemeData {
  title: string;
  subtitle?: string;
  blocks: SchemeBlock[];
  facts?: SchemeFact[];
  footnote?: { label: string; text: string };
}

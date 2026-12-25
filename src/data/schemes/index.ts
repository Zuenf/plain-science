// Реестр схем: общий импорт для Scheme.astro и статей.
import { themeSchemes } from './theme';
import { enduranceSchemes } from './endurance';

export const schemes = {
  ...themeSchemes,
  ...enduranceSchemes,
};

export type SchemeName = keyof typeof schemes;

export type { SchemeBlock, SchemeData, SchemeFact, SchemeItem, Tone } from './types';

import { createContext, useContext } from 'react';
import { en } from './en.ts';
import { fr } from './fr.ts';
import type { Locale, Messages } from './types.ts';

export type { Locale, Messages } from './types.ts';

export const DICTIONARIES: Record<Locale, Messages> = { en, fr };
export const DEFAULT_LOCALE: Locale = 'en';

export interface I18n { locale: Locale; t: Messages; setLocale: (l: Locale) => void }

export const I18nContext = createContext<I18n>({ locale: DEFAULT_LOCALE, t: en, setLocale: () => {} });

export const useI18n = () => useContext(I18nContext);

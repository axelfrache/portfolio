import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_LOCALE, DICTIONARIES, I18nContext, type Locale } from './context.ts';

const STORAGE_KEY = 'lang';

function savedLocale(): Locale {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === 'en' || v === 'fr') return v;
  } catch { /* storage unavailable: use the default */ }
  return DEFAULT_LOCALE;
}

/** English by default; the visitor's choice is remembered in localStorage. */
export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(savedLocale);
  const t = DICTIONARIES[locale];

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t.meta.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', t.meta.description);
    try { localStorage.setItem(STORAGE_KEY, locale); } catch { /* ignore */ }
  }, [locale, t]);

  const value = useMemo(() => ({ locale, t, setLocale }), [locale, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

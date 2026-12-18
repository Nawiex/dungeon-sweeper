import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  TRANSLATIONS,
  detectInitialLanguage,
  persistLanguage,
} from './translations';
import type { Language, Translations } from './translations';

interface I18nContextValue {
  lang: Language;
  t: Translations;
  setLang: (next: Language) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => detectInitialLanguage());

  useEffect(() => {
    persistLanguage(lang);
  }, [lang]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    persistLanguage(next);
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      t: TRANSLATIONS[lang],
      setLang,
    }),
    [lang, setLang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    return {
      lang: 'es',
      t: TRANSLATIONS.es,
      setLang: () => undefined,
    };
  }
  return ctx;
}

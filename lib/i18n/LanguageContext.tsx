'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fr, enUS, es } from 'date-fns/locale';
import type { Locale } from 'date-fns';
import {
  type Language,
  translations,
  DAYS_SHORT,
  DAYS_FULL,
  DAYS_LETTER,
  MONTHS,
} from './translations';

const STORAGE_KEY = 'planify-lang';

const DATE_FNS_LOCALES: Record<Language, Locale> = { fr, en: enUS, es };

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  dateLocale: Locale;
  daysShort: string[];
  daysFull: string[];
  daysLetter: string[];
  months: string[];
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('fr');

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
    if (stored === 'fr' || stored === 'en' || stored === 'es') {
      setLanguageState(stored);
    }
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, lang);
      document.documentElement.lang = lang;
    }
  }, []);

  const t = useCallback((key: string, vars?: Record<string, string | number>) => {
    let str = translations[language][key] ?? translations.fr[key] ?? key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        str = str.replace(`{${k}}`, String(v));
      }
    }
    return str;
  }, [language]);

  const value = useMemo<LanguageContextValue>(() => ({
    language,
    setLanguage,
    t,
    dateLocale: DATE_FNS_LOCALES[language],
    daysShort: DAYS_SHORT[language],
    daysFull: DAYS_FULL[language],
    daysLetter: DAYS_LETTER[language],
    months: MONTHS[language],
  }), [language, setLanguage, t]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within a LanguageProvider');
  return ctx;
}

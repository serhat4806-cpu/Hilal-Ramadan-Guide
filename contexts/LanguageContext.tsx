import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Language, languageNames, t as translate } from '@/lib/i18n';
import { logError } from '@/lib/logger';

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLang] = useState<Language>('tr');

  useEffect(() => {
    AsyncStorage.getItem('app_language').then(saved => {
      if (saved && saved in languageNames) setLang(saved as Language);
    }).catch(e => logError('LanguageContext:load', e));
  }, []);

  const setLanguage = (lang: Language) => {
    setLang(lang);
    AsyncStorage.setItem('app_language', lang).catch(e => logError('LanguageContext:save', e));
  };

  const t = (key: string) => translate(key, language);

  const value = useMemo(() => ({ language, setLanguage, t }), [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}

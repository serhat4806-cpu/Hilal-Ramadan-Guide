import tr from '@/locales/tr';
import en from '@/locales/en';
import ar from '@/locales/ar';
import ms from '@/locales/ms';

export type Language = 'tr' | 'en' | 'ar' | 'ms';

export const languageNames: Record<Language, string> = {
  tr: 'Türkçe',
  en: 'English',
  ar: 'العربية',
  ms: 'Bahasa Melayu',
};

const translations: Record<Language, Record<string, string>> = {
  tr,
  en,
  ar,
  ms,
};

export function t(key: string, lang: Language): string {
  return translations[lang]?.[key] || translations.tr[key] || key;
}

import { getMeal } from '@/data/quran-meal';
import { surahs } from '@/data/quran-surahs';

export interface Ayah {
  number: number;
  arabic: string;
  translation: string;
}

let arabicIndexCache: Record<string, string> | null = null;
let englishMealCache: Record<string, string> | null = null;

/** Lazily loads the ~1.4 MB Arabic Quran JSON on first access instead of at module import. */
function getArabicIndex(): Record<string, string> {
  if (!arabicIndexCache) {
    arabicIndexCache = require('@/data/quran-arabic.json') as Record<string, string>;
  }
  return arabicIndexCache;
}

/** Lazily loads the ~0.9 MB English Quran translation (Saheeh International) when needed. */
export function getEnglishMealIndex(): Record<string, string> {
  if (!englishMealCache) {
    englishMealCache = require('@/data/quran-meal-en.json') as Record<string, string>;
  }
  return englishMealCache;
}

export function getTranslationByLang(surahId: number, ayahNumber: number, lang: string = 'tr'): string {
  if (lang === 'en') {
    const key = `${surahId}:${ayahNumber}`;
    return getEnglishMealIndex()[key] ?? '';
  }
  return getMeal(surahId, ayahNumber) ?? '';
}

export function getAyahsBySurahId(surahId: number, lang: string = 'tr'): Ayah[] {
  const surah = surahs.find(s => s.id === surahId);
  if (!surah) return [];

  const arabicIndex = getArabicIndex();
  const result: Ayah[] = [];
  for (let i = 1; i <= surah.ayahCount; i++) {
    const key = `${surahId}:${i}`;
    result.push({
      number: i,
      arabic: arabicIndex[key] ?? '',
      translation: getTranslationByLang(surahId, i, lang),
    });
  }
  return result;
}

export function getAyah(surahId: number, ayahNumber: number, lang: string = 'tr'): Ayah | undefined {
  const key = `${surahId}:${ayahNumber}`;
  const arabic = getArabicIndex()[key];
  if (arabic === undefined) return undefined;
  return {
    number: ayahNumber,
    arabic,
    translation: getTranslationByLang(surahId, ayahNumber, lang),
  };
}

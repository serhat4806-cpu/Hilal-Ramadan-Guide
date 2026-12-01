import quranMeal from '@/data/quran-meal';
import { surahs } from '@/data/quran-surahs';
import { getEnglishMealIndex } from '@/services/quranRepository';

export interface MealSearchResult {
  key: string;
  surahId: number;
  ayahNumber: number;
  surahNameTr: string;
  surahNameAr: string;
  surahNameEn: string;
  text: string;
  matchStart: number;
  matchLength: number;
}

export interface MealSearchResponse {
  results: MealSearchResult[];
  totalMatches: number;
}

interface IndexedMealEntry {
  key: string;
  surahId: number;
  ayahNumber: number;
  surahNameTr: string;
  surahNameAr: string;
  surahNameEn: string;
  text: string;
  normalized: string;
}

const CHAR_MAP: Record<string, string> = {
  İ: 'i',
  I: 'i',
  ı: 'i',
  Ş: 's',
  ş: 's',
  Ğ: 'g',
  ğ: 'g',
  Ü: 'u',
  ü: 'u',
  Ö: 'o',
  ö: 'o',
  Ç: 'c',
  ç: 'c',
  Â: 'a',
  â: 'a',
  Î: 'i',
  î: 'i',
  Û: 'u',
  û: 'u',
};

/**
 * 1-to-1 character normalization so match indices map directly onto the original text.
 */
export function normalizeTurkish(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    out += CHAR_MAP[ch] ?? ch.toLowerCase();
  }
  return out;
}

let cachedTrIndex: IndexedMealEntry[] | null = null;
let cachedEnIndex: IndexedMealEntry[] | null = null;

function buildIndex(source: Record<string, string>): IndexedMealEntry[] {
  const index: IndexedMealEntry[] = [];
  for (const surah of surahs) {
    for (let ayah = 1; ayah <= surah.ayahCount; ayah++) {
      const key = `${surah.id}:${ayah}`;
      const text = source[key];
      if (!text) continue;
      index.push({
        key,
        surahId: surah.id,
        ayahNumber: ayah,
        surahNameTr: surah.nameTr,
        surahNameAr: surah.nameAr,
        surahNameEn: surah.nameEn,
        text,
        normalized: normalizeTurkish(text),
      });
    }
  }
  return index;
}

function getSearchIndex(lang: string): IndexedMealEntry[] {
  if (lang === 'en') {
    if (!cachedEnIndex) {
      cachedEnIndex = buildIndex(getEnglishMealIndex());
    }
    return cachedEnIndex;
  }
  if (!cachedTrIndex) {
    cachedTrIndex = buildIndex(quranMeal);
  }
  return cachedTrIndex;
}

export function searchQuranMeal(query: string, limit = 150, lang: string = 'tr'): MealSearchResponse {
  const normQuery = normalizeTurkish(query.trim());
  if (normQuery.length < 2) {
    return { results: [], totalMatches: 0 };
  }

  const index = getSearchIndex(lang);
  const results: MealSearchResult[] = [];
  let totalMatches = 0;

  for (const entry of index) {
    const idx = entry.normalized.indexOf(normQuery);
    if (idx !== -1) {
      totalMatches += 1;
      if (results.length < limit) {
        results.push({
          key: entry.key,
          surahId: entry.surahId,
          ayahNumber: entry.ayahNumber,
          surahNameTr: entry.surahNameTr,
          surahNameAr: entry.surahNameAr,
          surahNameEn: entry.surahNameEn,
          text: entry.text,
          matchStart: idx,
          matchLength: normQuery.length,
        });
      }
    }
  }

  return { results, totalMatches };
}

import { normalizeTurkish, searchQuranMeal } from '@/services/quranSearch';

describe('normalizeTurkish', () => {
  it('normalizes Turkish and accented characters 1-to-1', () => {
    expect(normalizeTurkish('İsra Şükür ĞÜÖÇ ÂÎÛ ı')).toBe('isra sukur guoc aiu i');
  });
});

describe('searchQuranMeal', () => {
  it('returns empty results for empty, whitespace, or single-character queries', () => {
    expect(searchQuranMeal('')).toEqual({ results: [], totalMatches: 0 });
    expect(searchQuranMeal('   ')).toEqual({ results: [], totalMatches: 0 });
    expect(searchQuranMeal('a')).toEqual({ results: [], totalMatches: 0 });
  });

  it('matches Turkish verses case- and diacritic-insensitively with accurate indices', () => {
    const res = searchQuranMeal('sabir', 150, 'tr');
    expect(res.totalMatches).toBeGreaterThan(0);
    expect(res.results.length).toBeGreaterThan(0);
    for (const r of res.results) {
      const slice = r.text.slice(r.matchStart, r.matchStart + r.matchLength);
      expect(normalizeTurkish(slice)).toBe('sabir');
    }
  });

  it('matches English verses when lang is set to en', () => {
    const res = searchQuranMeal('patience', 50, 'en');
    expect(res.totalMatches).toBeGreaterThan(0);
    expect(res.results.length).toBeGreaterThan(0);
    for (const r of res.results) {
      const slice = r.text.slice(r.matchStart, r.matchStart + r.matchLength);
      expect(slice.toLowerCase()).toBe('patience');
    }
  });

  it('caps returned results at limit while preserving totalMatches count', () => {
    const full = searchQuranMeal('allah', 10000);
    const capped = searchQuranMeal('allah', 5);
    expect(capped.results).toHaveLength(5);
    expect(capped.totalMatches).toBe(full.totalMatches);
    expect(capped.totalMatches).toBeGreaterThan(5);
  });
});

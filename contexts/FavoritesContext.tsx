import React, { createContext, useContext, useState, useEffect, useMemo, useRef, ReactNode, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logError } from '@/lib/logger';

export interface FavoriteVerse {
  key: string;
  arabic: string;
  translation: string;
  surahName: string;
}

interface FavoritesContextValue {
  favoriteDuas: string[];
  favoriteHadiths: string[];
  favoriteVerses: FavoriteVerse[];
  toggleFavoriteDua: (id: string) => void;
  toggleFavoriteHadith: (id: string) => void;
  toggleFavoriteVerse: (verse: FavoriteVerse) => void;
  isDuaFavorite: (id: string) => boolean;
  isHadithFavorite: (id: string) => boolean;
  isVerseFavorite: (key: string) => boolean;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

function safeParse<T>(data: string | null, fallback: T): T {
  if (!data) return fallback;
  try {
    return JSON.parse(data);
  } catch (e) {
    logError('Favorites:safeParse', e);
    return fallback;
  }
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [favoriteDuas, setFavoriteDuas] = useState<string[]>([]);
  const [favoriteHadiths, setFavoriteHadiths] = useState<string[]>([]);
  const [favoriteVerses, setFavoriteVerses] = useState<FavoriteVerse[]>([]);

  // Refs mirror state so toggles compute the next value synchronously and persist outside updaters.
  const duasRef = useRef<string[]>([]);
  const hadithsRef = useRef<string[]>([]);
  const versesRef = useRef<FavoriteVerse[]>([]);
  // Track lists the user changed before the initial load finished, so load doesn't overwrite them.
  const locallyModifiedRef = useRef({ duas: false, hadiths: false, verses: false });

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem('fav_duas'),
      AsyncStorage.getItem('fav_hadiths'),
      AsyncStorage.getItem('fav_verses_v2'),
    ]).then(([d, h, v]) => {
      const modified = locallyModifiedRef.current;
      if (!modified.duas) {
        duasRef.current = safeParse<string[]>(d, []);
        setFavoriteDuas(duasRef.current);
      }
      if (!modified.hadiths) {
        hadithsRef.current = safeParse<string[]>(h, []);
        setFavoriteHadiths(hadithsRef.current);
      }
      if (!modified.verses) {
        versesRef.current = safeParse<FavoriteVerse[]>(v, []);
        setFavoriteVerses(versesRef.current);
      }
    }).catch(e => logError('Favorites:load', e));
  }, []);

  const toggleFavoriteDua = useCallback((id: string) => {
    const prev = duasRef.current;
    const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
    duasRef.current = next;
    locallyModifiedRef.current.duas = true;
    setFavoriteDuas(next);
    AsyncStorage.setItem('fav_duas', JSON.stringify(next)).catch(e => logError('Favorites:saveDuas', e));
  }, []);

  const toggleFavoriteHadith = useCallback((id: string) => {
    const prev = hadithsRef.current;
    const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
    hadithsRef.current = next;
    locallyModifiedRef.current.hadiths = true;
    setFavoriteHadiths(next);
    AsyncStorage.setItem('fav_hadiths', JSON.stringify(next)).catch(e => logError('Favorites:saveHadiths', e));
  }, []);

  const toggleFavoriteVerse = useCallback((verse: FavoriteVerse) => {
    const prev = versesRef.current;
    const exists = prev.some(v => v.key === verse.key);
    const next = exists ? prev.filter(v => v.key !== verse.key) : [...prev, verse];
    versesRef.current = next;
    locallyModifiedRef.current.verses = true;
    setFavoriteVerses(next);
    AsyncStorage.setItem('fav_verses_v2', JSON.stringify(next)).catch(e => logError('Favorites:saveVerses', e));
  }, []);

  const isDuaFavorite = useCallback((id: string) => favoriteDuas.includes(id), [favoriteDuas]);
  const isHadithFavorite = useCallback((id: string) => favoriteHadiths.includes(id), [favoriteHadiths]);
  const isVerseFavorite = useCallback((key: string) => favoriteVerses.some(v => v.key === key), [favoriteVerses]);

  const value = useMemo(() => ({
    favoriteDuas, favoriteHadiths, favoriteVerses,
    toggleFavoriteDua, toggleFavoriteHadith, toggleFavoriteVerse,
    isDuaFavorite, isHadithFavorite, isVerseFavorite,
  }), [favoriteDuas, favoriteHadiths, favoriteVerses, toggleFavoriteDua, toggleFavoriteHadith, toggleFavoriteVerse, isDuaFavorite, isHadithFavorite, isVerseFavorite]);

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error('useFavorites must be used within FavoritesProvider');
  return ctx;
}

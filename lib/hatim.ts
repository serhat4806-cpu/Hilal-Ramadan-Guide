import AsyncStorage from '@react-native-async-storage/async-storage';
import { JUZ_DATA, getAyahMushafPage } from '@/lib/quran-navigation';
import { logError } from '@/lib/logger';

export const HATIM_TOTAL_PAGES = 604;
export const HATIM_STORAGE_KEY = 'hatim_progress_v1';
export const DAILY_GOAL_OPTIONS = [5, 10, 20, 30] as const;

export interface HatimProgress {
  lastPage: number;
  readPages: number[];
  dailyGoal: number;
  todayDate: string;
  todayPagesRead: number;
  completedHatims: number;
}

export function getLocalDateStr(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function createDefaultHatimProgress(todayDate: string = getLocalDateStr()): HatimProgress {
  return {
    lastPage: 1,
    readPages: [],
    dailyGoal: 20,
    todayDate,
    todayPagesRead: 0,
    completedHatims: 0,
  };
}

let cachedJuzRanges: { startPage: number; endPage: number }[] | null = null;

function getAllJuzRanges(): { startPage: number; endPage: number }[] {
  if (cachedJuzRanges) return cachedJuzRanges;

  const starts = JUZ_DATA.map((entry, idx) =>
    idx === 0 ? 1 : getAyahMushafPage(entry.surah, entry.ayah),
  );
  cachedJuzRanges = starts.map((startPage, idx) => {
    const endPage =
      idx < starts.length - 1
        ? Math.max(startPage, starts[idx + 1] - 1)
        : HATIM_TOTAL_PAGES;
    return { startPage, endPage };
  });
  return cachedJuzRanges;
}

export function getJuzPageRange(juz: number): { startPage: number; endPage: number } {
  const clamped = Math.max(1, Math.min(30, Math.floor(juz)));
  return getAllJuzRanges()[clamped - 1];
}

export function normalizeForDate(
  progress: HatimProgress,
  todayDate: string = getLocalDateStr(),
): HatimProgress {
  if (progress.todayDate === todayDate) return progress;
  return {
    ...progress,
    todayDate,
    todayPagesRead: 0,
  };
}

function clampPage(page: number): number {
  if (!Number.isFinite(page)) return 1;
  return Math.max(1, Math.min(HATIM_TOTAL_PAGES, Math.floor(page)));
}

export function recordPageRead(
  progress: HatimProgress,
  page: number,
  todayDate: string = getLocalDateStr(),
): HatimProgress {
  const safePage = clampPage(page);
  const base = normalizeForDate(progress, todayDate);
  const alreadyRead = base.readPages.includes(safePage);

  return {
    ...base,
    lastPage: safePage,
    readPages: alreadyRead ? base.readPages : [...base.readPages, safePage],
    todayPagesRead: alreadyRead ? base.todayPagesRead : base.todayPagesRead + 1,
  };
}

export function toggleJuzRead(
  progress: HatimProgress,
  juz: number,
  todayDate: string = getLocalDateStr(),
): HatimProgress {
  const base = normalizeForDate(progress, todayDate);
  const { startPage, endPage } = getJuzPageRange(juz);
  const set = new Set(base.readPages);

  let allRead = true;
  for (let p = startPage; p <= endPage; p++) {
    if (!set.has(p)) {
      allRead = false;
      break;
    }
  }

  let added = 0;
  if (allRead) {
    for (let p = startPage; p <= endPage; p++) {
      set.delete(p);
    }
  } else {
    for (let p = startPage; p <= endPage; p++) {
      if (!set.has(p)) {
        set.add(p);
        added += 1;
      }
    }
  }

  return {
    ...base,
    lastPage: allRead ? base.lastPage : Math.min(HATIM_TOTAL_PAGES, endPage),
    readPages: Array.from(set).sort((a, b) => a - b),
    todayPagesRead: base.todayPagesRead + added,
  };
}

export function getJuzStatus(
  progress: HatimProgress,
  juz: number,
): 'empty' | 'partial' | 'completed' {
  const { startPage, endPage } = getJuzPageRange(juz);
  const set = new Set(progress.readPages);
  let count = 0;
  const total = endPage - startPage + 1;
  for (let p = startPage; p <= endPage; p++) {
    if (set.has(p)) count += 1;
  }
  if (count === 0) return 'empty';
  if (count >= total) return 'completed';
  return 'partial';
}

export function getHatimPercentage(progress: HatimProgress): number {
  return Math.min(100, Math.round((progress.readPages.length / HATIM_TOTAL_PAGES) * 100));
}

export function resetHatimProgress(
  progress: HatimProgress,
  markCompleted: boolean,
  todayDate: string = getLocalDateStr(),
): HatimProgress {
  return {
    lastPage: 1,
    readPages: [],
    dailyGoal: progress.dailyGoal,
    todayDate,
    todayPagesRead: 0,
    completedHatims: markCompleted ? progress.completedHatims + 1 : progress.completedHatims,
  };
}

function isValidHatimProgress(value: unknown): value is HatimProgress {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Partial<HatimProgress>;
  return (
    Number.isFinite(v.lastPage) &&
    Array.isArray(v.readPages) &&
    v.readPages.every(p => typeof p === 'number' && Number.isInteger(p) && p >= 1 && p <= HATIM_TOTAL_PAGES) &&
    Number.isFinite(v.dailyGoal) &&
    (v.dailyGoal as number) > 0 &&
    typeof v.todayDate === 'string' &&
    Number.isFinite(v.todayPagesRead) &&
    (v.todayPagesRead as number) >= 0 &&
    Number.isFinite(v.completedHatims) &&
    (v.completedHatims as number) >= 0
  );
}

export async function loadHatimProgress(): Promise<HatimProgress> {
  try {
    const raw = await AsyncStorage.getItem(HATIM_STORAGE_KEY);
    if (!raw) return createDefaultHatimProgress();
    const parsed: unknown = JSON.parse(raw);
    if (!isValidHatimProgress(parsed)) return createDefaultHatimProgress();
    return normalizeForDate(
      {
        ...parsed,
        lastPage: clampPage(parsed.lastPage),
        readPages: Array.from(new Set(parsed.readPages)),
      },
      getLocalDateStr(),
    );
  } catch (e) {
    logError('Hatim:load', e);
    return createDefaultHatimProgress();
  }
}

export async function saveHatimProgress(progress: HatimProgress): Promise<void> {
  try {
    await AsyncStorage.setItem(HATIM_STORAGE_KEY, JSON.stringify(progress));
  } catch (e) {
    logError('Hatim:save', e);
  }
}

export async function recordMushafPageVisit(page: number): Promise<HatimProgress> {
  const current = await loadHatimProgress();
  const updated = recordPageRead(current, page);
  await saveHatimProgress(updated);
  return updated;
}

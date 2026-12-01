import AsyncStorage from '@react-native-async-storage/async-storage';
import { logError } from '@/lib/logger';

export const DAILY_TRACKER_STORAGE_KEY = 'daily_tracker_v1';
export const KAZA_STORAGE_KEY = 'kaza_counts';
export const TRACKED_PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

export type TrackedPrayerKey = (typeof TRACKED_PRAYERS)[number];
export type PrayerStatus = 'none' | 'prayed' | 'missed';
export type FastingStatus = 'none' | 'fasted' | 'missed';
export type ExtraWorshipKey = 'tarawih' | 'quran' | 'dhikr';

export interface DailyRecord {
  prayers: Record<TrackedPrayerKey, PrayerStatus>;
  fasting: FastingStatus;
  extras: Record<ExtraWorshipKey, boolean>;
}

export type DailyTrackerStore = Record<string, DailyRecord>;

export function getDateKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getRecentDateKeys(days = 7, anchor: Date = new Date()): string[] {
  const keys: string[] = [];
  for (let offset = days - 1; offset >= 0; offset--) {
    const d = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - offset);
    keys.push(getDateKey(d));
  }
  return keys;
}

export function createEmptyDailyRecord(): DailyRecord {
  return {
    prayers: {
      fajr: 'none',
      dhuhr: 'none',
      asr: 'none',
      maghrib: 'none',
      isha: 'none',
    },
    fasting: 'none',
    extras: {
      tarawih: false,
      quran: false,
      dhikr: false,
    },
  };
}

export function getRecordForDate(store: DailyTrackerStore, dateKey: string): DailyRecord {
  return store[dateKey] ?? createEmptyDailyRecord();
}

export function countPrayed(record: DailyRecord): number {
  let count = 0;
  for (const key of TRACKED_PRAYERS) {
    if (record.prayers[key] === 'prayed') count += 1;
  }
  return count;
}

export function calculatePrayerStreak(
  store: DailyTrackerStore,
  today: Date = new Date(),
): number {
  const todayKey = getDateKey(today);
  const startOffset = countPrayed(getRecordForDate(store, todayKey)) === 5 ? 0 : 1;

  let streak = 0;
  for (let offset = startOffset; offset < 3650; offset++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    const key = getDateKey(d);
    if (countPrayed(getRecordForDate(store, key)) === 5) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

export function setPrayerStatusInStore(
  store: DailyTrackerStore,
  dateKey: string,
  prayer: TrackedPrayerKey,
  nextStatus: PrayerStatus,
): { store: DailyTrackerStore; kazaDelta: -1 | 0 | 1 } {
  const record = getRecordForDate(store, dateKey);
  const prevStatus = record.prayers[prayer];
  const resolvedStatus: PrayerStatus = prevStatus === nextStatus ? 'none' : nextStatus;

  let kazaDelta: -1 | 0 | 1 = 0;
  if (prevStatus !== 'missed' && resolvedStatus === 'missed') {
    kazaDelta = 1;
  } else if (prevStatus === 'missed' && resolvedStatus !== 'missed') {
    kazaDelta = -1;
  }

  return {
    store: {
      ...store,
      [dateKey]: {
        ...record,
        prayers: {
          ...record.prayers,
          [prayer]: resolvedStatus,
        },
      },
    },
    kazaDelta,
  };
}

export function setFastingStatusInStore(
  store: DailyTrackerStore,
  dateKey: string,
  status: FastingStatus,
): DailyTrackerStore {
  const record = getRecordForDate(store, dateKey);
  const resolvedStatus: FastingStatus = record.fasting === status ? 'none' : status;
  return {
    ...store,
    [dateKey]: {
      ...record,
      fasting: resolvedStatus,
    },
  };
}

export function toggleExtraInStore(
  store: DailyTrackerStore,
  dateKey: string,
  key: ExtraWorshipKey,
): DailyTrackerStore {
  const record = getRecordForDate(store, dateKey);
  return {
    ...store,
    [dateKey]: {
      ...record,
      extras: {
        ...record.extras,
        [key]: !record.extras[key],
      },
    },
  };
}

function isPrayerStatus(v: unknown): v is PrayerStatus {
  return v === 'none' || v === 'prayed' || v === 'missed';
}

function isFastingStatus(v: unknown): v is FastingStatus {
  return v === 'none' || v === 'fasted' || v === 'missed';
}

function sanitizeRecord(value: unknown): DailyRecord | null {
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Partial<DailyRecord>;
  if (typeof v.prayers !== 'object' || v.prayers === null) return null;
  if (typeof v.extras !== 'object' || v.extras === null) return null;

  const base = createEmptyDailyRecord();
  for (const key of TRACKED_PRAYERS) {
    const status = (v.prayers as Record<string, unknown>)[key];
    base.prayers[key] = isPrayerStatus(status) ? status : 'none';
  }
  base.fasting = isFastingStatus(v.fasting) ? v.fasting : 'none';
  base.extras = {
    tarawih: Boolean((v.extras as Record<string, unknown>).tarawih),
    quran: Boolean((v.extras as Record<string, unknown>).quran),
    dhikr: Boolean((v.extras as Record<string, unknown>).dhikr),
  };
  return base;
}

export async function loadDailyTrackerStore(): Promise<DailyTrackerStore> {
  try {
    const raw = await AsyncStorage.getItem(DAILY_TRACKER_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return {};
    }
    const clean: DailyTrackerStore = {};
    for (const [dateKey, rec] of Object.entries(parsed as Record<string, unknown>)) {
      const sanitized = sanitizeRecord(rec);
      if (sanitized) clean[dateKey] = sanitized;
    }
    return clean;
  } catch (e) {
    logError('DailyTracker:load', e);
    return {};
  }
}

export async function saveDailyTrackerStore(store: DailyTrackerStore): Promise<void> {
  try {
    await AsyncStorage.setItem(DAILY_TRACKER_STORAGE_KEY, JSON.stringify(store));
  } catch (e) {
    logError('DailyTracker:save', e);
  }
}

export async function applyKazaDelta(
  prayer: TrackedPrayerKey,
  delta: -1 | 0 | 1,
): Promise<void> {
  if (delta === 0) return;
  try {
    const defaults = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, witr: 0 };
    const raw = await AsyncStorage.getItem(KAZA_STORAGE_KEY);
    let counts = { ...defaults };
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed === 'object' && parsed !== null) {
        counts = { ...defaults, ...(parsed as Record<string, number>) };
      }
    }
    counts[prayer] = Math.max(0, (Number(counts[prayer]) || 0) + delta);
    await AsyncStorage.setItem(KAZA_STORAGE_KEY, JSON.stringify(counts));
  } catch (e) {
    logError('DailyTracker:applyKazaDelta', e);
  }
}

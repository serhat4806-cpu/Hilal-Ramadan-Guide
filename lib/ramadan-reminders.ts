import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PrayerTimesRaw } from '@/services/prayerTimes';
import { logError } from '@/lib/logger';

export const RAMADAN_REMINDERS_STORAGE_KEY = 'ramadan_reminders_v1';
export const SAHUR_MINUTE_OPTIONS = [30, 45, 60] as const;
export const IFTAR_MINUTE_OPTIONS = [10, 15, 30] as const;

export type SahurMinutes = (typeof SAHUR_MINUTE_OPTIONS)[number];
export type IftarMinutes = (typeof IFTAR_MINUTE_OPTIONS)[number];

export interface RamadanReminderSettings {
  enabled: boolean;
  sahurEnabled: boolean;
  sahurMinutesBefore: SahurMinutes;
  iftarEnabled: boolean;
  iftarMinutesBefore: IftarMinutes;
}

export const DEFAULT_RAMADAN_REMINDERS: RamadanReminderSettings = {
  enabled: false,
  sahurEnabled: true,
  sahurMinutesBefore: 45,
  iftarEnabled: true,
  iftarMinutesBefore: 15,
};

export interface IftarSahurCountdown {
  type: 'sahur' | 'iftar';
  targetDate: Date;
  timeStr: string;
  remaining: string;
}

function formatHHMM(d: Date): string {
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
}

export function getNextIftarOrSahur(
  raw: PrayerTimesRaw,
  tomorrowFajr: Date,
  now: Date = new Date(),
): IftarSahurCountdown {
  let type: 'sahur' | 'iftar';
  let targetDate: Date;

  if (now < raw.fajr) {
    type = 'sahur';
    targetDate = raw.fajr;
  } else if (now < raw.maghrib) {
    type = 'iftar';
    targetDate = raw.maghrib;
  } else {
    type = 'sahur';
    targetDate = tomorrowFajr;
  }

  const diff = Math.max(0, targetDate.getTime() - now.getTime());
  const hours = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);

  return {
    type,
    targetDate,
    timeStr: formatHHMM(targetDate),
    remaining: `${hours}s ${mins}dk`,
  };
}

function isSahurMinutes(v: unknown): v is SahurMinutes {
  return typeof v === 'number' && (SAHUR_MINUTE_OPTIONS as readonly number[]).includes(v);
}

function isIftarMinutes(v: unknown): v is IftarMinutes {
  return typeof v === 'number' && (IFTAR_MINUTE_OPTIONS as readonly number[]).includes(v);
}

export async function loadRamadanReminders(): Promise<RamadanReminderSettings> {
  try {
    const raw = await AsyncStorage.getItem(RAMADAN_REMINDERS_STORAGE_KEY);
    if (!raw) return DEFAULT_RAMADAN_REMINDERS;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return DEFAULT_RAMADAN_REMINDERS;
    const v = parsed as Partial<RamadanReminderSettings>;
    return {
      enabled: typeof v.enabled === 'boolean' ? v.enabled : DEFAULT_RAMADAN_REMINDERS.enabled,
      sahurEnabled: typeof v.sahurEnabled === 'boolean' ? v.sahurEnabled : DEFAULT_RAMADAN_REMINDERS.sahurEnabled,
      sahurMinutesBefore: isSahurMinutes(v.sahurMinutesBefore)
        ? v.sahurMinutesBefore
        : DEFAULT_RAMADAN_REMINDERS.sahurMinutesBefore,
      iftarEnabled: typeof v.iftarEnabled === 'boolean' ? v.iftarEnabled : DEFAULT_RAMADAN_REMINDERS.iftarEnabled,
      iftarMinutesBefore: isIftarMinutes(v.iftarMinutesBefore)
        ? v.iftarMinutesBefore
        : DEFAULT_RAMADAN_REMINDERS.iftarMinutesBefore,
    };
  } catch (e) {
    logError('RamadanReminders:load', e);
    return DEFAULT_RAMADAN_REMINDERS;
  }
}

export async function saveRamadanReminders(settings: RamadanReminderSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(RAMADAN_REMINDERS_STORAGE_KEY, JSON.stringify(settings));
  } catch (e) {
    logError('RamadanReminders:save', e);
  }
}

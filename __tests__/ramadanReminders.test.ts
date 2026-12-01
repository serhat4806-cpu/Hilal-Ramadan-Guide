jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PrayerTimesRaw } from '@/services/prayerTimes';
import {
  DEFAULT_RAMADAN_REMINDERS,
  RAMADAN_REMINDERS_STORAGE_KEY,
  getNextIftarOrSahur,
  loadRamadanReminders,
  saveRamadanReminders,
} from '@/lib/ramadan-reminders';

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

describe('getNextIftarOrSahur', () => {
  const raw: PrayerTimesRaw = {
    fajr: new Date(2026, 2, 10, 5, 30, 0),
    sunrise: new Date(2026, 2, 10, 7, 0, 0),
    dhuhr: new Date(2026, 2, 10, 13, 15, 0),
    asr: new Date(2026, 2, 10, 16, 30, 0),
    maghrib: new Date(2026, 2, 10, 19, 10, 0),
    isha: new Date(2026, 2, 10, 20, 30, 0),
  };
  const tomorrowFajr = new Date(2026, 2, 11, 5, 28, 0);

  it('targets today fajr (sahur) before fajr', () => {
    const res = getNextIftarOrSahur(raw, tomorrowFajr, new Date(2026, 2, 10, 4, 0, 0));
    expect(res.type).toBe('sahur');
    expect(res.targetDate).toBe(raw.fajr);
    expect(res.remaining).toBe('1s 30dk');
    expect(res.timeStr).toBe('05:30');
  });

  it('targets today maghrib (iftar) between fajr and maghrib', () => {
    const res = getNextIftarOrSahur(raw, tomorrowFajr, new Date(2026, 2, 10, 17, 0, 0));
    expect(res.type).toBe('iftar');
    expect(res.targetDate).toBe(raw.maghrib);
    expect(res.remaining).toBe('2s 10dk');
    expect(res.timeStr).toBe('19:10');
  });

  it('targets tomorrow fajr (sahur) after maghrib', () => {
    const res = getNextIftarOrSahur(raw, tomorrowFajr, new Date(2026, 2, 10, 22, 28, 0));
    expect(res.type).toBe('sahur');
    expect(res.targetDate).toBe(tomorrowFajr);
    expect(res.remaining).toBe('7s 0dk');
    expect(res.timeStr).toBe('05:28');
  });
});

describe('loadRamadanReminders & saveRamadanReminders', () => {
  it('persists valid settings and falls back cleanly on invalid JSON', async () => {
    const custom = {
      enabled: true,
      sahurEnabled: true,
      sahurMinutesBefore: 60 as const,
      iftarEnabled: false,
      iftarMinutesBefore: 30 as const,
    };
    await saveRamadanReminders(custom);
    expect(await loadRamadanReminders()).toEqual(custom);

    await AsyncStorage.setItem(RAMADAN_REMINDERS_STORAGE_KEY, '{bad-json');
    expect(await loadRamadanReminders()).toEqual(DEFAULT_RAMADAN_REMINDERS);
  });
});

jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  KAZA_STORAGE_KEY,
  applyKazaDelta,
  calculatePrayerStreak,
  createEmptyDailyRecord,
  getDateKey,
  setFastingStatusInStore,
  setPrayerStatusInStore,
  toggleExtraInStore,
  type DailyTrackerStore,
} from '@/lib/daily-tracker';

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

describe('setPrayerStatusInStore & kazaDelta', () => {
  it('computes +1, -1, and 0 kaza deltas accurately across status transitions', () => {
    let store: DailyTrackerStore = {};
    const dateKey = '2026-11-27';

    // none -> missed: +1
    const r1 = setPrayerStatusInStore(store, dateKey, 'fajr', 'missed');
    expect(r1.kazaDelta).toBe(1);
    expect(r1.store[dateKey].prayers.fajr).toBe('missed');
    store = r1.store;

    // missed -> prayed: -1
    const r2 = setPrayerStatusInStore(store, dateKey, 'fajr', 'prayed');
    expect(r2.kazaDelta).toBe(-1);
    expect(r2.store[dateKey].prayers.fajr).toBe('prayed');
    store = r2.store;

    // prayed -> prayed (toggle off to none): 0
    const r3 = setPrayerStatusInStore(store, dateKey, 'fajr', 'prayed');
    expect(r3.kazaDelta).toBe(0);
    expect(r3.store[dateKey].prayers.fajr).toBe('none');
    store = r3.store;

    // none -> missed -> missed (toggle off to none): +1 then -1
    const r4 = setPrayerStatusInStore(store, dateKey, 'dhuhr', 'missed');
    expect(r4.kazaDelta).toBe(1);
    const r5 = setPrayerStatusInStore(r4.store, dateKey, 'dhuhr', 'missed');
    expect(r5.kazaDelta).toBe(-1);
    expect(r5.store[dateKey].prayers.dhuhr).toBe('none');
  });

  it('applies kaza delta to AsyncStorage and never drops below zero', async () => {
    await applyKazaDelta('asr', 1);
    await applyKazaDelta('asr', 1);
    let stored = JSON.parse((await AsyncStorage.getItem(KAZA_STORAGE_KEY)) || '{}');
    expect(stored.asr).toBe(2);

    await applyKazaDelta('asr', -1);
    await applyKazaDelta('asr', -1);
    await applyKazaDelta('asr', -1);
    stored = JSON.parse((await AsyncStorage.getItem(KAZA_STORAGE_KEY)) || '{}');
    expect(stored.asr).toBe(0);
  });
});

describe('calculatePrayerStreak', () => {
  it('counts consecutive 5/5 days ending today or yesterday and stops at gaps', () => {
    const fullDay = () => ({
      ...createEmptyDailyRecord(),
      prayers: {
        fajr: 'prayed' as const,
        dhuhr: 'prayed' as const,
        asr: 'prayed' as const,
        maghrib: 'prayed' as const,
        isha: 'prayed' as const,
      },
    });

    const today = new Date(2026, 10, 27);
    const dMinus1 = getDateKey(new Date(2026, 10, 26));
    const dMinus2 = getDateKey(new Date(2026, 10, 25));
    const dMinus4 = getDateKey(new Date(2026, 10, 23));

    const store: DailyTrackerStore = {
      [dMinus1]: fullDay(),
      [dMinus2]: fullDay(),
      [dMinus4]: fullDay(),
    };

    // Today incomplete -> streak counts yesterday + day before = 2
    expect(calculatePrayerStreak(store, today)).toBe(2);

    // Completing today makes streak = 3
    store[getDateKey(today)] = fullDay();
    expect(calculatePrayerStreak(store, today)).toBe(3);
  });
});

describe('setFastingStatusInStore & toggleExtraInStore', () => {
  it('updates and toggles fasting status and extra worship items', () => {
    let store: DailyTrackerStore = {};
    const dateKey = '2026-11-27';

    store = setFastingStatusInStore(store, dateKey, 'fasted');
    expect(store[dateKey].fasting).toBe('fasted');
    store = setFastingStatusInStore(store, dateKey, 'fasted');
    expect(store[dateKey].fasting).toBe('none');

    store = toggleExtraInStore(store, dateKey, 'tarawih');
    expect(store[dateKey].extras.tarawih).toBe(true);
    store = toggleExtraInStore(store, dateKey, 'tarawih');
    expect(store[dateKey].extras.tarawih).toBe(false);
  });
});

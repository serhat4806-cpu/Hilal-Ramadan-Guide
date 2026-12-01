jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  ensureNotificationSettingsInitialized,
  planPrayerNotificationsForDay,
} from '@/lib/notifications';
import type { PrayerTimesRaw } from '@/services/prayerTimes';

const PRAYER_KEYS = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const;

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

describe('DEFAULT_NOTIFICATION_SETTINGS', () => {
  it('has global: true', () => {
    expect(DEFAULT_NOTIFICATION_SETTINGS.global).toBe(true);
  });

  it('contains all six prayer keys', () => {
    for (const key of PRAYER_KEYS) {
      expect(DEFAULT_NOTIFICATION_SETTINGS.prayers).toHaveProperty(key);
    }
  });

  it('each prayer entry has enabled (boolean) and minutesBefore (number)', () => {
    for (const key of PRAYER_KEYS) {
      const entry = DEFAULT_NOTIFICATION_SETTINGS.prayers[key];
      expect(typeof entry.enabled).toBe('boolean');
      expect(typeof entry.minutesBefore).toBe('number');
    }
  });

  it('Sunrise is disabled by default', () => {
    expect(DEFAULT_NOTIFICATION_SETTINGS.prayers.Sunrise.enabled).toBe(false);
  });
});

describe('ensureNotificationSettingsInitialized', () => {
  it('writes and returns defaults when AsyncStorage has no key', async () => {
    const result = await ensureNotificationSettingsInitialized();
    expect(result.global).toBe(true);
    expect(result.prayers).toHaveProperty('Fajr');
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      'notif_settings',
      JSON.stringify(DEFAULT_NOTIFICATION_SETTINGS),
    );
  });

  it('returns existing settings without overwriting when valid (full payload)', async () => {
    const custom = {
      global: false,
      prayers: {
        Fajr: { enabled: false, minutesBefore: 0 },
        Sunrise: { enabled: false, minutesBefore: 0 },
        Dhuhr: { enabled: true, minutesBefore: 5 },
        Asr: { enabled: true, minutesBefore: 5 },
        Maghrib: { enabled: true, minutesBefore: 10 },
        Isha: { enabled: true, minutesBefore: 10 },
      },
    };
    await AsyncStorage.setItem('notif_settings', JSON.stringify(custom));
    const callsBefore = (AsyncStorage.setItem as jest.Mock).mock.calls.length;

    const result = await ensureNotificationSettingsInitialized();
    expect(result.global).toBe(false);
    for (const key of PRAYER_KEYS) {
      expect(result.prayers).toHaveProperty(key);
    }
    expect((AsyncStorage.setItem as jest.Mock).mock.calls.length).toBe(callsBefore);
  });

  it('resets to defaults when stored value is structurally invalid (missing global)', async () => {
    await AsyncStorage.setItem('notif_settings', JSON.stringify({ prayers: {} }));
    const result = await ensureNotificationSettingsInitialized();
    expect(result.global).toBe(true);
    expect(result.prayers).toHaveProperty('Fajr');
  });

  it('returns defaults without crashing when AsyncStorage.getItem throws', async () => {
    (AsyncStorage.getItem as jest.Mock).mockRejectedValueOnce(new Error('storage error'));
    const result = await ensureNotificationSettingsInitialized();
    expect(result.global).toBe(true);
    expect(result.prayers).toHaveProperty('Fajr');
  });
});

describe('planPrayerNotificationsForDay', () => {
  const raw: PrayerTimesRaw = {
    fajr: new Date(2026, 2, 10, 5, 30, 0),
    sunrise: new Date(2026, 2, 10, 7, 0, 0),
    dhuhr: new Date(2026, 2, 10, 13, 15, 0),
    asr: new Date(2026, 2, 10, 16, 30, 0),
    maghrib: new Date(2026, 2, 10, 19, 10, 0),
    isha: new Date(2026, 2, 10, 20, 30, 0),
  };

  it('plans both early and exact-time notifications when minutesBefore > 0 and notifyAtExactTime is enabled', () => {
    const items = planPrayerNotificationsForDay({
      raw,
      dateStr: '2026-03-10',
      now: new Date(2026, 2, 10, 12, 0, 0),
      settings: {
        global: true,
        prayers: {
          Fajr: { enabled: false, minutesBefore: 10 },
          Sunrise: { enabled: false, minutesBefore: 0 },
          Dhuhr: { enabled: true, minutesBefore: 10, notifyAtExactTime: true },
          Asr: { enabled: false, minutesBefore: 10 },
          Maghrib: { enabled: false, minutesBefore: 5 },
          Isha: { enabled: false, minutesBefore: 10 },
        },
      },
      lang: 'tr',
    });

    expect(items).toHaveLength(2);
    expect(items[0].stableKey).toBe('prayer-dhuhr-before-2026-03-10');
    expect(items[0].notifyDate).toEqual(new Date(2026, 2, 10, 13, 5, 0));
    expect(items[1].stableKey).toBe('prayer-dhuhr-exact-2026-03-10');
    expect(items[1].notifyDate).toEqual(new Date(2026, 2, 10, 13, 15, 0));
  });

  it('plans only the early notification when notifyAtExactTime is false', () => {
    const items = planPrayerNotificationsForDay({
      raw,
      dateStr: '2026-03-10',
      now: new Date(2026, 2, 10, 12, 0, 0),
      settings: {
        global: true,
        prayers: {
          Fajr: { enabled: false, minutesBefore: 10 },
          Sunrise: { enabled: false, minutesBefore: 0 },
          Dhuhr: { enabled: true, minutesBefore: 10, notifyAtExactTime: false },
          Asr: { enabled: false, minutesBefore: 10 },
          Maghrib: { enabled: false, minutesBefore: 5 },
          Isha: { enabled: false, minutesBefore: 10 },
        },
      },
      lang: 'tr',
    });

    expect(items).toHaveLength(1);
    expect(items[0].stableKey).toBe('prayer-dhuhr-before-2026-03-10');
  });

  it('plans only one exact-time notification when minutesBefore is 0 (no duplicate)', () => {
    const items = planPrayerNotificationsForDay({
      raw,
      dateStr: '2026-03-10',
      now: new Date(2026, 2, 10, 12, 0, 0),
      settings: {
        global: true,
        prayers: {
          Fajr: { enabled: false, minutesBefore: 10 },
          Sunrise: { enabled: false, minutesBefore: 0 },
          Dhuhr: { enabled: true, minutesBefore: 0, notifyAtExactTime: true },
          Asr: { enabled: false, minutesBefore: 10 },
          Maghrib: { enabled: false, minutesBefore: 5 },
          Isha: { enabled: false, minutesBefore: 10 },
        },
      },
      lang: 'tr',
    });

    expect(items).toHaveLength(1);
    expect(items[0].stableKey).toBe('prayer-dhuhr-exact-2026-03-10');
  });

  it('still plans the exact-time notification when the early reminder already passed', () => {
    const items = planPrayerNotificationsForDay({
      raw,
      dateStr: '2026-03-10',
      now: new Date(2026, 2, 10, 13, 10, 0),
      settings: {
        global: true,
        prayers: {
          Fajr: { enabled: false, minutesBefore: 10 },
          Sunrise: { enabled: false, minutesBefore: 0 },
          Dhuhr: { enabled: true, minutesBefore: 10, notifyAtExactTime: true },
          Asr: { enabled: false, minutesBefore: 10 },
          Maghrib: { enabled: false, minutesBefore: 5 },
          Isha: { enabled: false, minutesBefore: 10 },
        },
      },
      lang: 'tr',
    });

    expect(items).toHaveLength(1);
    expect(items[0].stableKey).toBe('prayer-dhuhr-exact-2026-03-10');
    expect(items[0].notifyDate).toEqual(new Date(2026, 2, 10, 13, 15, 0));
  });
});

import * as Notifications from 'expo-notifications';
import { Platform, LogBox } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PrayerTimesRaw } from '@/services/prayerTimes';
import { calculatePrayerTimes } from '@/services/prayerTimes';
import { type PrayerMethodKey } from '@/constants/prayerConfig';
import { logDebug, logError } from '@/lib/logger';
import { STORAGE_KEYS, getPrayerMethod } from '@/lib/prayer-prefs';
import { Language, languageNames, t as translate } from '@/lib/i18n';
import { loadRamadanReminders } from '@/lib/ramadan-reminders';

LogBox.ignoreLogs([
  'expo-notifications: Android Push notifications',
  'expo-notifications` functionality is not fully supported',
]);

type PrayerKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

interface PrayerNotifSetting {
  enabled: boolean;
  minutesBefore: number;
  notifyAtExactTime?: boolean;
}

interface NotifSettings {
  global: boolean;
  prayers: Record<string, PrayerNotifSetting>;
}

export interface ScheduleItem {
  prayerKey: PrayerKey;
  stableKey: string;
  notifyDate: Date;
  prayerDate: Date;
  dateStr: string;
  title: string;
  body: string;
}

interface CachedLocation {
  lat: number;
  lng: number;
}

const PRAYER_DISPLAY_NAMES: Record<PrayerKey, string> = {
  fajr: 'İmsak',
  sunrise: 'Güneş',
  dhuhr: 'Öğle',
  asr: 'İkindi',
  maghrib: 'Akşam',
  isha: 'Yatsı',
};

const KEY_MAP: Record<PrayerKey, string> = {
  fajr: 'Fajr',
  sunrise: 'Sunrise',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

const PRAYER_KEYS: PrayerKey[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const DEFAULT_NOTIFICATION_SETTINGS: NotifSettings = {
  global: true,
  prayers: {
    Fajr:    { enabled: true,  minutesBefore: 10, notifyAtExactTime: true },
    Sunrise: { enabled: false, minutesBefore: 0,  notifyAtExactTime: true },
    Dhuhr:   { enabled: true,  minutesBefore: 10, notifyAtExactTime: true },
    Asr:     { enabled: true,  minutesBefore: 10, notifyAtExactTime: true },
    Maghrib: { enabled: true,  minutesBefore: 5,  notifyAtExactTime: true },
    Isha:    { enabled: true,  minutesBefore: 10, notifyAtExactTime: true },
  },
};

function isValidPrayerSetting(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as { enabled?: unknown; minutesBefore?: unknown; notifyAtExactTime?: unknown };
  return typeof v.enabled === 'boolean'
    && typeof v.minutesBefore === 'number'
    && Number.isFinite(v.minutesBefore)
    && v.minutesBefore >= 0
    && (v.notifyAtExactTime === undefined || typeof v.notifyAtExactTime === 'boolean');
}

export function planPrayerNotificationsForDay({
  raw,
  dateStr,
  now,
  settings,
  lang,
}: {
  raw: PrayerTimesRaw;
  dateStr: string;
  now: Date;
  settings: NotifSettings;
  lang: Language;
}): ScheduleItem[] {
  const items: ScheduleItem[] = [];

  for (const key of PRAYER_KEYS) {
    const settingKey = KEY_MAP[key];
    const prayerSetting = settings.prayers[settingKey];
    if (!prayerSetting?.enabled) continue;

    const prayerDate = raw[key];
    if (!prayerDate || isNaN(prayerDate.getTime())) continue;

    const timeStr = `${prayerDate.getHours().toString().padStart(2, '0')}:${prayerDate.getMinutes().toString().padStart(2, '0')}`;
    const prayerName = lang === 'tr' ? PRAYER_DISPLAY_NAMES[key] : translate(key, lang);
    const title = translate('notifTitle', lang).replace('{prayer}', prayerName);

    if (prayerSetting.minutesBefore > 0) {
      const earlyDate = new Date(prayerDate.getTime() - prayerSetting.minutesBefore * 60000);
      if (Number.isFinite(earlyDate.getTime()) && earlyDate > now) {
        items.push({
          prayerKey: key,
          stableKey: `prayer-${key}-before-${dateStr}`,
          notifyDate: earlyDate,
          prayerDate,
          dateStr,
          title,
          body: translate('notifBodyBefore', lang)
            .replace('{prayer}', prayerName)
            .replace('{minutes}', String(prayerSetting.minutesBefore))
            .replace('{time}', timeStr),
        });
      }

      if (prayerSetting.notifyAtExactTime !== false && prayerDate > now) {
        items.push({
          prayerKey: key,
          stableKey: `prayer-${key}-exact-${dateStr}`,
          notifyDate: prayerDate,
          prayerDate,
          dateStr,
          title,
          body: translate('notifBodyExact', lang)
            .replace('{prayer}', prayerName)
            .replace('{time}', timeStr),
        });
      }
    } else if (prayerDate > now) {
      items.push({
        prayerKey: key,
        stableKey: `prayer-${key}-exact-${dateStr}`,
        notifyDate: prayerDate,
        prayerDate,
        dateStr,
        title,
        body: translate('notifBodyExact', lang)
          .replace('{prayer}', prayerName)
          .replace('{time}', timeStr),
      });
    }
  }

  return items;
}

export async function ensureNotificationSettingsInitialized(): Promise<NotifSettings> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.NOTIF_SETTINGS);
    if (!raw) {
      await AsyncStorage.setItem(STORAGE_KEYS.NOTIF_SETTINGS, JSON.stringify(DEFAULT_NOTIFICATION_SETTINGS));
      logDebug('Notifications', 'ensureSettings: wrote defaults (first install)');
      return DEFAULT_NOTIFICATION_SETTINGS;
    }
    const parsed = JSON.parse(raw);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      typeof parsed.global !== 'boolean' ||
      typeof parsed.prayers !== 'object' ||
      parsed.prayers === null
    ) {
      logDebug('Notifications', 'ensureSettings: invalid settings — resetting to defaults');
      await AsyncStorage.setItem(STORAGE_KEYS.NOTIF_SETTINGS, JSON.stringify(DEFAULT_NOTIFICATION_SETTINGS));
      return DEFAULT_NOTIFICATION_SETTINGS;
    }

    // Repair individual prayer entries that are missing or malformed (keep valid user choices).
    const defaults = DEFAULT_NOTIFICATION_SETTINGS.prayers as Record<string, unknown>;
    const prayers = parsed.prayers as Record<string, unknown>;
    let repaired = false;
    for (const key of Object.keys(defaults)) {
      if (!isValidPrayerSetting(prayers[key])) {
        prayers[key] = defaults[key];
        repaired = true;
      }
    }
    if (repaired) {
      logDebug('Notifications', 'ensureSettings: repaired invalid prayer entries');
      await AsyncStorage.setItem(STORAGE_KEYS.NOTIF_SETTINGS, JSON.stringify(parsed));
    }
    return parsed as NotifSettings;
  } catch (e) {
    logError('Notifications:ensureSettings', e);
    return DEFAULT_NOTIFICATION_SETTINGS;
  }
}

export async function saveNotificationSettings(settings: NotifSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.NOTIF_SETTINGS, JSON.stringify(settings));
  } catch (e) {
    logError('Notifications:saveSettings', e);
  }
}

const CHANNEL_ID = 'prayer-times';

let isRescheduling = false;
let rescheduleRequestedWhileRunning = false;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addDays(d: Date, n: number): Date {
  const result = new Date(d);
  result.setDate(result.getDate() + n);
  return result;
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Namaz Vakitleri',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
      enableVibrate: true,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      showBadge: true,
    });
    logDebug('Notifications', 'Android channel ensured:', CHANNEL_ID);
  } catch (e) {
    logError('Notifications:ensureChannel', e);
  }
}

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') {
    logDebug('Notifications', 'Web platform — skipping permission request');
    return false;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  logDebug('Notifications', 'Existing permission status:', existingStatus);

  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
    logDebug('Notifications', 'Requested permissions, result:', finalStatus);
  }

  if (finalStatus !== 'granted') {
    logDebug('Notifications', 'Permission denied — notifications will not work');
    return false;
  }

  await ensureAndroidChannel();
  return true;
}

export async function cancelPrayerNotifications(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const all = await Notifications.getAllScheduledNotificationsAsync();
    const prayerIds: string[] = [];
    for (const n of all) {
      const data = n.content.data as Record<string, unknown> | null | undefined;
      const isPrayer =
        (data != null && data['type'] === 'prayer') ||
        n.identifier.startsWith('prayer-');
      if (isPrayer) {
        prayerIds.push(n.identifier);
      }
    }
    for (const id of prayerIds) {
      await Notifications.cancelScheduledNotificationAsync(id);
    }
    logDebug('Notifications', `cancelPrayerNotifications: cancelled ${prayerIds.length} prayer notification(s)`);
  } catch (e) {
    logError('Notifications:cancelPrayer', e);
  }
}

export async function cancelAllPrayerNotifications(): Promise<void> {
  await cancelPrayerNotifications();
}

export async function rescheduleAllPrayerNotifications(): Promise<boolean> {
  if (Platform.OS === 'web') {
    logDebug('Notifications', 'rescheduleAll: web not supported — skipped');
    return false;
  }

  if (isRescheduling) {
    logDebug('Notifications', 'rescheduleAll: already in progress — queued a follow-up run with latest data');
    rescheduleRequestedWhileRunning = true;
    return false;
  }
  isRescheduling = true;

  try {
    // ── Step 1: Read + validate all storage — NO side effects yet ─────────────
    let cacheRaw: string | null = null;
    let methodRaw: string | null = null;
    let savedLang: string | null = null;
    try {
      [cacheRaw, methodRaw, savedLang] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.PRAYER_CACHE),
        AsyncStorage.getItem(STORAGE_KEYS.PRAYER_METHOD),
        AsyncStorage.getItem('app_language'),
      ]);
    } catch (e) {
      logError('Notifications:readStorage', e);
      logDebug('Notifications', 'rescheduleAll: AsyncStorage read failed — aborting without cancelling existing notifications');
      return false;
    }

    const lang: Language = savedLang && savedLang in languageNames ? (savedLang as Language) : 'tr';

    if (!cacheRaw) {
      logDebug('Notifications', 'rescheduleAll: prayer_times_cache missing — aborting (no location data)');
      return false;
    }

    let lat: number;
    let lng: number;
    try {
      const cache = JSON.parse(cacheRaw) as CachedLocation;
      if (typeof cache.lat !== 'number' || typeof cache.lng !== 'number' || isNaN(cache.lat) || isNaN(cache.lng)) {
        logDebug('Notifications', 'rescheduleAll: invalid lat/lng in prayer_times_cache — aborting');
        return false;
      }
      lat = cache.lat;
      lng = cache.lng;
    } catch {
      logDebug('Notifications', 'rescheduleAll: failed to parse prayer_times_cache — aborting');
      return false;
    }

    const method: PrayerMethodKey = methodRaw
      ? (methodRaw as PrayerMethodKey)
      : await getPrayerMethod();

    const settings = await ensureNotificationSettingsInitialized();
    const ramadanReminders = await loadRamadanReminders();

    if (!settings.global) {
      logDebug('Notifications', 'rescheduleAll: global notifications are DISABLED — exiting without scheduling');
      return false;
    }

    if (!settings.prayers || typeof settings.prayers !== 'object' || Array.isArray(settings.prayers)) {
      logDebug('Notifications', 'rescheduleAll: notif_settings.prayers is missing or invalid — aborting');
      return false;
    }

    // ── Step 2: Compute schedule plan in memory, zero side effects ─────────────
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const toSchedule: ScheduleItem[] = [];

    for (let dayOffset = 0; dayOffset <= 2; dayOffset++) {
      const targetDay = addDays(today, dayOffset);
      const dateStr = toDateStr(targetDay);
      let raw: PrayerTimesRaw;
      try {
        raw = calculatePrayerTimes(lat, lng, targetDay, method).raw;
      } catch (e) {
        logError(`Notifications:calcPrayerTimes:${dateStr}`, e);
        logDebug('Notifications', `${dateStr}: calculatePrayerTimes failed — skipping this day`);
        continue;
      }

      const dayItems = planPrayerNotificationsForDay({ raw, dateStr, now, settings, lang });
      for (const item of dayItems) {
        logDebug('Notifications', `${item.stableKey}: PLAN — fires at ${item.notifyDate.toLocaleString('tr-TR')} (local)`);
        toSchedule.push(item);
      }

      if (ramadanReminders.enabled) {
        if (ramadanReminders.sahurEnabled && raw.fajr && Number.isFinite(raw.fajr.getTime())) {
          const sahurDate = new Date(raw.fajr.getTime() - ramadanReminders.sahurMinutesBefore * 60000);
          if (Number.isFinite(sahurDate.getTime()) && sahurDate > now) {
            const fajrTimeStr = `${raw.fajr.getHours().toString().padStart(2, '0')}:${raw.fajr.getMinutes().toString().padStart(2, '0')}`;
            toSchedule.push({
              prayerKey: 'fajr',
              stableKey: `prayer-sahur-${dateStr}`,
              notifyDate: sahurDate,
              prayerDate: raw.fajr,
              dateStr,
              title: translate('sahurNotifTitle', lang),
              body: translate('sahurNotifBody', lang)
                .replace('{minutes}', String(ramadanReminders.sahurMinutesBefore))
                .replace('{time}', fajrTimeStr),
            });
          }
        }

        if (ramadanReminders.iftarEnabled && raw.maghrib && Number.isFinite(raw.maghrib.getTime())) {
          const iftarDate = new Date(raw.maghrib.getTime() - ramadanReminders.iftarMinutesBefore * 60000);
          if (Number.isFinite(iftarDate.getTime()) && iftarDate > now) {
            const maghribTimeStr = `${raw.maghrib.getHours().toString().padStart(2, '0')}:${raw.maghrib.getMinutes().toString().padStart(2, '0')}`;
            toSchedule.push({
              prayerKey: 'maghrib',
              stableKey: `prayer-iftar-${dateStr}`,
              notifyDate: iftarDate,
              prayerDate: raw.maghrib,
              dateStr,
              title: translate('iftarNotifTitle', lang),
              body: translate('iftarNotifBody', lang)
                .replace('{minutes}', String(ramadanReminders.iftarMinutesBefore))
                .replace('{time}', maghribTimeStr),
            });
          }
        }
      }
    }

    logDebug('Notifications', `Plan complete — to schedule: ${toSchedule.length}`);

    // ── Check permissions BEFORE cancelling anything ───────────────────────────
    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) {
      logDebug('Notifications', 'rescheduleAll: no notification permission — aborting without cancelling existing notifications');
      return false;
    }

    // ── Step 3: Cancel previous prayer notifications — only now ────────────────
    await cancelPrayerNotifications();

    // ── Step 4: Schedule all planned notifications ─────────────────────────────
    let scheduledCount = 0;
    for (const item of toSchedule) {
      try {
        const returnedId = await Notifications.scheduleNotificationAsync({
          content: {
            title: item.title,
            body: item.body,
            sound: 'default',
            data: {
              type: 'prayer',
              key: item.prayerKey,
              date: item.dateStr,
              prayerNotificationKey: item.stableKey,
            },
            ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: item.notifyDate,
          },
        });
        logDebug('Notifications', `${item.stableKey}: SCHEDULED — returnedId=${returnedId}, fires at ${item.notifyDate.toLocaleString('tr-TR')}`);
        scheduledCount++;
      } catch (e) {
        logError(`Notifications:schedule:${item.stableKey}`, e);
        logDebug('Notifications', `${item.stableKey}: ERROR — scheduleNotificationAsync threw`);
      }
    }

    // ── Step 5: Final summary ──────────────────────────────────────────────────
    const allInSystem = await Notifications.getAllScheduledNotificationsAsync();
    logDebug('Notifications', `rescheduleAll done — scheduled this run: ${scheduledCount}/${toSchedule.length}, total in system: ${allInSystem.length}`);

    return true;
  } finally {
    isRescheduling = false;
    if (rescheduleRequestedWhileRunning) {
      rescheduleRequestedWhileRunning = false;
      // A newer request arrived mid-run; re-run once so the latest settings/location win.
      rescheduleAllPrayerNotifications().catch(e => logError('Notifications:queuedReschedule', e));
    }
  }
}

export async function schedulePrayerNotifications(_rawTimes: PrayerTimesRaw): Promise<string | null> {
  await rescheduleAllPrayerNotifications();
  return null;
}

// ─── Debug / Test Functions ───────────────────────────────────────────────────

export async function scheduleTestNotification(): Promise<void> {
  if (Platform.OS === 'web') {
    logDebug('Notifications', 'scheduleTestNotification: web not supported');
    return;
  }
  const hasPermission = await requestNotificationPermissions();
  if (!hasPermission) {
    logDebug('Notifications', 'scheduleTestNotification: no permission');
    return;
  }
  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: '🕌 Test Bildirimi',
        body: '5 saniye sonrası için zamanlanmış test bildirimi (TIME_INTERVAL)',
        sound: 'default',
        ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 5,
        repeats: false,
      },
    });
    logDebug('Notifications', 'scheduleTestNotification: scheduled id=', id);
  } catch (e) {
    logError('Notifications:scheduleTestNotification', e);
  }
}

export async function scheduleTestNotificationAtDate(): Promise<void> {
  if (Platform.OS === 'web') {
    logDebug('Notifications', 'scheduleTestNotificationAtDate: web not supported');
    return;
  }
  const hasPermission = await requestNotificationPermissions();
  if (!hasPermission) {
    logDebug('Notifications', 'scheduleTestNotificationAtDate: no permission');
    return;
  }
  const fireAt = new Date(Date.now() + 60 * 1000);
  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: '🕌 Tarih Test Bildirimi',
        body: `DATE trigger ile planlandı — ${fireAt.toLocaleTimeString('tr-TR')} için`,
        sound: 'default',
        ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: fireAt,
      },
    });
    logDebug('Notifications', 'scheduleTestNotificationAtDate: scheduled id=', id, 'at', fireAt.toISOString());
  } catch (e) {
    logError('Notifications:scheduleTestNotificationAtDate', e);
  }
}

export async function debugListScheduledNotifications(): Promise<void> {
  if (Platform.OS === 'web') {
    logDebug('Notifications', 'debugListScheduledNotifications: web not supported');
    return;
  }
  try {
    const notifications = await Notifications.getAllScheduledNotificationsAsync();
    logDebug('Notifications', `Total scheduled: ${notifications.length}`);
    for (const n of notifications) {
      const data = n.content.data as Record<string, unknown> | null | undefined;
      const pnk = data?.['prayerNotificationKey'] ?? '—';
      logDebug('Notifications', `  id=${n.identifier} prayerKey=${pnk} title="${n.content.title}" trigger=${JSON.stringify(n.trigger)}`);
    }
    if (notifications.length === 0) {
      logDebug('Notifications', 'No notifications scheduled');
    }
  } catch (e) {
    logError('Notifications:debugList', e);
  }
}

export async function debugNotificationPermissions(): Promise<void> {
  if (Platform.OS === 'web') {
    logDebug('Notifications', 'debugNotificationPermissions: web platform');
    return;
  }
  try {
    const perms = await Notifications.getPermissionsAsync();
    logDebug('Notifications', 'Permission status:', perms.status);
    logDebug('Notifications', 'Platform:', Platform.OS, Platform.Version);
    if (Platform.OS === 'android') {
      const channels = await Notifications.getNotificationChannelsAsync();
      const prayerChannel = channels.find(c => c.id === CHANNEL_ID);
      if (prayerChannel) {
        logDebug('Notifications', 'Channel "prayer-times" found:', JSON.stringify(prayerChannel));
      } else {
        logDebug('Notifications', 'Channel "prayer-times" NOT FOUND — available:', channels.map(c => c.id));
      }
    }
  } catch (e) {
    logError('Notifications:debugPermissions', e);
  }
}

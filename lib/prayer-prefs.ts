import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_METHOD, type PrayerMethodKey } from '@/constants/prayerConfig';
import { logError } from '@/lib/logger';

export const STORAGE_KEYS = {
  SELECTED_CITY:    'selected_city',
  SELECTED_DISTRICT:'selected_district',
  PRAYER_METHOD:    'prayer_method',
  PRAYER_CACHE:     'prayer_times_cache',
  NOTIF_SETTINGS:   'notif_settings',
} as const;

export interface LocationPrefs {
  city: string;
  district: string;
}

export async function getLocationPrefs(): Promise<LocationPrefs> {
  try {
    const [city, district] = await Promise.all([
      AsyncStorage.getItem(STORAGE_KEYS.SELECTED_CITY),
      AsyncStorage.getItem(STORAGE_KEYS.SELECTED_DISTRICT),
    ]);
    return { city: city ?? '', district: district ?? '' };
  } catch (e) {
    logError('PrayerPrefs:getLocation', e);
    return { city: '', district: '' };
  }
}

export async function saveLocationPrefs(city: string, district: string): Promise<void> {
  try {
    if (city) {
      await AsyncStorage.multiSet([
        [STORAGE_KEYS.SELECTED_CITY, city],
        [STORAGE_KEYS.SELECTED_DISTRICT, district],
      ]);
    } else {
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.SELECTED_CITY,
        STORAGE_KEYS.SELECTED_DISTRICT,
      ]);
    }
  } catch (e) {
    logError('PrayerPrefs:saveLocation', e);
  }
}

export async function getPrayerMethod(): Promise<PrayerMethodKey> {
  try {
    const m = await AsyncStorage.getItem(STORAGE_KEYS.PRAYER_METHOD);
    return (m as PrayerMethodKey) || DEFAULT_METHOD;
  } catch (e) {
    logError('PrayerPrefs:getMethod', e);
    return DEFAULT_METHOD;
  }
}

export async function setPrayerMethod(method: PrayerMethodKey): Promise<boolean> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.PRAYER_METHOD, method);
    return true;
  } catch (e) {
    logError('PrayerPrefs:setMethod', e);
    return false;
  }
}

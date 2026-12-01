import AsyncStorage from '@react-native-async-storage/async-storage';
import { type PrayerTimesFormatted } from '@/services/prayerTimes';
import { type PrayerMethodKey } from '@/constants/prayerConfig';
import { logError } from '@/lib/logger';
import { STORAGE_KEYS } from '@/lib/prayer-prefs';

export interface PrayerCache {
  formatted: PrayerTimesFormatted;
  date: string;
  locationKey: string;
  locationName: string;
  selectedCity: string;
  lat: number;
  lng: number;
  method: PrayerMethodKey;
}

export async function getPrayerCache(): Promise<PrayerCache | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.PRAYER_CACHE);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const candidate = parsed as Partial<PrayerCache>;
    if (
      typeof candidate.date !== 'string' ||
      typeof candidate.locationKey !== 'string' ||
      typeof candidate.locationName !== 'string' ||
      typeof candidate.selectedCity !== 'string' ||
      !Number.isFinite(candidate.lat) ||
      !Number.isFinite(candidate.lng) ||
      typeof candidate.formatted !== 'object' ||
      candidate.formatted === null
    ) {
      return null;
    }
    const cleanedLocationName = candidate.locationName
      .replace(/^[,\s]+|[,\s]+$/g, '')
      .replace(/,\s*,+/g, ',');
    return {
      ...(candidate as PrayerCache),
      locationName: cleanedLocationName,
    };
  } catch (e) {
    logError('PrayerCache:get', e);
    return null;
  }
}

export async function setPrayerCache(data: PrayerCache): Promise<boolean> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.PRAYER_CACHE, JSON.stringify(data));
    return true;
  } catch (e) {
    logError('PrayerCache:set', e);
    return false;
  }
}

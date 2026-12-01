import * as Location from 'expo-location';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { turkishCities, findNearestCity } from '@/data/cities';
import { BRAND } from '@/constants/brandConfig';
import type { PrayerMethodKey } from '@/constants/prayerConfig';
import { logError } from '@/lib/logger';

export interface LocationPreferences {
  locationMode: 'auto' | 'manual';
  lastLat: number;
  lastLng: number;
  lastLocationName: string;
  selectedMethod: PrayerMethodKey;
}

const LOCATION_PREFS_KEY = 'location_preferences';

export async function requestLocationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return true;
  }
  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === 'granted';
}

export async function getCurrentPosition(): Promise<{ latitude: number; longitude: number } | null> {
  try {
    if (Platform.OS === 'web') {
      return new Promise((resolve) => {
        if (!navigator.geolocation) {
          resolve(null);
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
          () => resolve(null),
          { enableHighAccuracy: false, timeout: 10000 }
        );
      });
    }

    const granted = await requestLocationPermission();
    if (!granted) return null;

    const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
  } catch (e) {
    logError('Location:getCurrentPosition', e);
    return null;
  }
}

export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  if (Platform.OS !== 'web') {
    try {
      const results = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
      if (results && results.length > 0) {
        const geo = results[0];
        const district = geo.subregion || geo.district || '';
        const city = geo.region || geo.city || '';
        if (district || city) {
          return district && city ? `${district}, ${city}` : district || city;
        }
      }
    } catch (e) { logError('Location:reverseGeocodeNative', e); }
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=tr`,
      { headers: { 'User-Agent': BRAND.nominatimUserAgent }, signal: controller.signal }
    );
    if (!res.ok) {
      throw new Error(`Nominatim HTTP ${res.status}`);
    }
    const data = await res.json();
    const addr = data.address || {};
    const district = addr.county || addr.town || addr.suburb || '';
    const city = addr.state || addr.city || '';
    if (district || city) {
      return district && city ? `${district}, ${city}` : district || city;
    }
  } catch (e) {
    logError('Location:reverseGeocodeNominatim', e);
  } finally {
    clearTimeout(timeoutId);
  }

  return findNearestCity(lat, lng);
}

export async function saveLocationPreferences(prefs: LocationPreferences): Promise<void> {
  try {
    await AsyncStorage.setItem(LOCATION_PREFS_KEY, JSON.stringify(prefs));
  } catch (e) { logError('Location:savePrefs', e); }
}

export async function loadLocationPreferences(): Promise<LocationPreferences | null> {
  try {
    const raw = await AsyncStorage.getItem(LOCATION_PREFS_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const candidate = parsed as Partial<LocationPreferences>;
    if (
      (candidate.locationMode !== 'auto' && candidate.locationMode !== 'manual') ||
      !Number.isFinite(candidate.lastLat) ||
      !Number.isFinite(candidate.lastLng) ||
      typeof candidate.lastLocationName !== 'string' ||
      typeof candidate.selectedMethod !== 'string'
    ) {
      return null;
    }
    return candidate as LocationPreferences;
  } catch (e) {
    logError('Location:loadPrefs', e);
    return null;
  }
}

export async function getLocationWithName(): Promise<{
  latitude: number;
  longitude: number;
  locationName: string;
  mode: 'auto' | 'manual';
} | null> {
  const savedCity = await AsyncStorage.getItem('selected_city').catch(e => { logError('Location:getSavedCity', e); return null; });
  const savedDistrict = await AsyncStorage.getItem('selected_district').catch(e => { logError('Location:getSavedDistrict', e); return null; });

  if (savedCity) {
    const city = turkishCities.find(c => c.name === savedCity);
    if (city) {
      const locName = savedDistrict ? `${savedDistrict}, ${savedCity}` : savedCity;
      return {
        latitude: city.lat,
        longitude: city.lng,
        locationName: locName,
        mode: 'manual',
      };
    }
  }

  const prefs = await loadLocationPreferences();
  if (prefs && prefs.locationMode === 'manual' && Number.isFinite(prefs.lastLat) && Number.isFinite(prefs.lastLng)) {
    return {
      latitude: prefs.lastLat,
      longitude: prefs.lastLng,
      locationName: prefs.lastLocationName || findNearestCity(prefs.lastLat, prefs.lastLng),
      mode: 'manual',
    };
  }

  const pos = await getCurrentPosition();
  if (pos) {
    const name = await reverseGeocode(pos.latitude, pos.longitude);
    await saveLocationPreferences({
      locationMode: 'auto',
      lastLat: pos.latitude,
      lastLng: pos.longitude,
      lastLocationName: name,
      selectedMethod: prefs?.selectedMethod || 'turkey',
    });
    return {
      latitude: pos.latitude,
      longitude: pos.longitude,
      locationName: name,
      mode: 'auto',
    };
  }

  const defaultCity = turkishCities[0];
  return {
    latitude: defaultCity.lat,
    longitude: defaultCity.lng,
    locationName: defaultCity.name,
    mode: 'auto',
  };
}

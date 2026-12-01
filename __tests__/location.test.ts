jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  reverseGeocodeAsync: jest.fn(),
  Accuracy: { Balanced: 3 },
}));

jest.mock('@/data/cities', () => ({
  turkishCities: [
    { name: 'İstanbul', districts: ['Kadikoy'], lat: 41.0082, lng: 28.9784 },
  ],
  findNearestCity: jest.fn().mockReturnValue('İstanbul'),
}));

jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  saveLocationPreferences,
  loadLocationPreferences,
  type LocationPreferences,
} from '@/services/location';

const SAMPLE_PREFS: LocationPreferences = {
  locationMode: 'manual',
  lastLat: 41.0082,
  lastLng: 28.9784,
  lastLocationName: 'İstanbul',
  selectedMethod: 'turkey',
};

const LOCATION_KEY = 'location_preferences';

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

describe('saveLocationPreferences', () => {
  it('writes JSON under the correct AsyncStorage key', async () => {
    await saveLocationPreferences(SAMPLE_PREFS);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      LOCATION_KEY,
      JSON.stringify(SAMPLE_PREFS),
    );
  });
});

describe('loadLocationPreferences', () => {
  it('returns null when key is absent', async () => {
    const result = await loadLocationPreferences();
    expect(result).toBeNull();
  });

  it('returns parsed object when valid JSON is stored', async () => {
    await AsyncStorage.setItem(LOCATION_KEY, JSON.stringify(SAMPLE_PREFS));
    const result = await loadLocationPreferences();
    expect(result).toEqual(SAMPLE_PREFS);
  });

  it('returns null when stored value is malformed JSON', async () => {
    await AsyncStorage.setItem(LOCATION_KEY, 'not valid json {{{');
    const result = await loadLocationPreferences();
    expect(result).toBeNull();
  });

  it('round-trips a save then load correctly', async () => {
    await saveLocationPreferences(SAMPLE_PREFS);
    const result = await loadLocationPreferences();
    expect(result).toEqual(SAMPLE_PREFS);
  });
});

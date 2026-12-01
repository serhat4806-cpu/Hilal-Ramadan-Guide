jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AUDIO_PREFS_STORAGE_KEY,
  DEFAULT_AUDIO_PREFS,
  buildAyahAudioUrl,
  formatRepeatLabel,
  getNextPlaybackRate,
  getNextRepeatMode,
  loadAudioPrefs,
  saveAudioPrefs,
} from '@/lib/audio-prefs';

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

describe('audio-prefs helpers', () => {
  it('builds CDN URLs for selected reciter and global ayah number', () => {
    expect(buildAyahAudioUrl('ar.alafasy', 1)).toBe(
      'https://cdn.islamic.network/quran/audio/128/ar.alafasy/1.mp3',
    );
    expect(buildAyahAudioUrl('ar.husary', 262)).toBe(
      'https://cdn.islamic.network/quran/audio/128/ar.husary/262.mp3',
    );
  });

  it('cycles playback rates through 0.75 -> 1 -> 1.25 -> 1.5 -> 0.75', () => {
    expect(getNextPlaybackRate(0.75)).toBe(1);
    expect(getNextPlaybackRate(1)).toBe(1.25);
    expect(getNextPlaybackRate(1.25)).toBe(1.5);
    expect(getNextPlaybackRate(1.5)).toBe(0.75);
  });

  it('cycles repeat modes through 1 -> 3 -> 5 -> 0 and formats labels', () => {
    expect(getNextRepeatMode(1)).toBe(3);
    expect(getNextRepeatMode(3)).toBe(5);
    expect(getNextRepeatMode(5)).toBe(0);
    expect(getNextRepeatMode(0)).toBe(1);
    expect(formatRepeatLabel(1)).toBe('1x');
    expect(formatRepeatLabel(3)).toBe('3x');
    expect(formatRepeatLabel(0)).toBe('∞');
  });
});

describe('loadAudioPrefs & saveAudioPrefs', () => {
  it('persists valid preferences and falls back cleanly on invalid JSON', async () => {
    await saveAudioPrefs({ reciterId: 'ar.husary', playbackRate: 1.25, repeatMode: 3 });
    expect(await loadAudioPrefs()).toEqual({
      reciterId: 'ar.husary',
      playbackRate: 1.25,
      repeatMode: 3,
    });

    await AsyncStorage.setItem(AUDIO_PREFS_STORAGE_KEY, '{corrupt');
    expect(await loadAudioPrefs()).toEqual(DEFAULT_AUDIO_PREFS);
  });
});

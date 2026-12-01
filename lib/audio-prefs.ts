import AsyncStorage from '@react-native-async-storage/async-storage';
import { logError } from '@/lib/logger';

export const AUDIO_PREFS_STORAGE_KEY = 'audio_prefs_v1';

export const RECITERS = [
  { id: 'ar.alafasy', name: 'Mishary Al-Afasy', shortName: 'Al-Afasy' },
  { id: 'ar.husary', name: 'Mahmoud Al-Husary', shortName: 'Al-Husary' },
  { id: 'ar.abdulbasitmurattal', name: 'Abdul Basit (Murattal)', shortName: 'Abdul Basit' },
  { id: 'ar.abdurrahmaansudais', name: 'Abdurrahman As-Sudais', shortName: 'As-Sudais' },
  { id: 'ar.minshawi', name: 'Muhammed Al-Minshawi', shortName: 'Al-Minshawi' },
] as const;

export type ReciterId = (typeof RECITERS)[number]['id'];
export const DEFAULT_RECITER_ID: ReciterId = 'ar.alafasy';

export const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5] as const;
export type PlaybackRate = (typeof PLAYBACK_RATES)[number];

/** `0` represents infinite repeat (`∞`). */
export const REPEAT_MODES = [1, 3, 5, 0] as const;
export type RepeatMode = (typeof REPEAT_MODES)[number];

export interface AudioPrefs {
  reciterId: ReciterId;
  playbackRate: PlaybackRate;
  repeatMode: RepeatMode;
}

export const DEFAULT_AUDIO_PREFS: AudioPrefs = {
  reciterId: DEFAULT_RECITER_ID,
  playbackRate: 1,
  repeatMode: 1,
};

export function isValidReciterId(value: unknown): value is ReciterId {
  return typeof value === 'string' && RECITERS.some(r => r.id === value);
}

export function getReciterById(id: ReciterId) {
  return RECITERS.find(r => r.id === id) ?? RECITERS[0];
}

export function buildAyahAudioUrl(reciterId: ReciterId, globalAyahNumber: number): string {
  return `https://cdn.islamic.network/quran/audio/128/${reciterId}/${globalAyahNumber}.mp3`;
}

export function getNextPlaybackRate(current: PlaybackRate): PlaybackRate {
  const idx = PLAYBACK_RATES.indexOf(current);
  return PLAYBACK_RATES[(idx + 1) % PLAYBACK_RATES.length];
}

export function getNextRepeatMode(current: RepeatMode): RepeatMode {
  const idx = REPEAT_MODES.indexOf(current);
  return REPEAT_MODES[(idx + 1) % REPEAT_MODES.length];
}

export function formatRepeatLabel(mode: RepeatMode): string {
  return mode === 0 ? '∞' : `${mode}x`;
}

function isValidPlaybackRate(value: unknown): value is PlaybackRate {
  return typeof value === 'number' && (PLAYBACK_RATES as readonly number[]).includes(value);
}

function isValidRepeatMode(value: unknown): value is RepeatMode {
  return typeof value === 'number' && (REPEAT_MODES as readonly number[]).includes(value);
}

export async function loadAudioPrefs(): Promise<AudioPrefs> {
  try {
    const raw = await AsyncStorage.getItem(AUDIO_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_AUDIO_PREFS;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return DEFAULT_AUDIO_PREFS;
    const v = parsed as Partial<AudioPrefs>;
    return {
      reciterId: isValidReciterId(v.reciterId) ? v.reciterId : DEFAULT_AUDIO_PREFS.reciterId,
      playbackRate: isValidPlaybackRate(v.playbackRate) ? v.playbackRate : DEFAULT_AUDIO_PREFS.playbackRate,
      repeatMode: isValidRepeatMode(v.repeatMode) ? v.repeatMode : DEFAULT_AUDIO_PREFS.repeatMode,
    };
  } catch (e) {
    logError('AudioPrefs:load', e);
    return DEFAULT_AUDIO_PREFS;
  }
}

export async function saveAudioPrefs(prefs: AudioPrefs): Promise<void> {
  try {
    await AsyncStorage.setItem(AUDIO_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch (e) {
    logError('AudioPrefs:save', e);
  }
}

import React, { createContext, useContext, useRef, useState, useCallback, useEffect, useMemo } from 'react';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';
import { surahs } from '@/data/quran-surahs';
import { logError } from '@/lib/logger';
import {
  DEFAULT_AUDIO_PREFS,
  buildAyahAudioUrl,
  getNextPlaybackRate,
  getNextRepeatMode,
  loadAudioPrefs,
  saveAudioPrefs,
  type PlaybackRate,
  type ReciterId,
  type RepeatMode,
} from '@/lib/audio-prefs';

/** Returns the 1-based global ayah number, or -1 if the surah/ayah is invalid. */
function getGlobalAyahNumber(surahId: number, ayahNumber: number): number {
  let total = 0;
  for (const s of surahs) {
    if (s.id === surahId) {
      if (!Number.isInteger(ayahNumber) || ayahNumber < 1 || ayahNumber > s.ayahCount) return -1;
      return total + ayahNumber;
    }
    total += s.ayahCount;
  }
  return -1;
}

export interface PlayingInfo {
  surahId: number;
  surahName: string;
  ayahNumber: number;
  totalAyahs: number;
}

interface AudioContextType {
  playing: boolean;
  loading: boolean;
  playingInfo: PlayingInfo | null;
  playAyah: (surahId: number, ayahNumber: number, totalAyahs: number, surahName: string) => void;
  playSurah: (surahId: number, surahName: string, totalAyahs: number) => void;
  togglePlayPause: () => void;
  playNext: () => void;
  playPrev: () => void;
  stop: () => void;
  seekTo: (ms: number) => void;
  progress: number;
  duration: number;
  reciterId: ReciterId;
  setReciterId: (id: ReciterId) => void;
  playbackRate: PlaybackRate;
  cyclePlaybackRate: () => void;
  repeatMode: RepeatMode;
  cycleRepeatMode: () => void;
  audioError: string | null;
  clearAudioError: () => void;
}

const AudioContext = createContext<AudioContextType | null>(null);

export function AudioProvider({ children }: { children: React.ReactNode }) {
  const playerRef = useRef<AudioPlayer | null>(null);
  const listenerSubRef = useRef<{ remove: () => void } | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [playingInfo, setPlayingInfo] = useState<PlayingInfo | null>(null);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [reciterId, setReciterIdState] = useState<ReciterId>(DEFAULT_AUDIO_PREFS.reciterId);
  const [playbackRate, setPlaybackRateState] = useState<PlaybackRate>(DEFAULT_AUDIO_PREFS.playbackRate);
  const [repeatMode, setRepeatModeState] = useState<RepeatMode>(DEFAULT_AUDIO_PREFS.repeatMode);
  const [audioError, setAudioError] = useState<string | null>(null);
  const reciterIdRef = useRef<ReciterId>(DEFAULT_AUDIO_PREFS.reciterId);
  const playbackRateRef = useRef<PlaybackRate>(DEFAULT_AUDIO_PREFS.playbackRate);
  const repeatModeRef = useRef<RepeatMode>(DEFAULT_AUDIO_PREFS.repeatMode);
  const repeatRemainingRef = useRef(0);
  const prefsModifiedRef = useRef(false);
  const playingInfoRef = useRef<PlayingInfo | null>(null);
  const loadAndPlayRef = useRef<(info: PlayingInfo) => void>(() => {});
  const lastProgressUpdateRef = useRef(0);
  const loadTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearLoadTimeout = useCallback(() => {
    if (loadTimeoutRef.current) {
      clearTimeout(loadTimeoutRef.current);
      loadTimeoutRef.current = null;
    }
  }, []);

  const clearAudioError = useCallback(() => {
    setAudioError(null);
  }, []);

  useEffect(() => {
    playingInfoRef.current = playingInfo;
  }, [playingInfo]);

  useEffect(() => {
    loadAudioPrefs().then(prefs => {
      if (prefsModifiedRef.current) return;
      reciterIdRef.current = prefs.reciterId;
      playbackRateRef.current = prefs.playbackRate;
      repeatModeRef.current = prefs.repeatMode;
      setReciterIdState(prefs.reciterId);
      setPlaybackRateState(prefs.playbackRate);
      setRepeatModeState(prefs.repeatMode);
    });
  }, []);

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'duckOthers',
    }).catch(e => logError('Audio:setMode', e));
    return () => {
      clearLoadTimeout();
      try {
        listenerSubRef.current?.remove();
        listenerSubRef.current = null;
      } catch (e) { logError('Audio:cleanupListener', e); }
      try {
        playerRef.current?.pause();
        playerRef.current?.remove();
        playerRef.current = null;
      } catch (e) { logError('Audio:cleanupPlayer', e); }
    };
  }, [clearLoadTimeout]);

  const destroyCurrentPlayer = useCallback(() => {
    clearLoadTimeout();
    try {
      listenerSubRef.current?.remove();
      listenerSubRef.current = null;
    } catch (e) { logError('Audio:destroyListener', e); }
    try {
      if (playerRef.current) {
        playerRef.current.pause();
        playerRef.current.remove();
        playerRef.current = null;
      }
    } catch (e) { logError('Audio:destroyPlayer', e); }
    lastProgressUpdateRef.current = 0;
    setProgress(0);
    setDuration(0);
  }, [clearLoadTimeout]);

  const loadAndPlay = useCallback((info: PlayingInfo) => {
    destroyCurrentPlayer();
    setAudioError(null);

    const globalNum = getGlobalAyahNumber(info.surahId, info.ayahNumber);
    if (globalNum <= 0) {
      logError('Audio:invalidAyah', `surah=${info.surahId} ayah=${info.ayahNumber}`);
      setLoading(false);
      setPlaying(false);
      setPlayingInfo(null);
      return;
    }

    setLoading(true);
    setPlayingInfo(info);
    repeatRemainingRef.current = repeatModeRef.current === 0 ? Infinity : Math.max(0, repeatModeRef.current - 1);
    const url = buildAyahAudioUrl(reciterIdRef.current, globalNum);

    try {
      const player = createAudioPlayer({ uri: url });
      playerRef.current = player;

      loadTimeoutRef.current = setTimeout(() => {
        if (playerRef.current !== player) return;
        logError('Audio:timeout', `Timed out loading ${url}`);
        destroyCurrentPlayer();
        setLoading(false);
        setPlaying(false);
        setPlayingInfo(null);
        setAudioError('audioLoadError');
      }, 12000);

      const sub = player.addListener('playbackStatusUpdate', (status: { currentTime?: number; duration?: number; didJustFinish?: boolean; isLoaded?: boolean; playing?: boolean }) => {
        try {
          if (playerRef.current !== player) return;

          if (status.isLoaded) {
            clearLoadTimeout();
            setLoading(false);
            setAudioError(null);
          }
          if (typeof status.playing === 'boolean') {
            // Keep UI in sync with external interruptions (audio focus loss, lock-screen controls).
            setPlaying(status.playing);
          }

          if (status.didJustFinish) {
            if (repeatModeRef.current === 0 || repeatRemainingRef.current > 0) {
              if (repeatModeRef.current !== 0) {
                repeatRemainingRef.current -= 1;
              }
              player.seekTo(0);
              player.play();
              return;
            }
            const current = playingInfoRef.current;
            if (current && current.ayahNumber < current.totalAyahs) {
              const next: PlayingInfo = { ...current, ayahNumber: current.ayahNumber + 1 };
              loadAndPlayRef.current(next);
            } else {
              destroyCurrentPlayer();
              setLoading(false);
              setPlaying(false);
              setPlayingInfo(null);
            }
            return;
          }

          const now = Date.now();
          if (now - lastProgressUpdateRef.current >= 500) {
            lastProgressUpdateRef.current = now;
            const currentMs = (status.currentTime || 0) * 1000;
            const durationMs = (status.duration || 0) * 1000;
            setProgress(prev => (Math.abs(prev - currentMs) < 1 ? prev : currentMs));
            if (durationMs > 0) setDuration(prev => (prev === durationMs ? prev : durationMs));
          }
        } catch (e) { logError('Audio:statusUpdate', e); }
      });

      listenerSubRef.current = sub;
      if (playbackRateRef.current !== 1) {
        try { player.setPlaybackRate(playbackRateRef.current); } catch (e) { logError('Audio:setRate', e); }
      }
      player.play();
      setPlaying(true);
    } catch (e) {
      logError('Audio:load', e);
      destroyCurrentPlayer();
      setLoading(false);
      setPlaying(false);
      setPlayingInfo(null);
      setAudioError('audioLoadError');
    }
  }, [clearLoadTimeout, destroyCurrentPlayer]);

  useEffect(() => {
    loadAndPlayRef.current = loadAndPlay;
  }, [loadAndPlay]);

  const playAyah = useCallback((
    surahId: number,
    ayahNumber: number,
    totalAyahs: number,
    surahName: string
  ) => {
    loadAndPlay({ surahId, ayahNumber, totalAyahs, surahName });
  }, [loadAndPlay]);

  const playSurah = useCallback((
    surahId: number,
    surahName: string,
    totalAyahs: number
  ) => {
    playAyah(surahId, 1, totalAyahs, surahName);
  }, [playAyah]);

  const togglePlayPause = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    try {
      // Read the player's real state so external interruptions can't desync the toggle.
      if (player.playing) {
        player.pause();
        setPlaying(false);
      } else {
        player.play();
        setPlaying(true);
      }
    } catch (e) {
      logError('Audio:togglePlay', e);
    }
  }, []);

  const playNext = useCallback(() => {
    const info = playingInfoRef.current;
    if (!info) return;
    if (info.ayahNumber < info.totalAyahs) {
      loadAndPlay({ ...info, ayahNumber: info.ayahNumber + 1 });
    }
  }, [loadAndPlay]);

  const playPrev = useCallback(() => {
    const info = playingInfoRef.current;
    if (!info) return;
    if (info.ayahNumber > 1) {
      loadAndPlay({ ...info, ayahNumber: info.ayahNumber - 1 });
    } else {
      try {
        if (playerRef.current) {
          playerRef.current.seekTo(0);
          playerRef.current.play();
          setPlaying(true);
        }
      } catch (e) {
        logError('Audio:seek', e);
      }
    }
  }, [loadAndPlay]);

  const stop = useCallback(() => {
    destroyCurrentPlayer();
    setLoading(false);
    setPlaying(false);
    setPlayingInfo(null);
    setAudioError(null);
  }, [destroyCurrentPlayer]);

  const seekTo = useCallback((ms: number) => {
    if (!playerRef.current) return;
    try {
      playerRef.current.seekTo(ms / 1000);
    } catch (e) {
      logError('Audio:seekTo', e);
    }
  }, []);

  const persistPrefs = useCallback(() => {
    saveAudioPrefs({
      reciterId: reciterIdRef.current,
      playbackRate: playbackRateRef.current,
      repeatMode: repeatModeRef.current,
    });
  }, []);

  const setReciterId = useCallback((id: ReciterId) => {
    prefsModifiedRef.current = true;
    reciterIdRef.current = id;
    setReciterIdState(id);
    persistPrefs();
    if (playingInfoRef.current) {
      loadAndPlayRef.current(playingInfoRef.current);
    }
  }, [persistPrefs]);

  const cyclePlaybackRate = useCallback(() => {
    prefsModifiedRef.current = true;
    const next = getNextPlaybackRate(playbackRateRef.current);
    playbackRateRef.current = next;
    setPlaybackRateState(next);
    persistPrefs();
    if (playerRef.current) {
      try { playerRef.current.setPlaybackRate(next); } catch (e) { logError('Audio:setRate', e); }
    }
  }, [persistPrefs]);

  const cycleRepeatMode = useCallback(() => {
    prefsModifiedRef.current = true;
    const next = getNextRepeatMode(repeatModeRef.current);
    repeatModeRef.current = next;
    repeatRemainingRef.current = next === 0 ? Infinity : Math.max(0, next - 1);
    setRepeatModeState(next);
    persistPrefs();
  }, [persistPrefs]);

  const value = useMemo(() => ({
    playing, loading, playingInfo,
    playAyah, playSurah, togglePlayPause,
    playNext, playPrev, stop, seekTo,
    progress, duration,
    reciterId, setReciterId,
    playbackRate, cyclePlaybackRate,
    repeatMode, cycleRepeatMode,
    audioError, clearAudioError,
  }), [
    playing, loading, playingInfo,
    playAyah, playSurah, togglePlayPause,
    playNext, playPrev, stop, seekTo,
    progress, duration,
    reciterId, setReciterId,
    playbackRate, cyclePlaybackRate,
    repeatMode, cycleRepeatMode,
    audioError, clearAudioError,
  ]);

  return (
    <AudioContext.Provider value={value}>
      {children}
    </AudioContext.Provider>
  );
}

export function useAudio() {
  const ctx = useContext(AudioContext);
  if (!ctx) throw new Error('useAudio must be used inside AudioProvider');
  return ctx;
}

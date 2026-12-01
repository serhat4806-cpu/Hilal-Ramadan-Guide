import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  PanResponder,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAudio } from '@/contexts/AudioContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { surahs } from '@/data/quran-surahs';
import quranPagesData from '@/data/quran_pages.json';
import { ReciterPickerModal } from '@/components/ReciterPickerModal';
import { formatRepeatLabel, getReciterById } from '@/lib/audio-prefs';

interface PageAyah {
  surah: number;
  ayah: number;
}

const pageData = quranPagesData as Record<string, PageAyah[]>;

function formatTime(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

interface MushafMiniPlayerProps {
  currentPage: number;
  totalPages: number;
  onPrevPage: () => void;
  onNextPage: () => void;
  bottomInset: number;
}

export default function MushafMiniPlayer({
  currentPage,
  totalPages,
  onPrevPage,
  onNextPage,
  bottomInset,
}: MushafMiniPlayerProps) {
  const { colors } = useTheme();
  const { language } = useLanguage();
  const {
    playAyah, stop, playing, loading, playingInfo,
    togglePlayPause, progress, duration, seekTo,
    reciterId, setReciterId,
    playbackRate, cyclePlaybackRate,
    repeatMode, cycleRepeatMode,
  } = useAudio();

  const [showReciterPicker, setShowReciterPicker] = useState(false);

  const [seekBarWidth, setSeekBarWidth] = useState(0);
  const [isSeeking, setIsSeeking] = useState(false);
  const [seekPosition, setSeekPosition] = useState(0);
  const seekBarWidthRef = useRef(0);
  const seekRatioRef = useRef(0);

  const pageAyahs = useMemo(() => {
    return pageData[String(currentPage)] || [];
  }, [currentPage]);

  const firstAyah = useMemo(() => {
    return pageAyahs.length > 0 ? pageAyahs[0] : null;
  }, [pageAyahs]);

  const lastAyah = useMemo(() => {
    return pageAyahs.length > 0 ? pageAyahs[pageAyahs.length - 1] : null;
  }, [pageAyahs]);

  const surahInfo = useMemo(() => {
    if (!firstAyah) return null;
    return surahs.find(s => s.id === firstAyah.surah) ?? null;
  }, [firstAyah]);

  const surahName = useMemo(() => {
    if (!surahInfo) return '';
    if (language === 'ar') return surahInfo.nameAr;
    if (language === 'en') return surahInfo.nameEn;
    return surahInfo.nameTr;
  }, [surahInfo, language]);

  const pageStartingSurahs = useMemo(() => {
    const seen = new Set<number>();
    const result: (typeof surahs)[number][] = [];
    for (const a of pageAyahs) {
      if (a.ayah === 1 && !seen.has(a.surah)) {
        seen.add(a.surah);
        const s = surahs.find(s => s.id === a.surah);
        if (s) result.push(s);
      }
    }
    return result;
  }, [pageAyahs]);

  const surahNamesText = useMemo(() => {
    if (pageStartingSurahs.length > 0) {
      return pageStartingSurahs
        .map(s => {
          const name = language === 'ar' ? s.nameAr : language === 'en' ? s.nameEn : s.nameTr;
          return `${s.id} ${name}`;
        })
        .join(' • ');
    }
    if (!surahInfo) return '—';
    return `${surahInfo.id} ${surahName}`;
  }, [pageStartingSurahs, surahInfo, surahName, language]);

  const ayahRangeText = useMemo(() => {
    if (!firstAyah || !lastAyah) return '';
    if (firstAyah.surah === lastAyah.surah) {
      if (firstAyah.ayah === lastAyah.ayah) return `${firstAyah.ayah}`;
      return `${firstAyah.ayah}-${lastAyah.ayah}`;
    }
    const lastSurah = surahs.find(s => s.id === lastAyah.surah);
    const lastName = lastSurah
      ? (language === 'ar' ? lastSurah.nameAr : language === 'en' ? lastSurah.nameEn : lastSurah.nameTr)
      : '';
    return `${firstAyah.ayah} → ${lastName} ${lastAyah.ayah}`;
  }, [firstAyah, lastAyah, language]);

  const isPageAudioLoaded = useMemo(() => {
    if (!playingInfo || pageAyahs.length === 0) return false;
    return pageAyahs.some(a => a.surah === playingInfo.surahId && a.ayah === playingInfo.ayahNumber);
  }, [pageAyahs, playingInfo]);

  const handlePlayPause = useCallback(() => {
    if (!firstAyah || !surahInfo) return;
    if (isPageAudioLoaded) {
      togglePlayPause();
      return;
    }
    playAyah(firstAyah.surah, firstAyah.ayah, surahInfo.ayahCount, surahName);
  }, [firstAyah, surahInfo, isPageAudioLoaded, togglePlayPause, playAyah, surahName]);

  const handleStop = useCallback(() => {
    stop();
  }, [stop]);

  const safeProgress = playingInfo ? progress : 0;
  const safeDuration = playingInfo ? duration : 0;
  const progressRatio = safeDuration > 0 ? Math.min(safeProgress / safeDuration, 1) : 0;
  const displayRatio = isSeeking ? seekPosition : progressRatio;

  const panResponder = useMemo(() => {
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        setIsSeeking(true);
        const x = e.nativeEvent.locationX;
        const ratio = Math.max(0, Math.min(1, x / (seekBarWidthRef.current || 1)));
        seekRatioRef.current = ratio;
        setSeekPosition(ratio);
      },
      onPanResponderMove: (e) => {
        const x = e.nativeEvent.locationX;
        const ratio = Math.max(0, Math.min(1, x / (seekBarWidthRef.current || 1)));
        seekRatioRef.current = ratio;
        setSeekPosition(ratio);
      },
      onPanResponderRelease: () => {
        if (duration > 0) {
          seekTo(seekRatioRef.current * duration);
        }
        setIsSeeking(false);
      },
      onPanResponderTerminate: () => {
        setIsSeeking(false);
      },
    });
  }, [duration, seekTo]);

  const handleSeekBarLayout = useCallback((e: { nativeEvent: { layout: { width: number } } }) => {
    const w = e.nativeEvent.layout.width;
    setSeekBarWidth(w);
    seekBarWidthRef.current = w;
  }, []);

  const webBottom = Platform.OS === 'web' ? 34 : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: bottomInset + webBottom }]}>
      <View style={styles.metadataRow}>
        <View style={styles.metadataLeft}>
          <Text style={[styles.surahName, { color: colors.text }]} numberOfLines={1} ellipsizeMode="tail">
            {surahNamesText}
          </Text>
          {ayahRangeText ? (
            <Text style={[styles.metaSub, { color: colors.textSecondary }]} numberOfLines={1}>
              {language === 'ar' ? 'آية' : language === 'en' ? 'Ayah' : 'Ayet'} {ayahRangeText}
            </Text>
          ) : null}
        </View>
        <View style={styles.metadataRight}>
          <Text style={[styles.pageNum, { color: colors.textSecondary }]}>
            {currentPage}/{totalPages}
          </Text>
          <Pressable
            onPress={() => setShowReciterPicker(true)}
            style={styles.reciterBtn}
            hitSlop={6}
            testID="mushaf-reciter-btn"
          >
            <Text style={[styles.reciter, { color: colors.primary }]}>
              {getReciterById(reciterId).shortName} ▾
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.seekRow}>
        <Text style={[styles.timeText, { color: colors.textSecondary }]}>
          {formatTime(isSeeking ? seekPosition * safeDuration : safeProgress)}
        </Text>
        <View
          style={styles.seekBarContainer}
          onLayout={handleSeekBarLayout}
          {...panResponder.panHandlers}
        >
          <View style={[styles.seekTrack, { backgroundColor: colors.border }]}>
            <View
              style={[
                styles.seekFill,
                { backgroundColor: colors.primary, width: `${displayRatio * 100}%` },
              ]}
            />
          </View>
          <View
            style={[
              styles.seekThumb,
              {
                backgroundColor: colors.primary,
                left: seekBarWidth * displayRatio - 7,
              },
            ]}
          />
        </View>
        <Text style={[styles.timeText, { color: colors.textSecondary }]}>
          {formatTime(safeDuration)}
        </Text>
      </View>

      <View style={styles.controlsRow}>
        <Pressable onPress={onPrevPage} disabled={currentPage <= 1} style={styles.navBtn} hitSlop={10}>
          <Ionicons name="chevron-back" size={22} color={currentPage <= 1 ? colors.border : colors.textSecondary} />
        </Pressable>

        <View style={styles.centerControls}>
          <Pressable
            onPress={handleStop}
            disabled={!playingInfo}
            style={styles.controlBtn}
            hitSlop={8}
          >
            <Ionicons
              name="stop"
              size={22}
              color={playingInfo ? colors.text : colors.border}
            />
          </Pressable>

          <Pressable onPress={handlePlayPause} style={styles.playBtn} hitSlop={6}>
            {loading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons
                name={isPageAudioLoaded && playing ? 'pause' : 'play'}
                size={26}
                color="#fff"
                style={!(isPageAudioLoaded && playing) ? { marginLeft: 2 } : undefined}
              />
            )}
          </Pressable>

          <View style={styles.miniChips}>
            <Pressable
              onPress={cyclePlaybackRate}
              style={[
                styles.miniChip,
                {
                  backgroundColor: playbackRate !== 1 ? colors.primaryLight : colors.surfaceSecondary,
                  borderColor: playbackRate !== 1 ? colors.primary : colors.border,
                },
              ]}
              hitSlop={4}
              testID="mushaf-speed-btn"
            >
              <Text style={[styles.miniChipText, { color: playbackRate !== 1 ? colors.primary : colors.textSecondary }]}>
                {playbackRate}x
              </Text>
            </Pressable>
            <Pressable
              onPress={cycleRepeatMode}
              style={[
                styles.miniChip,
                {
                  backgroundColor: repeatMode !== 1 ? colors.primaryLight : colors.surfaceSecondary,
                  borderColor: repeatMode !== 1 ? colors.primary : colors.border,
                },
              ]}
              hitSlop={4}
              testID="mushaf-repeat-btn"
            >
              <Ionicons
                name="repeat"
                size={12}
                color={repeatMode !== 1 ? colors.primary : colors.textSecondary}
              />
              <Text style={[styles.miniChipText, { color: repeatMode !== 1 ? colors.primary : colors.textSecondary }]}>
                {formatRepeatLabel(repeatMode)}
              </Text>
            </Pressable>
          </View>
        </View>

        <Pressable onPress={onNextPage} disabled={currentPage >= totalPages} style={styles.navBtn} hitSlop={10}>
          <Ionicons name="chevron-forward" size={22} color={currentPage >= totalPages ? colors.border : colors.textSecondary} />
        </Pressable>
      </View>

      <ReciterPickerModal
        visible={showReciterPicker}
        selectedId={reciterId}
        onSelect={setReciterId}
        onClose={() => setShowReciterPicker(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    paddingTop: 10,
    paddingHorizontal: 16,
  },
  metadataRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  metadataLeft: {
    flex: 1,
    marginRight: 12,
  },
  surahName: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
  metaSub: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginTop: 1,
  },
  metadataRight: {
    alignItems: 'flex-end',
  },
  pageNum: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  reciterBtn: {
    marginTop: 1,
  },
  reciter: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  miniChips: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  miniChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  miniChipText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  seekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  timeText: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    width: 36,
    textAlign: 'center',
  },
  seekBarContainer: {
    flex: 1,
    height: 28,
    justifyContent: 'center',
  },
  seekTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  seekFill: {
    height: '100%',
    borderRadius: 2,
  },
  seekThumb: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    top: 7,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 4,
  },
  navBtn: {
    padding: 8,
  },
  centerControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  controlBtn: {
    padding: 6,
  },
  playBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#1B6B3A',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

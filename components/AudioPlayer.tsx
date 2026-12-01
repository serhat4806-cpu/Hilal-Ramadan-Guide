import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator, DimensionValue } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/contexts/ThemeContext';
import { useAudio } from '@/contexts/AudioContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { ReciterPickerModal } from '@/components/ReciterPickerModal';
import { formatRepeatLabel, getReciterById } from '@/lib/audio-prefs';

export function AudioPlayer() {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const [showReciterPicker, setShowReciterPicker] = useState(false);
  const {
    playing, loading, playingInfo,
    togglePlayPause, playNext, playPrev, stop,
    progress, duration,
    reciterId, setReciterId,
    playbackRate, cyclePlaybackRate,
    repeatMode, cycleRepeatMode,
    audioError, clearAudioError,
  } = useAudio();

  if (!playingInfo && !audioError) return null;

  if (!playingInfo && audioError) {
    return (
      <View style={[styles.container, styles.errorBanner, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <Ionicons name="cloud-offline-outline" size={18} color="#DC2626" />
        <Text style={[styles.errorText, { color: colors.text }]} numberOfLines={2}>
          {t(audioError)}
        </Text>
        <Pressable onPress={clearAudioError} style={styles.ctrlBtn} hitSlop={8}>
          <Ionicons name="close" size={18} color={colors.textSecondary} />
        </Pressable>
      </View>
    );
  }

  if (!playingInfo) return null;

  const percent = duration > 0 ? Math.min(100, Math.max(0, (progress / duration) * 100)) : 0;
  const formatTime = (ms: number) => {
    const total = Math.floor(Math.max(0, ms) / 1000);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const isFirstAyah = playingInfo.ayahNumber === 1;
  const isLastAyah = playingInfo.ayahNumber === playingInfo.totalAyahs;

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
      <View style={[styles.progressBar, { backgroundColor: colors.surfaceSecondary }]}>
        <View style={[styles.progressFill, { backgroundColor: colors.primary, width: `${percent}%` as DimensionValue }]} />
      </View>

      <View style={styles.content}>
        <View style={styles.info}>
          <Text style={[styles.surahName, { color: colors.text }]} numberOfLines={1}>
            {playingInfo.surahName}
          </Text>
          <Text style={[styles.ayahLabel, { color: colors.textSecondary }]}>
            {t('ayahLabel')} {playingInfo.ayahNumber} / {playingInfo.totalAyahs}
          </Text>
          {duration > 0 && (
            <Text style={[styles.timeLabel, { color: colors.textTertiary }]}>
              {formatTime(progress)} / {formatTime(duration)}
            </Text>
          )}
        </View>

        <View style={styles.controls}>
          <Pressable
            onPress={playPrev}
            disabled={isFirstAyah}
            style={[styles.ctrlBtn, isFirstAyah && styles.ctrlDisabled]}
          >
            <Ionicons name="play-skip-back" size={22} color={isFirstAyah ? colors.textTertiary : colors.text} />
          </Pressable>

          <Pressable
            onPress={togglePlayPause}
            style={[styles.playBtn, { backgroundColor: colors.primary }]}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name={playing ? 'pause' : 'play'} size={22} color="#fff" />
            )}
          </Pressable>

          <Pressable
            onPress={playNext}
            disabled={isLastAyah}
            style={[styles.ctrlBtn, isLastAyah && styles.ctrlDisabled]}
          >
            <Ionicons name="play-skip-forward" size={22} color={isLastAyah ? colors.textTertiary : colors.text} />
          </Pressable>

          <Pressable onPress={stop} style={styles.ctrlBtn}>
            <Ionicons name="close-circle-outline" size={22} color={colors.textSecondary} />
          </Pressable>
        </View>
      </View>

      <View style={[styles.optionsRow, { borderTopColor: colors.border }]}>
        <Pressable
          style={[styles.optionChip, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
          onPress={() => setShowReciterPicker(true)}
          testID="audio-reciter-btn"
        >
          <Ionicons name="mic-outline" size={13} color={colors.primary} />
          <Text style={[styles.optionChipText, { color: colors.text }]} numberOfLines={1}>
            {getReciterById(reciterId).shortName}
          </Text>
          <Ionicons name="chevron-down" size={12} color={colors.textTertiary} />
        </Pressable>

        <View style={styles.optionRight}>
          <Pressable
            style={[
              styles.optionChip,
              {
                backgroundColor: playbackRate !== 1 ? colors.primaryLight : colors.surfaceSecondary,
                borderColor: playbackRate !== 1 ? colors.primary : colors.border,
              },
            ]}
            onPress={cyclePlaybackRate}
            testID="audio-speed-btn"
          >
            <Text style={[styles.optionChipText, { color: playbackRate !== 1 ? colors.primary : colors.textSecondary }]}>
              {playbackRate}x
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.optionChip,
              {
                backgroundColor: repeatMode !== 1 ? colors.primaryLight : colors.surfaceSecondary,
                borderColor: repeatMode !== 1 ? colors.primary : colors.border,
              },
            ]}
            onPress={cycleRepeatMode}
            testID="audio-repeat-btn"
          >
            <Ionicons
              name="repeat"
              size={13}
              color={repeatMode !== 1 ? colors.primary : colors.textSecondary}
            />
            <Text style={[styles.optionChipText, { color: repeatMode !== 1 ? colors.primary : colors.textSecondary }]}>
              {formatRepeatLabel(repeatMode)}
            </Text>
          </Pressable>
        </View>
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 8,
  },
  progressBar: {
    height: 3,
    width: '100%',
  },
  progressFill: {
    height: 3,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  surahName: {
    fontSize: 14,
    fontFamily: 'Inter_700Bold',
  },
  ayahLabel: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  timeLabel: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ctrlBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
  },
  ctrlDisabled: {
    opacity: 0.35,
  },
  playBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  optionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  optionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  optionChipText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
  },
});

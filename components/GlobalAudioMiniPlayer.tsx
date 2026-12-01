import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useSegments } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useAudio } from '@/contexts/AudioContext';
import { useLanguage } from '@/contexts/LanguageContext';

export function GlobalAudioMiniPlayer() {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const { playingInfo, playing, togglePlayPause, stop, audioError, clearAudioError } = useAudio();
  const insets = useSafeAreaInsets();
  const segments = useSegments();

  if (!playingInfo && !audioError) return null;

  // Hide on surah detail screen (quran/[surahId]) — it has its own full-featured player
  if (segments[0] === 'quran' && segments.length >= 2) return null;

  const isTabScreen = segments[0] === '(tabs)';
  const bottomOffset = isTabScreen
    ? (Platform.OS === 'web' ? 92 : insets.bottom + 66)
    : (insets.bottom + 16);

  if (!playingInfo && audioError) {
    return (
      <View
        style={[
          styles.container,
          {
            bottom: bottomOffset,
            backgroundColor: colors.surface,
            borderColor: '#DC2626',
          },
        ]}
      >
        <Ionicons name="cloud-offline-outline" size={20} color="#DC2626" />
        <View style={styles.info}>
          <Text style={[styles.label, { color: colors.text }]} numberOfLines={2}>
            {t(audioError)}
          </Text>
        </View>
        <Pressable onPress={clearAudioError} style={styles.closeBtn} hitSlop={8}>
          <Ionicons name="close" size={20} color={colors.textSecondary} />
        </Pressable>
      </View>
    );
  }

  if (!playingInfo) return null;

  const handleBodyPress = () => {
    router.push({
      pathname: '/quran/[surahId]',
      params: { surahId: String(playingInfo.surahId) },
    });
  };

  const label = `${playingInfo.surahName}  •  Ayet ${playingInfo.ayahNumber} / ${playingInfo.totalAyahs}`;

  return (
    <View
      style={[
        styles.container,
        {
          bottom: bottomOffset,
          backgroundColor: colors.primaryLight,
          borderColor: colors.primary,
        },
      ]}
    >
      {/* Full-card navigation pressable sits behind controls (rendered first = lower z-order) */}
      <Pressable style={StyleSheet.absoluteFill} onPress={handleBodyPress} />

      {/* Play/Pause — rendered on top, captures its own touches */}
      <Pressable
        onPress={togglePlayPause}
        style={[styles.playBtn, { backgroundColor: colors.primary }]}
        hitSlop={8}
      >
        <Ionicons name={playing ? 'pause' : 'play'} size={18} color="#fff" />
      </Pressable>

      {/* Label — pointer-events none so taps fall through to the full-card Pressable */}
      <View style={styles.info} pointerEvents="none">
        <Text style={[styles.label, { color: colors.text }]} numberOfLines={1}>
          {label}
        </Text>
      </View>

      {/* Close — rendered on top, captures its own touches */}
      <Pressable onPress={stop} style={styles.closeBtn} hitSlop={8}>
        <Ionicons name="close" size={20} color={colors.textSecondary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 999,
  },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
  },
  label: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  closeBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

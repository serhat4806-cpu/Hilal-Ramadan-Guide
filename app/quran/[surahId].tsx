import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { WEB_HEADER_OFFSET } from '@/constants/layout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useFavorites } from '@/contexts/FavoritesContext';
import { useAudio } from '@/contexts/AudioContext';
import { surahs } from '@/data/quran-surahs';
import { getSurahMushafPage } from '@/lib/surah-to-mushaf-page';
import { ThemeToggleButton } from '@/components/ThemeToggleButton';
import { AudioPlayer } from '@/components/AudioPlayer';
import { QuranQuickAccessSheet } from '@/components/QuranQuickAccessSheet';
import { useAds } from '@/contexts/AdContext';
import { getAyahsBySurahId, Ayah } from '@/services/quranRepository';

export default function SurahDetailScreen() {
  const { surahId, ayah } = useLocalSearchParams<{ surahId: string; ayah?: string }>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t, language } = useLanguage();
  const { isVerseFavorite, toggleFavoriteVerse } = useFavorites();
  const { playAyah, playSurah, playingInfo, playing, togglePlayPause } = useAudio();
  const [showArabic, setShowArabic] = useState(true);
  const [showQuickAccess, setShowQuickAccess] = useState(false);
  const { trackPageView, canShowInterstitial, showInterstitial } = useAds();

  useEffect(() => {
    trackPageView();
    if (canShowInterstitial) showInterstitial();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Track page view once per surah navigation
  }, [surahId]);

  const [showTranslation, setShowTranslation] = useState(true);
  const listRef = useRef<FlatList>(null);
  const scrollRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (scrollRetryTimerRef.current) clearTimeout(scrollRetryTimerRef.current);
    };
  }, []);

  const surahIdStr = Array.isArray(surahId) ? surahId[0] : surahId;
  const numericSurahId = Number(surahIdStr);
  const surah = surahs.find(s => s.id === numericSurahId);
  const webTop = WEB_HEADER_OFFSET;
  const mushafPage = !isNaN(numericSurahId) ? getSurahMushafPage(numericSurahId) : 1;

  const isThisSurahPlaying = playingInfo?.surahId === numericSurahId;
  const playingAyahNumber = playingInfo?.ayahNumber;
  const surahDisplayName = surah
    ? (language === 'ar' ? surah.nameAr : language === 'en' ? surah.nameEn : surah.nameTr)
    : '';

  const ayahs = useMemo(() => getAyahsBySurahId(numericSurahId, language), [numericSurahId, language]);

  useEffect(() => {
    const ayahParam = Array.isArray(ayah) ? ayah[0] : ayah;
    if (!ayahParam || ayahs.length === 0) return;
    const targetAyah = Number(ayahParam);
    if (!Number.isInteger(targetAyah) || targetAyah < 1 || targetAyah > ayahs.length) return;
    const timer = setTimeout(() => {
      listRef.current?.scrollToIndex({ index: targetAyah - 1, animated: true, viewOffset: 80 });
    }, 250);
    return () => clearTimeout(timer);
  }, [ayah, ayahs.length]);

  useEffect(() => {
    if (!isThisSurahPlaying || !playingAyahNumber || ayahs.length === 0) return;
    const idx = playingAyahNumber - 1;
    if (idx >= 0 && idx < ayahs.length) {
      const timer = setTimeout(() => {
        listRef.current?.scrollToIndex({ index: idx, animated: true, viewOffset: 80 });
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [playingAyahNumber, isThisSurahPlaying, ayahs.length]);

  const handleSurahPlay = useCallback(async () => {
    if (!surah) return;
    if (isThisSurahPlaying) {
      await togglePlayPause();
    } else {
      await playSurah(numericSurahId, surah.nameTr, surah.ayahCount);
    }
  }, [surah, isThisSurahPlaying, numericSurahId, togglePlayPause, playSurah]);

  const handleAyahPlay = useCallback(async (ayahNumber: number) => {
    if (!surah) return;
    if (isThisSurahPlaying && playingInfo?.ayahNumber === ayahNumber) {
      await togglePlayPause();
    } else {
      await playAyah(numericSurahId, ayahNumber, surah.ayahCount, surah.nameTr);
    }
  }, [surah, isThisSurahPlaying, numericSurahId, playingInfo?.ayahNumber, togglePlayPause, playAyah]);

  const handleToggleFav = useCallback((item: Ayah) => {
    const verseKey = `${surahId}:${item.number}`;
    toggleFavoriteVerse({
      key: verseKey,
      arabic: item.arabic,
      translation: item.translation,
      surahName: surah?.nameTr || '',
    });
  }, [surahId, surah, toggleFavoriteVerse]);

  const renderAyah = useCallback(({ item }: { item: Ayah }) => {
    const verseKey = `${surahId}:${item.number}`;
    const isFav = isVerseFavorite(verseKey);
    const isCurrentlyPlaying = isThisSurahPlaying && playingInfo?.ayahNumber === item.number;
    const isCurrentAyah = isThisSurahPlaying && playingInfo?.ayahNumber === item.number;

    return (
      <View style={[
        styles.ayahCard,
        {
          backgroundColor: isCurrentAyah ? colors.primaryLight : colors.card,
          borderColor: isCurrentAyah ? colors.primary : colors.cardBorder,
          borderWidth: isCurrentAyah ? 1.5 : 1,
        }
      ]}>
        <View style={styles.ayahHeader}>
          <View style={[styles.ayahNumberBadge, { backgroundColor: isCurrentAyah ? colors.primary : colors.primaryLight }]}>
            <Text style={[styles.ayahNumber, { color: isCurrentAyah ? '#fff' : colors.primary }]}>{item.number}</Text>
          </View>
          <View style={styles.ayahActions}>
            <Pressable onPress={() => handleAyahPlay(item.number)} style={styles.ayahPlayBtn}>
              <Ionicons
                name={isCurrentlyPlaying && playing ? 'pause-circle' : 'play-circle'}
                size={26}
                color={isCurrentAyah ? colors.primary : colors.textTertiary}
              />
            </Pressable>
            <Pressable onPress={() => handleToggleFav(item)}>
              <Ionicons
                name={isFav ? 'heart' : 'heart-outline'}
                size={20}
                color={isFav ? colors.error : colors.textTertiary}
              />
            </Pressable>
          </View>
        </View>
        {showArabic && (
          <Text style={[styles.arabicText, { color: isCurrentAyah ? colors.primaryDark : colors.arabicText }]}>{item.arabic}</Text>
        )}
        {showTranslation && (
          <Text style={[styles.translationText, { color: colors.textSecondary }]}>{item.translation}</Text>
        )}
      </View>
    );
  }, [surahId, colors, showArabic, showTranslation, isThisSurahPlaying, playingInfo?.ayahNumber, playing, isVerseFavorite, handleAyahPlay, handleToggleFav]);

  const bismillah = surah && surah.id !== 1 && surah.id !== 9;
  const surahPlayIcon = isThisSurahPlaying && playing ? 'pause' : 'play';

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTop + 8, backgroundColor: colors.background }]}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>{surahDisplayName}</Text>
            <Text style={[styles.headerSubtitle, { color: colors.primary }]}>{surah?.nameAr || ''}</Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable onPress={() => setShowArabic(v => !v)}>
              <Ionicons name={showArabic ? 'text' : 'text-outline'} size={20} color={showArabic ? colors.primary : colors.textTertiary} />
            </Pressable>
            <Pressable onPress={() => setShowTranslation(v => !v)}>
              <Ionicons name={showTranslation ? 'language' : 'language-outline'} size={20} color={showTranslation ? colors.primary : colors.textTertiary} />
            </Pressable>
            <ThemeToggleButton />
          </View>
        </View>
        <View style={styles.actionRow}>
          <Pressable
            style={[styles.actionBtn, {
              backgroundColor: isThisSurahPlaying ? colors.primary : colors.primaryLight,
              borderColor: colors.primary,
              flex: 1,
            }]}
            onPress={handleSurahPlay}
          >
            <Ionicons name={surahPlayIcon} size={15} color={isThisSurahPlaying ? '#fff' : colors.primary} />
            <Text style={[styles.actionBtnText, { color: isThisSurahPlaying ? '#fff' : colors.primary }]}>
              {isThisSurahPlaying && playing ? t('pause') : t('play')}
            </Text>
          </Pressable>
          <Pressable
            style={[styles.actionBtn, {
              backgroundColor: colors.card,
              borderColor: colors.border,
              flex: 1,
            }]}
            onPress={() => {
              if (__DEV__) {
                console.log('[Mushaf] surahId (raw):', surahId, '| numericSurahId:', numericSurahId, '| mushafPage:', mushafPage);
              }
              router.push({ pathname: '/mushaf', params: { page: String(mushafPage) } });
            }}
          >
            <Ionicons name="book-outline" size={15} color={colors.primary} />
            <Text style={[styles.actionBtnText, { color: colors.primary }]}>{t('mushaf')}</Text>
          </Pressable>
          <Pressable
            style={[styles.actionBtn, styles.actionBtnSolid, { flex: 1 }]}
            onPress={() => setShowQuickAccess(true)}
            testID="quick-access-btn"
          >
            <Ionicons name="compass" size={15} color="#fff" />
            <Text style={[styles.actionBtnText, { color: '#fff' }]}>{t('quickAccess')}</Text>
          </Pressable>
        </View>
      </View>

      <FlatList
        ref={listRef}
        data={ayahs}
        renderItem={renderAyah}
        keyExtractor={item => String(item.number)}
        contentContainerStyle={[styles.list, playingInfo && { paddingBottom: 88 }]}
        showsVerticalScrollIndicator={false}
        initialNumToRender={10}
        windowSize={5}
        maxToRenderPerBatch={5}
        updateCellsBatchingPeriod={50}
        onScrollToIndexFailed={(info) => {
          listRef.current?.scrollToOffset({
            offset: info.averageItemLength * info.index,
            animated: false,
          });
          if (scrollRetryTimerRef.current) clearTimeout(scrollRetryTimerRef.current);
          scrollRetryTimerRef.current = setTimeout(() => {
            scrollRetryTimerRef.current = null;
            listRef.current?.scrollToIndex({ index: info.index, animated: true, viewOffset: 80 });
          }, 120);
        }}
        ListHeaderComponent={
          bismillah ? (
            <View style={[styles.bismillah, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <Text style={[styles.bismillahText, { color: colors.primary }]}>
                بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ
              </Text>
            </View>
          ) : null
        }
        scrollEnabled={!!ayahs.length}
      />

      <View style={{ paddingBottom: insets.bottom }}>
        <AudioPlayer />
      </View>

      <QuranQuickAccessSheet
        visible={showQuickAccess}
        onClose={() => setShowQuickAccess(false)}
        initialSurahId={numericSurahId}
        onNavigate={(page) => {
          setShowQuickAccess(false);
          router.push({ pathname: '/mushaf', params: { page: String(page) } });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 8 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  backBtn: { padding: 4 },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: 18, fontFamily: 'Inter_700Bold' },
  headerSubtitle: { fontSize: 16, fontFamily: 'Amiri_700Bold' },
  headerActions: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  actionBtnSolid: {
    backgroundColor: '#1B6B3A',
    borderColor: '#1B6B3A',
  },
  actionBtnText: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  list: { paddingHorizontal: 16, paddingBottom: 40, gap: 8 },
  bismillah: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: 4,
  },
  bismillahText: { fontSize: 26, fontFamily: 'Amiri_700Bold', textAlign: 'center' },
  ayahCard: { padding: 16, borderRadius: 14, borderWidth: 1 },
  ayahHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  ayahNumberBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ayahNumber: { fontSize: 13, fontFamily: 'Inter_700Bold' },
  ayahActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ayahPlayBtn: { padding: 2 },
  arabicText: {
    fontSize: 24,
    fontFamily: 'Amiri_400Regular',
    textAlign: 'right',
    lineHeight: 46,
    writingDirection: 'rtl',
    marginBottom: 12,
  },
  translationText: { fontSize: 14, fontFamily: 'Inter_400Regular', lineHeight: 22 },
});

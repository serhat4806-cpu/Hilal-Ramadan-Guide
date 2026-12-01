import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, TextInput } from 'react-native';
import { WEB_HEADER_OFFSET } from '@/constants/layout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, Href } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { surahs, SurahMeta } from '@/data/quran-surahs';
import { useFavorites, FavoriteVerse } from '@/contexts/FavoritesContext';
import { ThemeToggleButton } from '@/components/ThemeToggleButton';
import { QuranQuickAccessSheet } from '@/components/QuranQuickAccessSheet';

const SURAH_ITEM_HEIGHT = 76;
const SURAH_LIST_GAP = 8;
const getSurahItemLayout = (_: unknown, index: number) => ({
  length: SURAH_ITEM_HEIGHT,
  offset: index * (SURAH_ITEM_HEIGHT + SURAH_LIST_GAP),
  index,
});

export default function QuranScreen() {
  const insets = useSafeAreaInsets();
  const { colors, resolvedMode } = useTheme();
  const { t, language } = useLanguage();
  const { favoriteVerses, toggleFavoriteVerse } = useFavorites();
  const [search, setSearch] = useState('');
  const [showFavs, setShowFavs] = useState(false);
  const [showQuickAccess, setShowQuickAccess] = useState(false);
  const webTop = WEB_HEADER_OFFSET;

  const filtered = useMemo(
    () => search
      ? surahs.filter(s =>
          s.nameTr.toLowerCase().includes(search.toLowerCase()) ||
          s.nameAr.includes(search) ||
          s.nameEn.toLowerCase().includes(search.toLowerCase()) ||
          String(s.id).includes(search)
        )
      : surahs,
    [search]
  );

  const renderSurah = useCallback(({ item }: { item: SurahMeta }) => {
    const name = language === 'ar' ? item.nameAr : language === 'en' ? item.nameEn : item.nameTr;
    return (
      <Pressable
        style={({ pressed }) => [
          styles.surahItem,
          { backgroundColor: pressed ? colors.surfaceSecondary : colors.card, borderColor: colors.cardBorder },
          resolvedMode === 'light' ? { shadowColor: colors.cardShadow, shadowOpacity: 1, shadowOffset: { width: 0, height: 1 }, shadowRadius: 4, elevation: 2 } : null,
        ]}
        onPress={() => router.push({ pathname: '/quran/[surahId]', params: { surahId: String(item.id) } })}
      >
        <View style={[styles.surahNumber, { backgroundColor: colors.primaryLight }]}>
          <Text style={[styles.surahNumberText, { color: colors.primary }]}>{item.id}</Text>
        </View>
        <View style={styles.surahInfo}>
          <Text style={[styles.surahName, { color: colors.text }]}>{name}</Text>
          <Text style={[styles.surahMeta, { color: colors.textSecondary }]}>
            {item.ayahCount} {t('verses')} {' | '} {t(item.revelationType)}
          </Text>
        </View>
        <Text style={[styles.surahArabic, { color: colors.primary }]}>{item.nameAr}</Text>
      </Pressable>
    );
  }, [colors, resolvedMode, language, t]);

  const renderFavVerse = useCallback(({ item }: { item: FavoriteVerse }) => {
    const parts = item.key.split(':');
    return (
      <View style={[styles.favVerseCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <View style={styles.favVerseHeader}>
          <View style={[styles.verseBadge, { backgroundColor: colors.primaryLight }]}>
            <Text style={[styles.verseBadgeText, { color: colors.primary }]}>{parts[0]}:{parts[1]}</Text>
          </View>
          <Text style={[styles.favSurahName, { color: colors.textSecondary }]}>{item.surahName}</Text>
          <Pressable onPress={() => toggleFavoriteVerse(item)}>
            <Ionicons name="heart" size={18} color={colors.error} />
          </Pressable>
        </View>
        {item.arabic ? (
          <Text style={[styles.favArabic, { color: colors.arabicText }]} numberOfLines={2}>{item.arabic}</Text>
        ) : null}
        {item.translation ? (
          <Text style={[styles.favTranslation, { color: colors.textSecondary }]} numberOfLines={2}>{item.translation}</Text>
        ) : null}
      </View>
    );
  }, [colors, toggleFavoriteVerse]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTop + 8 }]}>
        <View style={styles.headerTop}>
          <Text style={[styles.title, { color: colors.text }]}>{t('quran')}</Text>
          <View style={styles.headerActions}>
            <Pressable
              style={[styles.favToggle, {
                backgroundColor: showFavs ? colors.primaryLight : colors.surfaceSecondary,
                borderColor: showFavs ? colors.primary : colors.border,
              }]}
              onPress={() => setShowFavs(v => !v)}
            >
              <Ionicons name={showFavs ? 'heart' : 'heart-outline'} size={16} color={showFavs ? colors.primary : colors.textSecondary} />
              {favoriteVerses.length > 0 && (
                <Text style={[styles.favCount, { color: showFavs ? colors.primary : colors.textSecondary }]}>{favoriteVerses.length}</Text>
              )}
            </Pressable>
            <ThemeToggleButton />
          </View>
        </View>

        <View style={styles.quickRow}>
          <Pressable
            style={[styles.quickBtn, { backgroundColor: colors.primaryLight, borderColor: colors.primary }]}
            onPress={() => router.push('/mushaf')}
          >
            <Ionicons name="book-outline" size={17} color={colors.primary} />
            <Text style={[styles.quickBtnText, { color: colors.primary }]}>{t('mushaf')}</Text>
          </Pressable>
          <Pressable
            style={[styles.quickBtn, styles.quickBtnSolid]}
            onPress={() => setShowQuickAccess(true)}
            testID="quick-access-btn"
          >
            <Ionicons name="compass" size={17} color="#fff" />
            <Text style={[styles.quickBtnText, { color: '#fff' }]}>{t('quickAccess')}</Text>
          </Pressable>
          <Pressable
            style={[styles.quickIconBtn, { backgroundColor: colors.primaryLight, borderColor: colors.primary }]}
            onPress={() => router.push('/meal-search' as Href)}
            accessibilityLabel={t('mealSearch')}
            testID="meal-search-btn"
          >
            <Ionicons name="search" size={18} color={colors.primary} />
          </Pressable>
        </View>

        {!showFavs && (
          <View style={[styles.searchBox, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
            <Ionicons name="search-outline" size={18} color={colors.textTertiary} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder={t('search')}
              placeholderTextColor={colors.textTertiary}
              value={search}
              onChangeText={setSearch}
            />
            {search ? (
              <Pressable onPress={() => setSearch('')}>
                <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
              </Pressable>
            ) : null}
          </View>
        )}
      </View>

      {showFavs ? (
        <FlatList
          data={favoriteVerses}
          renderItem={renderFavVerse}
          keyExtractor={item => item.key}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!!favoriteVerses.length}
          initialNumToRender={10}
          windowSize={5}
          maxToRenderPerBatch={5}
          updateCellsBatchingPeriod={50}
          ListHeaderComponent={
            <Text style={[styles.favSectionTitle, { color: colors.textSecondary }]}>
              {t('favoriteVerses')} ({favoriteVerses.length})
            </Text>
          }
          ListEmptyComponent={
            <View style={styles.emptyFav}>
              <Ionicons name="heart-outline" size={40} color={colors.textTertiary} />
              <Text style={[styles.emptyFavText, { color: colors.textTertiary }]}>
                {t('noFavoriteVersesYet')}{'\n'}{t('tapHeartToFavorite')}
              </Text>
            </View>
          }
        />
      ) : (
        <FlatList
          data={filtered}
          renderItem={renderSurah}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!!filtered.length}
          initialNumToRender={10}
          windowSize={5}
          maxToRenderPerBatch={5}
          updateCellsBatchingPeriod={50}
          getItemLayout={getSurahItemLayout}
        />
      )}

      <QuranQuickAccessSheet
        visible={showQuickAccess}
        onClose={() => setShowQuickAccess(false)}
        initialSurahId={1}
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
  header: { paddingHorizontal: 20, paddingBottom: 12 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  title: { fontSize: 26, fontFamily: 'Inter_700Bold' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  favToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 18,
    borderWidth: 1,
  },
  favCount: { fontSize: 12, fontFamily: 'Inter_700Bold' },
  quickRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    borderRadius: 13,
    borderWidth: 1.5,
  },
  quickBtnSolid: {
    backgroundColor: '#1B6B3A',
    borderColor: '#1B6B3A',
  },
  quickBtnText: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  quickIconBtn: {
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    borderWidth: 1.5,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: 'Inter_400Regular' },
  list: { paddingHorizontal: 20, paddingBottom: 100, gap: 8 },
  surahItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  surahNumber: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  surahNumberText: { fontSize: 14, fontFamily: 'Inter_700Bold' },
  surahInfo: { flex: 1, gap: 2 },
  surahName: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  surahMeta: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  surahArabic: { fontSize: 18, fontFamily: 'Amiri_700Bold' },
  favSectionTitle: { fontSize: 14, fontFamily: 'Inter_600SemiBold', marginBottom: 4 },
  favVerseCard: { padding: 14, borderRadius: 14, borderWidth: 1 },
  favVerseHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  verseBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  verseBadgeText: { fontSize: 12, fontFamily: 'Inter_700Bold' },
  favSurahName: { flex: 1, fontSize: 13, fontFamily: 'Inter_500Medium' },
  favArabic: {
    fontSize: 18,
    fontFamily: 'Amiri_400Regular',
    textAlign: 'right',
    lineHeight: 32,
    writingDirection: 'rtl',
    marginBottom: 6,
  },
  favTranslation: { fontSize: 13, fontFamily: 'Inter_400Regular', lineHeight: 20 },
  emptyFav: { alignItems: 'center', gap: 12, paddingVertical: 60 },
  emptyFavText: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 22 },
});

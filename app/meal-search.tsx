import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  TextInput,
  Platform,
} from 'react-native';
import { WEB_HEADER_OFFSET } from '@/constants/layout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { searchQuranMeal, type MealSearchResult } from '@/services/quranSearch';
import { getAyahMushafPage } from '@/lib/quran-navigation';

const QUICK_SUGGESTIONS_TR = ['sabır', 'şükür', 'namaz', 'oruç', 'dua'];
const QUICK_SUGGESTIONS_EN = ['patience', 'mercy', 'prayer', 'fasting', 'forgive'];
const MAX_RESULTS = 150;

export default function MealSearchScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t, language } = useLanguage();
  const webTop = WEB_HEADER_OFFSET;
  const quickSuggestions = language === 'en' ? QUICK_SUGGESTIONS_EN : QUICK_SUGGESTIONS_TR;

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  const { results, totalMatches } = useMemo(
    () => searchQuranMeal(debouncedQuery, MAX_RESULTS, language),
    [debouncedQuery, language],
  );

  const hasValidQuery = debouncedQuery.trim().length >= 2;

  const handleSelectChip = useCallback((term: string) => {
    setQuery(term);
    setDebouncedQuery(term);
  }, []);

  const getSurahName = useCallback((item: MealSearchResult) => {
    if (language === 'ar') return item.surahNameAr;
    if (language === 'en') return item.surahNameEn;
    return item.surahNameTr;
  }, [language]);

  const countLabel = useMemo(() => {
    if (totalMatches > results.length) {
      return t('mealSearchShowingFirst')
        .replace('{shown}', String(results.length))
        .replace('{total}', String(totalMatches));
    }
    return t('mealSearchCount').replace('{count}', String(totalMatches));
  }, [totalMatches, results.length, t]);

  const renderItem = useCallback(({ item }: { item: MealSearchResult }) => {
    const before = item.text.slice(0, item.matchStart);
    const match = item.text.slice(item.matchStart, item.matchStart + item.matchLength);
    const after = item.text.slice(item.matchStart + item.matchLength);

    return (
      <Pressable
        style={({ pressed }) => [
          styles.resultCard,
          {
            backgroundColor: pressed ? colors.surfaceSecondary : colors.card,
            borderColor: colors.cardBorder,
          },
        ]}
        onPress={() =>
          router.push({
            pathname: '/quran/[surahId]',
            params: { surahId: String(item.surahId), ayah: String(item.ayahNumber) },
          })
        }
        testID={`meal-result-${item.key}`}
      >
        <View style={styles.resultHeader}>
          <View style={styles.resultMeta}>
            <Text style={[styles.surahName, { color: colors.text }]} numberOfLines={1}>
              {getSurahName(item)}
            </Text>
            <View style={[styles.refBadge, { backgroundColor: colors.primaryLight }]}>
              <Text style={[styles.refBadgeText, { color: colors.primary }]}>
                {item.surahId}:{item.ayahNumber}
              </Text>
            </View>
          </View>

          <Pressable
            style={[styles.mushafBtn, { borderColor: colors.border, backgroundColor: colors.surfaceSecondary }]}
            onPress={(e) => {
              e.stopPropagation();
              const page = getAyahMushafPage(item.surahId, item.ayahNumber);
              router.push({ pathname: '/mushaf', params: { page: String(page) } });
            }}
            hitSlop={8}
            testID={`meal-mushaf-${item.key}`}
          >
            <Ionicons name="book-outline" size={13} color={colors.primary} />
            <Text style={[styles.mushafBtnText, { color: colors.primary }]}>{t('mushaf')}</Text>
          </Pressable>
        </View>

        <Text style={[styles.mealText, { color: colors.textSecondary }]}>
          {before}
          <Text
            style={[
              styles.highlightText,
              { color: colors.primary, backgroundColor: colors.primaryLight },
            ]}
          >
            {match}
          </Text>
          {after}
        </Text>
      </Pressable>
    );
  }, [colors, getSurahName, t]);

  const webBottom = Platform.OS === 'web' ? 34 : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTop + 8 }]}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </Pressable>
          <Text style={[styles.title, { color: colors.text }]}>{t('mealSearch')}</Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={[styles.searchBox, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
          <Ionicons name="search-outline" size={18} color={colors.textTertiary} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder={t('mealSearchPlaceholder')}
            placeholderTextColor={colors.textTertiary}
            value={query}
            onChangeText={setQuery}
            autoFocus
            returnKeyType="search"
            autoCorrect={false}
            testID="meal-search-input"
          />
          {query.length > 0 && (
            <Pressable
              onPress={() => {
                setQuery('');
                setDebouncedQuery('');
              }}
              hitSlop={8}
            >
              <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
            </Pressable>
          )}
        </View>
      </View>

      {!hasValidQuery ? (
        <View style={styles.emptyPrompt}>
          <View style={styles.chipsRow}>
            {quickSuggestions.map(term => (
              <Pressable
                key={term}
                style={[
                  styles.chip,
                  { backgroundColor: colors.primaryLight, borderColor: colors.primary },
                ]}
                onPress={() => handleSelectChip(term)}
              >
                <Text style={[styles.chipText, { color: colors.primary }]}>{term}</Text>
              </Pressable>
            ))}
          </View>
          <Ionicons name="document-text-outline" size={40} color={colors.textTertiary} style={styles.hintIcon} />
          <Text style={[styles.hintText, { color: colors.textTertiary }]}>
            {t('mealSearchHint')}
          </Text>
        </View>
      ) : (
        <FlatList
          data={results}
          renderItem={renderItem}
          keyExtractor={item => item.key}
          contentContainerStyle={[styles.list, { paddingBottom: Math.max(insets.bottom, 16) + webBottom }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          initialNumToRender={12}
          windowSize={7}
          maxToRenderPerBatch={10}
          ListHeaderComponent={
            totalMatches > 0 ? (
              <Text style={[styles.countText, { color: colors.textSecondary }]}>
                {countLabel}
              </Text>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.noResults}>
              <Ionicons name="search-outline" size={40} color={colors.textTertiary} />
              <Text style={[styles.hintText, { color: colors.textTertiary }]}>
                {t('noResults')}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 12 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  backBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, fontFamily: 'Inter_700Bold' },
  headerSpacer: { width: 32 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: 'Inter_400Regular' },
  emptyPrompt: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    alignItems: 'center',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 36,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
  },
  chipText: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  hintIcon: { marginBottom: 12 },
  hintText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    lineHeight: 20,
  },
  list: { paddingHorizontal: 20, gap: 10 },
  countText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    marginBottom: 4,
  },
  resultCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  resultMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  surahName: { fontSize: 15, fontFamily: 'Inter_600SemiBold', flexShrink: 1 },
  refBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  refBadgeText: { fontSize: 12, fontFamily: 'Inter_700Bold' },
  mushafBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  mushafBtnText: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  mealText: { fontSize: 14, fontFamily: 'Inter_400Regular', lineHeight: 21 },
  highlightText: { fontFamily: 'Inter_700Bold', borderRadius: 3 },
  noResults: { alignItems: 'center', paddingTop: 60, gap: 12 },
});

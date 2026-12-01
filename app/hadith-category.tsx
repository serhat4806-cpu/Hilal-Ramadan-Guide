import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Platform, Alert, Share } from 'react-native';
import { WEB_HEADER_OFFSET } from '@/constants/layout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logError } from '@/lib/logger';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useFavorites } from '@/contexts/FavoritesContext';
import { hadiths, Hadith } from '@/data/hadiths';
import { BRAND } from '@/constants/brandConfig';
import { useAds } from '@/contexts/AdContext';

export default function HadithCategoryScreen() {
  const { category } = useLocalSearchParams<{ category: string }>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t, language } = useLanguage();
  const { isHadithFavorite, toggleFavoriteHadith } = useFavorites();
  const [customHadiths, setCustomHadiths] = useState<Hadith[]>([]);
  const [customIds, setCustomIds] = useState<Set<string>>(new Set());

  const { trackPageView, canShowInterstitial, showInterstitial } = useAds();
  const webTop = WEB_HEADER_OFFSET;

  useEffect(() => {
    trackPageView();
    if (canShowInterstitial) showInterstitial();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Track page view once per category navigation
  }, [category]);

  const loadCustomHadiths = useCallback(() => {
    AsyncStorage.getItem('custom_hadiths').then(data => {
      if (data) {
        try {
          const all: Hadith[] = JSON.parse(data);
          const filtered = all.filter(h => h.category === category);
          setCustomHadiths(filtered);
          setCustomIds(new Set(filtered.map(h => h.id)));
        } catch (e) { logError('HadithCategory:parse', e); }
      } else {
        setCustomHadiths([]);
        setCustomIds(new Set());
      }
    }).catch(e => logError('HadithCategory:load', e));
  }, [category]);

  useFocusEffect(
    useCallback(() => {
      loadCustomHadiths();
    }, [loadCustomHadiths])
  );

  const categoryHadiths = useMemo(
    () => [...hadiths.filter(h => h.category === category), ...customHadiths],
    [category, customHadiths]
  );

  const getTranslation = useCallback((h: Hadith) => {
    if (language === 'en') return h.englishTranslation;
    return h.turkishTranslation;
  }, [language]);

  const handleEdit = useCallback((item: Hadith) => {
    router.push({
      pathname: '/add-hadith',
      params: {
        editId: item.id,
        editArabic: item.arabic,
        editTurkish: item.turkishTranslation,
        editEnglish: item.englishTranslation,
        editSource: item.source,
        editNarrator: item.narrator,
        editCategory: item.category,
      },
    });
  }, []);

  const doDelete = useCallback(async (id: string) => {
    try {
      const existing = await AsyncStorage.getItem('custom_hadiths');
      if (existing) {
        const all: Hadith[] = JSON.parse(existing);
        const updated = all.filter(h => h.id !== id);
        await AsyncStorage.setItem('custom_hadiths', JSON.stringify(updated));
        loadCustomHadiths();
      }
    } catch (e) { logError('HadithCategory:delete', e); }
  }, [loadCustomHadiths]);

  const handleDelete = useCallback((item: Hadith) => {
    if (Platform.OS === 'web') {
      if (window.confirm(t('deleteHadithConfirm'))) doDelete(item.id);
    } else {
      Alert.alert(t('deleteConfirmTitle'), t('deleteHadithConfirm'), [
        { text: t('cancel'), style: 'cancel' },
        { text: t('delete'), style: 'destructive', onPress: () => doDelete(item.id) },
      ]);
    }
  }, [doDelete, t]);

  const handleShare = useCallback(async (item: Hadith) => {
    const text = `${item.arabic}\n\n${getTranslation(item)}\n\n— ${item.narrator} | ${item.source}\n\n${BRAND.shareSignature}`;
    try { await Share.share({ message: text }); } catch (e) { logError('HadithCategory:share', e); }
  }, [getTranslation]);

  const renderHadith = useCallback(({ item }: { item: Hadith }) => {
    const isFav = isHadithFavorite(item.id);
    const isCustom = customIds.has(item.id);
    return (
      <View style={[styles.hadithCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <View style={styles.hadithHeader}>
          <View style={styles.headerLeft}>
            <View style={[styles.badge, { backgroundColor: colors.primaryLight }]}>
              <Ionicons name="book-outline" size={14} color={colors.primary} />
            </View>
            {isCustom && (
              <View style={[styles.customBadge, { backgroundColor: colors.surfaceSecondary }]}>
                <Text style={[styles.customBadgeText, { color: colors.textTertiary }]}>{t('custom')}</Text>
              </View>
            )}
          </View>
          <View style={styles.headerActions}>
            {isCustom && (
              <>
                <Pressable onPress={() => handleEdit(item)} hitSlop={8}>
                  <Ionicons name="create-outline" size={18} color={colors.primary} />
                </Pressable>
                <Pressable onPress={() => handleDelete(item)} hitSlop={8}>
                  <Ionicons name="trash-outline" size={18} color={colors.error} />
                </Pressable>
              </>
            )}
            <Pressable onPress={() => handleShare(item)} hitSlop={8}>
              <Ionicons name="share-outline" size={18} color={colors.textTertiary} />
            </Pressable>
            <Pressable onPress={() => toggleFavoriteHadith(item.id)}>
              <Ionicons name={isFav ? 'heart' : 'heart-outline'} size={20} color={isFav ? colors.error : colors.textTertiary} />
            </Pressable>
          </View>
        </View>
        <Text style={[styles.arabicText, { color: colors.arabicText }]}>{item.arabic}</Text>
        <Text style={[styles.translationText, { color: colors.textSecondary }]}>{getTranslation(item)}</Text>
        <View style={styles.metaRow}>
          <Text style={[styles.narratorText, { color: colors.textTertiary }]}>{item.narrator}</Text>
          <Text style={[styles.sourceText, { color: colors.textTertiary }]}>{item.source}</Text>
        </View>
      </View>
    );
  }, [colors, customIds, isHadithFavorite, toggleFavoriteHadith, handleEdit, handleDelete, handleShare, getTranslation, t]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTop + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>{t(category || 'general')}</Text>
        <View style={{ width: 28 }} />
      </View>

      <FlatList
        data={categoryHadiths}
        renderItem={renderHadith}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!!categoryHadiths.length}
        initialNumToRender={10}
        windowSize={5}
        maxToRenderPerBatch={5}
        updateCellsBatchingPeriod={50}
        ListEmptyComponent={
          <Text style={[styles.emptyText, { color: colors.textTertiary }]}>{t('noResults')}</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  backBtn: { padding: 4 },
  title: { flex: 1, fontSize: 20, fontFamily: 'Inter_700Bold', textAlign: 'center' },
  list: { paddingHorizontal: 16, paddingBottom: 40, gap: 12 },
  hadithCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  hadithHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  badge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  customBadgeText: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
  },
  arabicText: {
    fontSize: 20,
    fontFamily: 'Amiri_400Regular',
    textAlign: 'right',
    lineHeight: 38,
    writingDirection: 'rtl',
    marginBottom: 12,
  },
  translationText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    lineHeight: 22,
    marginBottom: 8,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  narratorText: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
  },
  sourceText: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
  },
  emptyText: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    marginTop: 40,
  },
});

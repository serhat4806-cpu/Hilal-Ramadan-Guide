import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { WEB_HEADER_OFFSET } from '@/constants/layout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useFavorites, FavoriteVerse } from '@/contexts/FavoritesContext';
import { duas, Dua } from '@/data/duas';
import { hadiths, Hadith } from '@/data/hadiths';
import { ThemeToggleButton } from '@/components/ThemeToggleButton';

type Tab = 'duas' | 'hadiths' | 'verses';

export default function FavoritesScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t, language } = useLanguage();
  const { favoriteDuas, favoriteHadiths, favoriteVerses, toggleFavoriteDua, toggleFavoriteHadith, toggleFavoriteVerse } = useFavorites();
  const [activeTab, setActiveTab] = useState<Tab>('duas');
  const webTop = WEB_HEADER_OFFSET;

  const favDuas = duas.filter(d => favoriteDuas.includes(d.id));
  const favHadiths = hadiths.filter(h => favoriteHadiths.includes(h.id));

  const getTranslation = (item: Dua | Hadith) => {
    if (language === 'en') return item.englishTranslation;
    return item.turkishTranslation;
  };

  const renderDua = ({ item }: { item: Dua }) => (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
      <View style={styles.cardHeader}>
        <Text style={[styles.cardSource, { color: colors.textTertiary }]}>{item.source}</Text>
        <Pressable onPress={() => toggleFavoriteDua(item.id)}>
          <Ionicons name="heart" size={20} color={colors.error} />
        </Pressable>
      </View>
      <Text style={[styles.arabicText, { color: colors.arabicText }]}>{item.arabic}</Text>
      <Text style={[styles.translationText, { color: colors.textSecondary }]}>{getTranslation(item)}</Text>
    </View>
  );

  const renderHadith = ({ item }: { item: Hadith }) => (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={[styles.cardSource, { color: colors.textTertiary }]}>{item.source}</Text>
          <Text style={[styles.cardNarrator, { color: colors.textTertiary }]}>{item.narrator}</Text>
        </View>
        <Pressable onPress={() => toggleFavoriteHadith(item.id)}>
          <Ionicons name="heart" size={20} color={colors.error} />
        </Pressable>
      </View>
      <Text style={[styles.arabicText, { color: colors.arabicText }]}>{item.arabic}</Text>
      <Text style={[styles.translationText, { color: colors.textSecondary }]}>{getTranslation(item)}</Text>
    </View>
  );

  const renderVerse = ({ item }: { item: FavoriteVerse }) => {
    const parts = item.key.split(':');
    const surahNum = parts[0];
    const verseNum = parts[1];
    return (
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <View style={styles.cardHeader}>
          <View style={styles.verseHeaderLeft}>
            <View style={[styles.verseBadge, { backgroundColor: colors.primaryLight }]}>
              <Text style={[styles.verseBadgeText, { color: colors.primary }]}>{surahNum}:{verseNum}</Text>
            </View>
            {item.surahName ? (
              <Text style={[styles.surahName, { color: colors.textSecondary }]}>{item.surahName}</Text>
            ) : null}
          </View>
          <Pressable onPress={() => toggleFavoriteVerse(item)}>
            <Ionicons name="heart" size={20} color={colors.error} />
          </Pressable>
        </View>
        {item.arabic ? (
          <Text style={[styles.arabicText, { color: colors.arabicText }]}>{item.arabic}</Text>
        ) : null}
        {item.translation ? (
          <Text style={[styles.translationText, { color: colors.textSecondary }]}>{item.translation}</Text>
        ) : null}
      </View>
    );
  };

  const tabCounts = {
    duas: favDuas.length,
    hadiths: favHadiths.length,
    verses: favoriteVerses.length,
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTop + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>{t('favorites')}</Text>
        <ThemeToggleButton />
      </View>

      <View style={[styles.tabs, { backgroundColor: colors.surfaceSecondary }]}>
        {(['duas', 'hadiths', 'verses'] as Tab[]).map(tab => (
          <Pressable
            key={tab}
            style={[styles.tab, activeTab === tab && { backgroundColor: colors.primary }]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, { color: activeTab === tab ? '#fff' : colors.textSecondary }]}>
              {t(tab === 'verses' ? 'quran' : tab)}
            </Text>
            {tabCounts[tab] > 0 && (
              <View style={[styles.tabBadge, { backgroundColor: activeTab === tab ? 'rgba(255,255,255,0.3)' : colors.border }]}>
                <Text style={[styles.tabBadgeText, { color: activeTab === tab ? '#fff' : colors.textSecondary }]}>
                  {tabCounts[tab]}
                </Text>
              </View>
            )}
          </Pressable>
        ))}
      </View>

      {activeTab === 'duas' && (
        <FlatList
          data={favDuas}
          renderItem={renderDua}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!!favDuas.length}
          ListEmptyComponent={<Text style={[styles.emptyText, { color: colors.textTertiary }]}>{t('noResults')}</Text>}
        />
      )}
      {activeTab === 'hadiths' && (
        <FlatList
          data={favHadiths}
          renderItem={renderHadith}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!!favHadiths.length}
          ListEmptyComponent={<Text style={[styles.emptyText, { color: colors.textTertiary }]}>{t('noResults')}</Text>}
        />
      )}
      {activeTab === 'verses' && (
        <FlatList
          data={favoriteVerses}
          renderItem={renderVerse}
          keyExtractor={item => item.key}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!!favoriteVerses.length}
          ListEmptyComponent={<Text style={[styles.emptyText, { color: colors.textTertiary }]}>{t('noResults')}</Text>}
        />
      )}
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
  title: { flex: 1, fontSize: 24, fontFamily: 'Inter_700Bold', textAlign: 'center' },
  tabs: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
    marginHorizontal: 16,
    marginBottom: 12,
  },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 4 },
  tabText: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  tabBadge: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 8 },
  tabBadgeText: { fontSize: 10, fontFamily: 'Inter_700Bold' },
  list: { paddingHorizontal: 16, paddingBottom: 40, gap: 10 },
  card: { padding: 16, borderRadius: 14, borderWidth: 1 },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  cardSource: { fontSize: 11, fontFamily: 'Inter_500Medium' },
  cardNarrator: { fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 2 },
  verseHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  verseBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  verseBadgeText: { fontSize: 12, fontFamily: 'Inter_700Bold' },
  surahName: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  arabicText: {
    fontSize: 20,
    fontFamily: 'Amiri_400Regular',
    textAlign: 'right',
    lineHeight: 36,
    writingDirection: 'rtl',
    marginBottom: 10,
  },
  translationText: { fontSize: 14, fontFamily: 'Inter_400Regular', lineHeight: 22 },
  emptyText: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    marginTop: 40,
  },
});

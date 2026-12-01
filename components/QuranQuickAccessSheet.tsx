import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  FlatList,
  TextInput,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { surahs, SurahMeta } from '@/data/quran-surahs';
import { JUZ_DATA, getAyahMushafPage } from '@/lib/quran-navigation';

type SortOrder = 'mushaf' | 'alpha';

interface Props {
  visible: boolean;
  onClose: () => void;
  initialSurahId?: number;
  onNavigate: (page: number) => void;
}

const ITEM_HEIGHT = 44;

export function QuranQuickAccessSheet({ visible, onClose, initialSurahId, onNavigate }: Props) {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const [selectedJuz, setSelectedJuz] = useState<number>(1);
  const [selectedSurahId, setSelectedSurahId] = useState<number>(initialSurahId ?? 1);
  const [selectedAyah, setSelectedAyah] = useState<number>(1);
  const [juzSearch, setJuzSearch] = useState('');
  const [surahSearch, setSurahSearch] = useState('');
  const [ayahSearch, setAyahSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('mushaf');

  const juzRef = useRef<FlatList>(null);
  const surahRef = useRef<FlatList>(null);
  const ayahRef = useRef<FlatList>(null);
  const openScrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const juzScrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (openScrollTimerRef.current) clearTimeout(openScrollTimerRef.current);
      if (juzScrollTimerRef.current) clearTimeout(juzScrollTimerRef.current);
    };
  }, []);

  const selectedSurah = useMemo(() => surahs.find(s => s.id === selectedSurahId), [selectedSurahId]);
  const ayahCount = selectedSurah?.ayahCount ?? 1;

  const sortedSurahs = useMemo<SurahMeta[]>(() => {
    const base = [...surahs];
    if (sortOrder === 'alpha') base.sort((a, b) => a.nameTr.localeCompare(b.nameTr, 'tr'));
    return base;
  }, [sortOrder]);

  useEffect(() => {
    if (!visible) return;
    const surahId = initialSurahId ?? 1;
    const surah = surahs.find(s => s.id === surahId);
    const juz = surah?.juz ?? 1;
    setSelectedSurahId(surahId);
    setSelectedJuz(juz);
    setSelectedAyah(1);
    setJuzSearch('');
    setSurahSearch('');
    setAyahSearch('');

    if (openScrollTimerRef.current) clearTimeout(openScrollTimerRef.current);
    openScrollTimerRef.current = setTimeout(() => {
      openScrollTimerRef.current = null;
      const juzIdx = JUZ_DATA.findIndex(j => j.juz === juz);
      if (juzIdx >= 0) juzRef.current?.scrollToIndex({ index: juzIdx, animated: false, viewOffset: 0 });
      // Search is cleared above, so the Surah list renders the full sortedSurahs array.
      const surahIdx = sortedSurahs.findIndex(s => s.id === surahId);
      if (surahIdx >= 0) surahRef.current?.scrollToIndex({ index: surahIdx, animated: false, viewOffset: 0 });
    }, 100);
  }, [visible, initialSurahId, sortedSurahs]);

  const filteredJuz = useMemo(() => {
    const q = juzSearch.trim();
    if (!q) return JUZ_DATA;
    return JUZ_DATA.filter(j => String(j.juz).includes(q));
  }, [juzSearch]);

  const filteredSurahs = useMemo(() => {
    const q = surahSearch.trim().toLowerCase();
    if (!q) return sortedSurahs;
    return sortedSurahs.filter(s =>
      s.nameTr.toLowerCase().includes(q) ||
      s.nameAr.includes(surahSearch.trim()) ||
      s.nameEn.toLowerCase().includes(q) ||
      String(s.id).includes(q)
    );
  }, [sortedSurahs, surahSearch]);

  const ayahNumbers = useMemo(() => {
    const q = ayahSearch.trim();
    const nums = Array.from({ length: ayahCount }, (_, i) => i + 1);
    if (!q) return nums;
    return nums.filter(n => String(n).includes(q));
  }, [ayahCount, ayahSearch]);

  const handleJuzSelect = useCallback((juz: number) => {
    setSelectedJuz(juz);
    const juzEntry = JUZ_DATA.find(j => j.juz === juz);
    if (juzEntry) {
      setSelectedSurahId(juzEntry.surah);
      setSelectedAyah(juzEntry.ayah);
      // Search is cleared below, so the Surah list renders the full sortedSurahs array.
      const surahIdx = sortedSurahs.findIndex(s => s.id === juzEntry.surah);
      if (surahIdx >= 0) {
        if (juzScrollTimerRef.current) clearTimeout(juzScrollTimerRef.current);
        juzScrollTimerRef.current = setTimeout(() => {
          juzScrollTimerRef.current = null;
          surahRef.current?.scrollToIndex({ index: surahIdx, animated: true, viewOffset: 0 });
        }, 50);
      }
    }
    setSurahSearch('');
    setAyahSearch('');
  }, [sortedSurahs]);

  const handleSurahSelect = useCallback((surah: SurahMeta) => {
    setSelectedSurahId(surah.id);
    setSelectedJuz(surah.juz);
    setSelectedAyah(1);
    setAyahSearch('');
  }, []);

  const handleAyahSelect = useCallback((ayah: number) => {
    setSelectedAyah(ayah);
  }, []);

  const handleNavigate = useCallback(() => {
    const page = getAyahMushafPage(selectedSurahId, selectedAyah);
    onNavigate(page);
  }, [selectedSurahId, selectedAyah, onNavigate]);

  const renderJuzItem = useCallback(({ item }: { item: typeof JUZ_DATA[0] }) => {
    const isSelected = item.juz === selectedJuz;
    return (
      <Pressable
        style={[styles.listItem, isSelected && { backgroundColor: colors.primaryLight }]}
        onPress={() => handleJuzSelect(item.juz)}
        testID={`juz-item-${item.juz}`}
      >
        <Text style={[styles.listItemText, { color: isSelected ? colors.primary : colors.text }, isSelected && styles.listItemTextBold]}>
          {item.juz}
        </Text>
      </Pressable>
    );
  }, [selectedJuz, colors, handleJuzSelect]);

  const renderSurahItem = useCallback(({ item }: { item: SurahMeta }) => {
    const isSelected = item.id === selectedSurahId;
    return (
      <Pressable
        style={[styles.listItem, isSelected && { backgroundColor: colors.primaryLight }]}
        onPress={() => handleSurahSelect(item)}
        testID={`surah-item-${item.id}`}
      >
        <Text style={[styles.surahItemId, { color: isSelected ? colors.primary : colors.textTertiary }]}>{item.id}</Text>
        <Text
          style={[styles.surahItemName, { color: isSelected ? colors.primary : colors.text }, isSelected && styles.listItemTextBold]}
          numberOfLines={1}
        >
          {item.nameTr}
        </Text>
      </Pressable>
    );
  }, [selectedSurahId, colors, handleSurahSelect]);

  const renderAyahItem = useCallback(({ item }: { item: number }) => {
    const isSelected = item === selectedAyah;
    return (
      <Pressable
        style={[styles.listItem, isSelected && { backgroundColor: colors.primaryLight }]}
        onPress={() => handleAyahSelect(item)}
        testID={`ayah-item-${item}`}
      >
        <Text style={[styles.listItemText, { color: isSelected ? colors.primary : colors.text }, isSelected && styles.listItemTextBold]}>
          {item}
        </Text>
      </Pressable>
    );
  }, [selectedAyah, colors, handleAyahSelect]);

  const webBottom = Platform.OS === 'web' ? 34 : 0;
  const sheetPaddingBottom = Math.max(insets.bottom, 8) + webBottom;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFillObject} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.background,
              paddingBottom: sheetPaddingBottom,
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.border }]} />

          <View style={styles.header}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>{t('quickAccess')}</Text>
            <Pressable onPress={onClose} style={styles.closeBtn} testID="quick-access-close">
              <Ionicons name="chevron-down" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.columnsContainer}>
            <View style={styles.column}>
              <View style={styles.colHeader}>
                <Text style={[styles.colTitle, { color: colors.textSecondary }]}>{t('juz')}</Text>
              </View>
              <View style={[styles.searchBox, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
                <TextInput
                  style={[styles.searchInput, { color: colors.text }]}
                  placeholder="#"
                  placeholderTextColor={colors.textTertiary}
                  value={juzSearch}
                  onChangeText={setJuzSearch}
                  keyboardType="number-pad"
                  maxLength={2}
                />
              </View>
              <FlatList
                ref={juzRef}
                data={filteredJuz}
                renderItem={renderJuzItem}
                keyExtractor={item => String(item.juz)}
                showsVerticalScrollIndicator={false}
                getItemLayout={(_, index) => ({ length: ITEM_HEIGHT, offset: ITEM_HEIGHT * index, index })}
                scrollEnabled={!!filteredJuz.length}
                onScrollToIndexFailed={() => {}}
              />
            </View>

            <View style={[styles.separator, { backgroundColor: colors.border }]} />

            <View style={[styles.column, styles.columnWide]}>
              <View style={styles.colHeader}>
                <Text style={[styles.colTitle, { color: colors.textSecondary }]}>{t('surah')}</Text>
                <Pressable onPress={() => setSortOrder(s => s === 'mushaf' ? 'alpha' : 'mushaf')} style={styles.sortBtn}>
                  <Ionicons name="swap-vertical-outline" size={15} color={colors.primary} />
                  <Text style={[styles.sortBtnText, { color: colors.primary }]}>
                    {sortOrder === 'mushaf' ? t('quran') : 'A-Z'}
                  </Text>
                </Pressable>
              </View>
              <View style={[styles.searchBox, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
                <Ionicons name="search-outline" size={13} color={colors.textTertiary} />
                <TextInput
                  style={[styles.searchInput, { color: colors.text }]}
                  placeholder={t('search')}
                  placeholderTextColor={colors.textTertiary}
                  value={surahSearch}
                  onChangeText={setSurahSearch}
                  returnKeyType="search"
                />
                {!!surahSearch && (
                  <Pressable onPress={() => setSurahSearch('')}>
                    <Ionicons name="close-circle" size={13} color={colors.textTertiary} />
                  </Pressable>
                )}
              </View>
              <FlatList
                ref={surahRef}
                data={filteredSurahs}
                renderItem={renderSurahItem}
                keyExtractor={item => String(item.id)}
                showsVerticalScrollIndicator={false}
                getItemLayout={(_, index) => ({ length: ITEM_HEIGHT, offset: ITEM_HEIGHT * index, index })}
                scrollEnabled={!!filteredSurahs.length}
                onScrollToIndexFailed={() => {}}
              />
            </View>

            <View style={[styles.separator, { backgroundColor: colors.border }]} />

            <View style={styles.column}>
              <View style={styles.colHeader}>
                <Text style={[styles.colTitle, { color: colors.textSecondary }]}>{t('ayahLabel')}</Text>
              </View>
              <View style={[styles.searchBox, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
                <TextInput
                  style={[styles.searchInput, { color: colors.text }]}
                  placeholder="#"
                  placeholderTextColor={colors.textTertiary}
                  value={ayahSearch}
                  onChangeText={setAyahSearch}
                  keyboardType="number-pad"
                  maxLength={3}
                />
              </View>
              <FlatList
                ref={ayahRef}
                data={ayahNumbers}
                renderItem={renderAyahItem}
                keyExtractor={item => String(item)}
                showsVerticalScrollIndicator={false}
                getItemLayout={(_, index) => ({ length: ITEM_HEIGHT, offset: ITEM_HEIGHT * index, index })}
                scrollEnabled={!!ayahNumbers.length}
                onScrollToIndexFailed={() => {}}
              />
            </View>
          </View>

          <Pressable
            style={[styles.mealRow, { borderColor: colors.border }]}
            onPress={() => {
              onClose();
              router.push('/meal-search' as Href);
            }}
            testID="quick-access-meal-search"
          >
            <Ionicons name="document-text-outline" size={18} color={colors.primary} />
            <Text style={[styles.mealRowText, { color: colors.primary }]}>{t('mealSearch')}</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
          </Pressable>

          <Pressable
            style={[styles.navigateBtn, { backgroundColor: '#1B6B3A' }]}
            onPress={handleNavigate}
            testID="quick-access-navigate"
          >
            <Ionicons name="book-outline" size={18} color="#fff" />
            <Text style={styles.navigateBtnText}>
              {selectedSurah ? `${selectedSurah.nameTr} ${selectedAyah}. ${t('ayahLabel')} · ${t('goToPage')}` : t('goToPage')}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    height: '72%',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 17,
    fontFamily: 'Inter_700Bold',
  },
  closeBtn: {
    padding: 4,
  },
  columnsContainer: {
    flex: 1,
    flexDirection: 'row',
    gap: 0,
  },
  column: {
    flex: 1,
  },
  columnWide: {
    flex: 2,
  },
  separator: {
    width: 1,
    marginHorizontal: 6,
  },
  colHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    height: 22,
  },
  colTitle: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  sortBtnText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 8,
    height: 32,
    borderWidth: 1,
    marginBottom: 6,
    gap: 4,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    padding: 0,
  },
  listItem: {
    height: ITEM_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 8,
    gap: 4,
  },
  listItemText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    textAlign: 'center',
    flex: 1,
  },
  listItemTextBold: {
    fontFamily: 'Inter_700Bold',
  },
  surahItemId: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    width: 20,
    textAlign: 'center',
  },
  surahItemName: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    flex: 1,
  },
  mealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    marginTop: 8,
    marginBottom: 10,
  },
  mealRowText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
  },
  navigateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 50,
    borderRadius: 14,
  },
  navigateBtnText: {
    color: '#fff',
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
});

import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ScrollView } from 'react-native';
import { WEB_HEADER_OFFSET } from '@/constants/layout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logError } from '@/lib/logger';
import * as Crypto from 'expo-crypto';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { hadithCategories, Hadith } from '@/data/hadiths';

export default function AddHadithScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const params = useLocalSearchParams<{
    editId?: string;
    editArabic?: string;
    editTurkish?: string;
    editEnglish?: string;
    editSource?: string;
    editNarrator?: string;
    editCategory?: string;
  }>();

  const isEdit = !!params.editId;

  const [arabic, setArabic] = useState(params.editArabic || '');
  const [turkishTranslation, setTurkishTranslation] = useState(params.editTurkish || '');
  const [englishTranslation, setEnglishTranslation] = useState(params.editEnglish || '');
  const [source, setSource] = useState(params.editSource || '');
  const [narrator, setNarrator] = useState(params.editNarrator || '');
  const [category, setCategory] = useState(params.editCategory || 'general');

  const webTop = WEB_HEADER_OFFSET;

  const handleSave = async () => {
    if (!turkishTranslation.trim() && !arabic.trim()) return;
    try {
      const existing = await AsyncStorage.getItem('custom_hadiths');
      let all: Hadith[] = existing ? JSON.parse(existing) : [];

      if (isEdit) {
        all = all.map(h => h.id === params.editId ? {
          ...h,
          category,
          arabic: arabic.trim(),
          turkishTranslation: turkishTranslation.trim(),
          englishTranslation: englishTranslation.trim(),
          source: source.trim() || 'Kisisel',
          narrator: narrator.trim(),
        } : h);
      } else {
        const newHadith: Hadith = {
          id: Crypto.randomUUID(),
          category,
          arabic: arabic.trim(),
          turkishTranslation: turkishTranslation.trim(),
          englishTranslation: englishTranslation.trim(),
          source: source.trim() || 'Kisisel',
          narrator: narrator.trim(),
        };
        all.push(newHadith);
      }

      await AsyncStorage.setItem('custom_hadiths', JSON.stringify(all));
    } catch (e) { logError('AddHadith:save', e); }
    router.back();
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + webTop + 8 }]}
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="close" size={24} color={colors.text} />
          </Pressable>
          <Text style={[styles.title, { color: colors.text }]}>{isEdit ? t('editHadith') : t('addHadith')}</Text>
          <Pressable onPress={handleSave}>
            <Ionicons name="checkmark" size={24} color={colors.primary} />
          </Pressable>
        </View>

        <Text style={[styles.label, { color: colors.textSecondary }]}>{t('category')}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
          {hadithCategories.map(cat => (
            <Pressable
              key={cat.id}
              style={[
                styles.catChip,
                { backgroundColor: category === cat.id ? colors.primary : colors.surfaceSecondary },
              ]}
              onPress={() => setCategory(cat.id)}
            >
              <Text style={[styles.catChipText, { color: category === cat.id ? '#fff' : colors.textSecondary }]}>
                {t(cat.id)}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={[styles.label, { color: colors.textSecondary }]}>{t('arabic')}</Text>
        <TextInput
          style={[styles.input, styles.arabicInput, { backgroundColor: colors.surfaceSecondary, color: colors.text, borderColor: colors.border }]}
          placeholder="..."
          placeholderTextColor={colors.textTertiary}
          value={arabic}
          onChangeText={setArabic}
          multiline
          textAlign="right"
        />

        <Text style={[styles.label, { color: colors.textSecondary }]}>{t('translation')} (TR)</Text>
        <TextInput
          style={[styles.input, { backgroundColor: colors.surfaceSecondary, color: colors.text, borderColor: colors.border }]}
          placeholder="..."
          placeholderTextColor={colors.textTertiary}
          value={turkishTranslation}
          onChangeText={setTurkishTranslation}
          multiline
        />

        <Text style={[styles.label, { color: colors.textSecondary }]}>{t('translation')} (EN)</Text>
        <TextInput
          style={[styles.input, { backgroundColor: colors.surfaceSecondary, color: colors.text, borderColor: colors.border }]}
          placeholder="..."
          placeholderTextColor={colors.textTertiary}
          value={englishTranslation}
          onChangeText={setEnglishTranslation}
          multiline
        />

        <Text style={[styles.label, { color: colors.textSecondary }]}>Ravi</Text>
        <TextInput
          style={[styles.inputSingle, { backgroundColor: colors.surfaceSecondary, color: colors.text, borderColor: colors.border }]}
          placeholder="..."
          placeholderTextColor={colors.textTertiary}
          value={narrator}
          onChangeText={setNarrator}
        />

        <Text style={[styles.label, { color: colors.textSecondary }]}>{t('source')}</Text>
        <TextInput
          style={[styles.inputSingle, { backgroundColor: colors.surfaceSecondary, color: colors.text, borderColor: colors.border }]}
          placeholder="..."
          placeholderTextColor={colors.textTertiary}
          value={source}
          onChangeText={setSource}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  backBtn: { padding: 4 },
  title: { fontSize: 20, fontFamily: 'Inter_700Bold' },
  label: { fontSize: 12, fontFamily: 'Inter_600SemiBold', marginBottom: 6, marginTop: 16, textTransform: 'uppercase', letterSpacing: 1 },
  catScroll: { marginBottom: 4 },
  catChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, marginRight: 8 },
  catChipText: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    minHeight: 80,
    textAlignVertical: 'top',
  },
  arabicInput: { fontFamily: 'Amiri_400Regular', fontSize: 18 },
  inputSingle: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 46,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
  },
});

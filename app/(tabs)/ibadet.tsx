import React, { useState, ComponentProps } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { WEB_HEADER_OFFSET } from '@/constants/layout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { duaCategories } from '@/data/duas';
import { hadithCategories } from '@/data/hadiths';
import { ThemeToggleButton } from '@/components/ThemeToggleButton';
import { AdBanner } from '@/components/AdBanner';
import { BANNER_HEIGHT } from '@/constants/adConfig';

type IconName = ComponentProps<typeof Ionicons>['name'];

type Tab = 'duas' | 'hadiths';

export default function IbadetScreen() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<Tab>('duas');

  const webTop = WEB_HEADER_OFFSET;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTop + 8 }]}>
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: colors.text }]}>{t('worship')}</Text>
          <View style={styles.headerActions}>
            <Pressable onPress={() => router.push('/favorites')}>
              <Ionicons name="heart" size={24} color={colors.primary} />
            </Pressable>
            <Pressable onPress={() => router.push(activeTab === 'duas' ? '/add-dua' : '/add-hadith')}>
              <Ionicons name="add-circle" size={24} color={colors.primary} />
            </Pressable>
            <ThemeToggleButton />
          </View>
        </View>

        <View style={[styles.tabs, { backgroundColor: colors.surfaceSecondary }]}>
          <Pressable
            style={[styles.tab, activeTab === 'duas' && { backgroundColor: colors.primary }]}
            onPress={() => setActiveTab('duas')}
          >
            <Text style={[styles.tabText, { color: activeTab === 'duas' ? '#fff' : colors.textSecondary }]}>
              {t('duas')}
            </Text>
          </Pressable>
          <Pressable
            style={[styles.tab, activeTab === 'hadiths' && { backgroundColor: colors.primary }]}
            onPress={() => setActiveTab('hadiths')}
          >
            <Text style={[styles.tabText, { color: activeTab === 'hadiths' ? '#fff' : colors.textSecondary }]}>
              {t('hadiths')}
            </Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + tabBarHeight + BANNER_HEIGHT }]}
      >
        {activeTab === 'duas' ? (
          <View style={styles.grid}>
            {duaCategories.map(cat => (
              <Pressable
                key={cat.id}
                style={({ pressed }) => [
                  styles.categoryCard,
                  { backgroundColor: pressed ? colors.surfaceSecondary : colors.card, borderColor: colors.cardBorder },
                ]}
                onPress={() => router.push({ pathname: '/dua-category', params: { category: cat.id } })}
              >
                <View style={[styles.categoryIcon, { backgroundColor: cat.color + '18' }]}>
                  <Ionicons name={cat.icon as IconName} size={26} color={cat.color} />
                </View>
                <Text style={[styles.categoryName, { color: colors.text }]}>{t(cat.id)}</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={styles.grid}>
            {hadithCategories.map(cat => (
              <Pressable
                key={cat.id}
                style={({ pressed }) => [
                  styles.categoryCard,
                  { backgroundColor: pressed ? colors.surfaceSecondary : colors.card, borderColor: colors.cardBorder },
                ]}
                onPress={() => router.push({ pathname: '/hadith-category', params: { category: cat.id } })}
              >
                <View style={[styles.categoryIcon, { backgroundColor: cat.color + '18' }]}>
                  <Ionicons name={cat.icon as IconName} size={26} color={cat.color} />
                </View>
                <Text style={[styles.categoryName, { color: colors.text }]}>{t(cat.id)}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
      <AdBanner />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 12 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerActions: { flexDirection: 'row', gap: 12 },
  title: { fontSize: 26, fontFamily: 'Inter_700Bold' },
  tabs: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 3,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  tabText: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  content: { paddingHorizontal: 20 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 8,
  },
  categoryCard: {
    width: '47%',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    alignItems: 'center',
    gap: 10,
  },
  categoryIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryName: { fontSize: 14, fontFamily: 'Inter_600SemiBold', textAlign: 'center' },
});

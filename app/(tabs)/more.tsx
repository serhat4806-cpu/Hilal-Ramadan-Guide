import React, { ComponentProps } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { WEB_HEADER_OFFSET } from '@/constants/layout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { router, Href } from 'expo-router';
import { BRAND } from '@/constants/brandConfig';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { ThemeToggleButton } from '@/components/ThemeToggleButton';
import { AdBanner } from '@/components/AdBanner';
import { BANNER_HEIGHT } from '@/constants/adConfig';

type IconName = ComponentProps<typeof Ionicons>['name'];

interface MenuItem {
  id: string;
  labelKey: string;
  icon: IconName;
  color: string;
  route: Href;
}

const toolItems: MenuItem[] = [
  { id: 'hatim',         labelKey: 'hatimTracker', icon: 'book-outline',           color: '#1B6B3A', route: '/hatim' as Href },
  { id: 'daily-tracker', labelKey: 'dailyTracker', icon: 'checkmark-done-outline', color: '#059669', route: '/daily-tracker' as Href },
  { id: 'kaza',          labelKey: 'kazaPrayer',   icon: 'calendar-outline',       color: '#EF4444', route: '/kaza' },
  { id: 'zakat',         labelKey: 'zakatFitra',   icon: 'calculator-outline',     color: '#10B981', route: '/zakat' },
  { id: 'guide',         labelKey: 'prayerGuide',  icon: 'body-outline',           color: '#0891B2', route: '/namaz-rehberi' },
];

const generalItems: MenuItem[] = [
  { id: 'settings', labelKey: 'settings',     icon: 'settings-outline',           color: '#6B7280', route: '/settings' },
  { id: 'about',    labelKey: 'about',         icon: 'information-circle-outline', color: '#0EA5E9', route: '/about' },
  { id: 'privacy',  labelKey: 'privacyPolicy', icon: 'shield-checkmark-outline',   color: '#64748B', route: '/privacy-policy' },
];

export default function MoreScreen() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const webTop = WEB_HEADER_OFFSET;

  const renderItem = (item: MenuItem) => (
    <Pressable
      key={item.id}
      style={({ pressed }) => [
        styles.menuItem,
        { backgroundColor: pressed ? colors.surfaceSecondary : colors.card, borderColor: colors.cardBorder },
      ]}
      onPress={() => router.push(item.route)}
    >
      <View style={[styles.menuIcon, { backgroundColor: item.color + '18' }]}>
        <Ionicons name={item.icon} size={22} color={item.color} />
      </View>
      <Text style={[styles.menuLabel, { color: colors.text }]}>{t(item.labelKey)}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
    </Pressable>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + webTop + 8, paddingBottom: insets.bottom + tabBarHeight + BANNER_HEIGHT }]}
      >
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: colors.text }]}>{t('settings')}</Text>
          <ThemeToggleButton />
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.textTertiary }]}>{t('toolsSection')}</Text>
          <View style={styles.menuList}>{toolItems.map(renderItem)}</View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.textTertiary }]}>{t('generalSection')}</Text>
          <View style={styles.menuList}>{generalItems.map(renderItem)}</View>
        </View>

        <View style={[styles.appInfo, { borderColor: colors.border }]}>
          <Text style={[styles.appName, { color: colors.primary }]}>{BRAND.appName}</Text>
          <Text style={[styles.appVersion, { color: colors.textTertiary }]}>
            v{Constants.expoConfig?.version ?? '1.3.0'}
          </Text>
        </View>
      </ScrollView>
      <AdBanner />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  title: { fontSize: 26, fontFamily: 'Inter_700Bold' },
  section: { marginBottom: 20 },
  sectionLabel: { fontSize: 11, fontFamily: 'Inter_600SemiBold', letterSpacing: 1.0, textTransform: 'uppercase', marginBottom: 10, marginLeft: 4 },
  menuList: { gap: 8 },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  menuIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  menuLabel: { flex: 1, fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  appInfo: { marginTop: 32, alignItems: 'center', paddingTop: 24, paddingBottom: 8, borderTopWidth: 0.5 },
  appName: { fontSize: 20, fontFamily: 'Inter_700Bold', letterSpacing: 0.5 },
  appVersion: { fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 4, letterSpacing: 0.3 },
});

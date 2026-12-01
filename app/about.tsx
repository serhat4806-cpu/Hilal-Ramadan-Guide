import React from 'react';
import { View, Text, StyleSheet, Pressable, Linking, ScrollView } from 'react-native';
import { WEB_HEADER_OFFSET } from '@/constants/layout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { BRAND } from '@/constants/brandConfig';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { logError } from '@/lib/logger';

const APP_VERSION = Constants.expoConfig?.version ?? '1.3.0';

export default function AboutScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t, language } = useLanguage();
  const webTop = WEB_HEADER_OFFSET;
  const isTurkish = language === 'tr';

  const dataCreditsTitle = isTurkish ? 'Veri Kaynakları & Teşekkür' : 'Data Sources & Credits';
  const dataCreditsBody = isTurkish
    ? "• Kur'an Arapça Metin & İngilizce Meal: Al-Quran Cloud / Tanzil (quran-simple & Saheeh International)\n• Türkçe Kur'an Meali: Diyanet İşleri Başkanlığı Meali (Tanzil veri seti)\n• Sesli Kur'an Tilaveti: Islamic Network Audio CDN\n• Namaz Vakitleri Hesaplama: Adhan.js yerel astronomik hesaplama kütüphanesi\n• Konum İsimlendirme (İsteğe Bağlı): OpenStreetMap Nominatim"
    : "• Arabic Quran Text & English Translation: Al-Quran Cloud / Tanzil (quran-simple & Saheeh International)\n• Turkish Quran Translation: Presidency of Religious Affairs (Diyanet / Tanzil dataset)\n• Audio Quran Recitations: Islamic Network Audio CDN\n• Prayer Time Calculation: Adhan.js offline astronomical library\n• Optional Reverse Geocoding: OpenStreetMap Nominatim";

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTop + 8, backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t('about')}</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.logoSection, { borderBottomColor: colors.border }]}>
          <View style={[styles.iconCircle, { backgroundColor: colors.primaryLight }]}>
            <Ionicons name="moon" size={40} color={colors.primary} />
          </View>
          <Text style={[styles.appName, { color: colors.text }]}>{BRAND.appName}</Text>
          <Text style={[styles.version, { color: colors.textSecondary }]}>{t('version')} {APP_VERSION}</Text>
          <Text style={[styles.tagline, { color: colors.textTertiary }]}>{t('appTagline')}</Text>
        </View>

        <View style={styles.infoSection}>
          <View style={[styles.infoRow, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <View style={styles.infoLeft}>
              <Ionicons name="code-slash" size={20} color={colors.primary} />
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('developer')}</Text>
            </View>
            <Text style={[styles.infoValue, { color: colors.text }]}>{BRAND.developerName}</Text>
          </View>

          <Pressable
            style={[styles.infoRow, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
            onPress={() => {
              Linking.openURL(`mailto:${BRAND.supportEmail}`).catch(e => logError('About:mailto', e));
            }}
          >
            <View style={styles.infoLeft}>
              <Ionicons name="mail-outline" size={20} color={colors.primary} />
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('support')}</Text>
            </View>
            <View style={styles.infoRight}>
              <Text style={[styles.infoValue, { color: colors.primary }]} numberOfLines={1}>{BRAND.supportEmail}</Text>
              <Ionicons name="open-outline" size={14} color={colors.textTertiary} />
            </View>
          </Pressable>

          <View style={[styles.infoRow, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <View style={styles.infoLeft}>
              <Ionicons name="shield-checkmark-outline" size={20} color={colors.primary} />
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('license')}</Text>
            </View>
            <Text style={[styles.infoValue, { color: colors.text }]}>{t('allRightsReserved')}</Text>
          </View>

          <Pressable
            style={[styles.infoRow, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
            onPress={() => router.push('/privacy-policy')}
          >
            <View style={styles.infoLeft}>
              <Ionicons name="document-text-outline" size={20} color={colors.primary} />
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('privacyPolicy')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
          </Pressable>

          <View style={[styles.creditsCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <Text style={[styles.creditsTitle, { color: colors.text }]}>{dataCreditsTitle}</Text>
            <Text style={[styles.creditsBody, { color: colors.textSecondary }]}>{dataCreditsBody}</Text>
          </View>
        </View>

        <Text style={[styles.footer, { color: colors.textTertiary }]}>
          © {BRAND.copyrightYear} {BRAND.developerName}. {t('allRightsReserved')}.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  backBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontFamily: 'Inter_700Bold' },
  scroll: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  logoSection: {
    alignItems: 'center',
    paddingBottom: 28,
    marginBottom: 24,
    borderBottomWidth: 1,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  appName: { fontSize: 28, fontFamily: 'Inter_700Bold', marginBottom: 4 },
  version: { fontSize: 14, fontFamily: 'Inter_500Medium', marginBottom: 6 },
  tagline: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  infoSection: { gap: 8 },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  infoLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  infoRight: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  infoLabel: { fontSize: 14, fontFamily: 'Inter_500Medium' },
  infoValue: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  creditsCard: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 6,
  },
  creditsTitle: { fontSize: 14, fontFamily: 'Inter_700Bold', marginBottom: 8 },
  creditsBody: { fontSize: 12.5, fontFamily: 'Inter_400Regular', lineHeight: 20 },
  footer: { fontSize: 12, fontFamily: 'Inter_400Regular', textAlign: 'center', marginTop: 28 },
});

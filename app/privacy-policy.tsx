import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { WEB_HEADER_OFFSET } from '@/constants/layout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { BRAND } from '@/constants/brandConfig';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';

interface PolicySection {
  title: string;
  body: string;
}

const SECTIONS_TR: PolicySection[] = [
  {
    title: 'Genel Bakış',
    body: `${BRAND.appName} ("Uygulama"), ${BRAND.developerName} tarafından geliştirilmiş bir İslami yaşam uygulamasıdır. Kullanıcılarımızın gizliliğine saygı duyuyoruz. Bu gizlilik politikası, uygulamamızın hangi verileri işlediğini ve cihazınızda nasıl sakladığını şeffaf biçimde açıklar.`,
  },
  {
    title: 'Konum Verisi',
    body: `Namaz vakitleri ve kıble açısı tamamen cihazınızda hesaplanır. İsteğe bağlı otomatik konum özelliğini açtığınızda cihaz koordinatlarınız yalnızca bulunduğunuz il ve ilçe adını çözmek amacıyla işletim sistemi konum servisine veya OpenStreetMap Nominatim (nominatim.openstreetmap.org) servisine gönderilir. Konum izni tamamen isteğe bağlıdır; izin vermeden Ayarlar ekranından il ve ilçenizi manuel seçebilirsiniz.`,
  },
  {
    title: 'Yerel Veri Depolama',
    body: `Ayarlarınız, dil/tema tercihleriniz, bildirim ve Ramazan hatırlatıcı ayarlarınız, favori ayet/dua/hadisleriniz, zikir sayaçlarınız, kaza takip sayılarınız, hatim ilerlemeniz, günlük ibadet ve oruç kayıtlarınız ile sesli Kur'an tercihleriniz yalnızca cihazınızın yerel deposunda (AsyncStorage) saklanır. Uygulamamızın kendi sunucusu yoktur ve bu veriler dışarı aktarılmaz. Uygulamayı sildiğinizde bu veriler silinir.`,
  },
  {
    title: 'Reklamlar ve Analitik',
    body: `${BRAND.appName}'in bu sürümünde hiçbir reklam gösterilmemekte, herhangi bir reklam SDK'sı, analitik aracı veya kullanıcı takip kodu kullanılmamaktadır. İleride bu durum değişirse uygulama içi politika ve mağaza bildirimleri güncellenecektir.`,
  },
  {
    title: 'Üçüncü Taraf Hizmetler',
    body: `• Sesli Kur'an: Seçtiğiniz kâriye ait ayet ses dosyalarını dinlemek istediğinizde ses akışı Islamic Network CDN (cdn.islamic.network) üzerinden alınır.\n• Konum İsimlendirme (İsteğe Bağlı): Otomatik GPS konumunda yalnızca şehir/ilçe adını göstermek için OpenStreetMap Nominatim (nominatim.openstreetmap.org) kullanılabilir.`,
  },
  {
    title: 'Veri Paylaşımı ve Satışı',
    body: `Kişisel verilerinizi toplamıyor, üçüncü taraflara satmıyor, kiralamıyor veya ticari amaçla paylaşmıyoruz.`,
  },
  {
    title: 'Çocukların Gizliliği',
    body: `Uygulama, 13 yaşın altındaki çocuklardan bilerek kişisel veri toplamaz. Tüm içerik eğitim ve ibadet amaçlıdır.`,
  },
  {
    title: 'Politika Değişiklikleri',
    body: `Bu gizlilik politikasını gerektiğinde güncelleyebiliriz. Güncellemeler uygulama içinde ve yayınlanan gizlilik sayfasında paylaşılır.`,
  },
  {
    title: 'İletişim',
    body: `Gizlilik politikamız hakkında sorularınız için bizimle iletişime geçebilirsiniz:\n\nE-posta: ${BRAND.supportEmail}\nGeliştirici: ${BRAND.developerName}`,
  },
];

const SECTIONS_EN: PolicySection[] = [
  {
    title: 'Overview',
    body: `${BRAND.appName} ("App") is an Islamic lifestyle application developed by ${BRAND.developerName}. We respect your privacy and do not operate user accounts or personal data servers. This policy explains what data the app processes and stores.`,
  },
  {
    title: 'Location Data',
    body: `Prayer times and Qibla angles are calculated locally on your device. When you enable optional automatic GPS location, your coordinates are used solely to resolve your city and district name via OS geocoding or OpenStreetMap Nominatim (nominatim.openstreetmap.org). Location permission is completely optional—you can select your city manually in Settings without granting permission.`,
  },
  {
    title: 'Local Storage',
    body: `Your preferences, notification and Ramadan reminder settings, bookmarks/favorites, dhikr counts, qada prayer counts, Hatim progress, daily worship and fasting logs, and audio preferences are stored exclusively on your device (AsyncStorage). Uninstalling the app removes all locally stored data.`,
  },
  {
    title: 'Advertising & Analytics',
    body: `The current release of ${BRAND.appName} does not display advertisements and does not include any ad network, analytics, or user tracking SDKs.`,
  },
  {
    title: 'Third-Party Services',
    body: `• Audio Quran: When playing Quran recitation, audio files are streamed from the Islamic Network CDN (cdn.islamic.network).\n• Reverse Geocoding (Optional): Automatic GPS mode may query OpenStreetMap Nominatim (nominatim.openstreetmap.org) only to display your city/district name.`,
  },
  {
    title: 'Data Sharing & Sale',
    body: `We do not collect, sell, rent, or commercially share your personal data with third parties.`,
  },
  {
    title: "Children's Privacy",
    body: `${BRAND.appName} does not knowingly collect personal data from children under 13. All content is intended for worship and educational use.`,
  },
  {
    title: 'Policy Updates',
    body: `We may update this privacy policy from time to time. Updates are published inside the app and on our hosted privacy policy page.`,
  },
  {
    title: 'Contact',
    body: `If you have any questions about this privacy policy, please contact us:\n\nEmail: ${BRAND.supportEmail}\nDeveloper: ${BRAND.developerName}`,
  },
];

export default function PrivacyPolicyScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t, language } = useLanguage();
  const webTop = WEB_HEADER_OFFSET;
  const isTurkish = language === 'tr';
  const sections = isTurkish ? SECTIONS_TR : SECTIONS_EN;
  const lastUpdated = isTurkish ? BRAND.privacyLastUpdatedTr : BRAND.privacyLastUpdatedEn;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTop + 8, backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t('privacyPolicy')}</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.lastUpdated, { color: colors.textTertiary }]}>
          {lastUpdated}
        </Text>

        {sections.map((section, i) => (
          <View key={i} style={[styles.section, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{section.title}</Text>
            <Text style={[styles.sectionBody, { color: colors.textSecondary }]}>{section.body}</Text>
          </View>
        ))}

        <View style={{ height: 40 }} />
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
  scrollContent: { padding: 20 },
  lastUpdated: { fontSize: 12, fontFamily: 'Inter_400Regular', marginBottom: 16, textAlign: 'center' },
  section: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 16, fontFamily: 'Inter_700Bold', marginBottom: 8 },
  sectionBody: { fontSize: 14, fontFamily: 'Inter_400Regular', lineHeight: 22 },
});

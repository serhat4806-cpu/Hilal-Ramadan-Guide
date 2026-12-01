import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { WEB_HEADER_OFFSET } from '@/constants/layout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';

interface Section {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  steps: string[];
}

const SECTIONS_TR: Section[] = [
  {
    title: 'ABDEST (Wudu)',
    icon: 'water-outline',
    steps: [
      'Niyet edilir',
      'Besmele çekilir',
      'Eller bileklere kadar 3 kez yıkanır',
      'Ağıza 3 kez su verilir (mazmaza)',
      'Burna 3 kez su çekilir (istinşak)',
      'Yüz 3 kez yıkanır',
      'Sağ kol dirsekle birlikte 3 kez yıkanır',
      'Sol kol dirsekle birlikte 3 kez yıkanır',
      'Baş mesh edilir',
      'Kulaklar mesh edilir',
      'Sağ ayak topukla birlikte 3 kez yıkanır',
      'Sol ayak topukla birlikte 3 kez yıkanır',
    ],
  },
  {
    title: 'NAMAZ NASIL KILINIR (2 Rekât)',
    icon: 'body-outline',
    steps: [
      'Kıbleye dönülür ve niyet edilir',
      'İftitah tekbiri alınır (Allahu Ekber)',
      'Sübhaneke okunur',
      'Eûzü-Besmele çekilir',
      'Fâtiha suresi okunur',
      'Bir sure okunur (Zamm-ı sure)',
      'Rükûya eğilir (Sübhâne Rabbiyel Azîm 3 kez)',
      'Doğrulur (Semiallâhu limen hamideh - Rabbenâ lekel hamd)',
      'Secdeye gidilir (Sübhâne Rabbiyel A’lâ 3 kez)',
      'Doğrulup oturulur',
      'İkinci secdeye gidilir',
      'Ayağa kalkılır (2. rekât)',
      'Fâtiha ve sure okunur',
      'Rükû ve secdeler tekrarlanır',
      'Oturulur, Tahiyyat okunur',
      'Salli-Bârik okunur',
      'Rabbenâ duası okunur',
      'Sağa ve sola selam verilir',
    ],
  },
  {
    title: '3 REKÂT NAMAZ (Akşam Namazı)',
    icon: 'time-outline',
    steps: [
      'İlk 2 rekât aynı şekilde kılınır',
      'İlk oturuşta Tahiyyat okunup 3. rekâta kalkılır',
      '3. rekâtta sadece Fâtiha okunur',
      'Son oturuşta Tahiyyat, Salli-Bârik, Rabbenâ okunup selam verilir',
    ],
  },
  {
    title: '4 REKÂT NAMAZ (Öğle, İkindi, Yatsı)',
    icon: 'layers-outline',
    steps: [
      'İlk 2 rekât: Fâtiha + sure okunur',
      'İlk oturuşta sadece Tahiyyat okunur (sünnetlerde Salli-Bârik de okunur)',
      '3. ve 4. rekâtlarda farzlarda sadece Fâtiha okunur',
      'Son oturuşta Tahiyyat, Salli-Bârik, Rabbenâ okunup selam verilir',
    ],
  },
];

const SECTIONS_EN: Section[] = [
  {
    title: 'ABLUTION (Wudu)',
    icon: 'water-outline',
    steps: [
      'Make the intention (niyyah) in your heart',
      'Say Bismillah (In the name of Allah)',
      'Wash both hands up to the wrists 3 times',
      'Rinse the mouth thoroughly 3 times',
      'Sniff water into the nostrils and blow it out 3 times',
      'Wash the entire face 3 times',
      'Wash the right forearm including the elbow 3 times',
      'Wash the left forearm including the elbow 3 times',
      'Wipe the head with wet hands once (masah)',
      'Wipe inside and behind both ears once',
      'Wash the right foot including the ankle 3 times',
      'Wash the left foot including the ankle 3 times',
    ],
  },
  {
    title: 'HOW TO PRAY (2 Rak’ahs)',
    icon: 'body-outline',
    steps: [
      'Face the Qibla and make your intention',
      'Raise hands and say Takbir (Allahu Akbar)',
      'Recite the opening supplication (Subhanaka)',
      'Seek refuge (Ta’awwudh) and say Bismillah',
      'Recite Surah Al-Fatihah',
      'Recite another short Surah or verses from the Quran',
      'Bow into Ruku and say "Subhana Rabbiyal Adheem" 3 times',
      'Rise from Ruku saying "Sami’Allahu liman hamidah — Rabbana lakal hamd"',
      'Prostrate into Sujud and say "Subhana Rabbiyal A’la" 3 times',
      'Sit briefly between the two prostrations',
      'Perform the second Sujud',
      'Stand up for the 2nd Rak’ah',
      'Recite Surah Al-Fatihah and another Surah',
      'Repeat Ruku and the two prostrations',
      'Sit for Tashahhud (At-Tahiyyat)',
      'Recite Salawat (Allahumma Salli & Allahumma Barik)',
      'Recite the Rabbana supplication',
      'Turn head right and left saying "As-salamu alaykum wa rahmatullah"',
    ],
  },
  {
    title: '3 RAK’AH PRAYER (Maghrib)',
    icon: 'time-outline',
    steps: [
      'Perform the first 2 Rak’ahs as above and sit for At-Tahiyyat',
      'Stand up for the 3rd Rak’ah and recite only Surah Al-Fatihah',
      'Complete Ruku and Sujud, then sit for the final sitting',
      'Recite At-Tahiyyat, Salawat, Rabbana, and conclude with Salam',
    ],
  },
  {
    title: '4 RAK’AH PRAYER (Dhuhr, Asr, Isha)',
    icon: 'layers-outline',
    steps: [
      'First 2 Rak’ahs: Recite Surah Al-Fatihah + an additional Surah',
      'Sit after the 2nd Rak’ah and recite At-Tahiyyat',
      '3rd and 4th Rak’ahs (Fard): Recite only Surah Al-Fatihah',
      'Final sitting: Recite At-Tahiyyat, Salawat, Rabbana, and conclude with Salam',
    ],
  },
];

export default function NamazRehberiScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t, language } = useLanguage();
  const webTop = WEB_HEADER_OFFSET;
  const sections = language === 'tr' ? SECTIONS_TR : SECTIONS_EN;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTop + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>{t('prayerGuide')}</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {sections.map((section, sectionIndex) => (
          <View key={sectionIndex} style={styles.sectionContainer}>
            <View style={[styles.sectionHeader, { backgroundColor: colors.primary }]}>
              <Ionicons name={section.icon} size={22} color="#FFFFFF" />
              <Text style={styles.sectionTitle}>{section.title}</Text>
            </View>
            <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              {section.steps.map((step, stepIndex) => (
                <View key={stepIndex} style={styles.stepRow}>
                  <View style={[styles.stepBadge, { backgroundColor: colors.primaryLight }]}>
                    <Text style={[styles.stepNumber, { color: colors.primary }]}>{stepIndex + 1}</Text>
                  </View>
                  <Text style={[styles.stepText, { color: colors.text }]}>{step}</Text>
                </View>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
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
  scrollContent: { paddingHorizontal: 16, paddingBottom: 40, gap: 20 },
  sectionContainer: { gap: 0 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    padding: 16,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
    flex: 1,
  },
  sectionCard: {
    borderRadius: 14,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  stepBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumber: {
    fontSize: 13,
    fontFamily: 'Inter_700Bold',
  },
  stepText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    lineHeight: 22,
    flex: 1,
    paddingTop: 3,
  },
});

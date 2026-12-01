import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Modal, FlatList } from 'react-native';
import { WEB_HEADER_OFFSET } from '@/constants/layout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { logError } from '@/lib/logger';
import { getLocationPrefs, saveLocationPrefs, getPrayerMethod, setPrayerMethod } from '@/lib/prayer-prefs';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useWalkthrough } from '@/contexts/WalkthroughContext';
import { resetWalkthrough } from '@/lib/walkthrough';
import { Language, languageNames } from '@/lib/i18n';
import { turkishCities } from '@/data/cities';
import { ThemeToggleButton } from '@/components/ThemeToggleButton';
import { ReciterPickerModal } from '@/components/ReciterPickerModal';
import { useAudio } from '@/contexts/AudioContext';
import { getReciterById } from '@/lib/audio-prefs';
import { getPrayerMethodLabel, DEFAULT_METHOD, type PrayerMethodKey } from '@/constants/prayerConfig';

const methodKeys: PrayerMethodKey[] = ['turkey', 'mwl', 'isna', 'egyptian', 'ummAlQura', 'karachi', 'tehran'];

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { colors, mode, setTheme } = useTheme();
  const { t, language, setLanguage } = useLanguage();
  const { openWalkthrough } = useWalkthrough();
  const { reciterId, setReciterId } = useAudio();
  const [showLangPicker, setShowLangPicker] = useState(false);
  const [showMethodPicker, setShowMethodPicker] = useState(false);
  const [showReciterPicker, setShowReciterPicker] = useState(false);
  const [showCityPicker, setShowCityPicker] = useState(false);
  const [showDistrictPicker, setShowDistrictPicker] = useState(false);
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<PrayerMethodKey>(DEFAULT_METHOD);
  const [tempCity, setTempCity] = useState('');
  const webTop = WEB_HEADER_OFFSET;

  useEffect(() => {
    getLocationPrefs().then(({ city, district }) => {
      if (city) setSelectedCity(city);
      if (district) setSelectedDistrict(district);
    }).catch(e => logError('Settings:loadLocation', e));
    getPrayerMethod().then(m => setSelectedMethod(m)).catch(e => logError('Settings:loadMethod', e));
  }, []);

  const handleCitySelect = (cityName: string) => {
    setTempCity(cityName);
    setShowCityPicker(false);
    setShowDistrictPicker(true);
  };

  const handleDistrictSelect = (district: string) => {
    setSelectedCity(tempCity);
    setSelectedDistrict(district);
    saveLocationPrefs(tempCity, district).catch(e => logError('Settings:saveLocation', e));
    setShowDistrictPicker(false);
  };

  const handleAutoLocation = async () => {
    await saveLocationPrefs('', '').catch(e => logError('Settings:clearLocation', e));
    setSelectedCity('');
    setSelectedDistrict('');
  };

  const cityObj = turkishCities.find(c => c.name === (tempCity || selectedCity));
  const languages: Language[] = ['tr', 'en', 'ar', 'ms'];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, { paddingTop: insets.top + webTop + 8 }]}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </Pressable>
          <Text style={[styles.title, { color: colors.text }]}>{t('settings')}</Text>
          <ThemeToggleButton />
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t('theme')}</Text>
        <View style={[styles.themeSegment, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          {([
            { key: 'light',  icon: 'sunny',                  label: t('lightMode') },
            { key: 'dark',   icon: 'moon',                   label: t('darkMode') },
            { key: 'system', icon: 'phone-portrait-outline',  label: t('systemMode') },
          ] as const).map(opt => {
            const active = mode === opt.key;
            return (
              <Pressable
                key={opt.key}
                style={[styles.themeOption, active && { backgroundColor: colors.primaryLight }]}
                onPress={() => setTheme(opt.key)}
                testID={`theme-option-${opt.key}`}
              >
                <Ionicons name={opt.icon} size={18} color={active ? colors.primary : colors.textTertiary} />
                <Text style={[styles.themeOptionText, { color: active ? colors.primary : colors.textSecondary },
                  active && { fontFamily: 'Inter_700Bold' }]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t('language')}</Text>
        <Pressable
          style={[styles.settingRow, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
          onPress={() => setShowLangPicker(true)}
        >
          <View style={styles.settingLeft}>
            <Ionicons name="language" size={22} color={colors.primary} />
            <Text style={[styles.settingText, { color: colors.text }]}>{languageNames[language]}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
        </Pressable>

        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t('location')}</Text>
        <Pressable
          style={[styles.settingRow, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
          onPress={handleAutoLocation}
        >
          <View style={styles.settingLeft}>
            <Ionicons name="navigate" size={22} color={colors.primary} />
            <Text style={[styles.settingText, { color: colors.text }]}>{t('autoLocation')}</Text>
          </View>
          {!selectedCity && <Ionicons name="checkmark" size={20} color={colors.primary} />}
        </Pressable>
        <Pressable
          style={[styles.settingRow, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
          onPress={() => setShowCityPicker(true)}
        >
          <View style={styles.settingLeft}>
            <Ionicons name="location" size={22} color={colors.primary} />
            <Text style={[styles.settingText, { color: colors.text }]}>
              {selectedCity ? `${selectedDistrict ? selectedDistrict + ', ' : ''}${selectedCity}` : t('manualLocation')}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
        </Pressable>

        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t('calculationMethod')}</Text>
        <Pressable
          style={[styles.settingRow, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
          onPress={() => setShowMethodPicker(true)}
        >
          <View style={styles.settingLeft}>
            <Ionicons name="calculator-outline" size={22} color={colors.primary} />
            <Text style={[styles.settingText, { color: colors.text }]}>{getPrayerMethodLabel(selectedMethod, language)}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
        </Pressable>

        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t('audioQuran')}</Text>
        <Pressable
          style={[styles.settingRow, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
          onPress={() => setShowReciterPicker(true)}
          testID="settings-reciter-btn"
        >
          <View style={styles.settingLeft}>
            <Ionicons name="mic-outline" size={22} color={colors.primary} />
            <Text style={[styles.settingText, { color: colors.text }]}>{getReciterById(reciterId).name}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
        </Pressable>

        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t('notifications')}</Text>
        <Pressable
          style={[styles.settingRow, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
          onPress={() => router.push('/notifications')}
        >
          <View style={styles.settingLeft}>
            <Ionicons name="notifications-outline" size={22} color={colors.primary} />
            <Text style={[styles.settingText, { color: colors.text }]}>{t('notificationSettings')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
        </Pressable>

        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t('generalSection')}</Text>
        <Pressable
          style={[styles.settingRow, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
          onPress={async () => {
            await resetWalkthrough().catch(e => logError('Settings:resetWalkthrough', e));
            openWalkthrough();
          }}
        >
          <View style={styles.settingLeft}>
            <Ionicons name="sparkles-outline" size={22} color={colors.primary} />
            <Text style={[styles.settingText, { color: colors.text }]}>{t('replayWalkthrough')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
        </Pressable>

      </ScrollView>

      <Modal visible={showLangPicker} transparent animationType="slide">
        <Pressable style={styles.modalOverlay} onPress={() => setShowLangPicker(false)}>
          <Pressable style={[styles.modalContent, { backgroundColor: colors.surface }]} onPress={e => e.stopPropagation()}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>{t('language')}</Text>
            {languages.map(lang => (
              <Pressable
                key={lang}
                style={[styles.modalItem, { borderBottomColor: colors.border }]}
                onPress={() => { setLanguage(lang); setShowLangPicker(false); }}
              >
                <Text style={[styles.modalItemText, { color: colors.text }]}>{languageNames[lang]}</Text>
                {language === lang && <Ionicons name="checkmark" size={20} color={colors.primary} />}
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={showMethodPicker} transparent animationType="slide">
        <Pressable style={styles.modalOverlay} onPress={() => setShowMethodPicker(false)}>
          <Pressable style={[styles.modalContent, { backgroundColor: colors.surface }]} onPress={e => e.stopPropagation()}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>{t('calculationMethod')}</Text>
            {methodKeys.map(key => (
              <Pressable
                key={key}
                style={[styles.modalItem, { borderBottomColor: colors.border }]}
                onPress={() => {
                  setSelectedMethod(key);
                  setPrayerMethod(key).catch(e => logError('Settings:saveMethod', e));
                  setShowMethodPicker(false);
                }}
              >
                <Text style={[styles.modalItemText, { color: colors.text }]}>{getPrayerMethodLabel(key, language)}</Text>
                {selectedMethod === key && <Ionicons name="checkmark" size={20} color={colors.primary} />}
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={showCityPicker} transparent animationType="slide">
        <Pressable style={styles.modalOverlay} onPress={() => setShowCityPicker(false)}>
          <Pressable style={[styles.modalContent, { backgroundColor: colors.surface, maxHeight: '70%' }]} onPress={e => e.stopPropagation()}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>{t('selectCity')}</Text>
            <FlatList
              data={turkishCities}
              keyExtractor={item => item.name}
              renderItem={({ item }) => (
                <Pressable
                  style={[styles.modalItem, { borderBottomColor: colors.border }]}
                  onPress={() => handleCitySelect(item.name)}
                >
                  <Text style={[styles.modalItemText, { color: colors.text }]}>{item.name}</Text>
                  {selectedCity === item.name && <Ionicons name="checkmark" size={18} color={colors.primary} />}
                </Pressable>
              )}
              scrollEnabled={!!turkishCities.length}
            />
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={showDistrictPicker} transparent animationType="slide">
        <Pressable style={styles.modalOverlay} onPress={() => setShowDistrictPicker(false)}>
          <Pressable style={[styles.modalContent, { backgroundColor: colors.surface, maxHeight: '70%' }]} onPress={e => e.stopPropagation()}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>{t('selectDistrict')}</Text>
            <FlatList
              data={cityObj?.districts || []}
              keyExtractor={item => item}
              renderItem={({ item }) => (
                <Pressable
                  style={[styles.modalItem, { borderBottomColor: colors.border }]}
                  onPress={() => handleDistrictSelect(item)}
                >
                  <Text style={[styles.modalItemText, { color: colors.text }]}>{item}</Text>
                </Pressable>
              )}
              scrollEnabled={!!(cityObj?.districts?.length)}
            />
          </Pressable>
        </Pressable>
      </Modal>
      <ReciterPickerModal
        visible={showReciterPicker}
        selectedId={reciterId}
        onSelect={setReciterId}
        onClose={() => setShowReciterPicker(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 24 },
  backBtn: { padding: 4 },
  title: { flex: 1, fontSize: 24, fontFamily: 'Inter_700Bold', textAlign: 'center' },
  sectionLabel: { fontSize: 12, fontFamily: 'Inter_600SemiBold', marginBottom: 8, marginTop: 20, textTransform: 'uppercase', letterSpacing: 1 },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  settingLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  settingText: { fontSize: 15, fontFamily: 'Inter_500Medium' },
  themeSegment: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 8,
  },
  themeOption: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 4,
    borderRadius: 13,
  },
  themeOptionText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 },
  modalTitle: { fontSize: 18, fontFamily: 'Inter_700Bold', marginBottom: 16, textAlign: 'center' },
  modalItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  modalItemText: { fontSize: 16, fontFamily: 'Inter_500Medium' },
});

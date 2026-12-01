import React, { useState, useEffect, useRef, ComponentProps } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Platform } from 'react-native';
import { WEB_HEADER_OFFSET } from '@/constants/layout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logError } from '@/lib/logger';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';

type IconName = ComponentProps<typeof Ionicons>['name'];

interface KazaCounts {
  fajr: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
  witr: number;
}

const defaultCounts: KazaCounts = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, witr: 0 };

export default function KazaScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const [counts, setCounts] = useState<KazaCounts>(defaultCounts);
  const countsRef = useRef<KazaCounts>(defaultCounts);

  const webTop = WEB_HEADER_OFFSET;

  useEffect(() => {
    AsyncStorage.getItem('kaza_counts').then(data => {
      if (data) {
        try {
          const parsed = JSON.parse(data) as KazaCounts;
          countsRef.current = parsed;
          setCounts(parsed);
        } catch (e) { logError('Kaza:parse', e); }
      }
    }).catch(e => logError('Kaza:load', e));
  }, []);

  const saveCounts = (newCounts: KazaCounts) => {
    countsRef.current = newCounts;
    setCounts(newCounts);
    AsyncStorage.setItem('kaza_counts', JSON.stringify(newCounts)).catch(e => logError('Kaza:save', e));
  };

  const increment = (key: keyof KazaCounts) => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const current = countsRef.current;
    saveCounts({ ...current, [key]: current[key] + 1 });
  };

  const decrement = (key: keyof KazaCounts) => {
    const current = countsRef.current;
    if (current[key] <= 0) return;
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    saveCounts({ ...current, [key]: current[key] - 1 });
  };

  const prayerRows: { key: keyof KazaCounts; labelKey: string; icon: IconName; color: string }[] = [
    { key: 'fajr', labelKey: 'fajrCount', icon: 'moon-outline', color: '#6366F1' },
    { key: 'dhuhr', labelKey: 'dhuhrCount', icon: 'sunny', color: '#F59E0B' },
    { key: 'asr', labelKey: 'asrCount', icon: 'partly-sunny-outline', color: '#F97316' },
    { key: 'maghrib', labelKey: 'maghribCount', icon: 'cloudy-night-outline', color: '#EF4444' },
    { key: 'isha', labelKey: 'ishaCount', icon: 'moon', color: '#3B82F6' },
    { key: 'witr', labelKey: 'witrCount', icon: 'star-outline', color: '#8B5CF6' },
  ];

  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + webTop + 8 }]}
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </Pressable>
          <Text style={[styles.title, { color: colors.text }]}>{t('kazaPrayer')}</Text>
          <View style={{ width: 28 }} />
        </View>

        <View style={[styles.totalCard, { backgroundColor: colors.primary }]}>
          <Text style={styles.totalLabel}>{t('total')}</Text>
          <Text style={styles.totalValue}>{total}</Text>
          <Text style={styles.totalSub}>{t('remaining')}</Text>
        </View>

        <View style={styles.prayerList}>
          {prayerRows.map(row => (
            <View
              key={row.key}
              style={[styles.prayerRow, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
            >
              <View style={styles.prayerLeft}>
                <View style={[styles.prayerIcon, { backgroundColor: row.color + '18' }]}>
                  <Ionicons name={row.icon} size={20} color={row.color} />
                </View>
                <Text style={[styles.prayerName, { color: colors.text }]}>{t(row.labelKey)}</Text>
              </View>
              <View style={styles.counterRow}>
                <Pressable
                  onPress={() => decrement(row.key)}
                  style={[styles.counterBtn, { backgroundColor: colors.surfaceSecondary }]}
                >
                  <Ionicons name="remove" size={18} color={colors.text} />
                </Pressable>
                <Text style={[styles.counterValue, { color: colors.text }]}>{counts[row.key]}</Text>
                <Pressable
                  onPress={() => increment(row.key)}
                  style={[styles.counterBtn, { backgroundColor: colors.primary }]}
                >
                  <Ionicons name="add" size={18} color="#fff" />
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 20 },
  backBtn: { padding: 4 },
  title: { flex: 1, fontSize: 24, fontFamily: 'Inter_700Bold', textAlign: 'center' },
  totalCard: {
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
  },
  totalLabel: { fontSize: 14, fontFamily: 'Inter_500Medium', color: 'rgba(255,255,255,0.7)' },
  totalValue: { fontSize: 48, fontFamily: 'Inter_700Bold', color: '#fff' },
  totalSub: { fontSize: 13, fontFamily: 'Inter_400Regular', color: 'rgba(255,255,255,0.6)' },
  prayerList: { gap: 10 },
  prayerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  prayerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  prayerIcon: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  prayerName: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  counterRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  counterBtn: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  counterValue: { fontSize: 18, fontFamily: 'Inter_700Bold', minWidth: 30, textAlign: 'center' },
});

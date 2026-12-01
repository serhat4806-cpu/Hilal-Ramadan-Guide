import React, { useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
} from 'react-native';
import { WEB_HEADER_OFFSET } from '@/constants/layout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  TRACKED_PRAYERS,
  applyKazaDelta,
  calculatePrayerStreak,
  countPrayed,
  getDateKey,
  getRecentDateKeys,
  getRecordForDate,
  loadDailyTrackerStore,
  saveDailyTrackerStore,
  setFastingStatusInStore,
  setPrayerStatusInStore,
  toggleExtraInStore,
  type DailyTrackerStore,
  type ExtraWorshipKey,
  type FastingStatus,
  type PrayerStatus,
  type TrackedPrayerKey,
} from '@/lib/daily-tracker';

const PRAYER_META: {
  key: TrackedPrayerKey;
  labelKey: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { key: 'fajr',    labelKey: 'fajrCount',    icon: 'moon-outline' },
  { key: 'dhuhr',   labelKey: 'dhuhrCount',   icon: 'sunny-outline' },
  { key: 'asr',     labelKey: 'asrCount',     icon: 'partly-sunny-outline' },
  { key: 'maghrib', labelKey: 'maghribCount', icon: 'cloudy-night-outline' },
  { key: 'isha',    labelKey: 'ishaCount',    icon: 'moon' },
];

const EXTRA_META: {
  key: ExtraWorshipKey;
  labelKey: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { key: 'tarawih', labelKey: 'tarawih', icon: 'sparkles-outline' },
  { key: 'quran',   labelKey: 'quran',   icon: 'book-outline' },
  { key: 'dhikr',   labelKey: 'dhikr',   icon: 'infinite-outline' },
];

const LOCALE_TAGS: Record<string, string> = {
  tr: 'tr-TR',
  en: 'en-US',
  ar: 'ar-SA',
  ms: 'ms-MY',
};

function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export default function DailyTrackerScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t, language } = useLanguage();
  const webTop = WEB_HEADER_OFFSET;

  const todayKey = getDateKey();
  const recentKeys = useMemo(() => getRecentDateKeys(7), []);
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [store, setStore] = useState<DailyTrackerStore>({});
  const storeRef = useRef<DailyTrackerStore>({});

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      loadDailyTrackerStore().then(loaded => {
        if (cancelled) return;
        storeRef.current = loaded;
        setStore(loaded);
      });
      return () => {
        cancelled = true;
      };
    }, []),
  );

  const record = useMemo(
    () => getRecordForDate(store, selectedDate),
    [store, selectedDate],
  );
  const prayedCount = useMemo(() => countPrayed(record), [record]);
  const streak = useMemo(() => calculatePrayerStreak(store), [store]);

  const weekdayFormatter = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(LOCALE_TAGS[language] ?? 'tr-TR', { weekday: 'short' });
    } catch {
      return null;
    }
  }, [language]);

  const handlePrayerTap = useCallback(
    (prayer: TrackedPrayerKey, status: PrayerStatus) => {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      const { store: nextStore, kazaDelta } = setPrayerStatusInStore(
        storeRef.current,
        selectedDate,
        prayer,
        status,
      );
      storeRef.current = nextStore;
      setStore(nextStore);
      saveDailyTrackerStore(nextStore);
      if (kazaDelta !== 0) {
        applyKazaDelta(prayer, kazaDelta);
      }
    },
    [selectedDate],
  );

  const handleFastingTap = useCallback(
    (status: FastingStatus) => {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      const nextStore = setFastingStatusInStore(storeRef.current, selectedDate, status);
      storeRef.current = nextStore;
      setStore(nextStore);
      saveDailyTrackerStore(nextStore);
    },
    [selectedDate],
  );

  const handleExtraTap = useCallback(
    (key: ExtraWorshipKey) => {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      const nextStore = toggleExtraInStore(storeRef.current, selectedDate, key);
      storeRef.current = nextStore;
      setStore(nextStore);
      saveDailyTrackerStore(nextStore);
    },
    [selectedDate],
  );

  const webBottom = Platform.OS === 'web' ? 34 : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTop + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {t('dailyTracker')}
        </Text>
        <View style={[styles.streakPill, { backgroundColor: colors.primaryLight }]}>
          <Ionicons name="flame" size={15} color={colors.accent} />
          <Text style={[styles.streakText, { color: colors.primary }]}>
            {t('streakDays').replace('{count}', String(streak))}
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 24) + webBottom },
        ]}
      >
        <View style={styles.weekStrip}>
          {recentKeys.map(dateKey => {
            const d = parseDateKey(dateKey);
            const dayNum = d.getDate();
            const weekday = weekdayFormatter ? weekdayFormatter.format(d) : '';
            const dayCount = countPrayed(getRecordForDate(store, dateKey));
            const isSelected = dateKey === selectedDate;
            const dotColor =
              dayCount === TRACKED_PRAYERS.length
                ? '#10B981'
                : dayCount > 0
                  ? '#F59E0B'
                  : colors.border;

            return (
              <Pressable
                key={dateKey}
                style={[
                  styles.dayPill,
                  {
                    backgroundColor: isSelected ? colors.primary : colors.card,
                    borderColor: isSelected ? colors.primary : colors.cardBorder,
                  },
                ]}
                onPress={() => setSelectedDate(dateKey)}
                testID={`tracker-day-${dateKey}`}
              >
                <Text
                  style={[
                    styles.dayWeekday,
                    { color: isSelected ? 'rgba(255,255,255,0.85)' : colors.textTertiary },
                  ]}
                  numberOfLines={1}
                >
                  {weekday}
                </Text>
                <Text
                  style={[
                    styles.dayNum,
                    { color: isSelected ? '#fff' : colors.text },
                  ]}
                >
                  {dayNum}
                </Text>
                <View style={[styles.dayDot, { backgroundColor: isSelected ? '#fff' : dotColor }]} />
              </Pressable>
            );
          })}
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={styles.cardHeaderRow}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              {t('prayersSectionTitle').replace('{done}', String(prayedCount))}
            </Text>
            <Text style={[styles.cardPct, { color: colors.primary }]}>
              %{Math.round((prayedCount / TRACKED_PRAYERS.length) * 100)}
            </Text>
          </View>

          <View style={styles.prayerRows}>
            {PRAYER_META.map(item => {
              const status = record.prayers[item.key];
              const isPrayed = status === 'prayed';
              const isMissed = status === 'missed';

              return (
                <View
                  key={item.key}
                  style={[styles.prayerRow, { borderBottomColor: colors.border }]}
                >
                  <View style={styles.prayerInfo}>
                    <Ionicons
                      name={item.icon}
                      size={18}
                      color={isPrayed ? colors.primary : isMissed ? colors.error : colors.textSecondary}
                    />
                    <Text style={[styles.prayerLabel, { color: colors.text }]}>
                      {t(item.labelKey)}
                    </Text>
                  </View>

                  <View style={styles.prayerBtns}>
                    <Pressable
                      style={[
                        styles.statusBtn,
                        {
                          backgroundColor: isPrayed ? colors.primary : colors.surfaceSecondary,
                          borderColor: isPrayed ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => handlePrayerTap(item.key, 'prayed')}
                      testID={`prayer-${item.key}-prayed`}
                    >
                      <Ionicons
                        name="checkmark"
                        size={14}
                        color={isPrayed ? '#fff' : colors.textSecondary}
                      />
                      <Text
                        style={[
                          styles.statusBtnText,
                          { color: isPrayed ? '#fff' : colors.textSecondary },
                        ]}
                      >
                        {t('prayedStatus')}
                      </Text>
                    </Pressable>

                    <Pressable
                      style={[
                        styles.statusBtn,
                        {
                          backgroundColor: isMissed ? colors.error : colors.surfaceSecondary,
                          borderColor: isMissed ? colors.error : colors.border,
                        },
                      ]}
                      onPress={() => handlePrayerTap(item.key, 'missed')}
                      testID={`prayer-${item.key}-missed`}
                    >
                      <Ionicons
                        name="alert-circle-outline"
                        size={14}
                        color={isMissed ? '#fff' : colors.textSecondary}
                      />
                      <Text
                        style={[
                          styles.statusBtnText,
                          { color: isMissed ? '#fff' : colors.textSecondary },
                        ]}
                      >
                        {t('missedStatus')}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>

          <Text style={[styles.syncNote, { color: colors.textTertiary }]}>
            {t('kazaAutoSyncNote')}
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>{t('fastingSectionTitle')}</Text>
          <View style={styles.segmentRow}>
            {([
              { status: 'fasted' as FastingStatus, label: t('fastedStatus'), activeColor: colors.primary },
              { status: 'missed' as FastingStatus, label: t('missedStatus'), activeColor: colors.error },
              { status: 'none' as FastingStatus, label: t('notFastedStatus'), activeColor: colors.textSecondary },
            ]).map(opt => {
              const active = record.fasting === opt.status;
              return (
                <Pressable
                  key={opt.status}
                  style={[
                    styles.segmentBtn,
                    {
                      backgroundColor: active ? opt.activeColor : colors.surfaceSecondary,
                      borderColor: active ? opt.activeColor : colors.border,
                    },
                  ]}
                  onPress={() => handleFastingTap(opt.status)}
                  testID={`fasting-${opt.status}`}
                >
                  <Text style={[styles.segmentBtnText, { color: active ? '#fff' : colors.textSecondary }]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>{t('extraWorshipTitle')}</Text>
          <View style={styles.extrasRow}>
            {EXTRA_META.map(item => {
              const active = record.extras[item.key];
              return (
                <Pressable
                  key={item.key}
                  style={[
                    styles.extraChip,
                    {
                      backgroundColor: active ? colors.primaryLight : colors.surfaceSecondary,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => handleExtraTap(item.key)}
                  testID={`extra-${item.key}`}
                >
                  <Ionicons
                    name={active ? 'checkmark-circle' : item.icon}
                    size={16}
                    color={active ? colors.primary : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.extraChipText,
                      { color: active ? colors.primary : colors.textSecondary },
                    ]}
                  >
                    {t(item.labelKey)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Pressable
          style={[styles.kazaLinkRow, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
          onPress={() => router.push('/kaza')}
          testID="tracker-open-kaza"
        >
          <View style={styles.kazaLinkLeft}>
            <Ionicons name="calendar-outline" size={20} color="#EF4444" />
            <Text style={[styles.kazaLinkText, { color: colors.text }]}>{t('openKazaCounter')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
        </Pressable>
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
    gap: 8,
  },
  backBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 20, fontFamily: 'Inter_700Bold' },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
  },
  streakText: { fontSize: 12, fontFamily: 'Inter_700Bold' },
  content: { paddingHorizontal: 20, gap: 16 },
  weekStrip: {
    flexDirection: 'row',
    gap: 6,
  },
  dayPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
  },
  dayWeekday: { fontSize: 10, fontFamily: 'Inter_500Medium', textTransform: 'uppercase' },
  dayNum: { fontSize: 15, fontFamily: 'Inter_700Bold' },
  dayDot: { width: 6, height: 6, borderRadius: 3 },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: { fontSize: 16, fontFamily: 'Inter_700Bold' },
  cardPct: { fontSize: 14, fontFamily: 'Inter_700Bold' },
  prayerRows: { gap: 2 },
  prayerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  prayerInfo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  prayerLabel: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  prayerBtns: { flexDirection: 'row', gap: 8 },
  statusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  statusBtnText: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  syncNote: { fontSize: 12, fontFamily: 'Inter_400Regular', lineHeight: 17 },
  segmentRow: { flexDirection: 'row', gap: 8 },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  segmentBtnText: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  extrasRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  extraChip: {
    flex: 1,
    minWidth: 96,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  extraChipText: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  kazaLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  kazaLinkLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  kazaLinkText: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
});

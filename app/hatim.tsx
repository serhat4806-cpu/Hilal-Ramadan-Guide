import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Platform,
} from 'react-native';
import { WEB_HEADER_OFFSET } from '@/constants/layout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  DAILY_GOAL_OPTIONS,
  HATIM_TOTAL_PAGES,
  createDefaultHatimProgress,
  getHatimPercentage,
  getJuzPageRange,
  getJuzStatus,
  loadHatimProgress,
  resetHatimProgress,
  saveHatimProgress,
  toggleJuzRead,
  type HatimProgress,
} from '@/lib/hatim';

const JUZ_NUMBERS = Array.from({ length: 30 }, (_, i) => i + 1);

export default function HatimScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const webTop = WEB_HEADER_OFFSET;

  const [progress, setProgress] = useState<HatimProgress>(() => createDefaultHatimProgress());

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      loadHatimProgress().then(loaded => {
        if (!cancelled) setProgress(loaded);
      });
      return () => {
        cancelled = true;
      };
    }, []),
  );

  const percentage = useMemo(() => getHatimPercentage(progress), [progress]);
  const readCount = progress.readPages.length;
  const isCompleted = readCount >= HATIM_TOTAL_PAGES;
  const dailyRatio = Math.min(1, progress.todayPagesRead / Math.max(1, progress.dailyGoal));

  const handleGoalChange = useCallback((goal: number) => {
    const next: HatimProgress = { ...progress, dailyGoal: goal };
    setProgress(next);
    saveHatimProgress(next);
  }, [progress]);

  const handleJuzLongPress = useCallback((juz: number) => {
    const next = toggleJuzRead(progress, juz);
    setProgress(next);
    saveHatimProgress(next);
  }, [progress]);

  const performReset = useCallback(() => {
    const next = resetHatimProgress(progress, isCompleted);
    setProgress(next);
    saveHatimProgress(next);
  }, [progress, isCompleted]);

  const handleResetPress = useCallback(() => {
    if (Platform.OS === 'web') {
      if (window.confirm(t('resetHatimConfirm'))) {
        performReset();
      }
      return;
    }
    Alert.alert(t('resetHatimTitle'), t('resetHatimConfirm'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('reset'), style: 'destructive', onPress: performReset },
    ]);
  }, [performReset, t]);

  const webBottom = Platform.OS === 'web' ? 34 : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTop + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.headerBtn} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>{t('hatimTracker')}</Text>
        <Pressable
          onPress={handleResetPress}
          style={styles.headerBtn}
          hitSlop={8}
          testID="hatim-reset-btn"
        >
          <Ionicons name="refresh-outline" size={22} color={colors.textSecondary} />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 24) + webBottom }]}
      >
        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={styles.summaryTopRow}>
            <View>
              <Text style={[styles.percentText, { color: colors.primary }]}>%{percentage}</Text>
              <Text style={[styles.pagesSub, { color: colors.textSecondary }]}>
                {t('pagesReadCount')
                  .replace('{read}', String(readCount))
                  .replace('{total}', String(HATIM_TOTAL_PAGES))}
              </Text>
            </View>

            {(isCompleted || progress.completedHatims > 0) && (
              <View style={[styles.badgePill, { backgroundColor: colors.primaryLight }]}>
                <Ionicons name="ribbon-outline" size={15} color={colors.primary} />
                <Text style={[styles.badgeText, { color: colors.primary }]}>
                  {isCompleted
                    ? t('hatimCompletedBadge')
                    : t('completedHatims').replace('{count}', String(progress.completedHatims))}
                </Text>
              </View>
            )}
          </View>

          <View style={[styles.progressTrack, { backgroundColor: colors.surfaceSecondary }]}>
            <View
              style={[
                styles.progressFill,
                { backgroundColor: colors.primary, width: `${percentage}%` },
              ]}
            />
          </View>

          <View style={styles.dailyBox}>
            <View style={styles.dailyTextRow}>
              <Text style={[styles.dailyLabel, { color: colors.textSecondary }]}>
                {t('todayProgress')
                  .replace('{done}', String(progress.todayPagesRead))
                  .replace('{goal}', String(progress.dailyGoal))}
              </Text>
              <Text style={[styles.dailyPct, { color: colors.primary }]}>
                %{Math.round(dailyRatio * 100)}
              </Text>
            </View>
            <View style={[styles.dailyTrack, { backgroundColor: colors.surfaceSecondary }]}>
              <View
                style={[
                  styles.dailyFill,
                  { backgroundColor: colors.accent, width: `${dailyRatio * 100}%` },
                ]}
              />
            </View>
          </View>

          <Pressable
            style={[styles.continueBtn, { backgroundColor: colors.primary }]}
            onPress={() =>
              router.push({ pathname: '/mushaf', params: { page: String(progress.lastPage) } })
            }
            testID="hatim-continue-btn"
          >
            <Ionicons name="book-outline" size={18} color="#fff" />
            <Text style={styles.continueBtnText}>
              {t('continueReading')} ({t('page')} {progress.lastPage})
            </Text>
          </Pressable>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('dailyGoal')}</Text>
        </View>
        <View style={styles.goalRow}>
          {DAILY_GOAL_OPTIONS.map(goal => {
            const active = progress.dailyGoal === goal;
            return (
              <Pressable
                key={goal}
                style={[
                  styles.goalChip,
                  {
                    backgroundColor: active ? colors.primary : colors.card,
                    borderColor: active ? colors.primary : colors.cardBorder,
                  },
                ]}
                onPress={() => handleGoalChange(goal)}
                testID={`hatim-goal-${goal}`}
              >
                <Text style={[styles.goalChipNum, { color: active ? '#fff' : colors.text }]}>
                  {goal}
                </Text>
                <Text
                  style={[
                    styles.goalChipUnit,
                    { color: active ? 'rgba(255,255,255,0.85)' : colors.textTertiary },
                  ]}
                >
                  {t('pagesUnit')}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('juzProgressTitle')}</Text>
          <Text style={[styles.sectionHint, { color: colors.textTertiary }]}>
            {t('juzLongPressHint')}
          </Text>
        </View>

        <View style={styles.juzGrid}>
          {JUZ_NUMBERS.map(juz => {
            const status = getJuzStatus(progress, juz);
            const { startPage } = getJuzPageRange(juz);
            const bg =
              status === 'completed'
                ? colors.primary
                : status === 'partial'
                  ? colors.primaryLight
                  : colors.card;
            const border =
              status === 'empty' ? colors.cardBorder : colors.primary;
            const textColor =
              status === 'completed'
                ? '#fff'
                : status === 'partial'
                  ? colors.primary
                  : colors.text;

            return (
              <Pressable
                key={juz}
                style={[styles.juzCell, { backgroundColor: bg, borderColor: border }]}
                onPress={() =>
                  router.push({ pathname: '/mushaf', params: { page: String(startPage) } })
                }
                onLongPress={() => handleJuzLongPress(juz)}
                testID={`hatim-juz-${juz}`}
              >
                <Text style={[styles.juzNum, { color: textColor }]}>{juz}</Text>
                {status === 'completed' ? (
                  <Ionicons name="checkmark-circle" size={14} color="#fff" />
                ) : (
                  <Text
                    style={[
                      styles.juzPageLabel,
                      { color: status === 'partial' ? colors.primary : colors.textTertiary },
                    ]}
                  >
                    s.{startPage}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>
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
    paddingBottom: 10,
  },
  headerBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, fontFamily: 'Inter_700Bold' },
  content: { paddingHorizontal: 20, paddingTop: 6 },
  summaryCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 14,
    marginBottom: 22,
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  percentText: { fontSize: 32, fontFamily: 'Inter_700Bold' },
  pagesSub: { fontSize: 13, fontFamily: 'Inter_500Medium', marginTop: 2 },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  badgeText: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  progressTrack: {
    height: 10,
    borderRadius: 6,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 6,
  },
  dailyBox: { gap: 6 },
  dailyTextRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dailyLabel: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  dailyPct: { fontSize: 12, fontFamily: 'Inter_700Bold' },
  dailyTrack: { height: 6, borderRadius: 4, overflow: 'hidden' },
  dailyFill: { height: '100%', borderRadius: 4 },
  continueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
  },
  continueBtnText: { color: '#fff', fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  sectionHeader: { marginBottom: 10, gap: 3 },
  sectionTitle: { fontSize: 16, fontFamily: 'Inter_700Bold' },
  sectionHint: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  goalRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  goalChip: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  goalChipNum: { fontSize: 16, fontFamily: 'Inter_700Bold' },
  goalChipUnit: { fontSize: 11, fontFamily: 'Inter_500Medium', marginTop: 1 },
  juzGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  juzCell: {
    width: '18%',
    flexGrow: 1,
    minWidth: 56,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    gap: 3,
  },
  juzNum: { fontSize: 15, fontFamily: 'Inter_700Bold' },
  juzPageLabel: { fontSize: 10, fontFamily: 'Inter_500Medium' },
});

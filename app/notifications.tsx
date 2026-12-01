import React, { useState, useEffect, useRef, ComponentProps } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Switch } from 'react-native';
import { WEB_HEADER_OFFSET } from '@/constants/layout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { logError } from '@/lib/logger';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { ThemeToggleButton } from '@/components/ThemeToggleButton';
import {
  rescheduleAllPrayerNotifications,
  cancelPrayerNotifications,
  requestNotificationPermissions,
  scheduleTestNotification,
  scheduleTestNotificationAtDate,
  debugListScheduledNotifications,
  debugNotificationPermissions,
  DEFAULT_NOTIFICATION_SETTINGS,
  ensureNotificationSettingsInitialized,
  saveNotificationSettings,
} from '@/lib/notifications';
import {
  DEFAULT_RAMADAN_REMINDERS,
  IFTAR_MINUTE_OPTIONS,
  SAHUR_MINUTE_OPTIONS,
  loadRamadanReminders,
  saveRamadanReminders,
  type IftarMinutes,
  type RamadanReminderSettings,
  type SahurMinutes,
} from '@/lib/ramadan-reminders';

type IconName = ComponentProps<typeof Ionicons>['name'];
type PrayerKey = 'Fajr' | 'Sunrise' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

interface PrayerNotifSetting {
  enabled: boolean;
  minutesBefore: number;
  notifyAtExactTime?: boolean;
}

const PRAYER_I18N_KEYS: Record<PrayerKey, string> = {
  Fajr: 'fajr',
  Sunrise: 'sunrise',
  Dhuhr: 'dhuhr',
  Asr: 'asr',
  Maghrib: 'maghrib',
  Isha: 'isha',
};

const PRAYER_ICONS: Record<PrayerKey, IconName> = {
  Fajr: 'moon-outline',
  Sunrise: 'sunny-outline',
  Dhuhr: 'sunny',
  Asr: 'partly-sunny-outline',
  Maghrib: 'cloudy-night-outline',
  Isha: 'moon',
};

const MINUTE_OPTIONS = [0, 5, 10, 15, 20, 30];

const DEFAULT_PRAYERS = DEFAULT_NOTIFICATION_SETTINGS.prayers as Record<PrayerKey, PrayerNotifSetting>;

const PRAYERS: PrayerKey[] = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const webTop = WEB_HEADER_OFFSET;

  const [settings, setSettings] = useState<Record<PrayerKey, PrayerNotifSetting>>(DEFAULT_PRAYERS);
  const [globalEnabled, setGlobalEnabled] = useState(true);
  const [ramadan, setRamadan] = useState<RamadanReminderSettings>(DEFAULT_RAMADAN_REMINDERS);
  const [savedKey, setSavedKey] = useState<PrayerKey | null>(null);
  const [debugFeedback, setDebugFeedback] = useState<string | null>(null);

  // Track all setTimeout ids so we can clear them on unmount.
  const timeoutIds = useRef<ReturnType<typeof setTimeout>[]>([]);

  const trackTimeout = (id: ReturnType<typeof setTimeout>) => {
    timeoutIds.current.push(id);
  };

  useEffect(() => {
    requestNotificationPermissions().catch(e => logError('Notifications:requestPerms', e));
    ensureNotificationSettingsInitialized().then(parsed => {
      setSettings(parsed.prayers as Record<PrayerKey, PrayerNotifSetting>);
      setGlobalEnabled(parsed.global);
    }).catch(e => logError('Notifications:loadSettings', e));
    loadRamadanReminders().then(setRamadan).catch(e => logError('Notifications:loadRamadan', e));

    // Clear all pending timeouts when the screen unmounts.
    return () => {
      timeoutIds.current.forEach(id => clearTimeout(id));
      timeoutIds.current = [];
    };
  }, []);

  const rescheduleNotifications = async (newSettings: Record<PrayerKey, PrayerNotifSetting>, newGlobal: boolean) => {
    try {
      await saveNotificationSettings({ prayers: newSettings, global: newGlobal });
      if (!newGlobal) {
        await cancelPrayerNotifications();
        return;
      }
      await rescheduleAllPrayerNotifications();
    } catch (e) { logError('Notifications:reschedule', e); }
  };

  const togglePrayer = (key: PrayerKey) => {
    const next = {
      ...settings,
      [key]: { ...settings[key], enabled: !settings[key].enabled },
    };
    setSettings(next);
    rescheduleNotifications(next, globalEnabled).catch(e => logError('Notifications:togglePrayer', e));
  };

  const setMinutes = (key: PrayerKey, minutes: number) => {
    const next = {
      ...settings,
      [key]: { ...settings[key], minutesBefore: minutes },
    };
    setSettings(next);
    rescheduleNotifications(next, globalEnabled).catch(e => logError('Notifications:setMinutes', e));
    setSavedKey(key);
    trackTimeout(setTimeout(() => setSavedKey(null), 1500));
  };

  const toggleExactTime = (key: PrayerKey) => {
    const next = {
      ...settings,
      [key]: { ...settings[key], notifyAtExactTime: !(settings[key].notifyAtExactTime ?? true) },
    };
    setSettings(next);
    rescheduleNotifications(next, globalEnabled).catch(e => logError('Notifications:toggleExactTime', e));
  };

  const toggleGlobal = (val: boolean) => {
    setGlobalEnabled(val);
    rescheduleNotifications(settings, val).catch(e => logError('Notifications:toggleGlobal', e));
  };

  const updateRamadan = (next: RamadanReminderSettings) => {
    setRamadan(next);
    saveRamadanReminders(next)
      .then(() => {
        if (globalEnabled) {
          return rescheduleAllPrayerNotifications();
        }
      })
      .catch(e => logError('Notifications:updateRamadan', e));
  };

  const runDebugAction = async (label: string, fn: () => Promise<void>) => {
    try {
      await fn();
      setDebugFeedback(`✓ ${label}`);
    } catch (e) {
      logError('Notifications:debugAction', e);
      setDebugFeedback(`✗ ${label}`);
    } finally {
      trackTimeout(setTimeout(() => setDebugFeedback(null), 2000));
    }
  };

  const DEBUG_ACTIONS = [
    { label: '5sn Test', fn: scheduleTestNotification },
    { label: '1dk Test (Tarih)', fn: scheduleTestNotificationAtDate },
    { label: 'Planlanmış Listele', fn: debugListScheduledNotifications },
    { label: 'İzin Durumu', fn: debugNotificationPermissions },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTop + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>{t('notificationSettings')}</Text>
        <ThemeToggleButton />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={[styles.globalRow, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={styles.globalLeft}>
            <View style={[styles.globalIcon, { backgroundColor: colors.primaryLight }]}>
              <Ionicons name="notifications-outline" size={22} color={colors.primary} />
            </View>
            <View>
              <Text style={[styles.globalTitle, { color: colors.text }]}>{t('allNotifications')}</Text>
              <Text style={[styles.globalSub, { color: colors.textSecondary }]}>{t('toggleNotifications')}</Text>
            </View>
          </View>
          <Switch
            value={globalEnabled}
            onValueChange={toggleGlobal}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#fff"
          />
        </View>

        <View style={[styles.ramadanCard, { backgroundColor: colors.card, borderColor: colors.cardBorder, opacity: globalEnabled ? 1 : 0.5 }]}>
          <View style={styles.prayerRow}>
            <View style={styles.globalLeft}>
              <View style={[styles.globalIcon, { backgroundColor: colors.primaryLight }]}>
                <Ionicons name="moon-outline" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.globalTitle, { color: colors.text }]}>{t('ramadanReminders')}</Text>
                <Text style={[styles.globalSub, { color: colors.textSecondary }]}>{t('ramadanRemindersSub')}</Text>
              </View>
            </View>
            <Switch
              value={ramadan.enabled && globalEnabled}
              onValueChange={(val) => {
                if (globalEnabled) updateRamadan({ ...ramadan, enabled: val });
              }}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#fff"
              disabled={!globalEnabled}
              testID="ramadan-reminders-switch"
            />
          </View>

          {ramadan.enabled && globalEnabled && (
            <View style={[styles.ramadanBody, { borderTopColor: colors.border }]}>
              <View style={styles.ramadanSubRow}>
                <Text style={[styles.ramadanSubLabel, { color: colors.text }]}>{t('sahurReminder')}</Text>
                <Switch
                  value={ramadan.sahurEnabled}
                  onValueChange={(val) => updateRamadan({ ...ramadan, sahurEnabled: val })}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor="#fff"
                />
              </View>
              {ramadan.sahurEnabled && (
                <View style={styles.minutesBtns}>
                  {SAHUR_MINUTE_OPTIONS.map((m: SahurMinutes) => (
                    <Pressable
                      key={m}
                      style={[
                        styles.minuteBtn,
                        {
                          backgroundColor: ramadan.sahurMinutesBefore === m ? colors.primary : colors.surfaceSecondary,
                          borderColor: ramadan.sahurMinutesBefore === m ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => updateRamadan({ ...ramadan, sahurMinutesBefore: m })}
                    >
                      <Text style={[styles.minuteBtnText, { color: ramadan.sahurMinutesBefore === m ? '#fff' : colors.textSecondary }]}>
                        {m}{t('minuteShort')}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}

              <View style={[styles.ramadanSubRow, { marginTop: 10 }]}>
                <Text style={[styles.ramadanSubLabel, { color: colors.text }]}>{t('iftarReminder')}</Text>
                <Switch
                  value={ramadan.iftarEnabled}
                  onValueChange={(val) => updateRamadan({ ...ramadan, iftarEnabled: val })}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor="#fff"
                />
              </View>
              {ramadan.iftarEnabled && (
                <View style={styles.minutesBtns}>
                  {IFTAR_MINUTE_OPTIONS.map((m: IftarMinutes) => (
                    <Pressable
                      key={m}
                      style={[
                        styles.minuteBtn,
                        {
                          backgroundColor: ramadan.iftarMinutesBefore === m ? colors.primary : colors.surfaceSecondary,
                          borderColor: ramadan.iftarMinutesBefore === m ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => updateRamadan({ ...ramadan, iftarMinutesBefore: m })}
                    >
                      <Text style={[styles.minuteBtnText, { color: ramadan.iftarMinutesBefore === m ? '#fff' : colors.textSecondary }]}>
                        {m}{t('minuteShort')}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          )}
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t('prayerTimesSection')}</Text>

        {PRAYERS.map(key => (
          <View key={key} style={[styles.prayerCard, { backgroundColor: colors.card, borderColor: colors.cardBorder, opacity: globalEnabled ? 1 : 0.5 }]}>
            <View style={styles.prayerRow}>
              <View style={styles.prayerLeft}>
                <Ionicons name={PRAYER_ICONS[key]} size={20} color={colors.primary} />
                <Text style={[styles.prayerName, { color: colors.text }]}>{t(PRAYER_I18N_KEYS[key])}</Text>
              </View>
              <Switch
                value={settings[key].enabled && globalEnabled}
                onValueChange={() => { if (globalEnabled) togglePrayer(key); }}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#fff"
                disabled={!globalEnabled}
              />
            </View>

            {settings[key].enabled && globalEnabled && (
              <View style={styles.minutesSection}>
                <Text style={[styles.minutesLabel, { color: colors.textSecondary }]}>{t('minutesBefore')}</Text>
                <View style={styles.minutesBtns}>
                  {MINUTE_OPTIONS.map(m => (
                    <Pressable
                      key={m}
                      style={[
                        styles.minuteBtn,
                        {
                          backgroundColor: settings[key].minutesBefore === m ? colors.primary : colors.surfaceSecondary,
                          borderColor: settings[key].minutesBefore === m ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => setMinutes(key, m)}
                    >
                      <Text style={[styles.minuteBtnText, { color: settings[key].minutesBefore === m ? '#fff' : colors.textSecondary }]}>
                        {m === 0 ? t('exact') : `${m}${t('minuteShort')}`}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                {savedKey === key && (
                  <Text style={[styles.savedText, { color: colors.primary }]}>✓ {t('saved')}</Text>
                )}
                {settings[key].minutesBefore > 0 && (
                  <View style={[styles.exactRow, { borderTopColor: colors.border }]}>
                    <Text style={[styles.exactLabel, { color: colors.textSecondary }]}>
                      {t('alsoNotifyAtExactTime')}
                    </Text>
                    <Switch
                      value={settings[key].notifyAtExactTime ?? true}
                      onValueChange={() => toggleExactTime(key)}
                      trackColor={{ false: colors.border, true: colors.primary }}
                      thumbColor="#fff"
                      testID={`exact-toggle-${key}`}
                    />
                  </View>
                )}
              </View>
            )}
          </View>
        ))}

        <View style={[styles.noteBox, { backgroundColor: colors.surfaceSecondary }]}>
          <Ionicons name="information-circle-outline" size={16} color={colors.textSecondary} />
          <Text style={[styles.noteText, { color: colors.textSecondary }]}>
            {t('notificationNote')}
          </Text>
        </View>

        {__DEV__ && (
          <View style={[styles.debugSection, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
            <Text style={[styles.debugLabel, { color: colors.textSecondary }]}>BİLDİRİM TESTİ</Text>
            <View style={styles.debugBtns}>
              {DEBUG_ACTIONS.map(({ label, fn }) => (
                <Pressable
                  key={label}
                  style={[styles.debugBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
                  onPress={() => runDebugAction(label, fn)}
                >
                  <Text style={[styles.debugBtnText, { color: colors.textSecondary }]}>{label}</Text>
                </Pressable>
              ))}
            </View>
            {debugFeedback && (
              <Text style={[styles.debugFeedback, { color: colors.primary }]}>{debugFeedback}</Text>
            )}
          </View>
        )}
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
  title: { flex: 1, fontSize: 22, fontFamily: 'Inter_700Bold', textAlign: 'center' },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  globalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 20,
  },
  globalLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  globalIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  globalTitle: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  globalSub: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2 },
  ramadanCard: {
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 20,
    overflow: 'hidden',
  },
  ramadanBody: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  ramadanSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ramadanSubLabel: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  sectionLabel: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  prayerCard: {
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
    overflow: 'hidden',
  },
  prayerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
  },
  prayerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  prayerName: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  minutesSection: { paddingHorizontal: 14, paddingBottom: 12 },
  minutesLabel: { fontSize: 12, fontFamily: 'Inter_400Regular', marginBottom: 8 },
  minutesBtns: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  minuteBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  minuteBtnText: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  savedText: { fontSize: 12, fontFamily: 'Inter_500Medium', marginTop: 6 },
  exactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  exactLabel: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  noteBox: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    marginTop: 12,
    alignItems: 'flex-start',
  },
  noteText: { flex: 1, fontSize: 12, fontFamily: 'Inter_400Regular', lineHeight: 18 },
  debugSection: {
    marginTop: 20,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  debugLabel: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  debugBtns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  debugBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  debugBtnText: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  debugFeedback: { fontSize: 12, fontFamily: 'Inter_500Medium', marginTop: 8 },
});

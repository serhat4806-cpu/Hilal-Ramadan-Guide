import React, { useState, useEffect, ComponentProps } from 'react';
import { View, Text, StyleSheet, Pressable, Platform, ActivityIndicator, ScrollView } from 'react-native';
import { WEB_HEADER_OFFSET } from '@/constants/layout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { ThemeToggleButton } from '@/components/ThemeToggleButton';
import { logError } from '@/lib/logger';

type IconName = ComponentProps<typeof Ionicons>['name'];

const KAABA_LAT = 21.4225;
const KAABA_LNG = 39.8262;

function calculateQibla(lat: number, lng: number): number {
  const latRad = (lat * Math.PI) / 180;
  const lngRad = (lng * Math.PI) / 180;
  const kaabaLatRad = (KAABA_LAT * Math.PI) / 180;
  const kaabaLngRad = (KAABA_LNG * Math.PI) / 180;
  const y = Math.sin(kaabaLngRad - lngRad);
  const x = Math.cos(latRad) * Math.tan(kaabaLatRad) - Math.sin(latRad) * Math.cos(kaabaLngRad - lngRad);
  let qibla = (Math.atan2(y, x) * 180) / Math.PI;
  return (qibla + 360) % 360;
}

const DIR_KEYS = ['dirNorth', 'dirNortheast', 'dirEast', 'dirSoutheast', 'dirSouth', 'dirSouthwest', 'dirWest', 'dirNorthwest'] as const;

export default function QiblaScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useLanguage();

  const getCardinalDirection = (angle: number): string => {
    return t(DIR_KEYS[Math.round(angle / 45) % 8]);
  };

  const infoCards: { icon: IconName; title: string; text: string }[] = [
    { icon: 'navigate-circle-outline', title: t('whatIsQibla'), text: t('whatIsQiblaText') },
    { icon: 'home-outline', title: t('importanceOfKaaba'), text: t('importanceOfKaabaText') },
    { icon: 'phone-portrait-outline', title: t('compassUsage'), text: t('compassUsageText') },
  ];
  const [qiblaAngle, setQiblaAngle] = useState<number | null>(null);
  const [heading, setHeading] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [locationName, setLocationName] = useState('');

  const rotation = useSharedValue(0);
  const webTop = WEB_HEADER_OFFSET;

  const compassStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  useEffect(() => {
    let cancelled = false;
    let subscription: Location.LocationSubscription | null = null;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (cancelled) return;
      if (status !== 'granted') {
        if (!cancelled) {
          setError(t('locationPermission'));
          setLoading(false);
        }
        return;
      }
      try {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        if (cancelled) return;
        const { latitude, longitude } = loc.coords;
        const angle = calculateQibla(latitude, longitude);
        if (!cancelled) {
          setQiblaAngle(angle);
          setLoading(false);
        }

        try {
          const [geo] = await Location.reverseGeocodeAsync({ latitude, longitude });
          if (!cancelled && geo) setLocationName(`${geo.city || geo.region || ''}`);
        } catch (e) { logError('Qibla:reverseGeocode', e); }

        if (Platform.OS !== 'web') {
          try {
            const sub = await Location.watchHeadingAsync(headingData => {
              if (cancelled) return;
              const h = headingData.trueHeading >= 0 ? headingData.trueHeading : headingData.magHeading;
              setHeading(h);
              rotation.value = withSpring(angle - h, { damping: 20, stiffness: 90 });
            });
            if (cancelled) {
              sub.remove();
            } else {
              subscription = sub;
            }
          } catch (e) {
            logError('Qibla:heading', e);
            if (!cancelled) rotation.value = withSpring(angle, { damping: 20, stiffness: 90 });
          }
        } else {
          if (!cancelled) rotation.value = withSpring(angle, { damping: 20, stiffness: 90 });
        }
      } catch (e) {
        logError('Qibla:getLocation', e);
        if (!cancelled) {
          setError(t('locationFailed'));
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
      if (subscription) subscription.remove?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Start location and heading watcher once on mount
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTop + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>{t('qibla')}</Text>
        <ThemeToggleButton />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.compassSection}>
          {loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('locating')}</Text>
            </View>
          ) : error ? (
            <View style={[styles.errorBox, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <Ionicons name="location-outline" size={40} color={colors.textTertiary} />
              <Text style={[styles.errorText, { color: colors.textSecondary }]}>{error}</Text>
            </View>
          ) : (
            <>
              {locationName ? (
                <View style={styles.locationRow}>
                  <Ionicons name="location-outline" size={14} color={colors.textSecondary} />
                  <Text style={[styles.locationText, { color: colors.textSecondary }]}>{locationName}</Text>
                </View>
              ) : null}

              <View style={styles.compassWrapper}>
                <View style={[styles.compassBg, { borderColor: colors.border }]}>
                  <View style={[styles.compassRing, { borderColor: colors.primary + '30' }]} />
                  <Animated.View style={[styles.compassDial, compassStyle]}>
                    <View style={styles.dialInner}>
                      <Text style={[styles.compassN, { color: colors.primary }]}>{t('compassN')}</Text>
                      <Text style={[styles.compassS, { color: colors.textTertiary }]}>{t('compassS')}</Text>
                      <Text style={[styles.compassE, { color: colors.textTertiary }]}>{t('compassE')}</Text>
                      <Text style={[styles.compassW, { color: colors.textTertiary }]}>{t('compassW')}</Text>
                      <View style={[styles.needleUp, { backgroundColor: colors.primary }]} />
                      <View style={[styles.needleDown, { backgroundColor: colors.error }]} />
                      <View style={[styles.kaabaIcon, { backgroundColor: colors.accent }]}>
                        <Text style={styles.kaabaEmoji}>🕋</Text>
                      </View>
                    </View>
                  </Animated.View>
                </View>
              </View>

              <View style={[styles.infoBox, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                <View style={styles.infoBoxRow}>
                  <View style={styles.infoBoxItem}>
                    <Text style={[styles.infoBoxLabel, { color: colors.textSecondary }]}>{t('qiblaAngle')}</Text>
                    <Text style={[styles.infoBoxValue, { color: colors.text }]}>
                      {qiblaAngle !== null ? `${Math.round(qiblaAngle)}°` : '--'}
                    </Text>
                  </View>
                  <View style={[styles.infoBoxDivider, { backgroundColor: colors.border }]} />
                  <View style={styles.infoBoxItem}>
                    <Text style={[styles.infoBoxLabel, { color: colors.textSecondary }]}>{t('direction')}</Text>
                    <Text style={[styles.infoBoxValue, { color: colors.primary }]}>
                      {qiblaAngle !== null ? getCardinalDirection(qiblaAngle) : '--'}
                    </Text>
                  </View>
                  <View style={[styles.infoBoxDivider, { backgroundColor: colors.border }]} />
                  <View style={styles.infoBoxItem}>
                    <Text style={[styles.infoBoxLabel, { color: colors.textSecondary }]}>{t('northLabel')}</Text>
                    <Text style={[styles.infoBoxValue, { color: colors.text }]}>{Math.round(heading)}°</Text>
                  </View>
                </View>
              </View>
            </>
          )}
        </View>

        <View style={styles.infoSection}>
          <Text style={[styles.infoSectionTitle, { color: colors.text }]}>{t('info')}</Text>
          {infoCards.map((card, i) => (
            <View key={i} style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <View style={[styles.infoCardIcon, { backgroundColor: colors.primaryLight }]}>
                <Ionicons name={card.icon} size={22} color={colors.primary} />
              </View>
              <View style={styles.infoCardText}>
                <Text style={[styles.infoCardTitle, { color: colors.text }]}>{card.title}</Text>
                <Text style={[styles.infoCardBody, { color: colors.textSecondary }]}>{card.text}</Text>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  backBtn: { padding: 4 },
  title: { flex: 1, fontSize: 24, fontFamily: 'Inter_700Bold', textAlign: 'center' },
  compassSection: { alignItems: 'center', paddingHorizontal: 20, paddingTop: 8, paddingBottom: 20 },
  loadingBox: { alignItems: 'center', gap: 12, paddingVertical: 60 },
  loadingText: { fontSize: 14, fontFamily: 'Inter_400Regular' },
  errorBox: {
    alignItems: 'center',
    gap: 12,
    padding: 30,
    borderRadius: 16,
    borderWidth: 1,
    marginVertical: 20,
  },
  errorText: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 16 },
  locationText: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  compassWrapper: { alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  compassBg: {
    width: 260,
    height: 260,
    borderRadius: 130,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compassRing: {
    position: 'absolute',
    width: 230,
    height: 230,
    borderRadius: 115,
    borderWidth: 8,
  },
  compassDial: {
    width: 220,
    height: 220,
    borderRadius: 110,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialInner: {
    width: 220,
    height: 220,
    borderRadius: 110,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compassN: { position: 'absolute', top: 6, fontSize: 18, fontFamily: 'Inter_700Bold' },
  compassS: { position: 'absolute', bottom: 6, fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  compassE: { position: 'absolute', right: 8, fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  compassW: { position: 'absolute', left: 8, fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  needleUp: { position: 'absolute', top: 26, width: 4, height: 60, borderRadius: 2 },
  needleDown: { position: 'absolute', bottom: 26, width: 4, height: 60, borderRadius: 2 },
  kaabaIcon: {
    position: 'absolute',
    top: 20,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kaabaEmoji: { fontSize: 16 },
  infoBox: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  infoBoxRow: { flexDirection: 'row', alignItems: 'center' },
  infoBoxItem: { flex: 1, alignItems: 'center' },
  infoBoxLabel: { fontSize: 11, fontFamily: 'Inter_400Regular', marginBottom: 4 },
  infoBoxValue: { fontSize: 20, fontFamily: 'Inter_700Bold' },
  infoBoxDivider: { width: 1, height: 40, marginHorizontal: 8 },
  infoSection: { paddingHorizontal: 20 },
  infoSectionTitle: { fontSize: 18, fontFamily: 'Inter_700Bold', marginBottom: 12 },
  infoCard: {
    flexDirection: 'row',
    gap: 14,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  infoCardIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  infoCardText: { flex: 1 },
  infoCardTitle: { fontSize: 14, fontFamily: 'Inter_700Bold', marginBottom: 4 },
  infoCardBody: { fontSize: 13, fontFamily: 'Inter_400Regular', lineHeight: 20 },
});

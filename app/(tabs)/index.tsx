import React, { useState, useEffect, useCallback, useRef, useMemo, ComponentProps } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Modal, FlatList, Share, TextInput } from 'react-native';
import { WEB_HEADER_OFFSET } from '@/constants/layout';
import { router, Href, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { turkishCities } from '@/data/cities';
import { rescheduleAllPrayerNotifications } from '@/lib/notifications';
import { getLocationPrefs, saveLocationPrefs, getPrayerMethod, setPrayerMethod } from '@/lib/prayer-prefs';
import { getPrayerCache, setPrayerCache, type PrayerCache } from '@/lib/prayer-cache';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { AdBanner } from '@/components/AdBanner';
import { ConsentBanner } from '@/components/ConsentBanner';
import { useAds } from '@/contexts/AdContext';
import { BANNER_HEIGHT } from '@/constants/adConfig';
import { useFavorites } from '@/contexts/FavoritesContext';
import { BRAND } from '@/constants/brandConfig';
import { duas } from '@/data/duas';
import { hadiths } from '@/data/hadiths';
import { calculatePrayerTimes, getNextPrayerFromRaw, type PrayerTimesRaw, type PrayerTimesFormatted } from '@/services/prayerTimes';
import { reverseGeocode } from '@/services/location';
import { DEFAULT_METHOD, type PrayerMethodKey } from '@/constants/prayerConfig';
import { logError } from '@/lib/logger';
import {
  HATIM_TOTAL_PAGES,
  createDefaultHatimProgress,
  getHatimPercentage,
  loadHatimProgress,
  type HatimProgress,
} from '@/lib/hatim';
import { getNextIftarOrSahur, type IftarSahurCountdown } from '@/lib/ramadan-reminders';

type IconName = ComponentProps<typeof Ionicons>['name'];

const ISLAMIC_EVENTS = [
  { nameTr: 'Regaip Kandili', nameEn: 'Laylat al-Raghaib', date: new Date(2026, 0, 1) },
  { nameTr: 'Miraç Kandili', nameEn: "Isra and Mi'raj", date: new Date(2026, 0, 22) },
  { nameTr: 'Berat Kandili', nameEn: "Laylat al-Bara'ah", date: new Date(2026, 1, 8) },
  { nameTr: 'Ramazan Başlangıcı', nameEn: 'Start of Ramadan', date: new Date(2026, 1, 18) },
  { nameTr: 'Kadir Gecesi', nameEn: 'Laylat al-Qadr', date: new Date(2026, 2, 15) },
  { nameTr: 'Ramazan Bayramı', nameEn: 'Eid al-Fitr', date: new Date(2026, 2, 20) },
  { nameTr: 'Kurban Bayramı', nameEn: 'Eid al-Adha', date: new Date(2026, 4, 27) },
  { nameTr: 'Hicri Yılbaşı', nameEn: 'Islamic New Year', date: new Date(2026, 5, 17) },
  { nameTr: 'Aşure Günü', nameEn: 'Day of Ashura', date: new Date(2026, 5, 26) },
  { nameTr: 'Mevlid Kandili', nameEn: 'Mawlid al-Nabi', date: new Date(2026, 7, 27) },
  { nameTr: 'Regaip Kandili', nameEn: 'Laylat al-Raghaib', date: new Date(2026, 11, 22) },
  { nameTr: 'Miraç Kandili', nameEn: "Isra and Mi'raj", date: new Date(2027, 0, 5) },
  { nameTr: 'Berat Kandili', nameEn: "Laylat al-Bara'ah", date: new Date(2027, 0, 22) },
  { nameTr: 'Ramazan Başlangıcı', nameEn: 'Start of Ramadan', date: new Date(2027, 1, 8) },
  { nameTr: 'Kadir Gecesi', nameEn: 'Laylat al-Qadr', date: new Date(2027, 2, 5) },
  { nameTr: 'Ramazan Bayramı', nameEn: 'Eid al-Fitr', date: new Date(2027, 2, 9) },
  { nameTr: 'Kurban Bayramı', nameEn: 'Eid al-Adha', date: new Date(2027, 4, 16) },
  { nameTr: 'Hicri Yılbaşı', nameEn: 'Islamic New Year', date: new Date(2027, 5, 6) },
  { nameTr: 'Aşure Günü', nameEn: 'Day of Ashura', date: new Date(2027, 5, 15) },
  { nameTr: 'Mevlid Kandili', nameEn: 'Mawlid al-Nabi', date: new Date(2027, 7, 15) },
  { nameTr: 'Regaip Kandili', nameEn: 'Laylat al-Raghaib', date: new Date(2027, 10, 30) },
  { nameTr: 'Miraç Kandili', nameEn: "Isra and Mi'raj", date: new Date(2027, 11, 25) },
  { nameTr: 'Berat Kandili', nameEn: "Laylat al-Bara'ah", date: new Date(2028, 0, 11) },
  { nameTr: 'Ramazan Başlangıcı', nameEn: 'Start of Ramadan', date: new Date(2028, 0, 28) },
  { nameTr: 'Kadir Gecesi', nameEn: 'Laylat al-Qadr', date: new Date(2028, 1, 22) },
  { nameTr: 'Ramazan Bayramı', nameEn: 'Eid al-Fitr', date: new Date(2028, 1, 26) },
  { nameTr: 'Kurban Bayramı', nameEn: 'Eid al-Adha', date: new Date(2028, 4, 5) },
];

function getDailyContent(lang: string) {
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((now.getTime() - startOfYear.getTime()) / 86400000);
  const isHadithDay = dayOfYear % 2 === 0;
  const getTrans = (tr: string, en: string) => lang === 'en' ? en : tr;
  if (isHadithDay && hadiths.length > 0) {
    const idx = dayOfYear % hadiths.length;
    const h = hadiths[idx];
    return { type: 'hadith' as const, id: h.id, arabic: h.arabic, translation: getTrans(h.turkishTranslation, h.englishTranslation), source: `${h.narrator} — ${h.source}` };
  }
  if (duas.length > 0) {
    const idx = dayOfYear % duas.length;
    const d = duas[idx];
    return { type: 'dua' as const, id: d.id, arabic: d.arabic, translation: getTrans(d.turkishTranslation, d.englishTranslation), source: d.source };
  }
  return null;
}

function getNextEvent(lang: string) {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  for (const e of ISLAMIC_EVENTS) {
    if (e.date >= now) {
      const diff = Math.ceil((e.date.getTime() - now.getTime()) / 86400000);
      return { name: lang === 'tr' ? e.nameTr : e.nameEn, date: e.date, daysLeft: diff };
    }
  }
  return null;
}

const displayKeys = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
const prayerIcons: Record<string, IconName> = {
  Fajr: 'moon-outline',
  Sunrise: 'sunny-outline',
  Dhuhr: 'sunny',
  Asr: 'partly-sunny-outline',
  Maghrib: 'cloudy-night-outline',
  Isha: 'moon',
};

function getLocaleTag(lang: string): string {
  if (lang === 'ar') return 'ar-SA';
  if (lang === 'ms') return 'ms-MY';
  if (lang === 'en') return 'en-US';
  return 'tr-TR';
}

function getHijriDate(lang: string): string {
  const now = new Date();
  const base = lang === 'ar' ? 'ar' : lang === 'ms' ? 'ms' : lang === 'en' ? 'en' : 'tr';
  try {
    const formatter = new Intl.DateTimeFormat(`${base}-u-ca-islamic`, {
      day: 'numeric', month: 'long', year: 'numeric',
    });
    return formatter.format(now);
  } catch {
    return '';
  }
}

function getGregorianDate(lang: string): string {
  const now = new Date();
  return now.toLocaleDateString(getLocaleTag(lang), { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' });
}

function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function makeLocationKey(lat: number, lng: number): string {
  return `${lat.toFixed(2)}_${lng.toFixed(2)}`;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { colors, resolvedMode, toggleTheme } = useTheme();
  const { t, language } = useLanguage();
  const { isDuaFavorite, isHadithFavorite, toggleFavoriteDua, toggleFavoriteHadith } = useFavorites();
  const [prayerRaw, setPrayerRaw] = useState<PrayerTimesRaw | null>(null);
  const [prayerFormatted, setPrayerFormatted] = useState<PrayerTimesFormatted | null>(null);
  const [loading, setLoading] = useState(true);
  const [locationName, setLocationName] = useState('');
  const [nextPrayer, setNextPrayer] = useState<{ name: string; time: string; remaining: string } | null>(null);
  const [ramadanCountdown, setRamadanCountdown] = useState<IftarSahurCountdown | null>(null);
  const [hijriDate, setHijriDate] = useState('');
  const [gregorianDate, setGregorianDate] = useState('');
  const [showCityPicker, setShowCityPicker] = useState(false);
  const [showDistrictPicker, setShowDistrictPicker] = useState(false);
  const [selectedCity, setSelectedCity] = useState('');
  const [tempCity, setTempCity] = useState('');
  const [citySearch, setCitySearch] = useState('');
  const { consentStatus, isAdSupported } = useAds();
  const [showConsent, setShowConsent] = useState(false);
  const initializedRef = useRef(false);
  const currentLocationKeyRef = useRef('');
  const currentCoordsRef = useRef<{ lat: number; lng: number } | null>(null);
  const currentMethodRef = useRef<PrayerMethodKey>(DEFAULT_METHOD);
  const lastDateStrRef = useRef(getTodayStr());
  const [, setTodayStr] = useState(getTodayStr());
  const [locationError, setLocationError] = useState('');
  const [hatimProgress, setHatimProgress] = useState<HatimProgress>(() => createDefaultHatimProgress());

  useEffect(() => {
    if (isAdSupported && consentStatus === 'unknown') {
      const timer = setTimeout(() => setShowConsent(true), 3000);
      return () => clearTimeout(timer);
    }
  }, [isAdSupported, consentStatus]);

  const computeAndSet = useCallback(async (lat: number, lng: number, locName: string, city: string) => {
    const locKey = makeLocationKey(lat, lng);
    currentLocationKeyRef.current = locKey;
    currentCoordsRef.current = { lat, lng };

    const method = await getPrayerMethod();
    currentMethodRef.current = method;
    const result = calculatePrayerTimes(lat, lng, new Date(), method);

    setPrayerRaw(result.raw);
    setPrayerFormatted(result.formatted);
    setNextPrayer(getNextPrayerFromRaw(result.raw, result.formatted, lat, lng, method));
    setLocationName(locName);
    setSelectedCity(city);
    setLoading(false);

    const cacheData: PrayerCache = {
      formatted: result.formatted,
      date: getTodayStr(),
      locationKey: locKey,
      locationName: locName,
      selectedCity: city,
      lat,
      lng,
      method,
    };
    const [cacheOk, methodOk] = await Promise.all([
      setPrayerCache(cacheData),
      setPrayerMethod(method),
    ]);
    if (cacheOk && methodOk) {
      rescheduleAllPrayerNotifications().catch(e => logError('Home:scheduleNotif', e));
    }
  }, []);

  const resolveLocationAndFetch = useCallback(async (skipCacheCheck: boolean = false) => {
    const { city: savedCity, district: savedDistrict } = await getLocationPrefs();

    if (savedCity) {
      const city = turkishCities.find(c => c.name === savedCity);
      if (city) {
        const locKey = makeLocationKey(city.lat, city.lng);
        const locName = savedDistrict ? `${savedDistrict}, ${savedCity}` : savedCity;

        if (!skipCacheCheck && currentLocationKeyRef.current === locKey) return;

        await computeAndSet(city.lat, city.lng, locName, savedCity);
        return;
      }
    }

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status === 'granted') {
      try {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const locKey = makeLocationKey(loc.coords.latitude, loc.coords.longitude);

        if (!skipCacheCheck && currentLocationKeyRef.current === locKey) return;

        const name = await reverseGeocode(loc.coords.latitude, loc.coords.longitude);
        setLocationError('');
        await computeAndSet(loc.coords.latitude, loc.coords.longitude, name, '');
      } catch (e) {
        logError('Home:gpsLocation', e);
        setLocationError(t('locationFallback'));
        const defaultCity = turkishCities[0];
        await computeAndSet(defaultCity.lat, defaultCity.lng, defaultCity.name, '');
      }
    } else {
      logError('Home:locationPermission', 'denied');
      setLocationError(t('locationFallback'));
      const defaultCity = turkishCities[0];
      await computeAndSet(defaultCity.lat, defaultCity.lng, defaultCity.name, '');
    }
  }, [computeAndSet, t]);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const init = async () => {
      const cached = await getPrayerCache();
      if (cached && cached.date === getTodayStr()) {
        const method = await getPrayerMethod();
        currentMethodRef.current = method;
        const result = calculatePrayerTimes(cached.lat, cached.lng, new Date(), method);
        setPrayerRaw(result.raw);
        setPrayerFormatted(result.formatted);
        setNextPrayer(getNextPrayerFromRaw(result.raw, result.formatted, cached.lat, cached.lng, method));
        setLocationName(cached.locationName);
        setSelectedCity(cached.selectedCity);
        currentLocationKeyRef.current = cached.locationKey;
        currentCoordsRef.current = { lat: cached.lat, lng: cached.lng };
        setLoading(false);
      }

      await resolveLocationAndFetch(false);
    };
    init().catch(e => logError('Home:init', e));
  }, [resolveLocationAndFetch]);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      loadHatimProgress()
        .then(p => { if (!cancelled) setHatimProgress(p); })
        .catch(e => logError('Home:hatimLoad', e));

      if (!initializedRef.current) {
        return () => { cancelled = true; };
      }
      (async () => {
        const [method, { city: savedCity }] = await Promise.all([
          getPrayerMethod(),
          getLocationPrefs(),
        ]);
        if (cancelled) return;
        const methodChanged = method !== currentMethodRef.current;
        const cityObjSaved = savedCity ? turkishCities.find(c => c.name === savedCity) : null;
        const expectedLocKey = cityObjSaved ? makeLocationKey(cityObjSaved.lat, cityObjSaved.lng) : '';
        const locationChanged = savedCity
          ? expectedLocKey !== currentLocationKeyRef.current
          : Boolean(selectedCity);
        if (methodChanged || locationChanged) {
          await resolveLocationAndFetch(true);
        }
      })().catch(e => logError('Home:focusRefresh', e));
      return () => {
        cancelled = true;
      };
    }, [resolveLocationAndFetch, selectedCity])
  );

  useEffect(() => {
    if (!prayerRaw || !prayerFormatted) return;
    const updateCountdown = () => {
      const coords = currentCoordsRef.current;
      if (!coords) return;
      setNextPrayer(getNextPrayerFromRaw(prayerRaw, prayerFormatted, coords.lat, coords.lng, currentMethodRef.current));
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowFajr = calculatePrayerTimes(coords.lat, coords.lng, tomorrow, currentMethodRef.current).raw.fajr;
      setRamadanCountdown(getNextIftarOrSahur(prayerRaw, tomorrowFajr));
    };
    updateCountdown();
    const interval = setInterval(updateCountdown, 30000);
    return () => clearInterval(interval);
  }, [prayerRaw, prayerFormatted]);

  useEffect(() => {
    const checkDayChange = setInterval(() => {
      if (!currentCoordsRef.current || !prayerRaw) return;
      const today = getTodayStr();
      if (lastDateStrRef.current !== today) {
        lastDateStrRef.current = today;
        setTodayStr(today);
        resolveLocationAndFetch(true).catch(e => logError('Home:dayChange', e));
      }
    }, 60000);
    return () => clearInterval(checkDayChange);
  }, [prayerRaw, resolveLocationAndFetch]);

  const openCityPicker = useCallback(() => {
    setCitySearch('');
    setShowCityPicker(true);
  }, []);

  const handleCitySelect = useCallback(async (cityName: string) => {
    setTempCity(cityName);
    setCitySearch('');
    setShowCityPicker(false);
    setShowDistrictPicker(true);
  }, []);

  const handleDistrictSelect = useCallback(async (district: string) => {
    const city = turkishCities.find(c => c.name === tempCity);
    if (!city) return;
    try { await saveLocationPrefs(tempCity, district); } catch (e) { logError('Home:saveCity', e); }
    setShowDistrictPicker(false);
    setLoading(true);
    const locName = `${district}, ${tempCity}`;
    currentLocationKeyRef.current = '';
    computeAndSet(city.lat, city.lng, locName, tempCity).catch(e => logError('Home:districtSelect', e));
  }, [tempCity, computeAndSet]);

  const handleAutoLocation = useCallback(async () => {
    setShowCityPicker(false);
    setCitySearch('');
    try { await saveLocationPrefs('', ''); } catch (e) { logError('Home:clearCity', e); }
    setSelectedCity('');
    setLocationName('...');
    setLoading(true);
    currentLocationKeyRef.current = '';
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status === 'granted') {
      try {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const name = await reverseGeocode(loc.coords.latitude, loc.coords.longitude);
        setLocationError('');
        computeAndSet(loc.coords.latitude, loc.coords.longitude, name, '');
      } catch (e) {
        logError('Home:autoGpsLocation', e);
        setLocationError(t('locationFallback'));
        const defaultCity = turkishCities[0];
        computeAndSet(defaultCity.lat, defaultCity.lng, defaultCity.name, '');
      }
    } else {
      logError('Home:autoLocationPermission', 'denied');
      setLocationError(t('locationFallback'));
      const defaultCity = turkishCities[0];
      computeAndSet(defaultCity.lat, defaultCity.lng, defaultCity.name, '');
    }
  }, [computeAndSet, t]);

  const cityObj = useMemo(() => turkishCities.find(c => c.name === tempCity), [tempCity]);

  const filteredCities = useMemo(
    () => citySearch.trim()
      ? turkishCities.filter(c => c.name.toLowerCase().includes(citySearch.toLowerCase()))
      : turkishCities,
    [citySearch]
  );

  const prayerNameMap = useMemo<Record<string, string>>(() => ({
    Fajr: t('fajr'),
    Sunrise: t('sunrise'),
    Dhuhr: t('dhuhr'),
    Asr: t('asr'),
    Maghrib: t('maghrib'),
    Isha: t('isha'),
  }), [t]);

  const webTop = WEB_HEADER_OFFSET;

  useEffect(() => {
    setHijriDate(getHijriDate(language));
    setGregorianDate(getGregorianDate(language));
  }, [language]);

  const daily = useMemo(() => getDailyContent(language), [language]);
  const nextEvent = useMemo(() => getNextEvent(language), [language]);

  const handleToggleFav = useCallback(() => {
    if (!daily) return;
    if (daily.type === 'hadith') toggleFavoriteHadith(daily.id);
    else toggleFavoriteDua(daily.id);
  }, [daily, toggleFavoriteHadith, toggleFavoriteDua]);

  const handleShareDaily = useCallback(() => {
    if (!daily) return;
    const text = `${daily.arabic}\n\n${daily.translation}\n\n— ${daily.source}\n\n${BRAND.shareSignature}`;
    Share.share({ message: text }).catch(e => logError('Home:share', e));
  }, [daily]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + tabBarHeight + BANNER_HEIGHT }}>

        <LinearGradient
          colors={[colors.primary, colors.primaryDark]}
          style={[styles.header, { paddingTop: insets.top + webTop + 12 }]}
        >
          <View style={styles.topRow}>
            <Pressable style={styles.locationBtn} onPress={openCityPicker}>
              <Ionicons name="location-outline" size={14} color="rgba(255,255,255,0.9)" />
              <Text style={styles.locationText} numberOfLines={1}>{locationName || '...'}</Text>
              <Ionicons name="chevron-down" size={14} color="rgba(255,255,255,0.7)" />
            </Pressable>
            <Pressable onPress={toggleTheme} style={styles.themeBtn}>
              <Ionicons name={resolvedMode === 'dark' ? 'sunny' : 'moon'} size={18} color="rgba(255,255,255,0.9)" />
            </Pressable>
          </View>

          {locationError ? (
            <Text style={styles.locationErrorText}>{locationError}</Text>
          ) : null}

          <View style={styles.dateRow}>
            <Text style={styles.gregorianText}>{gregorianDate}</Text>
            {hijriDate ? <Text style={styles.hijriText}>{hijriDate}</Text> : null}
          </View>
        </LinearGradient>

        <View style={styles.heroWrapper}>
          <View style={[
            styles.heroCard,
            resolvedMode === 'light' && { shadowColor: colors.cardShadow, shadowOpacity: 1, shadowOffset: { width: 0, height: 6 }, shadowRadius: 16, elevation: 8 },
            { backgroundColor: colors.card, borderColor: colors.primary },
          ]}>
            {loading ? (
              <ActivityIndicator size="large" color={colors.primary} />
            ) : nextPrayer ? (
              <>
                <Text style={[styles.heroLabel, { color: colors.textTertiary }]}>{t('nextPrayer').toUpperCase()}</Text>
                <Text style={[styles.heroName, { color: colors.text }]}>{prayerNameMap[nextPrayer.name] || nextPrayer.name}</Text>
                <Text style={[styles.heroTime, { color: colors.primary }]}>{nextPrayer.time}</Text>
                <View style={[styles.heroDivider, { backgroundColor: colors.primaryLight }]} />
                <Text style={[styles.heroRemaining, { color: colors.textSecondary }]}>
                  {nextPrayer.remaining} {t('remaining')}
                </Text>
                {ramadanCountdown && (
                  <Pressable
                    style={[styles.ramadanPill, { backgroundColor: colors.primaryLight }]}
                    onPress={() => router.push('/notifications')}
                    testID="home-ramadan-countdown"
                  >
                    <Ionicons
                      name={ramadanCountdown.type === 'iftar' ? 'sunny-outline' : 'moon-outline'}
                      size={13}
                      color={colors.primary}
                    />
                    <Text style={[styles.ramadanPillText, { color: colors.primary }]}>
                      {ramadanCountdown.type === 'iftar' ? t('timeUntilIftar') : t('timeUntilSahur')}: {ramadanCountdown.remaining} ({ramadanCountdown.timeStr})
                    </Text>
                  </Pressable>
                )}
              </>
            ) : null}
          </View>
        </View>

        <View style={styles.content}>

          <View style={styles.primaryActions}>
            {([
              { icon: 'book-outline' as IconName,      label: t('quran'),  color: '#1B6B3A', route: '/(tabs)/quran' as Href },
              { icon: 'hand-left-outline' as IconName, label: t('duas'),   color: '#3B82F6', route: '/(tabs)/ibadet' as Href },
              { icon: 'infinite-outline' as IconName,  label: t('dhikr'),  color: '#8B5CF6', route: '/(tabs)/tasbih' as Href },
            ]).map(item => (
              <Pressable
                key={item.route as string}
                style={[styles.primaryActionBtn, { backgroundColor: item.color + '14', borderColor: item.color + '30' }]}
                onPress={() => router.push(item.route)}
              >
                <View style={[styles.primaryActionIcon, { backgroundColor: item.color + '1A' }]}>
                  <Ionicons name={item.icon} size={28} color={item.color} />
                </View>
                <Text style={[styles.primaryActionLabel, { color: item.color }]} numberOfLines={1}>{item.label}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.secondaryActions}>
            {([
              { icon: 'compass-outline' as IconName,        label: t('qibla'),        color: '#0EA5E9', route: '/qibla' as Href },
              { icon: 'calendar-outline' as IconName,       label: t('imsakiye'),     color: '#10B981', route: '/imsakiye' as Href },
              { icon: 'checkmark-done-outline' as IconName, label: t('dailyTracker'), color: '#059669', route: '/daily-tracker' as Href },
              { icon: 'sparkles-outline' as IconName,       label: t('esmaul_husna'), color: '#D97706', route: '/esmaul-husna' as Href },
              { icon: 'infinite-outline' as IconName,       label: t('dhikr'),        color: '#8B5CF6', route: '/zikir' as Href },
            ]).map(item => (
              <Pressable
                key={item.route as string}
                style={[styles.secondaryActionBtn, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
                onPress={() => router.push(item.route)}
              >
                <Ionicons name={item.icon} size={20} color={item.color} />
                <Text style={[styles.secondaryActionLabel, { color: colors.textSecondary }]} numberOfLines={1}>{item.label}</Text>
              </Pressable>
            ))}
          </View>

          {(() => {
            const hatimPct = getHatimPercentage(hatimProgress);
            return (
              <Pressable
                style={[styles.hatimCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
                onPress={() =>
                  router.push({ pathname: '/mushaf', params: { page: String(hatimProgress.lastPage) } })
                }
                testID="home-hatim-card"
              >
                <View style={styles.hatimTopRow}>
                  <View style={[styles.hatimIconBox, { backgroundColor: colors.primaryLight }]}>
                    <Ionicons name="book-outline" size={20} color={colors.primary} />
                  </View>
                  <View style={styles.hatimInfo}>
                    <Text style={[styles.hatimTitle, { color: colors.text }]} numberOfLines={1}>
                      {t('continueReading')}
                    </Text>
                    <Text style={[styles.hatimSub, { color: colors.textSecondary }]} numberOfLines={1}>
                      {t('page')} {hatimProgress.lastPage} / {HATIM_TOTAL_PAGES} • %{hatimPct}
                    </Text>
                  </View>
                  <Pressable
                    style={[styles.hatimBtn, { backgroundColor: colors.primaryLight }]}
                    onPress={(e) => {
                      e.stopPropagation();
                      router.push('/hatim' as Href);
                    }}
                    hitSlop={6}
                    testID="home-hatim-tracker-btn"
                  >
                    <Text style={[styles.hatimBtnText, { color: colors.primary }]}>{t('hatimTracker')}</Text>
                    <Ionicons name="chevron-forward" size={14} color={colors.primary} />
                  </Pressable>
                </View>
                <View style={[styles.hatimTrack, { backgroundColor: colors.surfaceSecondary }]}>
                  <View
                    style={[
                      styles.hatimFill,
                      { backgroundColor: colors.primary, width: `${hatimPct}%` },
                    ]}
                  />
                </View>
              </Pressable>
            );
          })()}

          {nextEvent && (() => {
            const dateStr = nextEvent.date.toLocaleDateString(getLocaleTag(language), { day: 'numeric', month: 'long', year: 'numeric' });
            return (
              <View style={[styles.countdownCard, { borderColor: colors.cardBorder }]}>
                <LinearGradient colors={['#1B6B3A', '#0D3D22']} style={styles.countdownGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                  <View style={styles.countdownLeft}>
                    <Ionicons name="star" size={18} color="#FFD700" />
                    <View>
                      <Text style={styles.countdownName}>{nextEvent.name}</Text>
                      <Text style={styles.countdownDate}>{dateStr}</Text>
                    </View>
                  </View>
                  <View style={styles.countdownRight}>
                    <Text style={styles.countdownDays}>{nextEvent.daysLeft}</Text>
                    <Text style={styles.countdownLabel}>{t('remaining')}</Text>
                  </View>
                </LinearGradient>
              </View>
            );
          })()}

          {daily && (() => {
            const isFav = daily.type === 'hadith' ? isHadithFavorite(daily.id) : isDuaFavorite(daily.id);
            return (
              <View style={[styles.dailyCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                <View style={styles.dailyCardHeader}>
                  <View style={[styles.dailyBadge, { backgroundColor: daily.type === 'hadith' ? '#3B82F618' : '#1B6B3A18' }]}>
                    <Ionicons name={daily.type === 'hadith' ? 'book-outline' : 'hand-left-outline'} size={15} color={daily.type === 'hadith' ? '#3B82F6' : '#1B6B3A'} />
                  </View>
                  <Text style={[styles.dailyCardTitle, { color: colors.text }]}>
                    {daily.type === 'hadith' ? t('hadiths') : t('duas')}
                  </Text>
                  <Pressable hitSlop={8} onPress={handleShareDaily}>
                    <Ionicons name="share-outline" size={17} color={colors.textTertiary} />
                  </Pressable>
                  <Pressable hitSlop={8} onPress={handleToggleFav}>
                    <Ionicons name={isFav ? 'heart' : 'heart-outline'} size={17} color={isFav ? colors.error : colors.textTertiary} />
                  </Pressable>
                </View>
                <Text style={[styles.dailyArabic, { color: colors.arabicText }]}>{daily.arabic}</Text>
                <Text style={[styles.dailyTranslation, { color: colors.textSecondary }]}>{daily.translation}</Text>
                <Text style={[styles.dailySource, { color: colors.textTertiary }]}>— {daily.source}</Text>
              </View>
            );
          })()}

          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('prayerTimes')}</Text>
            <View style={[styles.sectionLine, { backgroundColor: colors.border }]} />
          </View>

          {loading ? (
            <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: 16 }} />
          ) : prayerFormatted ? (
            <View style={styles.prayerList}>
              {displayKeys.map((key) => {
                const capitalName = key.charAt(0).toUpperCase() + key.slice(1);
                const isNext = nextPrayer?.name === capitalName;
                return (
                  <View
                    key={key}
                    style={[
                      styles.prayerRow,
                      {
                        backgroundColor: isNext ? colors.primaryLight : colors.card,
                        borderColor: isNext ? colors.primary + '50' : colors.cardBorder,
                        borderLeftWidth: isNext ? 3 : 1,
                        borderLeftColor: isNext ? colors.primary : colors.cardBorder,
                      },
                    ]}
                  >
                    <View style={styles.prayerLeft}>
                      <Ionicons name={prayerIcons[capitalName]} size={20} color={colors.primary} />
                      <Text style={[styles.prayerName, { color: colors.text, fontFamily: isNext ? 'Inter_700Bold' : 'Inter_600SemiBold' }]}>
                        {prayerNameMap[capitalName]}
                      </Text>
                    </View>
                    <Text style={[styles.prayerTime, { color: isNext ? colors.primary : colors.text }]}>
                      {prayerFormatted[key]}
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : (
            <Text style={[styles.errorText, { color: colors.textSecondary }]}>{t('locationPermission')}</Text>
          )}

          <AdBanner />
        </View>
      </ScrollView>

      <ConsentBanner visible={showConsent} onDismiss={() => setShowConsent(false)} />

      <Modal visible={showCityPicker} transparent animationType="slide">
        <Pressable style={styles.modalOverlay} onPress={() => { setShowCityPicker(false); setCitySearch(''); }}>
          <Pressable style={[styles.modalContent, { backgroundColor: colors.surface }]} onPress={e => e.stopPropagation()}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>{t('selectCity')}</Text>
            <Pressable style={[styles.autoLocBtn, { borderColor: colors.primary }]} onPress={handleAutoLocation}>
              <Ionicons name="navigate" size={18} color={colors.primary} />
              <Text style={[styles.autoLocText, { color: colors.primary }]}>{t('autoLocation')}</Text>
            </Pressable>
            <View style={[styles.searchBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <Ionicons name="search-outline" size={16} color={colors.textTertiary} />
              <TextInput
                style={[styles.searchInput, { color: colors.text }]}
                placeholder={t('search')}
                placeholderTextColor={colors.textTertiary}
                value={citySearch}
                onChangeText={setCitySearch}
                autoCorrect={false}
                autoCapitalize="words"
              />
              {citySearch.length > 0 && (
                <Pressable hitSlop={8} onPress={() => setCitySearch('')}>
                  <Ionicons name="close-circle" size={16} color={colors.textTertiary} />
                </Pressable>
              )}
            </View>
            <FlatList
              data={filteredCities}
              keyExtractor={item => item.name}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <Pressable
                  style={[styles.modalItem, { borderBottomColor: colors.border }]}
                  onPress={() => handleCitySelect(item.name)}
                >
                  <Text style={[styles.modalItemText, { color: colors.text }]}>{item.name}</Text>
                  {selectedCity === item.name && <Ionicons name="checkmark" size={18} color={colors.primary} />}
                </Pressable>
              )}
              ListEmptyComponent={
                <Text style={[styles.noResultsText, { color: colors.textTertiary }]}>{t('noResults')}</Text>
              }
              scrollEnabled={!!filteredCities.length}
            />
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={showDistrictPicker} transparent animationType="slide">
        <Pressable style={styles.modalOverlay} onPress={() => setShowDistrictPicker(false)}>
          <Pressable style={[styles.modalContent, { backgroundColor: colors.surface }]} onPress={e => e.stopPropagation()}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  /* Header */
  header: {
    paddingHorizontal: 20,
    paddingBottom: 36,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  locationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    maxWidth: 180,
  },
  locationText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: 'rgba(255,255,255,0.9)',
    flex: 1,
  },
  themeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationErrorText: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    color: '#FFB3B3',
    textAlign: 'center',
    marginBottom: 4,
  },
  dateRow: { alignItems: 'center' },
  gregorianText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: 'rgba(255,255,255,0.95)',
    textAlign: 'center',
  },
  hijriText: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.65)',
    marginTop: 2,
    textAlign: 'center',
  },

  /* Hero Sonraki Namaz */
  heroWrapper: {
    paddingHorizontal: 20,
    marginTop: -28,
    marginBottom: 24,
  },
  heroCard: {
    borderRadius: 20,
    borderWidth: 0.5,
    paddingVertical: 20,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  heroLabel: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  heroName: {
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
    marginBottom: 2,
  },
  heroTime: {
    fontSize: 46,
    fontFamily: 'Inter_700Bold',
    lineHeight: 54,
  },
  heroDivider: {
    width: 40,
    height: 2,
    borderRadius: 2,
    marginVertical: 10,
  },
  heroRemaining: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
  },
  ramadanPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  ramadanPillText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },

  /* Content */
  content: { paddingHorizontal: 20, paddingTop: 0 },

  /* Birincil quick actions */
  primaryActions: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  primaryActionBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  primaryActionIcon: {
    width: 50,
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryActionLabel: {
    fontSize: 12,
    fontFamily: 'Inter_700Bold',
    textAlign: 'center',
  },

  /* İkincil quick actions */
  secondaryActions: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 24,
  },
  secondaryActionBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 5,
  },
  secondaryActionLabel: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    textAlign: 'center',
  },

  /* Hatim Card */
  hatimCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 16,
    gap: 10,
  },
  hatimTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  hatimIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hatimInfo: { flex: 1 },
  hatimTitle: { fontSize: 14, fontFamily: 'Inter_700Bold' },
  hatimSub: { fontSize: 12, fontFamily: 'Inter_500Medium', marginTop: 2 },
  hatimBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  hatimBtnText: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  hatimTrack: { height: 6, borderRadius: 4, overflow: 'hidden' },
  hatimFill: { height: '100%', borderRadius: 4 },

  /* Countdown */
  countdownCard: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    marginBottom: 20,
  },
  countdownGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  countdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  countdownName: { fontSize: 14, fontFamily: 'Inter_700Bold', color: '#fff' },
  countdownDate: { fontSize: 11, fontFamily: 'Inter_400Regular', color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  countdownRight: { alignItems: 'center' },
  countdownDays: { fontSize: 26, fontFamily: 'Inter_700Bold', color: '#FFD700' },
  countdownLabel: { fontSize: 10, fontFamily: 'Inter_500Medium', color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase' },

  /* Daily content */
  dailyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 24,
  },
  dailyCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  dailyBadge: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dailyCardTitle: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Inter_700Bold',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  dailyArabic: {
    fontSize: 19,
    fontFamily: 'Amiri_400Regular',
    textAlign: 'right',
    lineHeight: 34,
    writingDirection: 'rtl',
    marginBottom: 10,
  },
  dailyTranslation: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    lineHeight: 20,
    marginBottom: 8,
  },
  dailySource: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    textAlign: 'right',
  },

  /* Section header */
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  sectionTitle: { fontSize: 13, fontFamily: 'Inter_700Bold', textTransform: 'uppercase', letterSpacing: 0.8 },
  sectionLine: { flex: 1, height: 1 },

  /* Prayer list */
  prayerList: { gap: 8, marginBottom: 24 },
  prayerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  prayerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  prayerName: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  prayerTime: { fontSize: 15, fontFamily: 'Inter_700Bold' },
  errorText: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center', marginVertical: 20 },

  /* Modals */
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '70%' },
  modalTitle: { fontSize: 18, fontFamily: 'Inter_700Bold', marginBottom: 12, textAlign: 'center' },
  autoLocBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 12,
    justifyContent: 'center',
  },
  autoLocText: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  modalItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  modalItemText: { fontSize: 16, fontFamily: 'Inter_500Medium' },

  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    paddingVertical: 0,
  },
  noResultsText: {
    textAlign: 'center',
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    paddingVertical: 20,
  },
});

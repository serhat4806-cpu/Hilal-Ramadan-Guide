import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator, FlatList } from 'react-native';
import { WEB_HEADER_OFFSET } from '@/constants/layout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { logError } from '@/lib/logger';
import { getLocationPrefs, getPrayerMethod } from '@/lib/prayer-prefs';
import * as Location from 'expo-location';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { turkishCities } from '@/data/cities';
import { calculatePrayerTimes } from '@/services/prayerTimes';
import { reverseGeocode } from '@/services/location';

interface DayTimes {
  day: number;
  weekday: string;
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
  isToday: boolean;
}

const WEEKDAYS_TR = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const MONTH_NAMES_TR = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
];
const MONTH_NAMES_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export default function ImsakiyeScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t, language } = useLanguage();
  const webTop = WEB_HEADER_OFFSET;
  const weekdays = language === 'tr' ? WEEKDAYS_TR : WEEKDAYS_EN;
  const monthNames = language === 'tr' ? MONTH_NAMES_TR : MONTH_NAMES_EN;

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DayTimes[]>([]);
  const [locationName, setLocationName] = useState('');
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const resolvedLocationRef = useRef<{ lat: number; lng: number; locName: string } | null>(null);

  useEffect(() => {
    let cancelled = false;

    const computeMonthData = async (year: number, month: number) => {
      setLoading(true);
      setData([]);

      let lat: number;
      let lng: number;
      let locName: string;

      if (resolvedLocationRef.current) {
        ({ lat, lng, locName } = resolvedLocationRef.current);
      } else {
        lat = 41.0082;
        lng = 28.9784;
        locName = 'İstanbul';

        const { city: savedCity, district: savedDistrict } = await getLocationPrefs();
        if (cancelled) return;
        if (savedCity) {
          const city = turkishCities.find(c => c.name === savedCity);
          if (city) {
            lat = city.lat;
            lng = city.lng;
            locName = savedDistrict ? `${savedDistrict}, ${savedCity}` : savedCity;
          }
        } else {
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (cancelled) return;
          if (status === 'granted') {
            try {
              const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
              if (cancelled) return;
              lat = loc.coords.latitude;
              lng = loc.coords.longitude;
              locName = await reverseGeocode(lat, lng);
              if (cancelled) return;
            } catch (e) { logError('Imsakiye:getLocation', e); }
          }
        }
        resolvedLocationRef.current = { lat, lng, locName };
      }

      if (cancelled) return;
      setLocationName(locName);

      const method = await getPrayerMethod();
      if (cancelled) return;

      const today = new Date();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const days: DayTimes[] = [];

      for (let d = 1; d <= daysInMonth; d++) {
        const date = new Date(year, month, d);
        const result = calculatePrayerTimes(lat, lng, date, method);
        const isToday = d === today.getDate() && month === today.getMonth() && year === today.getFullYear();
        days.push({
          day: d,
          weekday: weekdays[date.getDay()],
          fajr: result.formatted.fajr,
          sunrise: result.formatted.sunrise,
          dhuhr: result.formatted.dhuhr,
          asr: result.formatted.asr,
          maghrib: result.formatted.maghrib,
          isha: result.formatted.isha,
          isToday,
        });
      }

      if (!cancelled) {
        setData(days);
        setLoading(false);
      }
    };

    computeMonthData(currentYear, currentMonth).catch(e => {
      logError('Imsakiye:computeMonthData', e);
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [currentYear, currentMonth, weekdays]);

  const goToPrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(y => y - 1);
    } else {
      setCurrentMonth(m => m - 1);
    }
  };

  const goToNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(y => y + 1);
    } else {
      setCurrentMonth(m => m + 1);
    }
  };

  const prayerNameMap: Record<string, string> = {
    fajr: t('fajr'), sunrise: t('sunrise'), dhuhr: t('dhuhr'),
    asr: t('asr'), maghrib: t('maghrib'), isha: t('isha'),
  };

  const renderRow = ({ item }: { item: DayTimes }) => (
    <View style={[
      styles.row,
      {
        backgroundColor: item.isToday ? colors.primaryLight : 'transparent',
        borderBottomColor: colors.border,
      },
    ]}>
      <View style={styles.dayCol}>
        <Text style={[styles.dayNum, { color: item.isToday ? colors.primary : colors.text, fontFamily: 'Inter_700Bold' }]}>
          {item.day}
        </Text>
        <Text style={[styles.dayName, { color: item.isToday ? colors.primary : colors.textTertiary }]}>
          {item.weekday}
        </Text>
      </View>
      <Text style={[styles.timeCell, { color: item.isToday ? colors.primary : colors.text }]}>{item.fajr}</Text>
      <Text style={[styles.timeCell, { color: item.isToday ? colors.primary : colors.text }]}>{item.sunrise}</Text>
      <Text style={[styles.timeCell, { color: item.isToday ? colors.primary : colors.text }]}>{item.dhuhr}</Text>
      <Text style={[styles.timeCell, { color: item.isToday ? colors.primary : colors.text }]}>{item.asr}</Text>
      <Text style={[styles.timeCell, { color: item.isToday ? colors.primary : colors.text }]}>{item.maghrib}</Text>
      <Text style={[styles.timeCell, { color: item.isToday ? colors.primary : colors.text }]}>{item.isha}</Text>
    </View>
  );

  const headerLabels = ['', prayerNameMap.fajr, prayerNameMap.sunrise, prayerNameMap.dhuhr, prayerNameMap.asr, prayerNameMap.maghrib, prayerNameMap.isha];
  const todayIndex = data.findIndex(d => d.isToday);
  const initialScrollIndex = todayIndex >= 0 ? Math.max(0, todayIndex - 2) : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTop + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>{t('imsakiye')}</Text>
        <View style={{ width: 32 }} />
      </View>

      <View style={styles.locationRow}>
        <Ionicons name="location" size={16} color={colors.primary} />
        <Text style={[styles.locationText, { color: colors.textSecondary }]}>{locationName}</Text>
      </View>

      <View style={styles.monthNav}>
        <Pressable onPress={goToPrevMonth} style={[styles.navBtn, { backgroundColor: colors.surfaceSecondary }]}>
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={[styles.monthTitle, { color: colors.text }]}>
          {monthNames[currentMonth]} {currentYear}
        </Text>
        <Pressable onPress={goToNextMonth} style={[styles.navBtn, { backgroundColor: colors.surfaceSecondary }]}>
          <Ionicons name="chevron-forward" size={20} color={colors.text} />
        </Pressable>
      </View>

      <View style={[styles.tableHeader, { backgroundColor: colors.primary, borderColor: colors.primary }]}>
        {headerLabels.map((label, i) => (
          <Text key={i} style={[i === 0 ? styles.dayColHeader : styles.headerCell]}>
            {label}
          </Text>
        ))}
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={item => `${item.day}`}
          renderItem={renderRow}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}
          scrollEnabled={!!data.length}
          initialScrollIndex={initialScrollIndex}
          getItemLayout={(_, index) => ({ length: 48, offset: 48 * index, index })}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  backBtn: { padding: 4 },
  title: { flex: 1, fontSize: 22, fontFamily: 'Inter_700Bold', textAlign: 'center' },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 8,
  },
  locationText: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 12,
    paddingHorizontal: 20,
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: { fontSize: 17, fontFamily: 'Inter_700Bold', minWidth: 140, textAlign: 'center' },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    marginHorizontal: 8,
    borderRadius: 10,
    marginBottom: 4,
  },
  dayColHeader: {
    width: 42,
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    color: '#fff',
    textAlign: 'center',
  },
  headerCell: {
    flex: 1,
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    color: '#fff',
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    marginHorizontal: 8,
    borderBottomWidth: 0.5,
    height: 48,
  },
  dayCol: {
    width: 42,
    alignItems: 'center',
  },
  dayNum: { fontSize: 14 },
  dayName: { fontSize: 9, fontFamily: 'Inter_400Regular', marginTop: 1 },
  timeCell: {
    flex: 1,
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

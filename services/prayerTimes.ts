import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PrayerTimes,
} from 'adhan';
import {
  DIYANET_CONFIG,
  DEFAULT_HIGH_LATITUDE_RULE,
  DEFAULT_METHOD,
  type PrayerMethodKey,
} from '@/constants/prayerConfig';

export interface PrayerTimesRaw {
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
}

export interface PrayerTimesFormatted {
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
}

export interface PrayerTimesResult {
  raw: PrayerTimesRaw;
  formatted: PrayerTimesFormatted;
}

const timeFormatterCache = new Map<string, Intl.DateTimeFormat | null>();
const dateFormatterCache = new Map<string, Intl.DateTimeFormat | null>();

/** Returns a cached formatter, or null if the timeZone is invalid. */
function getCachedFormatter(
  cache: Map<string, Intl.DateTimeFormat | null>,
  timeZone: string,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat | null {
  if (cache.has(timeZone)) return cache.get(timeZone) ?? null;
  let formatter: Intl.DateTimeFormat | null;
  try {
    formatter = new Intl.DateTimeFormat('en-GB', { ...options, timeZone });
  } catch {
    formatter = null;
  }
  cache.set(timeZone, formatter);
  return formatter;
}

function formatLocalTime(date: Date): string {
  const h = date.getHours().toString().padStart(2, '0');
  const m = date.getMinutes().toString().padStart(2, '0');
  return `${h}:${m}`;
}

function formatTime(date: Date, timeZone?: string): string {
  if (timeZone) {
    const formatter = getCachedFormatter(timeFormatterCache, timeZone, {
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    if (formatter) {
      const parts = formatter.formatToParts(date);
      const rawHour = parts.find(p => p.type === 'hour')?.value ?? '00';
      const h = rawHour === '24' ? '00' : rawHour;
      const m = parts.find(p => p.type === 'minute')?.value ?? '00';
      return `${h}:${m}`;
    }
  }
  return formatLocalTime(date);
}

/**
 * adhan reads the calendar day from a Date's local fields. When a target timeZone is given,
 * rebuild the Date from that zone's calendar year/month/day so the correct day is computed.
 */
function toCalendarDateInZone(date: Date, timeZone?: string): Date {
  if (!timeZone) return date;
  const formatter = getCachedFormatter(dateFormatterCache, timeZone, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  if (!formatter) return date;
  const parts = formatter.formatToParts(date);
  const y = Number(parts.find(p => p.type === 'year')?.value);
  const mo = Number(parts.find(p => p.type === 'month')?.value);
  const d = Number(parts.find(p => p.type === 'day')?.value);
  if (!Number.isFinite(y) || !Number.isFinite(mo) || !Number.isFinite(d)) return date;
  return new Date(y, mo - 1, d, 12, 0, 0);
}

type MadhabKey = 'shafi' | 'hanafi';
type HighLatitudeRuleKey = 'middleofthenight' | 'seventhofthenight' | 'twilightangle';

const MADHAB_MAP: Record<MadhabKey, (typeof Madhab)[keyof typeof Madhab]> = {
  shafi: Madhab.Shafi,
  hanafi: Madhab.Hanafi,
};

const HIGH_LATITUDE_RULE_MAP: Record<
  HighLatitudeRuleKey,
  (typeof HighLatitudeRule)[keyof typeof HighLatitudeRule]
> = {
  middleofthenight: HighLatitudeRule.MiddleOfTheNight,
  seventhofthenight: HighLatitudeRule.SeventhOfTheNight,
  twilightangle: HighLatitudeRule.TwilightAngle,
};

function getCalculationParams(method: PrayerMethodKey): CalculationParameters {
  let params: CalculationParameters;

  switch (method) {
    case 'turkey': {
      params = CalculationMethod.Turkey();
      params.fajrAngle = DIYANET_CONFIG.fajrAngle;
      params.ishaAngle = DIYANET_CONFIG.ishaAngle;
      params.maghribAngle = DIYANET_CONFIG.maghribAngle;
      params.ishaInterval = DIYANET_CONFIG.ishaInterval;
      params.madhab = MADHAB_MAP[DIYANET_CONFIG.madhab];
      params.highLatitudeRule = HIGH_LATITUDE_RULE_MAP[DIYANET_CONFIG.highLatitudeRule];
      break;
    }
    case 'mwl':
      params = CalculationMethod.MuslimWorldLeague();
      break;
    case 'isna':
      params = CalculationMethod.NorthAmerica();
      break;
    case 'egyptian':
      params = CalculationMethod.Egyptian();
      break;
    case 'ummAlQura':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'karachi':
      params = CalculationMethod.Karachi();
      break;
    case 'tehran':
      params = CalculationMethod.Tehran();
      break;
    default:
      params = CalculationMethod.Turkey();
      break;
  }

  if (method !== 'turkey') {
    params.highLatitudeRule = HIGH_LATITUDE_RULE_MAP[DEFAULT_HIGH_LATITUDE_RULE];
  }

  return params;
}

export function calculatePrayerTimes(
  latitude: number,
  longitude: number,
  date: Date = new Date(),
  method: PrayerMethodKey = DEFAULT_METHOD,
  timeZone?: string,
): PrayerTimesResult {
  const coordinates = new Coordinates(latitude, longitude);
  const params = getCalculationParams(method);
  const pt = new PrayerTimes(coordinates, toCalendarDateInZone(date, timeZone), params);

  const raw: PrayerTimesRaw = {
    fajr: pt.fajr,
    sunrise: pt.sunrise,
    dhuhr: pt.dhuhr,
    asr: pt.asr,
    maghrib: pt.maghrib,
    isha: pt.isha,
  };

  const formatted: PrayerTimesFormatted = {
    fajr: formatTime(pt.fajr, timeZone),
    sunrise: formatTime(pt.sunrise, timeZone),
    dhuhr: formatTime(pt.dhuhr, timeZone),
    asr: formatTime(pt.asr, timeZone),
    maghrib: formatTime(pt.maghrib, timeZone),
    isha: formatTime(pt.isha, timeZone),
  };

  return { raw, formatted };
}

export function getNextPrayerFromRaw(
  raw: PrayerTimesRaw,
  formatted: PrayerTimesFormatted,
  latitude: number,
  longitude: number,
  method: PrayerMethodKey = DEFAULT_METHOD,
  timeZone?: string,
): { name: string; time: string; remaining: string; rawDate: Date } {
  const now = new Date();
  const keys = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

  for (const key of keys) {
    if (raw[key] > now) {
      const diff = raw[key].getTime() - now.getTime();
      const hours = Math.floor(diff / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      return {
        name: key.charAt(0).toUpperCase() + key.slice(1),
        time: formatted[key],
        remaining: `${hours}s ${mins}dk`,
        rawDate: raw[key],
      };
    }
  }

  const todayInZone = toCalendarDateInZone(now, timeZone);
  const tomorrow = new Date(todayInZone);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowTimes = calculatePrayerTimes(latitude, longitude, tomorrow, method);
  const tomorrowFormattedFajr = formatTime(tomorrowTimes.raw.fajr, timeZone);
  const diff = tomorrowTimes.raw.fajr.getTime() - now.getTime();
  const hours = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  return {
    name: 'Fajr',
    time: tomorrowFormattedFajr,
    remaining: `${hours}s ${mins}dk`,
    rawDate: tomorrowTimes.raw.fajr,
  };
}

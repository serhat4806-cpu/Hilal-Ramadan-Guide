import { calculatePrayerTimes, getNextPrayerFromRaw } from '@/services/prayerTimes';

const ISTANBUL_LAT = 41.0082;
const ISTANBUL_LNG = 28.9784;
const FIXED_DATE = new Date(2026, 2, 21); // March 21, 2026

describe('calculatePrayerTimes', () => {
  it('returns valid Date objects for all six prayers', () => {
    const { raw } = calculatePrayerTimes(ISTANBUL_LAT, ISTANBUL_LNG, FIXED_DATE, 'turkey');
    expect(raw.fajr).toBeInstanceOf(Date);
    expect(raw.sunrise).toBeInstanceOf(Date);
    expect(raw.dhuhr).toBeInstanceOf(Date);
    expect(raw.asr).toBeInstanceOf(Date);
    expect(raw.maghrib).toBeInstanceOf(Date);
    expect(raw.isha).toBeInstanceOf(Date);
  });

  it('prayer times are in strictly ascending order', () => {
    const { raw } = calculatePrayerTimes(ISTANBUL_LAT, ISTANBUL_LNG, FIXED_DATE, 'turkey');
    expect(raw.fajr.getTime()).toBeLessThan(raw.sunrise.getTime());
    expect(raw.sunrise.getTime()).toBeLessThan(raw.dhuhr.getTime());
    expect(raw.dhuhr.getTime()).toBeLessThan(raw.asr.getTime());
    expect(raw.asr.getTime()).toBeLessThan(raw.maghrib.getTime());
    expect(raw.maghrib.getTime()).toBeLessThan(raw.isha.getTime());
  });

  it('formatted times match HH:MM pattern', () => {
    const { formatted } = calculatePrayerTimes(ISTANBUL_LAT, ISTANBUL_LNG, FIXED_DATE, 'turkey');
    const hhMM = /^\d{2}:\d{2}$/;
    expect(formatted.fajr).toMatch(hhMM);
    expect(formatted.sunrise).toMatch(hhMM);
    expect(formatted.dhuhr).toMatch(hhMM);
    expect(formatted.asr).toMatch(hhMM);
    expect(formatted.maghrib).toMatch(hhMM);
    expect(formatted.isha).toMatch(hhMM);
  });

  it('Istanbul March 21 2026 prayer times are within ±10 min of known values', () => {
    const { raw } = calculatePrayerTimes(ISTANBUL_LAT, ISTANBUL_LNG, FIXED_DATE, 'turkey');

    // Convert each Date to total UTC minutes since midnight for timezone-safe comparison.
    // Reference times from adhan Turkey method (UTC, ±10 min tolerance):
    //   Fajr 02:34 (154) | Sunrise 03:59 (239) | Dhuhr 10:16 (616)
    //   Asr 13:42 (822)  | Maghrib 16:24 (984) | Isha 17:44 (1064)
    const utcMinutes = (d: Date) => d.getUTCHours() * 60 + d.getUTCMinutes();
    const TOLERANCE = 10;

    expect(utcMinutes(raw.fajr)).toBeGreaterThanOrEqual(154 - TOLERANCE);
    expect(utcMinutes(raw.fajr)).toBeLessThanOrEqual(154 + TOLERANCE);

    expect(utcMinutes(raw.sunrise)).toBeGreaterThanOrEqual(239 - TOLERANCE);
    expect(utcMinutes(raw.sunrise)).toBeLessThanOrEqual(239 + TOLERANCE);

    expect(utcMinutes(raw.dhuhr)).toBeGreaterThanOrEqual(616 - TOLERANCE);
    expect(utcMinutes(raw.dhuhr)).toBeLessThanOrEqual(616 + TOLERANCE);

    expect(utcMinutes(raw.asr)).toBeGreaterThanOrEqual(822 - TOLERANCE);
    expect(utcMinutes(raw.asr)).toBeLessThanOrEqual(822 + TOLERANCE);

    expect(utcMinutes(raw.maghrib)).toBeGreaterThanOrEqual(984 - TOLERANCE);
    expect(utcMinutes(raw.maghrib)).toBeLessThanOrEqual(984 + TOLERANCE);

    expect(utcMinutes(raw.isha)).toBeGreaterThanOrEqual(1064 - TOLERANCE);
    expect(utcMinutes(raw.isha)).toBeLessThanOrEqual(1064 + TOLERANCE);
  });
});

describe('getNextPrayerFromRaw', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('returns Asr when current time is 1 minute past Dhuhr', () => {
    const { raw, formatted } = calculatePrayerTimes(ISTANBUL_LAT, ISTANBUL_LNG, FIXED_DATE, 'turkey');
    jest.setSystemTime(new Date(raw.dhuhr.getTime() + 60_000));

    const next = getNextPrayerFromRaw(raw, formatted, ISTANBUL_LAT, ISTANBUL_LNG, 'turkey');
    expect(next.name).toBe('Asr');
  });

  it('rolls over to next day Fajr when 1 minute past Isha', () => {
    const { raw, formatted } = calculatePrayerTimes(ISTANBUL_LAT, ISTANBUL_LNG, FIXED_DATE, 'turkey');
    jest.setSystemTime(new Date(raw.isha.getTime() + 60_000));

    const next = getNextPrayerFromRaw(raw, formatted, ISTANBUL_LAT, ISTANBUL_LNG, 'turkey');
    expect(next.name).toBe('Fajr');
    expect(next.rawDate.getDate()).toBe(22);
    expect(next.rawDate.getMonth()).toBe(2);
  });

  it('remaining string has the expected format', () => {
    const { raw, formatted } = calculatePrayerTimes(ISTANBUL_LAT, ISTANBUL_LNG, FIXED_DATE, 'turkey');
    jest.setSystemTime(new Date(raw.fajr.getTime() + 60_000));

    const next = getNextPrayerFromRaw(raw, formatted, ISTANBUL_LAT, ISTANBUL_LNG, 'turkey');
    expect(next.remaining).toMatch(/^\d+s \d+dk$/);
  });
});

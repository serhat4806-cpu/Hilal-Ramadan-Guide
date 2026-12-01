export const DIYANET_CONFIG = {
  fajrAngle: 18,
  ishaAngle: 17,
  maghribAngle: 0,
  ishaInterval: 0,
  madhab: 'shafi' as const,
  highLatitudeRule: 'middleofthenight' as const,
};

export const DEFAULT_HIGH_LATITUDE_RULE = 'middleofthenight' as const;

export const DEFAULT_METHOD = 'turkey' as const;

export type PrayerMethodKey =
  | 'turkey'
  | 'mwl'
  | 'isna'
  | 'egyptian'
  | 'ummAlQura'
  | 'karachi'
  | 'tehran';

export const PRAYER_METHOD_LABELS: Record<PrayerMethodKey, string> = {
  turkey: 'Türkiye (Diyanet)',
  mwl: 'Muslim World League (MWL)',
  isna: 'ISNA (Kuzey Amerika)',
  egyptian: 'Mısır Genel Fetva Kurumu',
  ummAlQura: "Ummu'l-Kura (Mekke)",
  karachi: 'Karachi Üniversitesi',
  tehran: 'Tahran (İran)',
};

export const PRAYER_METHOD_LABELS_EN: Record<PrayerMethodKey, string> = {
  turkey: 'Turkey (Diyanet)',
  mwl: 'Muslim World League (MWL)',
  isna: 'ISNA (North America)',
  egyptian: 'Egyptian General Authority',
  ummAlQura: 'Umm al-Qura (Makkah)',
  karachi: 'University of Islamic Sciences, Karachi',
  tehran: 'Institute of Geophysics, Tehran',
};

export function getPrayerMethodLabel(method: PrayerMethodKey, lang: string = 'tr'): string {
  return lang === 'tr' ? PRAYER_METHOD_LABELS[method] : PRAYER_METHOD_LABELS_EN[method];
}

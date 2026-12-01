import { Platform } from 'react-native';

// Replace these empty strings with real AdMob unit IDs and set ADS_ENABLED = true when enabling ads.
const ADS_ENABLED = false;

const BANNER_ANDROID = '';
const BANNER_IOS = '';
const INTERSTITIAL_ANDROID = '';
const INTERSTITIAL_IOS = '';

const isNativePlatform = Platform.OS === 'ios' || Platform.OS === 'android';

const platformBannerId = Platform.select({
  android: BANNER_ANDROID,
  ios: BANNER_IOS,
  default: '',
}) ?? '';

const platformInterstitialId = Platform.select({
  android: INTERSTITIAL_ANDROID,
  ios: INTERSTITIAL_IOS,
  default: '',
}) ?? '';

export const isAdsEnabled = ADS_ENABLED && isNativePlatform;
export const isBannerEnabled = isAdsEnabled && Boolean(platformBannerId);
export const isInterstitialEnabled = isAdsEnabled && Boolean(platformInterstitialId);

export const AdConfig = {
  bannerId: isBannerEnabled ? platformBannerId : '',
  interstitialId: isInterstitialEnabled ? platformInterstitialId : '',

  maxDailyInterstitials: 3,
  pageViewsBeforeInterstitial: 3,
};

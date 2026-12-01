import React, { createContext, useContext, useRef, useState, useCallback, useEffect, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AdConfig, isAdsEnabled, isInterstitialEnabled } from '@/lib/admob-config';
import { loadAndShowInterstitial } from '@/lib/interstitial';
import { logError } from '@/lib/logger';

const DAILY_COUNT_KEY = 'admob_daily_count';
const DAILY_DATE_KEY = 'admob_daily_date';
const CONSENT_KEY = 'admob_consent';

type ConsentStatus = 'unknown' | 'personalized' | 'non_personalized';

interface AdContextType {
  consentStatus: ConsentStatus;
  setConsentStatus: (status: ConsentStatus) => void;
  trackPageView: () => void;
  canShowInterstitial: boolean;
  showInterstitial: () => Promise<void>;
  isAdSupported: boolean;
  dailyCount: number;
  nonPersonalized: boolean;
}

const AdContext = createContext<AdContextType | null>(null);

export function AdProvider({ children }: { children: React.ReactNode }) {
  const [consentStatus, setConsentStatusState] = useState<ConsentStatus>('unknown');
  const [dailyCount, setDailyCount] = useState(0);
  const dailyCountRef = useRef(0);
  const dailyDateRef = useRef(new Date().toDateString());
  const consentModifiedRef = useRef(false);
  const pageViewCount = useRef(0);
  const isShowingRef = useRef(false);
  const [canShow, setCanShow] = useState(false);

  const nonPersonalized = consentStatus === 'non_personalized' || consentStatus === 'unknown';

  const updateDailyCount = useCallback((value: number) => {
    dailyCountRef.current = value;
    setDailyCount(value);
  }, []);

  /** Resets daily counter if the app stayed open across midnight. */
  const ensureCurrentDay = useCallback(() => {
    const today = new Date().toDateString();
    if (dailyDateRef.current !== today) {
      dailyDateRef.current = today;
      updateDailyCount(0);
      AsyncStorage.setItem(DAILY_DATE_KEY, today).catch(e => logError('AdContext:saveDailyDate', e));
      AsyncStorage.setItem(DAILY_COUNT_KEY, '0').catch(e => logError('AdContext:resetDailyCount', e));
    }
  }, [updateDailyCount]);

  useEffect(() => {
    if (!isAdsEnabled) return;
    const loadState = async () => {
      try {
        const [savedConsent, savedCount, savedDate] = await Promise.all([
          AsyncStorage.getItem(CONSENT_KEY),
          AsyncStorage.getItem(DAILY_COUNT_KEY),
          AsyncStorage.getItem(DAILY_DATE_KEY),
        ]);

        if (savedConsent && !consentModifiedRef.current) {
          setConsentStatusState(savedConsent as ConsentStatus);
        }

        const today = new Date().toDateString();
        dailyDateRef.current = today;
        if (savedDate === today && savedCount) {
          updateDailyCount(parseInt(savedCount, 10) || 0);
        } else {
          await AsyncStorage.setItem(DAILY_DATE_KEY, today);
          await AsyncStorage.setItem(DAILY_COUNT_KEY, '0');
          updateDailyCount(0);
        }
      } catch (e) { logError('AdContext:loadState', e); }
    };
    loadState();
  }, [updateDailyCount]);

  const setConsentStatus = useCallback(async (status: ConsentStatus) => {
    if (!isAdsEnabled) return;
    consentModifiedRef.current = true;
    setConsentStatusState(status);
    try { await AsyncStorage.setItem(CONSENT_KEY, status); } catch (e) { logError('AdContext:saveConsent', e); }
  }, []);

  const trackPageView = useCallback(() => {
    if (!isInterstitialEnabled) return;
    ensureCurrentDay();
    pageViewCount.current += 1;
    const reached = pageViewCount.current >= AdConfig.pageViewsBeforeInterstitial;
    const underLimit = dailyCountRef.current < AdConfig.maxDailyInterstitials;
    setCanShow(reached && underLimit);
  }, [ensureCurrentDay]);

  const showInterstitial = useCallback(async () => {
    if (!isInterstitialEnabled) return;
    ensureCurrentDay();
    if (!canShow) return;
    if (isShowingRef.current) return;
    if (dailyCountRef.current >= AdConfig.maxDailyInterstitials) return;

    // Lock synchronously so concurrent calls cannot show multiple ads.
    isShowingRef.current = true;
    try {
      const shown = await loadAndShowInterstitial(nonPersonalized);
      if (shown) {
        const newCount = dailyCountRef.current + 1;
        updateDailyCount(newCount);
        pageViewCount.current = 0;
        setCanShow(false);
        await AsyncStorage.setItem(DAILY_COUNT_KEY, String(newCount)).catch(e => logError('AdContext:saveDailyCount', e));
      }
    } catch (e) {
      logError('AdContext:showInterstitial', e);
    } finally {
      isShowingRef.current = false;
    }
  }, [canShow, ensureCurrentDay, nonPersonalized, updateDailyCount]);

  const value = useMemo(() => ({
    consentStatus,
    setConsentStatus,
    trackPageView,
    canShowInterstitial: canShow,
    showInterstitial,
    isAdSupported: isAdsEnabled,
    dailyCount,
    nonPersonalized,
  }), [consentStatus, setConsentStatus, trackPageView, canShow, showInterstitial, dailyCount, nonPersonalized]);

  return (
    <AdContext.Provider value={value}>
      {children}
    </AdContext.Provider>
  );
}

export function useAds() {
  const ctx = useContext(AdContext);
  if (!ctx) throw new Error('useAds must be used inside AdProvider');
  return ctx;
}

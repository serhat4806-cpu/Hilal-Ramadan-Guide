import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AppState, AppStateStatus, Platform, StyleSheet } from "react-native";
import { rescheduleAllPrayerNotifications, ensureNotificationSettingsInitialized } from "@/lib/notifications";
import { logDebug, logError } from "@/lib/logger";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withDelay, runOnJS } from "react-native-reanimated";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { BRAND } from "@/constants/brandConfig";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { LanguageProvider, useLanguage } from "@/contexts/LanguageContext";
import { FavoritesProvider } from "@/contexts/FavoritesContext";
import { AudioProvider } from "@/contexts/AudioContext";
import { AdProvider } from "@/contexts/AdContext";
import { WalkthroughProvider } from "@/contexts/WalkthroughContext";
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from "@expo-google-fonts/inter";
import { Amiri_400Regular, Amiri_700Bold } from "@expo-google-fonts/amiri";
import { StatusBar } from "expo-status-bar";
import { GlobalAudioMiniPlayer } from "@/components/GlobalAudioMiniPlayer";

SplashScreen.preventAutoHideAsync();

let _lastRescheduleMs = 0;
let _lastRescheduleDate = '';

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerBackTitle: "Back" }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="quran/[surahId]" options={{ headerShown: false }} />
      <Stack.Screen name="settings" options={{ headerShown: false }} />
      <Stack.Screen name="qibla" options={{ headerShown: false }} />
      <Stack.Screen name="kaza" options={{ headerShown: false }} />
      <Stack.Screen name="zikir" options={{ headerShown: false }} />
      <Stack.Screen name="dua-category" options={{ headerShown: false }} />
      <Stack.Screen name="hadith-category" options={{ headerShown: false }} />
      <Stack.Screen name="add-dua" options={{ headerShown: false, presentation: 'modal' }} />
      <Stack.Screen name="add-hadith" options={{ headerShown: false, presentation: 'modal' }} />
      <Stack.Screen name="favorites" options={{ headerShown: false }} />
      <Stack.Screen name="zakat" options={{ headerShown: false }} />
      <Stack.Screen name="notifications" options={{ headerShown: false }} />
      <Stack.Screen name="imsakiye" options={{ headerShown: false }} />
      <Stack.Screen name="esmaul-husna" options={{ headerShown: false }} />
      <Stack.Screen name="namaz-rehberi" options={{ headerShown: false }} />
      <Stack.Screen name="mushaf" options={{ headerShown: false }} />
      <Stack.Screen name="meal-search" options={{ headerShown: false }} />
      <Stack.Screen name="hatim" options={{ headerShown: false }} />
      <Stack.Screen name="daily-tracker" options={{ headerShown: false }} />
      <Stack.Screen name="about" options={{ headerShown: false }} />
      <Stack.Screen name="privacy-policy" options={{ headerShown: false }} />
    </Stack>
  );
}

function CustomSplash({ onFinish }: { onFinish: () => void }) {
  const { t } = useLanguage();
  const opacity = useSharedValue(1);
  const titleOpacity = useSharedValue(0);
  const bismillahOpacity = useSharedValue(0);

  useEffect(() => {
    titleOpacity.value = withTiming(1, { duration: 600 });
    bismillahOpacity.value = withDelay(300, withTiming(1, { duration: 600 }));
    opacity.value = withDelay(2200, withTiming(0, { duration: 400 }, () => {
      runOnJS(onFinish)();
    }));
  }, [bismillahOpacity, onFinish, opacity, titleOpacity]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));
  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
  }));
  const bismillahStyle = useAnimatedStyle(() => ({
    opacity: bismillahOpacity.value,
  }));

  return (
    <Animated.View style={[splashStyles.container, containerStyle]}>
      <Animated.Text style={[splashStyles.title, titleStyle]}>{BRAND.appName}</Animated.Text>
      <Animated.Text style={[splashStyles.bismillah, bismillahStyle]}>
        بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ
      </Animated.Text>
      <Animated.Text style={[splashStyles.subtitle, bismillahStyle]}>
        {t('bismillahTranslation')}
      </Animated.Text>
    </Animated.View>
  );
}

const splashStyles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#1B6B3A',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  title: {
    fontSize: 48,
    fontFamily: 'Inter_700Bold',
    color: '#fff',
    marginBottom: 24,
  },
  bismillah: {
    fontSize: 28,
    fontFamily: 'Amiri_700Bold',
    color: 'rgba(255,255,255,0.95)',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: 'rgba(255,255,255,0.6)',
    marginTop: 12,
    textAlign: 'center',
  },
});

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Amiri_400Regular,
    Amiri_700Bold,
  });
  const [showSplash, setShowSplash] = useState(true);
  const handleSplashFinish = useCallback(() => setShowSplash(false), []);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const notifBootstrappedRef = useRef(false);

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  useEffect(() => {
    if (notifBootstrappedRef.current || Platform.OS === 'web') return;
    notifBootstrappedRef.current = true;
    ensureNotificationSettingsInitialized().catch(e => logError('RootLayout:bootstrapNotifSettings', e));
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextState;
      if (nextState === 'active' && prevState !== 'active') {
        const now = Date.now();
        const d = new Date();
        const todayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const dateChanged = _lastRescheduleDate !== todayStr;
        const hourPassed = now - _lastRescheduleMs > 3600000;
        if (dateChanged || hourPassed) {
          logDebug('AppState', `Foreground — triggering prayer notification reschedule (dateChanged=${dateChanged}, hourPassed=${hourPassed})`);
          rescheduleAllPrayerNotifications()
            .then((success) => {
              if (success) {
                _lastRescheduleMs = Date.now();
                _lastRescheduleDate = todayStr;
              } else {
                logDebug('AppState', 'rescheduleAll returned false — throttle NOT updated (will retry next foreground)');
              }
            })
            .catch(e => logError('AppState:reschedule', e));
        } else {
          logDebug('AppState', 'Foreground — reschedule throttled (date unchanged, < 1h since last run)');
        }
      }
    });
    return () => subscription.remove();
  }, []);

  if (!fontsLoaded) return null;

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <LanguageProvider>
          <FavoritesProvider>
            <AudioProvider>
              <AdProvider>
                <GestureHandlerRootView style={{ flex: 1 }}>
                  <KeyboardProvider>
                    <WalkthroughProvider splashDone={!showSplash}>
                      <StatusBar style="auto" />
                      <RootLayoutNav />
                      <GlobalAudioMiniPlayer />
                      {showSplash && <CustomSplash onFinish={handleSplashFinish} />}
                    </WalkthroughProvider>
                  </KeyboardProvider>
                </GestureHandlerRootView>
              </AdProvider>
            </AudioProvider>
          </FavoritesProvider>
        </LanguageProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  TextInput,
  ImageSourcePropType,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';
import {
  Gesture,
  GestureDetector,
} from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import quranPageImages from '@/data/quran-page-images';
import MushafMiniPlayer from '@/components/MushafMiniPlayer';
import { loadHatimProgress, recordMushafPageVisit } from '@/lib/hatim';
import { logDebug, logError } from '@/lib/logger';

const TOTAL_PAGES = 604;
const MIN_SCALE = 1;
const MAX_SCALE = 4;
const SWIPE_VELOCITY_THRESHOLD = 400;
const SWIPE_DISTANCE_THRESHOLD = 60;

interface PageViewerProps {
  imageSource: ImageSourcePropType;
  onPrevPage: () => void;
  onNextPage: () => void;
  canGoPrev: boolean;
  canGoNext: boolean;
}

function PageViewer({ imageSource, onPrevPage, onNextPage, canGoPrev, canGoNext }: PageViewerProps) {
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  const resetTransform = useCallback(() => {
    'worklet';
    scale.value = withSpring(1, { damping: 20, stiffness: 200 });
    translateX.value = withSpring(0, { damping: 20, stiffness: 200 });
    translateY.value = withSpring(0, { damping: 20, stiffness: 200 });
    savedScale.value = 1;
    savedTranslateX.value = 0;
    savedTranslateY.value = 0;
  }, [scale, translateX, translateY, savedScale, savedTranslateX, savedTranslateY]);

  // Reset when image source changes (page navigation)
  useEffect(() => {
    scale.value = 1;
    savedScale.value = 1;
    translateX.value = 0;
    savedTranslateX.value = 0;
    translateY.value = 0;
    savedTranslateY.value = 0;
  }, [imageSource, scale, savedScale, translateX, savedTranslateX, translateY, savedTranslateY]);

  const pinchGesture = Gesture.Pinch()
    .onBegin(() => {
      savedScale.value = scale.value;
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    })
    .onUpdate((e) => {
      scale.value = Math.max(MIN_SCALE, Math.min(MAX_SCALE, savedScale.value * e.scale));
    })
    .onEnd(() => {
      if (scale.value < 1.08) {
        scale.value = withSpring(1, { damping: 20, stiffness: 200 });
        translateX.value = withSpring(0, { damping: 20, stiffness: 200 });
        translateY.value = withSpring(0, { damping: 20, stiffness: 200 });
        savedScale.value = 1;
        savedTranslateX.value = 0;
        savedTranslateY.value = 0;
      } else {
        savedScale.value = scale.value;
      }
    });

  const panGesture = Gesture.Pan()
    .minPointers(1)
    .maxPointers(2)
    .onBegin(() => {
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    })
    .onUpdate((e) => {
      if (scale.value > 1.05) {
        translateX.value = savedTranslateX.value + e.translationX;
        translateY.value = savedTranslateY.value + e.translationY;
      }
    })
    .onEnd((e) => {
      if (scale.value <= 1.05) {
        const isHorizontal = Math.abs(e.translationX) > Math.abs(e.translationY);
        const fastSwipe = Math.abs(e.velocityX) > SWIPE_VELOCITY_THRESHOLD;
        const longSwipe = Math.abs(e.translationX) > SWIPE_DISTANCE_THRESHOLD;

        if (isHorizontal && (fastSwipe || longSwipe)) {
          if (e.translationX > 0 && canGoPrev) {
            runOnJS(onPrevPage)();
          } else if (e.translationX < 0 && canGoNext) {
            runOnJS(onNextPage)();
          }
        }
      } else {
        savedTranslateX.value = translateX.value;
        savedTranslateY.value = translateY.value;
      }
    });

  const doubleTapGesture = Gesture.Tap()
    .numberOfTaps(2)
    .maxDuration(300)
    .onEnd((_e, success) => {
      if (!success) return;
      if (scale.value > 1.1) {
        resetTransform();
      } else {
        scale.value = withSpring(2.5, { damping: 20, stiffness: 200 });
        savedScale.value = 2.5;
      }
    });

  const composed = Gesture.Simultaneous(pinchGesture, panGesture);
  const allGestures = Gesture.Race(doubleTapGesture, composed);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  return (
    <GestureDetector gesture={allGestures}>
      <View style={styles.imageContainer}>
        <Animated.Image
          source={imageSource}
          style={[styles.pageImage, animatedStyle]}
          resizeMode="contain"
        />
      </View>
    </GestureDetector>
  );
}

function parseSafePage(raw: string | string[] | undefined): number {
  const str = Array.isArray(raw) ? raw[0] : raw;
  const num = parseInt(str ?? '1', 10);
  return isNaN(num) ? 1 : Math.max(1, Math.min(TOTAL_PAGES, num));
}

export default function MushafScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const params = useLocalSearchParams<{ page?: string }>();
  const hasExplicitPage = params.page !== undefined;

  const [currentPage, setCurrentPage] = useState(() => {
    const safePage = parseSafePage(params.page);
    logDebug('Mushaf', 'mount | page param:', params.page, '| safePage:', safePage);
    return safePage;
  });
  const [showGoTo, setShowGoTo] = useState(false);
  const [goToText, setGoToText] = useState('');
  const goToRef = useRef<TextInput>(null);
  const readyToTrackRef = useRef(hasExplicitPage);

  useEffect(() => {
    if (hasExplicitPage) {
      readyToTrackRef.current = true;
      return;
    }
    let cancelled = false;
    loadHatimProgress()
      .then(progress => {
        if (cancelled) return;
        setCurrentPage(progress.lastPage);
        readyToTrackRef.current = true;
      })
      .catch(e => {
        logError('Mushaf:loadHatim', e);
        readyToTrackRef.current = true;
      });
    return () => {
      cancelled = true;
    };
  }, [hasExplicitPage]);

  useEffect(() => {
    if (params.page === undefined) return;
    const safePage = parseSafePage(params.page);
    logDebug('Mushaf', 'param change | page param:', params.page, '| safePage:', safePage);
    readyToTrackRef.current = true;
    setCurrentPage(prev => prev !== safePage ? safePage : prev);
  }, [params.page]);

  useEffect(() => {
    logDebug('Mushaf', 'currentPage updated:', currentPage);
    if (!readyToTrackRef.current) return;
    recordMushafPageVisit(currentPage).catch(e => logError('Mushaf:recordPage', e));
  }, [currentPage]);

  const webTop = Platform.OS === 'web' ? 67 : 0;

  const goToPage = useCallback((page: number) => {
    const clamped = Math.max(1, Math.min(TOTAL_PAGES, page));
    setCurrentPage(clamped);
  }, []);

  const handleGoToSubmit = useCallback(() => {
    const num = parseInt(goToText, 10);
    if (!isNaN(num) && num >= 1 && num <= TOTAL_PAGES) {
      goToPage(num);
    }
    setShowGoTo(false);
    setGoToText('');
  }, [goToText, goToPage]);

  const handlePrevPage = useCallback(() => {
    goToPage(currentPage - 1);
  }, [currentPage, goToPage]);

  const handleNextPage = useCallback(() => {
    goToPage(currentPage + 1);
  }, [currentPage, goToPage]);

  const imageSource = quranPageImages[currentPage] as ImageSourcePropType;

  return (
    <View style={[styles.container, { backgroundColor: '#f5f0e8' }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTop + 4, backgroundColor: colors.primary }]}>
        <Pressable onPress={() => router.back()} style={styles.headerBtn} hitSlop={12}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </Pressable>

        <Pressable onPress={() => setShowGoTo(v => !v)} style={styles.headerCenter}>
          <Text style={styles.headerTitle}>{t('mushaf')}</Text>
          <Text style={styles.headerSub}>{t('page')} {currentPage} / {TOTAL_PAGES}</Text>
        </Pressable>

        <View style={styles.headerRight}>
          <Pressable
            onPress={() => goToPage(currentPage - 1)}
            style={[styles.headerBtn, currentPage <= 1 && styles.headerBtnDisabled]}
            disabled={currentPage <= 1}
            hitSlop={8}
          >
            <Ionicons name="chevron-back" size={22} color={currentPage <= 1 ? 'rgba(255,255,255,0.3)' : '#fff'} />
          </Pressable>
          <Pressable
            onPress={() => goToPage(currentPage + 1)}
            style={[styles.headerBtn, currentPage >= TOTAL_PAGES && styles.headerBtnDisabled]}
            disabled={currentPage >= TOTAL_PAGES}
            hitSlop={8}
          >
            <Ionicons name="chevron-forward" size={22} color={currentPage >= TOTAL_PAGES ? 'rgba(255,255,255,0.3)' : '#fff'} />
          </Pressable>
        </View>
      </View>

      {showGoTo && (
        <View style={[styles.goToBar, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <Text style={[styles.goToLabel, { color: colors.text }]}>{t('page')}:</Text>
          <TextInput
            ref={goToRef}
            style={[styles.goToInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceSecondary }]}
            value={goToText}
            onChangeText={setGoToText}
            keyboardType="number-pad"
            placeholder={`1-${TOTAL_PAGES}`}
            placeholderTextColor={colors.textTertiary}
            maxLength={3}
            autoFocus
            onSubmitEditing={handleGoToSubmit}
            returnKeyType="go"
          />
          <Pressable onPress={handleGoToSubmit} style={[styles.goToBtn, { backgroundColor: colors.primary }]}>
            <Ionicons name="checkmark" size={18} color="#fff" />
          </Pressable>
        </View>
      )}

      <PageViewer
        imageSource={imageSource}
        onPrevPage={handlePrevPage}
        onNextPage={handleNextPage}
        canGoPrev={currentPage > 1}
        canGoNext={currentPage < TOTAL_PAGES}
      />

      <MushafMiniPlayer
        currentPage={currentPage}
        totalPages={TOTAL_PAGES}
        onPrevPage={handlePrevPage}
        onNextPage={handleNextPage}
        bottomInset={insets.bottom}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  headerBtn: {
    padding: 6,
  },
  headerBtnDisabled: {
    opacity: 0.4,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
  },
  headerSub: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginTop: 1,
  },
  headerRight: {
    flexDirection: 'row',
    gap: 2,
  },
  goToBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
    borderBottomWidth: 1,
  },
  goToLabel: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
  },
  goToInput: {
    flex: 1,
    height: 36,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    fontFamily: 'Inter_500Medium',
  },
  goToBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageContainer: {
    flex: 1,
    overflow: 'hidden',
  },
  pageImage: {
    width: '100%',
    flex: 1,
  },
});

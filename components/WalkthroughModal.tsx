import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';

interface WalkthroughStep {
  icon: keyof typeof Ionicons.glyphMap;
  titleKey: string;
  descriptionKey: string;
}

const STEPS: WalkthroughStep[] = [
  {
    icon: 'time-outline',
    titleKey: 'prayerTimes',
    descriptionKey: 'walkthroughPrayerDesc',
  },
  {
    icon: 'book-outline',
    titleKey: 'walkthroughQuranTitle',
    descriptionKey: 'walkthroughQuranDesc',
  },
  {
    icon: 'hand-left-outline',
    titleKey: 'walkthroughWorshipTitle',
    descriptionKey: 'walkthroughWorshipDesc',
  },
  {
    icon: 'notifications-outline',
    titleKey: 'notifications',
    descriptionKey: 'walkthroughNotifDesc',
  },
];

interface WalkthroughModalProps {
  visible: boolean;
  onDismiss: () => void;
}

export function WalkthroughModal({ visible, onDismiss }: WalkthroughModalProps) {
  const [step, setStep] = useState(0);
  const { colors } = useTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const isLast = step === STEPS.length - 1;
  const isFirst = step === 0;
  const current = STEPS[step];

  useEffect(() => {
    if (visible) setStep(0);
  }, [visible]);

  const handleNext = () => {
    if (isLast) {
      onDismiss();
    } else {
      setStep(s => s + 1);
    }
  };

  const handleBack = () => {
    if (!isFirst) setStep(s => s - 1);
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={false}
      statusBarTranslucent
      onRequestClose={onDismiss}
    >
      <View
        style={[
          styles.container,
          {
            backgroundColor: colors.background,
            paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 0),
            paddingBottom: Math.max(insets.bottom, 16) + (Platform.OS === 'web' ? 34 : 0),
          },
        ]}
      >
        <View style={styles.header}>
          <Pressable onPress={onDismiss} style={styles.skipBtn} testID="walkthrough-skip">
            <Text style={[styles.skipText, { color: colors.textSecondary }]}>{t('walkthroughSkip')}</Text>
          </Pressable>
        </View>

        <View style={styles.iconArea}>
          <View style={[styles.iconCircle, { backgroundColor: '#1B6B3A1A' }]}>
            <Ionicons name={current.icon} size={56} color="#1B6B3A" />
          </View>
        </View>

        <View style={styles.content}>
          <Text style={[styles.title, { color: colors.text }]}>{t(current.titleKey)}</Text>
          <Text style={[styles.description, { color: colors.textSecondary }]}>
            {t(current.descriptionKey)}
          </Text>
        </View>

        <View style={styles.dots}>
          {STEPS.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                {
                  backgroundColor: i === step ? '#1B6B3A' : colors.border,
                  width: i === step ? 20 : 8,
                },
              ]}
            />
          ))}
        </View>

        <View style={styles.buttons}>
          {!isFirst ? (
            <Pressable
              onPress={handleBack}
              style={[styles.btnSecondary, { borderColor: colors.border }]}
              testID="walkthrough-back"
            >
              <Text style={[styles.btnSecondaryText, { color: colors.text }]}>{t('walkthroughBack')}</Text>
            </Pressable>
          ) : (
            <View style={styles.btnPlaceholder} />
          )}

          <Pressable
            onPress={handleNext}
            style={styles.btnPrimary}
            testID="walkthrough-next"
          >
            <Text style={styles.btnPrimaryText}>
              {isLast ? t('walkthroughStart') : t('walkthroughNext')}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 28,
  },
  header: {
    width: '100%',
    alignItems: 'flex-end',
    paddingTop: 8,
  },
  skipBtn: {
    padding: 8,
  },
  skipText: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
  },
  iconArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: 8,
    marginBottom: 32,
  },
  title: {
    fontSize: 26,
    fontFamily: 'Inter_700Bold',
    textAlign: 'center',
    marginBottom: 14,
  },
  description: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    lineHeight: 22,
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 28,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  buttons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  btnPlaceholder: {
    flex: 1,
  },
  btnSecondary: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnSecondaryText: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
  },
  btnPrimary: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#1B6B3A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimaryText: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: '#fff',
  },
});

import React from 'react';
import { View, Text, StyleSheet, Pressable, Modal } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAds } from '@/contexts/AdContext';
import { useLanguage } from '@/contexts/LanguageContext';

export function ConsentBanner({ visible, onDismiss }: { visible: boolean; onDismiss: () => void }) {
  const { colors } = useTheme();
  const { setConsentStatus } = useAds();
  const { t } = useLanguage();

  const handleChoice = (personalized: boolean) => {
    setConsentStatus(personalized ? 'personalized' : 'non_personalized');
    onDismiss();
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.title, { color: colors.text }]}>{t('adConsentTitle')}</Text>
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            {t('adConsentBody')}
          </Text>
          <View style={styles.buttons}>
            <Pressable
              style={[styles.btn, { backgroundColor: colors.primary }]}
              onPress={() => handleChoice(true)}
            >
              <Text style={styles.btnTextPrimary}>{t('adPersonalized')}</Text>
            </Pressable>
            <Pressable
              style={[styles.btn, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border, borderWidth: 1 }]}
              onPress={() => handleChoice(false)}
            >
              <Text style={[styles.btnTextSecondary, { color: colors.text }]}>{t('adNonPersonalized')}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  card: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
  },
  title: { fontSize: 18, fontFamily: 'Inter_700Bold', marginBottom: 12 },
  body: { fontSize: 14, fontFamily: 'Inter_400Regular', lineHeight: 22, marginBottom: 20 },
  buttons: { gap: 10 },
  btn: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  btnTextPrimary: { color: '#fff', fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  btnTextSecondary: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
});

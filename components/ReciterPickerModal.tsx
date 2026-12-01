import React from 'react';
import { Modal, Pressable, View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { RECITERS, type ReciterId } from '@/lib/audio-prefs';

interface ReciterPickerModalProps {
  visible: boolean;
  selectedId: ReciterId;
  onSelect: (id: ReciterId) => void;
  onClose: () => void;
}

export function ReciterPickerModal({
  visible,
  selectedId,
  onSelect,
  onClose,
}: ReciterPickerModalProps) {
  const { colors } = useTheme();
  const { t } = useLanguage();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: colors.surface }]}
          onPress={e => e.stopPropagation()}
        >
          <Text style={[styles.title, { color: colors.text }]}>{t('selectReciter')}</Text>
          {RECITERS.map(reciter => {
            const active = reciter.id === selectedId;
            return (
              <Pressable
                key={reciter.id}
                style={[styles.row, { borderBottomColor: colors.border }]}
                onPress={() => {
                  onSelect(reciter.id);
                  onClose();
                }}
                testID={`reciter-option-${reciter.id}`}
              >
                <View style={styles.rowLeft}>
                  <Ionicons
                    name="mic-outline"
                    size={18}
                    color={active ? colors.primary : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.rowText,
                      { color: active ? colors.primary : colors.text },
                      active && styles.rowTextActive,
                    ]}
                  >
                    {reciter.name}
                  </Text>
                </View>
                {active && <Ionicons name="checkmark" size={20} color={colors.primary} />}
              </Pressable>
            );
          })}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
  },
  title: {
    fontSize: 17,
    fontFamily: 'Inter_700Bold',
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowText: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
  },
  rowTextActive: {
    fontFamily: 'Inter_700Bold',
  },
});

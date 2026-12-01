import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/contexts/ThemeContext';

function modeIcon(mode: string): 'sunny' | 'moon' | 'phone-portrait-outline' {
  if (mode === 'dark') return 'moon';
  if (mode === 'system') return 'phone-portrait-outline';
  return 'sunny';
}

export function ThemeToggleButton() {
  const { colors, mode, toggleTheme } = useTheme();
  return (
    <Pressable
      onPress={toggleTheme}
      style={[styles.btn, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
      hitSlop={8}
      testID="theme-toggle-btn"
    >
      <Ionicons name={modeIcon(mode)} size={18} color={colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

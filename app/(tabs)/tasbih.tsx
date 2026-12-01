import React, { useState, useCallback, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Platform, Modal, TextInput, FlatList, Alert, Keyboard, TouchableWithoutFeedback, ScrollView } from 'react-native';
import { WEB_HEADER_OFFSET } from '@/constants/layout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logError } from '@/lib/logger';
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring, withSequence, withTiming, Easing
} from 'react-native-reanimated';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { ThemeToggleButton } from '@/components/ThemeToggleButton';

interface Dhikr {
  id: string;
  arabic: string;
  turkish: string;
  target: number;
  isCustom?: boolean;
}

const PRESET_DHIKRS: Dhikr[] = [
  { id: 'subhan', arabic: 'سُبْحَانَ اللَّهِ', turkish: 'Subhanallah', target: 33 },
  { id: 'alhamd', arabic: 'الْحَمْدُ لِلَّهِ', turkish: 'Elhamdulillah', target: 33 },
  { id: 'akbar', arabic: 'اللَّهُ أَكْبَرُ', turkish: 'Allahuekber', target: 33 },
  { id: 'istag', arabic: 'أَسْتَغْفِرُ اللَّهَ', turkish: 'Estağfirullah', target: 100 },
  { id: 'salavat', arabic: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ', turkish: 'Salavat-ı Şerife', target: 100 },
  { id: 'lailahe', arabic: 'لَا إِلَهَ إِلَّا اللَّهُ', turkish: 'Kelime-i Tevhid', target: 100 },
  { id: 'hasbiyallah', arabic: 'حَسْبِيَ اللَّهُ', turkish: 'Hasbiyallah', target: 99 },
];

const BEAD_COUNT = 33;
const RING_RADIUS = 110;
const BEAD_SIZE = 18;

export default function TasbihScreen() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { colors, resolvedMode } = useTheme();
  const { t } = useLanguage();
  const webTop = WEB_HEADER_OFFSET;

  const [customDhikrs, setCustomDhikrs] = useState<Dhikr[]>([]);
  const [selectedDhikr, setSelectedDhikr] = useState<Dhikr>(PRESET_DHIKRS[0]);
  const [count, setCount] = useState(0);
  const countRef = useRef(0);
  const [rounds, setRounds] = useState(0);
  const [showPicker, setShowPicker] = useState(false);
  const [showAddCustom, setShowAddCustom] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customArabic, setCustomArabic] = useState('');
  const [customTarget, setCustomTarget] = useState('33');

  useEffect(() => {
    AsyncStorage.getItem('custom_dhikrs').then(raw => {
      if (raw) {
        try { setCustomDhikrs(JSON.parse(raw)); } catch (e) { logError('Tasbih:parseCustom', e); }
      }
    }).catch(e => logError('Tasbih:loadCustom', e));
  }, []);

  const saveCustomDhikrs = (list: Dhikr[]) => {
    setCustomDhikrs(list);
    AsyncStorage.setItem('custom_dhikrs', JSON.stringify(list)).catch(e => logError('Tasbih:saveCustom', e));
  };

  const rotation = useSharedValue(0);
  const centerScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0);

  const animatedRingStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const animatedCenterStyle = useAnimatedStyle(() => ({
    transform: [{ scale: centerScale.value }],
  }));

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: pulseOpacity.value,
    transform: [{ scale: 1 + pulseOpacity.value * 0.15 }],
  }));

  const handleTap = useCallback(() => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    centerScale.value = withSequence(
      withSpring(0.9, { damping: 20, stiffness: 500 }),
      withSpring(1, { damping: 15, stiffness: 400 })
    );

    const beadAngle = 360 / BEAD_COUNT;
    rotation.value = withSpring(rotation.value + beadAngle, {
      damping: 18,
      stiffness: 120,
      mass: 0.8,
    });

    const next = countRef.current + 1;
    const target = Math.max(1, selectedDhikr.target);

    if (next >= target) {
      countRef.current = 0;
      setCount(0);
      setRounds(r => r + 1);
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      pulseOpacity.value = withSequence(
        withTiming(1, { duration: 150 }),
        withTiming(0, { duration: 600, easing: Easing.out(Easing.ease) })
      );
    } else {
      countRef.current = next;
      setCount(next);
    }
  }, [selectedDhikr, centerScale, rotation, pulseOpacity]);

  const handleReset = () => {
    countRef.current = 0;
    setCount(0);
    setRounds(0);
    rotation.value = withTiming(0, { duration: 500 });
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleSelectDhikr = (dhikr: Dhikr) => {
    setSelectedDhikr(dhikr);
    countRef.current = 0;
    setCount(0);
    setRounds(0);
    rotation.value = withTiming(0, { duration: 300 });
    setShowPicker(false);
  };

  const handleAddCustom = () => {
    if (!customName.trim()) {
      Alert.alert(t('error'), t('enterDhikrName'));
      return;
    }
    const target = Math.max(1, parseInt(customTarget, 10) || 33);
    const newDhikr: Dhikr = {
      id: `custom_${Date.now()}`,
      arabic: customArabic.trim(),
      turkish: customName.trim(),
      target,
      isCustom: true,
    };
    saveCustomDhikrs([...customDhikrs, newDhikr]);
    setCustomName('');
    setCustomArabic('');
    setCustomTarget('33');
    setShowAddCustom(false);
    setSelectedDhikr(newDhikr);
    countRef.current = 0;
    setCount(0);
    setRounds(0);
    rotation.value = withTiming(0, { duration: 300 });
  };

  const progress = count / selectedDhikr.target;
  const allDhikrs = [...PRESET_DHIKRS, ...customDhikrs];

  const beads = Array.from({ length: BEAD_COUNT }).map((_, i) => {
    const angle = (i / BEAD_COUNT) * 2 * Math.PI - Math.PI / 2;
    const x = RING_RADIUS * Math.cos(angle);
    const y = RING_RADIUS * Math.sin(angle);
    const isActive = i < (count % BEAD_COUNT);
    return { x, y, isActive, index: i };
  });

  const imameAngle = -Math.PI / 2;
  const imameX = (RING_RADIUS + 22) * Math.cos(imameAngle);
  const imameY = (RING_RADIUS + 22) * Math.sin(imameAngle);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTop + 8 }]}>
        <Text style={[styles.title, { color: colors.text }]}>{t('tasbih')}</Text>
        <ThemeToggleButton />
      </View>

      <View style={styles.dhikrSelector}>
        <Pressable
          style={[styles.dhikrBtn, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
          onPress={() => setShowPicker(true)}
        >
          <View style={styles.dhikrBtnInner}>
            {selectedDhikr.arabic ? (
              <Text style={[styles.dhikrBtnArabic, { color: colors.primary }]}>{selectedDhikr.arabic}</Text>
            ) : null}
            <Text style={[styles.dhikrBtnName, { color: colors.text }]}>{selectedDhikr.turkish}</Text>
          </View>
          <View style={[styles.dhikrBtnTarget, { backgroundColor: colors.primaryLight }]}>
            <Text style={[styles.dhikrBtnTargetText, { color: colors.primary }]}>{selectedDhikr.target}</Text>
          </View>
          <Ionicons name="chevron-down" size={18} color={colors.textTertiary} />
        </Pressable>
      </View>

      <View style={[styles.mainArea, { paddingBottom: insets.bottom + tabBarHeight }]}>
        <View style={styles.statsRow}>
          <View style={[
            styles.statCard,
            { backgroundColor: colors.card, borderColor: colors.cardBorder },
            resolvedMode === 'light' && { shadowColor: colors.cardShadow, shadowOpacity: 1, shadowOffset: { width: 0, height: 2 }, shadowRadius: 6, elevation: 3 },
          ]}>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t('count')}</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>{count}/{selectedDhikr.target}</Text>
          </View>
          <View style={[
            styles.statCard,
            { backgroundColor: colors.card, borderColor: colors.cardBorder },
            resolvedMode === 'light' && { shadowColor: colors.cardShadow, shadowOpacity: 1, shadowOffset: { width: 0, height: 2 }, shadowRadius: 6, elevation: 3 },
          ]}>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t('round')}</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>{rounds}</Text>
          </View>
        </View>

        <View style={styles.counterContainer}>
          <Animated.View style={[styles.pulseRing, { borderColor: colors.primary }, pulseStyle]} />

          <Animated.View style={[styles.beadRing, animatedRingStyle]}>
            {beads.map((bead) => (
              <View
                key={bead.index}
                style={[
                  styles.beadDot,
                  {
                    left: RING_RADIUS + bead.x - BEAD_SIZE / 2,
                    top: RING_RADIUS + bead.y - BEAD_SIZE / 2,
                    backgroundColor: bead.isActive ? colors.primary : colors.border,
                    width: BEAD_SIZE,
                    height: BEAD_SIZE,
                    borderRadius: BEAD_SIZE / 2,
                    borderColor: bead.isActive ? colors.primary : colors.cardBorder,
                    shadowColor: bead.isActive ? colors.primary : 'transparent',
                    shadowOpacity: bead.isActive ? 0.6 : 0,
                    shadowRadius: bead.isActive ? 6 : 0,
                    shadowOffset: { width: 0, height: 0 },
                    elevation: bead.isActive ? 4 : 0,
                  },
                ]}
              />
            ))}
            <View
              style={[
                styles.imame,
                {
                  left: RING_RADIUS + imameX - 10,
                  top: RING_RADIUS + imameY - 10,
                  backgroundColor: colors.accent,
                },
              ]}
            />
          </Animated.View>

          <Pressable onPress={handleTap} style={styles.centerWrapper}>
            <Animated.View style={[styles.centerBead, { backgroundColor: colors.primary }, animatedCenterStyle]}>
              <Text style={styles.centerCount}>{count}</Text>
              <Text style={styles.centerPercent}>{Math.round(progress * 100)}%</Text>
            </Animated.View>
          </Pressable>
        </View>

        <Text style={[styles.tapHint, { color: colors.textTertiary }]}>{t('tapToCount')}</Text>

        <Pressable
          style={[styles.resetBtn, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
          onPress={handleReset}
        >
          <Ionicons name="refresh" size={18} color={colors.primary} />
          <Text style={[styles.resetText, { color: colors.primary }]}>{t('reset')}</Text>
        </Pressable>
      </View>

      <Modal visible={showPicker} transparent animationType="slide">
        <Pressable style={styles.modalOverlay} onPress={() => setShowPicker(false)}>
          <Pressable style={[styles.modalContent, { backgroundColor: colors.surface }]} onPress={e => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>{t('selectDhikr')}</Text>
              <Pressable
                style={[styles.addBtn, { backgroundColor: colors.primaryLight }]}
                onPress={() => { setShowPicker(false); setShowAddCustom(true); }}
              >
                <Ionicons name="add" size={18} color={colors.primary} />
                <Text style={[styles.addBtnText, { color: colors.primary }]}>{t('add')}</Text>
              </Pressable>
            </View>
            <FlatList
              data={allDhikrs}
              keyExtractor={item => item.id}
              renderItem={({ item }) => (
                <Pressable
                  style={[styles.dhikrItem, {
                    borderBottomColor: colors.border,
                    backgroundColor: selectedDhikr.id === item.id ? colors.primaryLight : 'transparent',
                  }]}
                  onPress={() => handleSelectDhikr(item)}
                >
                  <View style={styles.dhikrItemLeft}>
                    {item.arabic ? (
                      <Text style={[styles.dhikrItemArabic, { color: colors.primary }]}>{item.arabic}</Text>
                    ) : null}
                    <Text style={[styles.dhikrItemName, { color: colors.text }]}>{item.turkish}</Text>
                    {item.isCustom && (
                      <Text style={[styles.customBadge, { color: colors.textTertiary }]}>{t('custom')}</Text>
                    )}
                  </View>
                  <View style={styles.dhikrItemRight}>
                    <View style={[styles.targetBadge, { backgroundColor: colors.primaryLight }]}>
                      <Text style={[styles.targetBadgeText, { color: colors.primary }]}>{item.target}</Text>
                    </View>
                    {item.isCustom && (
                      <Pressable onPress={() => {
                        const next = customDhikrs.filter(d => d.id !== item.id);
                        saveCustomDhikrs(next);
                        if (selectedDhikr.id === item.id) {
                          setSelectedDhikr(PRESET_DHIKRS[0]);
                          countRef.current = 0;
                          setCount(0);
                          setRounds(0);
                          rotation.value = withTiming(0, { duration: 300 });
                        }
                      }}>
                        <Ionicons name="trash-outline" size={18} color={colors.error} />
                      </Pressable>
                    )}
                    {selectedDhikr.id === item.id && (
                      <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                    )}
                  </View>
                </Pressable>
              )}
              scrollEnabled={!!allDhikrs.length}
            />
          </Pressable>
        </Pressable>
      </Modal>

      {showAddCustom && (
        <View style={[styles.addCustomOverlay, { backgroundColor: colors.background }]}>
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <ScrollView style={styles.addCustomScroll} contentContainerStyle={styles.addCustomContent} keyboardShouldPersistTaps="handled">
              <Text style={[styles.addCustomTitle, { color: colors.text }]}>{t('newDhikrTitle')}</Text>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t('dhikrName')}</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.surfaceSecondary, color: colors.text, borderColor: colors.border }]}
                placeholder={t('exampleDhikr')}
                placeholderTextColor={colors.textTertiary}
                value={customName}
                onChangeText={setCustomName}
                autoFocus
              />
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t('arabicOptional')}</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.surfaceSecondary, color: colors.text, borderColor: colors.border, fontFamily: 'Amiri_400Regular', fontSize: 18, textAlign: 'right' }]}
                placeholder="..."
                placeholderTextColor={colors.textTertiary}
                value={customArabic}
                onChangeText={setCustomArabic}
              />
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t('customTarget')}</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.surfaceSecondary, color: colors.text, borderColor: colors.border }]}
                placeholder="33"
                placeholderTextColor={colors.textTertiary}
                value={customTarget}
                onChangeText={setCustomTarget}
                keyboardType="number-pad"
              />
              <View style={styles.addCustomActions}>
                <Pressable
                  style={[styles.addCustomBtn, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
                  onPress={() => setShowAddCustom(false)}
                >
                  <Text style={[styles.addCustomBtnText, { color: colors.textSecondary }]}>{t('cancel')}</Text>
                </Pressable>
                <Pressable
                  style={[styles.addCustomBtn, { backgroundColor: colors.primary, borderColor: colors.primary }]}
                  onPress={handleAddCustom}
                >
                  <Text style={[styles.addCustomBtnText, { color: '#fff' }]}>{t('save')}</Text>
                </Pressable>
              </View>
            </ScrollView>
          </TouchableWithoutFeedback>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: 26, fontFamily: 'Inter_700Bold' },
  dhikrSelector: { paddingHorizontal: 20, marginBottom: 8 },
  dhikrBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
  },
  dhikrBtnInner: { flex: 1 },
  dhikrBtnArabic: { fontSize: 18, fontFamily: 'Amiri_700Bold', textAlign: 'right', marginBottom: 2 },
  dhikrBtnName: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  dhikrBtnTarget: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  dhikrBtnTargetText: { fontSize: 14, fontFamily: 'Inter_700Bold' },
  mainArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  statCard: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  statLabel: { fontSize: 11, fontFamily: 'Inter_500Medium', textTransform: 'uppercase', letterSpacing: 0.6 },
  statValue: { fontSize: 22, fontFamily: 'Inter_700Bold', marginTop: 2 },
  counterContainer: {
    width: RING_RADIUS * 2 + BEAD_SIZE + 44,
    height: RING_RADIUS * 2 + BEAD_SIZE + 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  pulseRing: {
    position: 'absolute',
    width: RING_RADIUS * 2 + BEAD_SIZE + 20,
    height: RING_RADIUS * 2 + BEAD_SIZE + 20,
    borderRadius: (RING_RADIUS * 2 + BEAD_SIZE + 20) / 2,
    borderWidth: 4,
  },
  beadRing: {
    position: 'absolute',
    width: RING_RADIUS * 2,
    height: RING_RADIUS * 2,
  },
  beadDot: {
    position: 'absolute',
    borderWidth: 1.5,
  },
  imame: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  centerWrapper: {
    width: 130,
    height: 130,
    borderRadius: 65,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBead: {
    width: 130,
    height: 130,
    borderRadius: 65,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.40,
    shadowRadius: 20,
    elevation: 16,
  },
  centerCount: { fontSize: 46, fontFamily: 'Inter_700Bold', color: '#fff' },
  centerPercent: { fontSize: 13, fontFamily: 'Inter_500Medium', color: 'rgba(255,255,255,0.7)' },
  tapHint: { fontSize: 13, fontFamily: 'Inter_400Regular', marginTop: 8, textAlign: 'center' },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 12,
  },
  resetText: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '75%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontFamily: 'Inter_700Bold' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  addBtnText: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  dhikrItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderRadius: 8,
    marginBottom: 2,
  },
  dhikrItemLeft: { flex: 1 },
  dhikrItemArabic: { fontSize: 20, fontFamily: 'Amiri_400Regular', textAlign: 'right' },
  dhikrItemName: { fontSize: 15, fontFamily: 'Inter_600SemiBold', marginTop: 2 },
  customBadge: { fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 2 },
  dhikrItemRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  targetBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  targetBadgeText: { fontSize: 13, fontFamily: 'Inter_700Bold' },
  fieldLabel: { fontSize: 13, fontFamily: 'Inter_600SemiBold', marginBottom: 6, marginTop: 14 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
  },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 20 },
  modalBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  modalBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  addCustomOverlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    zIndex: 100,
  },
  addCustomScroll: { flex: 1 },
  addCustomContent: { padding: 24, paddingTop: 80 },
  addCustomTitle: { fontSize: 22, fontFamily: 'Inter_700Bold', marginBottom: 16, textAlign: 'center' },
  addCustomActions: { flexDirection: 'row', gap: 10, marginTop: 24 },
  addCustomBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  addCustomBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
});

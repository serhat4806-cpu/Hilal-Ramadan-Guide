import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, TextInput, Platform, Alert, Keyboard, TouchableWithoutFeedback } from 'react-native';
import { WEB_HEADER_OFFSET } from '@/constants/layout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logError } from '@/lib/logger';
import * as Haptics from 'expo-haptics';
import * as Crypto from 'expo-crypto';
import Animated, { useSharedValue, useAnimatedStyle, withSequence, withSpring } from 'react-native-reanimated';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';

interface Dhikr {
  id: string;
  name: string;
  target: number;
  count: number;
}

const DEFAULT_IDS = new Set(['d1', 'd2', 'd3', 'd4', 'd5', 'd6']);

const defaultDhikrs: Dhikr[] = [
  { id: 'd1', name: 'SubhanAllah', target: 33, count: 0 },
  { id: 'd2', name: 'Alhamdulillah', target: 33, count: 0 },
  { id: 'd3', name: 'AllahuAkbar', target: 33, count: 0 },
  { id: 'd4', name: 'La ilahe illallah', target: 100, count: 0 },
  { id: 'd5', name: 'Estağfirullah', target: 100, count: 0 },
  { id: 'd6', name: 'Salavat', target: 100, count: 0 },
];

function confirmDelete(
  title: string,
  message: string,
  cancelLabel: string,
  deleteLabel: string,
  onConfirm: () => void,
) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n${message}`)) onConfirm();
  } else {
    Alert.alert(title, message, [
      { text: cancelLabel, style: 'cancel' },
      { text: deleteLabel, style: 'destructive', onPress: onConfirm },
    ]);
  }
}

function DhikrCard({ item, onTap, onReset, onEdit, onDelete, isCustom, customLabel, colors }: {
  item: Dhikr; onTap: () => void; onReset: () => void;
  onEdit: () => void; onDelete: () => void; isCustom: boolean; customLabel: string; colors: typeof import('@/constants/colors').default.light;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const progress = Math.min(item.count / item.target, 1);

  const handleTap = () => {
    scale.value = withSequence(
      withSpring(0.95, { damping: 15, stiffness: 400 }),
      withSpring(1, { damping: 15, stiffness: 400 })
    );
    onTap();
  };

  return (
    <Animated.View style={animStyle}>
      <View style={[styles.dhikrCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        {isCustom && (
          <View style={styles.dhikrActionBar}>
            <View style={[styles.customBadge, { backgroundColor: colors.surfaceSecondary }]}>
              <Text style={[styles.customBadgeText, { color: colors.textTertiary }]}>{customLabel}</Text>
            </View>
            <View style={styles.dhikrActionBtns}>
              <Pressable onPress={onEdit} style={styles.actionIconBtn}>
                <Ionicons name="create-outline" size={16} color={colors.primary} />
              </Pressable>
              <Pressable onPress={onDelete} style={styles.actionIconBtn}>
                <Ionicons name="trash-outline" size={16} color={colors.error} />
              </Pressable>
            </View>
          </View>
        )}
        <Pressable onPress={handleTap}>
          <View style={styles.dhikrHeader}>
            <Text style={[styles.dhikrName, { color: colors.text }]}>{item.name}</Text>
            <Pressable onPress={onReset}>
              <Ionicons name="refresh-outline" size={18} color={colors.textTertiary} />
            </Pressable>
          </View>
          <View style={styles.dhikrProgress}>
            <View style={[styles.progressBg, { backgroundColor: colors.surfaceSecondary }]}>
              <View style={[styles.progressFill, { backgroundColor: colors.primary, width: `${progress * 100}%` }]} />
            </View>
            <Text style={[styles.dhikrCount, { color: colors.text }]}>
              {item.count}/{item.target}
            </Text>
          </View>
        </Pressable>
      </View>
    </Animated.View>
  );
}

export default function ZikirScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const [dhikrs, setDhikrs] = useState<Dhikr[]>(defaultDhikrs);
  const dhikrsRef = useRef<Dhikr[]>(defaultDhikrs);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingDhikr, setEditingDhikr] = useState<Dhikr | null>(null);
  const [newName, setNewName] = useState('');
  const [newTarget, setNewTarget] = useState('33');

  const webTop = WEB_HEADER_OFFSET;

  useEffect(() => {
    AsyncStorage.getItem('dhikrs').then(data => {
      if (data) {
        try {
          const parsed: Dhikr[] = JSON.parse(data);
          dhikrsRef.current = parsed;
          setDhikrs(parsed);
        } catch (e) { logError('Zikir:parse', e); }
      }
    }).catch(e => logError('Zikir:load', e));
  }, []);

  const saveDhikrs = (updated: Dhikr[]) => {
    dhikrsRef.current = updated;
    setDhikrs(updated);
    AsyncStorage.setItem('dhikrs', JSON.stringify(updated)).catch(e => logError('Zikir:save', e));
  };

  const handleTap = useCallback((id: string) => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const updated = dhikrsRef.current.map(d => d.id === id ? { ...d, count: d.count + 1 } : d);
    dhikrsRef.current = updated;
    setDhikrs(updated);
    const item = updated.find(d => d.id === id);
    if (item && item.count >= item.target && Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    AsyncStorage.setItem('dhikrs', JSON.stringify(updated)).catch(e => logError('Zikir:saveTap', e));
  }, []);

  const handleReset = useCallback((id: string) => {
    const updated = dhikrsRef.current.map(d => d.id === id ? { ...d, count: 0 } : d);
    dhikrsRef.current = updated;
    setDhikrs(updated);
    AsyncStorage.setItem('dhikrs', JSON.stringify(updated)).catch(e => logError('Zikir:saveReset', e));
  }, []);

  const handleAdd = () => {
    if (!newName.trim()) return;
    const newDhikr: Dhikr = {
      id: Crypto.randomUUID(),
      name: newName.trim(),
      target: Math.max(1, parseInt(newTarget) || 33),
      count: 0,
    };
    const updated = [...dhikrs, newDhikr];
    saveDhikrs(updated);
    setNewName('');
    setNewTarget('33');
    setShowAddModal(false);
  };

  const handleEditSave = () => {
    if (!editingDhikr || !newName.trim()) return;
    const updated = dhikrs.map(d => d.id === editingDhikr.id ? {
      ...d,
      name: newName.trim(),
      target: Math.max(1, parseInt(newTarget) || 33),
    } : d);
    saveDhikrs(updated);
    setEditingDhikr(null);
    setNewName('');
    setNewTarget('33');
    setShowAddModal(false);
  };

  const openEdit = (item: Dhikr) => {
    setEditingDhikr(item);
    setNewName(item.name);
    setNewTarget(String(item.target));
    setShowAddModal(true);
  };

  const handleDelete = (item: Dhikr) => {
    confirmDelete(
      t('deleteConfirmTitle'),
      `"${item.name}"`,
      t('cancel'),
      t('delete'),
      () => {
        const updated = dhikrs.filter(d => d.id !== item.id);
        saveDhikrs(updated);
      }
    );
  };

  const closeModal = () => {
    setShowAddModal(false);
    setEditingDhikr(null);
    setNewName('');
    setNewTarget('33');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTop + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>{t('dhikr')}</Text>
        <Pressable onPress={() => { setEditingDhikr(null); setNewName(''); setNewTarget('33'); setShowAddModal(true); }}>
          <Ionicons name="add-circle" size={26} color={colors.primary} />
        </Pressable>
      </View>

      {showAddModal ? (
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={[styles.formContainer, { backgroundColor: colors.background }]}>
            <Text style={[styles.formTitle, { color: colors.text }]}>
              {editingDhikr ? t('edit') : t('addDhikr')}
            </Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surfaceSecondary, color: colors.text, borderColor: colors.border }]}
              placeholder={t('title')}
              placeholderTextColor={colors.textTertiary}
              value={newName}
              onChangeText={setNewName}
              autoFocus
            />
            <TextInput
              style={[styles.input, { backgroundColor: colors.surfaceSecondary, color: colors.text, borderColor: colors.border }]}
              placeholder={t('target')}
              placeholderTextColor={colors.textTertiary}
              value={newTarget}
              onChangeText={setNewTarget}
              keyboardType="numeric"
            />
            <View style={styles.formActions}>
              <Pressable
                style={[styles.formBtn, { backgroundColor: colors.surfaceSecondary }]}
                onPress={closeModal}
              >
                <Text style={[styles.formBtnText, { color: colors.text }]}>{t('cancel')}</Text>
              </Pressable>
              <Pressable
                style={[styles.formBtn, { backgroundColor: colors.primary }]}
                onPress={editingDhikr ? handleEditSave : handleAdd}
              >
                <Text style={[styles.formBtnText, { color: '#fff' }]}>{t('save')}</Text>
              </Pressable>
            </View>
          </View>
        </TouchableWithoutFeedback>
      ) : (
        <FlatList
          data={dhikrs}
          renderItem={({ item }) => (
            <DhikrCard
              item={item}
              onTap={() => handleTap(item.id)}
              onReset={() => handleReset(item.id)}
              onEdit={() => openEdit(item)}
              onDelete={() => handleDelete(item)}
              isCustom={!DEFAULT_IDS.has(item.id)}
              customLabel={t('custom')}
              colors={colors}
            />
          )}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!!dhikrs.length}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  backBtn: { padding: 4 },
  title: { flex: 1, fontSize: 24, fontFamily: 'Inter_700Bold', textAlign: 'center' },
  list: { paddingHorizontal: 16, paddingBottom: 40, gap: 10 },
  dhikrCard: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  dhikrActionBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  dhikrActionBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionIconBtn: {
    padding: 6,
  },
  dhikrHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  dhikrName: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  customBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  customBadgeText: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
  },
  dhikrProgress: { gap: 6 },
  progressBg: { height: 8, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  dhikrCount: { fontSize: 13, fontFamily: 'Inter_500Medium', textAlign: 'right' },
  formContainer: { flex: 1, paddingHorizontal: 20, paddingTop: 20 },
  formTitle: { fontSize: 20, fontFamily: 'Inter_700Bold', marginBottom: 20, textAlign: 'center' },
  input: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    marginBottom: 12,
  },
  formActions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  formBtn: { flex: 1, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  formBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
});

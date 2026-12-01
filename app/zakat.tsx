import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Alert, KeyboardTypeOptions } from 'react-native';
import { WEB_HEADER_OFFSET } from '@/constants/layout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { ThemeToggleButton } from '@/components/ThemeToggleButton';

interface ThemeColors {
  text: string;
  textSecondary: string;
  textTertiary: string;
  border: string;
  [key: string]: string;
}

interface InputRowProps {
  label: string;
  value: string;
  onChange: (text: string) => void;
  colors: ThemeColors;
  placeholder: string;
  keyboardType?: KeyboardTypeOptions;
}

interface DividerProps {
  colors: ThemeColors;
}

interface ResultRowProps {
  label: string;
  value: string;
  colors: ThemeColors;
}

type CalcMode = 'zakat' | 'fitra';

export default function ZakatScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { t, language } = useLanguage();
  const webTop = WEB_HEADER_OFFSET;
  const currencyPrefix = language === 'tr' ? '₺' : '';

  const [mode, setMode] = useState<CalcMode>('zakat');

  const [goldPrice, setGoldPrice] = useState('');
  const [silverPrice, setSilverPrice] = useState('');
  const [cash, setCash] = useState('');
  const [gold, setGold] = useState('');
  const [silver, setSilver] = useState('');
  const [stocks, setStocks] = useState('');
  const [debt, setDebt] = useState('');
  const [zakatResult, setZakatResult] = useState<{
    total: number;
    nisabGold: number;
    nisabSilver: number;
    zakat: number;
    meetsNisab: boolean;
  } | null>(null);

  const [wheatPrice, setWheatPrice] = useState('');
  const [peopleCount, setPeopleCount] = useState('1');
  const [fitraResult, setFitraResult] = useState<{
    perPerson: number;
    total: number;
  } | null>(null);

  const calculateZakat = () => {
    const gPrice = Math.max(0, parseFloat(goldPrice) || 0);
    const sPrice = Math.max(0, parseFloat(silverPrice) || 0);
    const cashVal = Math.max(0, parseFloat(cash) || 0);
    const goldVal = Math.max(0, parseFloat(gold) || 0);
    const silverVal = Math.max(0, parseFloat(silver) || 0);
    const stockVal = Math.max(0, parseFloat(stocks) || 0);
    const debtVal = Math.max(0, parseFloat(debt) || 0);

    if (!gPrice && !sPrice) {
      Alert.alert(t('warning'), t('enterGoldOrSilverPrice'));
      return;
    }

    const NISAB_GOLD_GRAM = 80.18;
    const NISAB_SILVER_GRAM = 561;

    const nisabGold = gPrice * NISAB_GOLD_GRAM;
    const nisabSilver = sPrice * NISAB_SILVER_GRAM;

    const totalWealth = cashVal + (goldVal * gPrice) + (silverVal * sPrice) + stockVal - debtVal;
    const nisab = sPrice > 0 ? nisabSilver : nisabGold;
    const meetsNisab = totalWealth >= nisab;
    const zakat = meetsNisab ? totalWealth * 0.025 : 0;

    setZakatResult({ total: totalWealth, nisabGold, nisabSilver, zakat, meetsNisab });
  };

  const calculateFitra = () => {
    const wPrice = Math.max(0, parseFloat(wheatPrice) || 0);
    const count = Math.max(1, parseInt(peopleCount) || 1);
    if (!wPrice) {
      Alert.alert(t('warning'), t('enterWheatPrice'));
      return;
    }
    const FITRA_KG = 2.5;
    const perPerson = wPrice * FITRA_KG;
    const total = perPerson * count;
    setFitraResult({ perPerson, total });
  };

  const fmt = (n: number) =>
    `${currencyPrefix}${n.toLocaleString(language === 'tr' ? 'tr-TR' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTop + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>{t('zakatFitra')}</Text>
        <ThemeToggleButton />
      </View>

      <View style={[styles.modeToggle, { backgroundColor: colors.surfaceSecondary }]}>
        <Pressable
          style={[styles.modeBtn, mode === 'zakat' && { backgroundColor: colors.primary }]}
          onPress={() => { setMode('zakat'); setZakatResult(null); }}
        >
          <Text style={[styles.modeBtnText, { color: mode === 'zakat' ? '#fff' : colors.textSecondary }]}>{t('zakat')}</Text>
        </Pressable>
        <Pressable
          style={[styles.modeBtn, mode === 'fitra' && { backgroundColor: colors.primary }]}
          onPress={() => { setMode('fitra'); setFitraResult(null); }}
        >
          <Text style={[styles.modeBtnText, { color: mode === 'fitra' ? '#fff' : colors.textSecondary }]}>{t('fitra')}</Text>
        </Pressable>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {mode === 'zakat' ? (
          <>
            <View style={[styles.infoBox, { backgroundColor: colors.primaryLight }]}>
              <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
              <Text style={[styles.infoText, { color: colors.primary }]}>
                {t('zakatInfo')}
              </Text>
            </View>

            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t('prices')}</Text>
            <View style={[styles.inputCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <InputRow label={t('goldPriceTL')} value={goldPrice} onChange={setGoldPrice} colors={colors} placeholder="3500" />
              <Divider colors={colors} />
              <InputRow label={t('silverPriceTL')} value={silverPrice} onChange={setSilverPrice} colors={colors} placeholder="45" />
            </View>

            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t('wealth')}</Text>
            <View style={[styles.inputCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <InputRow label={t('cashTL')} value={cash} onChange={setCash} colors={colors} placeholder="0" />
              <Divider colors={colors} />
              <InputRow label={t('goldGram')} value={gold} onChange={setGold} colors={colors} placeholder="0" />
              <Divider colors={colors} />
              <InputRow label={t('silverGram')} value={silver} onChange={setSilver} colors={colors} placeholder="0" />
              <Divider colors={colors} />
              <InputRow label={t('stockInvestment')} value={stocks} onChange={setStocks} colors={colors} placeholder="0" />
              <Divider colors={colors} />
              <InputRow label={t('debtTL')} value={debt} onChange={setDebt} colors={colors} placeholder="0" />
            </View>

            <Pressable
              style={[styles.calcBtn, { backgroundColor: colors.primary }]}
              onPress={calculateZakat}
            >
              <Text style={styles.calcBtnText}>{t('calculateZakatBtn')}</Text>
            </Pressable>

            {zakatResult && (
              <View style={[styles.resultCard, { backgroundColor: colors.card, borderColor: zakatResult.meetsNisab ? colors.primary : colors.cardBorder }]}>
                <View style={styles.resultHeader}>
                  <Ionicons
                    name={zakatResult.meetsNisab ? 'checkmark-circle' : 'close-circle'}
                    size={24}
                    color={zakatResult.meetsNisab ? colors.primary : colors.error}
                  />
                  <Text style={[styles.resultTitle, { color: colors.text }]}>
                    {zakatResult.meetsNisab ? t('nisabReached') : t('nisabNotReached')}
                  </Text>
                </View>
                <ResultRow label={t('totalWealth')} value={fmt(zakatResult.total)} colors={colors} />
                <ResultRow label={t('nisabGoldLabel')} value={fmt(zakatResult.nisabGold)} colors={colors} />
                <ResultRow label={t('nisabSilverLabel')} value={fmt(zakatResult.nisabSilver)} colors={colors} />
                <View style={[styles.zakatHighlight, { backgroundColor: colors.primaryLight }]}>
                  <Text style={[styles.zakatHighlightLabel, { color: colors.primary }]}>{t('zakatPayable')}</Text>
                  <Text style={[styles.zakatHighlightValue, { color: colors.primary }]}>{fmt(zakatResult.zakat)}</Text>
                </View>
              </View>
            )}
          </>
        ) : (
          <>
            <View style={[styles.infoBox, { backgroundColor: colors.primaryLight }]}>
              <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
              <Text style={[styles.infoText, { color: colors.primary }]}>
                {t('fitraInfo')}
              </Text>
            </View>

            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t('priceAndPeople')}</Text>
            <View style={[styles.inputCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <InputRow label={t('wheatPriceTL')} value={wheatPrice} onChange={setWheatPrice} colors={colors} placeholder="30" />
              <Divider colors={colors} />
              <InputRow label={t('peopleCountLabel')} value={peopleCount} onChange={setPeopleCount} colors={colors} placeholder="1" keyboardType="number-pad" />
            </View>

            <Pressable
              style={[styles.calcBtn, { backgroundColor: colors.primary }]}
              onPress={calculateFitra}
            >
              <Text style={styles.calcBtnText}>{t('calculateFitraBtn')}</Text>
            </Pressable>

            {fitraResult && (
              <View style={[styles.resultCard, { backgroundColor: colors.card, borderColor: colors.primary }]}>
                <ResultRow label={t('fitraPerPersonLabel')} value={fmt(fitraResult.perPerson)} colors={colors} />
                <View style={[styles.zakatHighlight, { backgroundColor: colors.primaryLight }]}>
                  <Text style={[styles.zakatHighlightLabel, { color: colors.primary }]}>{t('totalFitra')} ({peopleCount} {t('person')})</Text>
                  <Text style={[styles.zakatHighlightValue, { color: colors.primary }]}>{fmt(fitraResult.total)}</Text>
                </View>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function InputRow({ label, value, onChange, colors, placeholder, keyboardType = 'decimal-pad' }: InputRowProps) {
  return (
    <View style={iStyles.row}>
      <Text style={[iStyles.label, { color: colors.text }]}>{label}</Text>
      <TextInput
        style={[iStyles.input, { color: colors.text }]}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.textTertiary}
        keyboardType={keyboardType}
      />
    </View>
  );
}

function Divider({ colors }: DividerProps) {
  return <View style={{ height: 1, backgroundColor: colors.border, marginHorizontal: 16 }} />;
}

function ResultRow({ label, value, colors }: ResultRowProps) {
  return (
    <View style={rStyles.row}>
      <Text style={[rStyles.label, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[rStyles.value, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

const iStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14 },
  label: { fontSize: 14, fontFamily: 'Inter_500Medium', flex: 1 },
  input: { fontSize: 15, fontFamily: 'Inter_600SemiBold', textAlign: 'right', minWidth: 100 },
});

const rStyles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 4 },
  label: { fontSize: 14, fontFamily: 'Inter_400Regular' },
  value: { fontSize: 15, fontFamily: 'Inter_700Bold' },
});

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
  modeToggle: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
    marginHorizontal: 20,
    marginBottom: 16,
  },
  modeBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  modeBtnText: { fontSize: 15, fontFamily: 'Inter_700Bold' },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  infoBox: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    alignItems: 'flex-start',
  },
  infoText: { flex: 1, fontSize: 13, fontFamily: 'Inter_400Regular', lineHeight: 20 },
  sectionLabel: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
    marginTop: 4,
  },
  inputCard: { borderRadius: 14, borderWidth: 1, marginBottom: 16, overflow: 'hidden' },
  calcBtn: {
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 16,
  },
  calcBtnText: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#fff' },
  resultCard: { borderRadius: 14, borderWidth: 1.5, padding: 16, gap: 4 },
  resultHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  resultTitle: { fontSize: 14, fontFamily: 'Inter_600SemiBold', flex: 1 },
  zakatHighlight: {
    borderRadius: 10,
    padding: 14,
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  zakatHighlightLabel: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  zakatHighlightValue: { fontSize: 22, fontFamily: 'Inter_700Bold' },
});

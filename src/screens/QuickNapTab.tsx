import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';
import { formatTime24 } from '../utils/alarmTime';

interface Props {
  onStartQuickNap: (minutes: number) => void;
}

const PRESETS = [
  { minutes: 10, title: 'Micro Nap', desc: 'Quick refresh without grogginess' },
  { minutes: 20, title: 'Power Nap ⚡', desc: 'Ideal energy boost' },
  { minutes: 30, title: 'Afternoon Nap', desc: 'Short deep rest' },
  { minutes: 45, title: 'Recovery Nap', desc: 'After a workout or long day' },
  { minutes: 60, title: 'One Hour', desc: 'Extended recharge' },
  { minutes: 90, title: 'Full Cycle', desc: '1 complete sleep cycle' },
];

export const QuickNapTab: React.FC<Props> = ({ onStartQuickNap }) => {
  const [customMinutes, setCustomMinutes] = useState(25);

  const previewTarget = new Date(Date.now() + customMinutes * 60 * 1000);
  const targetStr = formatTime24(previewTarget.getHours(), previewTarget.getMinutes());

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.heroCard}>
        <Ionicons name="moon-outline" size={32} color={COLORS.secondary} />
        <Text style={styles.heroTitle}>Quick-Nap Timer</Text>
        <Text style={styles.heroSub}>
          One-tap one-time alarm with a Shake mission and snooze disabled — so your power nap never
          turns into 3 hours.
        </Text>
      </View>

      <View style={styles.grid}>
        {PRESETS.map((p) => (
          <TouchableOpacity
            key={p.minutes}
            activeOpacity={0.8}
            style={styles.presetCard}
            onPress={() => onStartQuickNap(p.minutes)}
          >
            <Text style={styles.presetMin}>{p.minutes}m</Text>
            <Text style={styles.presetTitle}>{p.title}</Text>
            <Text style={styles.presetDesc}>{p.desc}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.customCard}>
        <Text style={styles.customTitle}>Custom Quick Nap</Text>
        <View style={styles.stepperRow}>
          <TouchableOpacity
            style={styles.stepBtn}
            onPress={() => setCustomMinutes((m) => Math.max(1, m - 5))}
          >
            <Text style={styles.stepBtnText}>−5</Text>
          </TouchableOpacity>
          <View style={styles.centerVal}>
            <Text style={styles.bigMin}>{customMinutes} min</Text>
            <Text style={styles.targetTime}>Rings at {targetStr}</Text>
          </View>
          <TouchableOpacity
            style={styles.stepBtn}
            onPress={() => setCustomMinutes((m) => Math.min(240, m + 5))}
          >
            <Text style={styles.stepBtnText}>+5</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.startBtn}
          onPress={() => onStartQuickNap(customMinutes)}
        >
          <Ionicons name="alarm" size={20} color={COLORS.white} />
          <Text style={styles.startBtnText}>START {customMinutes}-MINUTE NAP</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 16,
    paddingBottom: 110,
  },
  heroCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    alignItems: 'center',
    gap: 8,
  },
  heroTitle: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: '900',
  },
  heroSub: {
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 19,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  presetCard: {
    width: '48%',
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    gap: 4,
  },
  presetMin: {
    color: COLORS.secondary,
    fontSize: 28,
    fontWeight: '900',
  },
  presetTitle: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
  presetDesc: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  customCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    gap: 14,
  },
  customTitle: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepBtn: {
    width: 56,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: '800',
  },
  centerVal: {
    alignItems: 'center',
  },
  bigMin: {
    color: COLORS.white,
    fontSize: 30,
    fontWeight: '900',
  },
  targetTime: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  startBtn: {
    height: 54,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  startBtnText: {
    color: COLORS.white,
    fontWeight: '900',
    fontSize: 14,
    letterSpacing: 0.5,
  },
});

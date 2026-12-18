import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { WakeUpCheckPending } from '../types/alarm';
import { COLORS } from '../theme/colors';

interface Props {
  check: WakeUpCheckPending | null;
  onConfirmAwake: (check: WakeUpCheckPending) => void;
  onTimeoutFailed: (check: WakeUpCheckPending) => void;
}

export const WakeUpCheckModal: React.FC<Props> = ({
  check,
  onConfirmAwake,
  onTimeoutFailed,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(check?.timeoutSeconds ?? 60);

  useEffect(() => {
    if (!check) return;
    setSecondsLeft(check.timeoutSeconds);
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onTimeoutFailed(check);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [check, onTimeoutFailed]);

  if (!check) return null;

  return (
    <Modal visible animationType="fade" transparent={false} statusBarTranslucent>
      <View style={styles.container}>
        <View style={styles.badge}>
          <Ionicons name="eye-outline" size={18} color={COLORS.warning} />
          <Text style={styles.badgeText}>WAKE UP CHECK (SILENT)</Text>
        </View>

        <Text style={styles.title}>Are you really awake?</Text>
        <Text style={styles.subtitle}>
          Confirm for "{check.alarmLabel}" before the countdown ends, or your alarm will ring again
          and restart all missions!
        </Text>

        <View style={styles.timerCircle}>
          <Text style={styles.timerNum}>{secondsLeft}</Text>
          <Text style={styles.timerUnit}>seconds</Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.confirmBtn}
          onPress={() => {
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            onConfirmAwake(check);
          }}
        >
          <Ionicons name="checkmark-circle" size={28} color={COLORS.white} />
          <Text style={styles.confirmText}>YES, I'M AWAKE!</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 24,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.warningSoft,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  badgeText: {
    color: COLORS.warning,
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 1,
  },
  title: {
    color: COLORS.white,
    fontSize: 32,
    fontWeight: '900',
    textAlign: 'center',
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
  timerCircle: {
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 6,
    borderColor: COLORS.warning,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerNum: {
    color: COLORS.white,
    fontSize: 60,
    fontWeight: '900',
    lineHeight: 66,
  },
  timerUnit: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  confirmBtn: {
    width: '100%',
    height: 64,
    borderRadius: 18,
    backgroundColor: COLORS.success,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 12,
  },
  confirmText: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
});

import React, { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Accelerometer } from 'expo-sensors';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { ShakeMissionConfig, ShakeSensitivity } from '../../types/alarm';
import { COLORS } from '../../theme/colors';

interface Props {
  config: ShakeMissionConfig;
  onActivity: () => void;
  onComplete: () => void;
}

const THRESHOLDS: Record<ShakeSensitivity, number> = {
  low: 2.35, // Requires vigorous shake
  normal: 1.85,
  high: 1.45, // Sensitive
};

const SENSITIVITY_LABELS: Record<ShakeSensitivity, string> = {
  low: 'Hard',
  normal: 'Normal',
  high: 'Light',
};

export const ShakeMission: React.FC<Props> = ({ config, onActivity, onComplete }) => {
  const [shakes, setShakes] = useState(0);
  const [intensity, setIntensity] = useState(0);
  const lastShakeRef = useRef(0);
  const completedRef = useRef(false);

  const registerShake = () => {
    if (completedRef.current) return;
    onActivity();
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShakes((prev) => {
      const next = prev + 1;
      if (next >= config.targetCount && !completedRef.current) {
        completedRef.current = true;
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setTimeout(() => onComplete(), 250);
      }
      return next;
    });
  };

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const threshold = THRESHOLDS[config.sensitivity];
    Accelerometer.setUpdateInterval(60);

    const sub = Accelerometer.addListener(({ x, y, z }) => {
      const magnitude = Math.sqrt(x * x + y * y + z * z);
      const normalized = Math.min(1, Math.max(0, (magnitude - 1) / (threshold - 0.8)));
      setIntensity(normalized);

      const now = Date.now();
      if (magnitude >= threshold && now - lastShakeRef.current > 180) {
        lastShakeRef.current = now;
        registerShake();
      }
    });

    return () => {
      sub.remove();
    };
  }, [config.sensitivity, config.targetCount]);

  const remaining = Math.max(0, config.targetCount - shakes);
  const pct = Math.min(100, Math.round((shakes / config.targetCount) * 100));

  return (
    <View style={styles.container}>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>Sensitivity: {SENSITIVITY_LABELS[config.sensitivity]}</Text>
      </View>

      <View style={styles.circle}>
        <Ionicons name="phone-portrait-outline" size={44} color={COLORS.secondary} />
        <Text style={styles.remaining}>{remaining}</Text>
        <Text style={styles.subLabel}>shakes left</Text>
      </View>

      <View style={styles.barWrap}>
        <View style={styles.barTrack}>
          <View style={[styles.barFill, { width: `${pct}%` }]} />
        </View>
        <Text style={styles.pctText}>
          {shakes} / {config.targetCount} ({pct}%)
        </Text>
      </View>

      <View style={styles.meterWrap}>
        <Text style={styles.meterLabel}>Shake Force</Text>
        <View style={styles.meterTrack}>
          <View
            style={[
              styles.meterFill,
              {
                width: `${Math.round(intensity * 100)}%`,
                backgroundColor: intensity > 0.8 ? COLORS.success : COLORS.secondary,
              },
            ]}
          />
        </View>
      </View>

      {Platform.OS === 'web' && (
        <TouchableOpacity style={styles.webSimBtn} onPress={registerShake}>
          <Text style={styles.webSimText}>Simulate Shake (Web Preview)</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 22,
  },
  badge: {
    backgroundColor: 'rgba(255, 138, 61, 0.22)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  badgeText: {
    color: COLORS.secondary,
    fontWeight: '700',
    fontSize: 13,
  },
  circle: {
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    borderWidth: 5,
    borderColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  remaining: {
    color: COLORS.white,
    fontSize: 64,
    fontWeight: '900',
    lineHeight: 70,
  },
  subLabel: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  barWrap: {
    width: '100%',
    gap: 8,
  },
  barTrack: {
    height: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: COLORS.secondary,
  },
  pctText: {
    color: COLORS.white,
    textAlign: 'center',
    fontWeight: '700',
    fontSize: 14,
  },
  meterWrap: {
    width: '80%',
    gap: 6,
  },
  meterLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
  },
  meterTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
  meterFill: {
    height: '100%',
  },
  webSimBtn: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 14,
  },
  webSimText: {
    color: COLORS.white,
    fontWeight: '800',
  },
});

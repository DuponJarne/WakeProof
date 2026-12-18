import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { MathMissionConfig } from '../../types/alarm';
import { generateMathSet, MATH_DIFFICULTY_LABELS } from '../../utils/mathGenerator';
import { COLORS } from '../../theme/colors';

interface Props {
  config: MathMissionConfig;
  onActivity: () => void;
  onComplete: () => void;
}

export const MathMission: React.FC<Props> = ({ config, onActivity, onComplete }) => {
  const problems = useMemo(
    () => generateMathSet(config.difficulty, config.count),
    [config.difficulty, config.count]
  );
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [status, setStatus] = useState<'idle' | 'wrong' | 'correct'>('idle');

  const current = problems[index];
  const diffMeta = MATH_DIFFICULTY_LABELS[config.difficulty];
  const progress = index / problems.length;

  const handleDigit = (digit: string) => {
    onActivity();
    if (input.length >= 7) return;
    setStatus('idle');
    setInput((prev) => prev + digit);
    void Haptics.selectionAsync();
  };

  const handleToggleSign = () => {
    onActivity();
    setStatus('idle');
    setInput((prev) => (prev.startsWith('-') ? prev.slice(1) : `-${prev}`));
  };

  const handleBackspace = () => {
    onActivity();
    setStatus('idle');
    setInput((prev) => prev.slice(0, -1));
  };

  const handleSubmit = () => {
    onActivity();
    if (!input.trim()) return;
    const parsed = Number(input);
    if (parsed === current.answer) {
      setStatus('correct');
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTimeout(() => {
        if (index + 1 >= problems.length) {
          onComplete();
        } else {
          setIndex((i) => i + 1);
          setInput('');
          setStatus('idle');
        }
      }, 220);
    } else {
      setStatus('wrong');
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setInput('');
    }
  };

  const keys = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['±', '0', '⌫'],
  ];

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={[styles.badge, { backgroundColor: `${diffMeta.color}28` }]}>
          <Text style={[styles.badgeText, { color: diffMeta.color }]}>{diffMeta.label}</Text>
        </View>
        <Text style={styles.counter}>
          Problem {index + 1} / {problems.length}
        </Text>
      </View>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
      </View>

      <View style={styles.problemBox}>
        <Text style={styles.expression} adjustsFontSizeToFit numberOfLines={2}>
          {current.expression} = ?
        </Text>
        <View
          style={[
            styles.answerBox,
            status === 'wrong' && styles.answerWrong,
            status === 'correct' && styles.answerCorrect,
          ]}
        >
          <Text style={styles.answerText}>{input || 'Answer...'}</Text>
        </View>
        {status === 'wrong' && (
          <Text style={styles.errorHint}>Incorrect! Try again.</Text>
        )}
      </View>

      <View style={styles.keypad}>
        {keys.map((row, rIdx) => (
          <View key={rIdx} style={styles.keyRow}>
            {row.map((k) => (
              <TouchableOpacity
                key={k}
                activeOpacity={0.7}
                style={styles.keyBtn}
                onPress={() => {
                  if (k === '⌫') handleBackspace();
                  else if (k === '±') handleToggleSign();
                  else handleDigit(k);
                }}
              >
                <Text style={styles.keyText}>{k}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}

        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.submitBtn}
          onPress={handleSubmit}
        >
          <Ionicons name="checkmark-circle" size={24} color={COLORS.white} />
          <Text style={styles.submitText}>SUBMIT</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeText: {
    fontWeight: '700',
    fontSize: 13,
  },
  counter: {
    color: COLORS.text,
    fontWeight: '700',
    fontSize: 15,
  },
  progressTrack: {
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 999,
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
  },
  problemBox: {
    alignItems: 'center',
    marginVertical: 8,
  },
  expression: {
    color: COLORS.white,
    fontSize: 34,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 0.5,
    marginBottom: 16,
  },
  answerBox: {
    width: '85%',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 16,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
  },
  answerWrong: {
    borderColor: COLORS.danger,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
  },
  answerCorrect: {
    borderColor: COLORS.success,
    backgroundColor: 'rgba(34, 197, 94, 0.2)',
  },
  answerText: {
    color: COLORS.white,
    fontSize: 28,
    fontWeight: '700',
  },
  errorHint: {
    color: '#FCA5A5',
    marginTop: 6,
    fontWeight: '600',
    fontSize: 13,
  },
  keypad: {
    gap: 10,
    marginTop: 12,
  },
  keyRow: {
    flexDirection: 'row',
    gap: 10,
  },
  keyBtn: {
    flex: 1,
    height: 58,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: {
    color: COLORS.white,
    fontSize: 24,
    fontWeight: '700',
  },
  submitBtn: {
    height: 58,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  submitText: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 1,
  },
});

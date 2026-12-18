import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { MemoryMissionConfig } from '../../types/alarm';
import { generateMemoryTiles, MEMORY_DIFFICULTY_SPECS } from '../../utils/memoryGenerator';
import { COLORS } from '../../theme/colors';

interface Props {
  config: MemoryMissionConfig;
  onActivity: () => void;
  onComplete: () => void;
}

export const MemoryMission: React.FC<Props> = ({ config, onActivity, onComplete }) => {
  const spec = MEMORY_DIFFICULTY_SPECS[config.difficulty];
  const [round, setRound] = useState(1);
  const [phase, setPhase] = useState<'memorize' | 'recall' | 'wrong' | 'success'>('memorize');
  const [targets, setTargets] = useState<number[]>(() =>
    generateMemoryTiles(spec.gridSize, spec.tilesToMemorize)
  );
  const [selected, setSelected] = useState<number[]>([]);
  const [wrongTile, setWrongTile] = useState<number | null>(null);

  const startNewRound = useCallback(
    (nextRound: number) => {
      setRound(nextRound);
      setSelected([]);
      setWrongTile(null);
      setTargets(generateMemoryTiles(spec.gridSize, spec.tilesToMemorize));
      setPhase('memorize');
    },
    [spec.gridSize, spec.tilesToMemorize]
  );

  useEffect(() => {
    if (phase !== 'memorize') return;
    const timer = setTimeout(() => {
      setPhase('recall');
    }, spec.previewMs);
    return () => clearTimeout(timer);
  }, [phase, spec.previewMs, targets]);

  const handleTilePress = (idx: number) => {
    if (phase !== 'recall') return;
    onActivity();
    if (selected.includes(idx)) return;

    if (targets.includes(idx)) {
      const nextSelected = [...selected, idx];
      setSelected(nextSelected);
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      if (nextSelected.length === targets.length) {
        setPhase('success');
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setTimeout(() => {
          if (round >= config.rounds) {
            onComplete();
          } else {
            startNewRound(round + 1);
          }
        }, 450);
      }
    } else {
      setWrongTile(idx);
      setPhase('wrong');
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setTimeout(() => {
        // Restart same round with fresh tiles so user must actually memorize
        startNewRound(round);
      }, 750);
    }
  };

  const totalTiles = spec.gridSize * spec.gridSize;
  const tilePercent = 100 / spec.gridSize;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={[styles.badge, { backgroundColor: `${spec.color}28` }]}>
          <Text style={[styles.badgeText, { color: spec.color }]}>{spec.label}</Text>
        </View>
        <Text style={styles.counter}>
          Round {round} / {config.rounds}
        </Text>
      </View>

      <Text style={styles.prompt}>
        {phase === 'memorize' && '👀 Memorize the highlighted tiles...'}
        {phase === 'recall' &&
          `👆 Tap the ${targets.length - selected.length} remaining tile${targets.length - selected.length === 1 ? '' : 's'}`}
        {phase === 'wrong' && '❌ Missed! Watch carefully again...'}
        {phase === 'success' && '✅ Round cleared!'}
      </Text>

      <View style={styles.gridWrap}>
        <View style={styles.grid}>
          {Array.from({ length: totalTiles }, (_, idx) => {
            const isTarget = targets.includes(idx);
            const isPicked = selected.includes(idx);
            const isWrong = wrongTile === idx;
            const showHighlight =
              (phase === 'memorize' && isTarget) ||
              (phase === 'recall' && isPicked) ||
              (phase === 'success' && isTarget);

            return (
              <View
                key={idx}
                style={[styles.cellWrap, { width: `${tilePercent}%`, height: `${tilePercent}%` }]}
              >
                <TouchableOpacity
                  activeOpacity={0.75}
                  disabled={phase !== 'recall'}
                  onPress={() => handleTilePress(idx)}
                  style={[
                    styles.tile,
                    showHighlight && styles.tileHighlighted,
                    phase === 'success' && isTarget && styles.tileSuccess,
                    isWrong && styles.tileWrong,
                  ]}
                />
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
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
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 15,
  },
  prompt: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 20,
  },
  gridWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    width: '100%',
    maxWidth: 340,
    aspectRatio: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  cellWrap: {
    padding: 5,
  },
  tile: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  tileHighlighted: {
    backgroundColor: COLORS.accentPurple,
    borderColor: '#E9D5FF',
  },
  tileSuccess: {
    backgroundColor: COLORS.success,
    borderColor: '#BBF7D0',
  },
  tileWrong: {
    backgroundColor: COLORS.danger,
    borderColor: '#FECACA',
  },
});

import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useKeepAwake } from 'expo-keep-awake';
import { useVideoPlayer, VideoView } from 'expo-video';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { Alarm } from '../types/alarm';
import { AlarmAudioController } from '../services/alarmAudio';
import { COLORS, RINGING_THEMES } from '../theme/colors';
import { formatTime24 } from '../utils/alarmTime';
import { MathMission } from '../components/missions/MathMission';
import { MemoryMission } from '../components/missions/MemoryMission';
import { ShakeMission } from '../components/missions/ShakeMission';
import { PhotoMission } from '../components/missions/PhotoMission';
import { BarcodeMission } from '../components/missions/BarcodeMission';

interface Props {
  alarm: Alarm;
  isPreview?: boolean;
  snoozesUsed: number;
  onSnooze: () => void;
  onDismissComplete: () => void;
  onClosePreview?: () => void;
}

const VideoBackground: React.FC<{ uri: string }> = ({ uri }) => {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  return (
    <VideoView
      player={player}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
      nativeControls={false}
    />
  );
};

export const RingingScreen: React.FC<Props> = ({
  alarm,
  isPreview = false,
  snoozesUsed,
  onSnooze,
  onDismissComplete,
  onClosePreview,
}) => {
  useKeepAwake();

  const [phase, setPhase] = useState<'ringing' | 'mission'>('ringing');
  const [missionIndex, setMissionIndex] = useState(0);
  const [extraLoudActive, setExtraLoudActive] = useState(false);
  const [isMutedDuringMission, setIsMutedDuringMission] = useState(false);
  const [nowTime, setNowTime] = useState(() => {
    const d = new Date();
    return formatTime24(d.getHours(), d.getMinutes());
  });

  const audioRef = useRef<AlarmAudioController | null>(null);

  useEffect(() => {
    const clockTimer = setInterval(() => {
      const d = new Date();
      setNowTime(formatTime24(d.getHours(), d.getMinutes()));
    }, 1000);
    return () => clearInterval(clockTimer);
  }, []);

  useEffect(() => {
    const ctrl = new AlarmAudioController();
    audioRef.current = ctrl;
    void ctrl.start(alarm.audio, {
      onExtraLoudChange: setExtraLoudActive,
      onMuteChange: setIsMutedDuringMission,
    });

    let vibTimer: ReturnType<typeof setInterval> | null = null;
    if (alarm.audio.vibrationEnabled && Platform.OS !== 'web') {
      vibTimer = setInterval(() => {
        Vibration.vibrate(500);
      }, 1500);
    }

    return () => {
      if (vibTimer) clearInterval(vibTimer);
      Vibration.cancel();
      void ctrl.stop();
    };
  }, [alarm]);

  const theme = RINGING_THEMES[alarm.visual.themeId] ?? RINGING_THEMES.crimson;
  const missions = alarm.missions;
  const currentMission = missions[missionIndex];

  const canSnooze =
    alarm.snooze.enabled &&
    (alarm.snooze.maxSnoozes === -1 || snoozesUsed < alarm.snooze.maxSnoozes);

  const remainingSnoozes =
    alarm.snooze.maxSnoozes === -1
      ? '∞'
      : Math.max(0, alarm.snooze.maxSnoozes - snoozesUsed);

  const handleStartOrDismiss = () => {
    audioRef.current?.notifyMissionActivity();
    if (missions.length === 0) {
      void audioRef.current?.stop();
      onDismissComplete();
    } else {
      setPhase('mission');
    }
  };

  const handleMissionActivity = () => {
    audioRef.current?.notifyMissionActivity();
  };

  const handleMissionFinished = () => {
    if (missionIndex + 1 < missions.length) {
      setMissionIndex((i) => i + 1);
      audioRef.current?.notifyMissionActivity();
    } else {
      void audioRef.current?.stop();
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onDismissComplete();
    }
  };

  const handleSnoozePress = () => {
    if (!canSnooze) return;
    void audioRef.current?.stop();
    onSnooze();
  };

  const handleExitPreview = () => {
    void audioRef.current?.stop();
    onClosePreview?.();
  };

  return (
    <View style={styles.root}>
      {/* Background Layer */}
      <LinearGradient colors={theme.colors} style={StyleSheet.absoluteFill} />

      {alarm.visual.backgroundType === 'photo' && alarm.visual.photoUri && (
        <Image
          source={{ uri: alarm.visual.photoUri }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      )}

      {alarm.visual.backgroundType === 'video' && alarm.visual.videoUri && (
        <VideoBackground uri={alarm.visual.videoUri} />
      )}

      {/* Dark readability scrim */}
      <View style={styles.scrim} />

      {/* Top Status Bar */}
      <View style={styles.topBar}>
        {isPreview ? (
          <TouchableOpacity style={styles.previewPill} onPress={handleExitPreview}>
            <Ionicons name="close-circle" size={18} color={COLORS.white} />
            <Text style={styles.previewText}>PREVIEW MODE • EXIT</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.alarmPill}>
            <Ionicons name="alarm" size={16} color={COLORS.primary} />
            <Text style={styles.alarmPillText}>{alarm.label || 'WakeProof'}</Text>
          </View>
        )}

        <View style={styles.statusBadges}>
          {extraLoudActive && (
            <View style={styles.extraLoudBadge}>
              <Text style={styles.extraLoudText}>🔥 EXTRA LOUD</Text>
            </View>
          )}
          {isMutedDuringMission && (
            <View style={styles.mutedBadge}>
              <Text style={styles.mutedText}>🔇 Muted</Text>
            </View>
          )}
        </View>
      </View>

      {phase === 'ringing' ? (
        <View style={styles.ringingContent}>
          <View style={styles.clockArea}>
            <Text style={styles.clockText}>{nowTime}</Text>
            <Text style={styles.alarmTitle}>{alarm.label || 'Time to wake up!'}</Text>

            {(alarm.visual.backgroundType === 'quote' || alarm.visual.quoteText) && (
              <View style={styles.quoteBox}>
                <Text style={styles.quoteText}>"{alarm.visual.quoteText}"</Text>
              </View>
            )}

            {missions.length > 0 && (
              <View style={styles.missionCountPill}>
                <Ionicons name="shield-checkmark" size={16} color={COLORS.secondary} />
                <Text style={styles.missionCountText}>
                  {missions.length} mission{missions.length > 1 ? 's' : ''} required to dismiss
                </Text>
              </View>
            )}
          </View>

          <View style={styles.actionsArea}>
            {canSnooze ? (
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.snoozeBtn}
                onPress={handleSnoozePress}
              >
                <Ionicons name="bed-outline" size={20} color={COLORS.text} />
                <Text style={styles.snoozeText}>
                  Snooze {alarm.snooze.intervalMinutes} min ({remainingSnoozes} left)
                </Text>
              </TouchableOpacity>
            ) : (
              <Text style={styles.noSnoozeText}>🚫 Snooze disabled — get up!</Text>
            )}

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.dismissBtn}
              onPress={handleStartOrDismiss}
            >
              <Ionicons
                name={missions.length > 0 ? 'flash' : 'stop-circle'}
                size={26}
                color={COLORS.white}
              />
              <Text style={styles.dismissText}>
                {missions.length > 0
                  ? `START MISSION (1/${missions.length})`
                  : 'DISMISS ALARM'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.missionContent}>
          <View style={styles.stackHeader}>
            <Text style={styles.stackTitle}>
              Mission {missionIndex + 1} of {missions.length}
            </Text>
            <View style={styles.stackDots}>
              {missions.map((m, idx) => (
                <View
                  key={m.id}
                  style={[
                    styles.dot,
                    idx < missionIndex && styles.dotDone,
                    idx === missionIndex && styles.dotCurrent,
                  ]}
                />
              ))}
            </View>
          </View>

          {currentMission?.type === 'math' && (
            <MathMission
              key={currentMission.id}
              config={currentMission}
              onActivity={handleMissionActivity}
              onComplete={handleMissionFinished}
            />
          )}
          {currentMission?.type === 'memory' && (
            <MemoryMission
              key={currentMission.id}
              config={currentMission}
              onActivity={handleMissionActivity}
              onComplete={handleMissionFinished}
            />
          )}
          {currentMission?.type === 'shake' && (
            <ShakeMission
              key={currentMission.id}
              config={currentMission}
              onActivity={handleMissionActivity}
              onComplete={handleMissionFinished}
            />
          )}
          {currentMission?.type === 'photo' && (
            <PhotoMission
              key={currentMission.id}
              config={currentMission}
              onActivity={handleMissionActivity}
              onComplete={handleMissionFinished}
            />
          )}
          {currentMission?.type === 'barcode' && (
            <BarcodeMission
              key={currentMission.id}
              config={currentMission}
              onActivity={handleMissionActivity}
              onComplete={handleMissionFinished}
            />
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(8, 10, 16, 0.52)',
  },
  topBar: {
    paddingTop: 56,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  previewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(59, 130, 246, 0.85)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  previewText: {
    color: COLORS.white,
    fontWeight: '800',
    fontSize: 12,
  },
  alarmPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  alarmPillText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 13,
  },
  statusBadges: {
    flexDirection: 'row',
    gap: 6,
  },
  extraLoudBadge: {
    backgroundColor: COLORS.danger,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  extraLoudText: {
    color: COLORS.white,
    fontWeight: '900',
    fontSize: 11,
  },
  mutedBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  mutedText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 11,
  },
  ringingContent: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 42,
  },
  clockArea: {
    alignItems: 'center',
    gap: 14,
  },
  clockText: {
    color: COLORS.white,
    fontSize: 82,
    fontWeight: '900',
    letterSpacing: -2,
  },
  alarmTitle: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: '700',
  },
  quoteBox: {
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    marginTop: 8,
  },
  quoteText: {
    color: '#F1F5F9',
    fontSize: 16,
    fontStyle: 'italic',
    textAlign: 'center',
    lineHeight: 22,
  },
  missionCountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 138, 61, 0.2)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    marginTop: 6,
  },
  missionCountText: {
    color: COLORS.secondary,
    fontWeight: '700',
    fontSize: 13,
  },
  actionsArea: {
    gap: 14,
  },
  snoozeBtn: {
    height: 54,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  snoozeText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 15,
  },
  noSnoozeText: {
    color: '#FCA5A5',
    textAlign: 'center',
    fontWeight: '700',
    fontSize: 13,
  },
  dismissBtn: {
    height: 66,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  dismissText: {
    color: COLORS.white,
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: 1,
  },
  missionContent: {
    flex: 1,
    paddingTop: 12,
    paddingBottom: 24,
  },
  stackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    marginBottom: 12,
  },
  stackTitle: {
    color: COLORS.white,
    fontWeight: '800',
    fontSize: 16,
  },
  stackDots: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  dotDone: {
    backgroundColor: COLORS.success,
  },
  dotCurrent: {
    backgroundColor: COLORS.primary,
    width: 24,
  },
});

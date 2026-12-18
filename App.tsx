import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import * as Haptics from 'expo-haptics';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Alarm, AppSettings, CustomSoundItem, WakeUpCheckPending } from './src/types/alarm';
import { COLORS } from './src/theme/colors';
import {
  formatDaysLabel,
  formatTime24,
  isAlarmLockedForEdits,
} from './src/utils/alarmTime';
import {
  createDefaultAlarm,
  createQuickNapAlarm,
  DEFAULT_SETTINGS,
  describeMissionShort,
  makeId,
} from './src/utils/defaults';
import {
  loadAlarms,
  loadPendingWakeUpChecks,
  loadSettings,
  saveAlarms,
  savePendingWakeUpChecks,
  saveSettings,
} from './src/services/storage';
import {
  requestNotificationPermissions,
  scheduleWakeUpCheckNotification,
  syncAlarmNotifications,
} from './src/services/notifications';
import { AlarmEditorModal } from './src/screens/AlarmEditorModal';
import { RingingScreen } from './src/screens/RingingScreen';
import { QuickNapTab } from './src/screens/QuickNapTab';
import { SettingsTab } from './src/screens/SettingsTab';
import { WakeUpCheckModal } from './src/components/WakeUpCheckModal';

type TabKey = 'alarms' | 'nap' | 'settings';

interface ActiveRingState {
  alarm: Alarm;
  isPreview: boolean;
  snoozesUsed: number;
}

function WakeProofApp() {
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [pendingChecks, setPendingChecks] = useState<WakeUpCheckPending[]>([]);
  const [activeTab, setActiveTab] = useState<TabKey>('alarms');
  const [nowTick, setNowTick] = useState(() => Date.now());

  const [editorState, setEditorState] = useState<{
    visible: boolean;
    alarm: Alarm | null;
    isNew: boolean;
  }>({ visible: false, alarm: null, isNew: false });

  const [ringing, setRinging] = useState<ActiveRingState | null>(null);
  const [activeWakeUpCheck, setActiveWakeUpCheck] = useState<WakeUpCheckPending | null>(null);

  // Track last triggered minute per alarm to avoid double firing in same minute
  const triggeredMinuteRef = useRef<Map<string, string>>(new Map());
  // Track snoozed alarms waiting to re-ring
  const snoozeTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  // Initial load
  useEffect(() => {
    void (async () => {
      const [loadedAlarms, loadedSettings, loadedChecks] = await Promise.all([
        loadAlarms(),
        loadSettings(),
        loadPendingWakeUpChecks(),
      ]);
      setAlarms(loadedAlarms);
      setSettings(loadedSettings);
      setPendingChecks(loadedChecks);
      await requestNotificationPermissions();
      await syncAlarmNotifications(loadedAlarms);
    })();
  }, []);

  // Persist & resync notifications when alarms change
  const updateAlarms = useCallback((updater: (prev: Alarm[]) => Alarm[]) => {
    setAlarms((prev) => {
      const next = updater(prev);
      void saveAlarms(next);
      void syncAlarmNotifications(next);
      return next;
    });
  }, []);

  const updateSettings = useCallback((next: AppSettings) => {
    setSettings(next);
    void saveSettings(next);
  }, []);

  const updatePendingChecks = useCallback(
    (updater: (prev: WakeUpCheckPending[]) => WakeUpCheckPending[]) => {
      setPendingChecks((prev) => {
        const next = updater(prev);
        void savePendingWakeUpChecks(next);
        return next;
      });
    },
    []
  );

  // Listen for user tapping an iOS notification -> immediately open Ringing or WakeUpCheck
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as
        | { kind?: string; alarmId?: string }
        | undefined;
      if (!data?.alarmId) return;
      const found = alarms.find((a) => a.id === data.alarmId);
      if (!found) return;

      if (data.kind === 'wakeup_check') {
        const check = pendingChecks.find((c) => c.alarmId === found.id) ?? {
          id: makeId('wuc'),
          alarmId: found.id,
          alarmLabel: found.label || 'Alarm',
          triggerAt: Date.now(),
          timeoutSeconds: found.wakeUpCheck.timeoutSeconds,
        };
        setActiveWakeUpCheck(check);
      } else {
        setRinging({ alarm: found, isPreview: false, snoozesUsed: 0 });
      }
    });
    return () => sub.remove();
  }, [alarms, pendingChecks]);

  // 1-second clock watcher for foreground alarms & pending Wake Up Checks
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      setNowTick(now.getTime());

      // Check pending Wake Up Checks
      if (!ringing && !activeWakeUpCheck && pendingChecks.length > 0) {
        const dueCheck = pendingChecks.find((c) => c.triggerAt <= now.getTime());
        if (dueCheck) {
          setActiveWakeUpCheck(dueCheck);
          return;
        }
      }

      // Check enabled alarms
      if (!ringing) {
        const minuteKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${now.getHours()}:${now.getMinutes()}`;
        for (const alarm of alarms) {
          if (!alarm.enabled) continue;
          const alreadyFired = triggeredMinuteRef.current.get(alarm.id) === minuteKey;
          if (alreadyFired) continue;

          let shouldFire = false;
          if (alarm.oneTimeTimestamp && alarm.days.length === 0) {
            const diff = now.getTime() - alarm.oneTimeTimestamp;
            if (diff >= 0 && diff < 60_000) {
              shouldFire = true;
            }
          } else {
            const matchesDay =
              alarm.days.length === 0 || alarm.days.includes(now.getDay());
            if (
              matchesDay &&
              alarm.hour === now.getHours() &&
              alarm.minute === now.getMinutes() &&
              now.getSeconds() < 10
            ) {
              shouldFire = true;
            }
          }

          if (shouldFire) {
            triggeredMinuteRef.current.set(alarm.id, minuteKey);
            setRinging({ alarm, isPreview: false, snoozesUsed: 0 });
            break;
          }
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [alarms, pendingChecks, ringing, activeWakeUpCheck]);

  const handleToggleAlarm = (alarm: Alarm) => {
    const lockInfo = isAlarmLockedForEdits(
      alarm,
      settings.globalPreventLastMinuteEdits,
      settings.defaultLockWindowMinutes
    );
    if (lockInfo.locked && alarm.enabled) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(
        '🔒 Alarm Locked',
        `Prevent Last-Minute Edits is active! This alarm rings in ${lockInfo.minutesUntilAlarm} min and cannot be turned off now.`
      );
      return;
    }

    void Haptics.selectionAsync();
    updateAlarms((prev) =>
      prev.map((a) => (a.id === alarm.id ? { ...a, enabled: !a.enabled, updatedAt: Date.now() } : a))
    );
  };

  const handleOpenEditor = (alarm: Alarm) => {
    const lockInfo = isAlarmLockedForEdits(
      alarm,
      settings.globalPreventLastMinuteEdits,
      settings.defaultLockWindowMinutes
    );
    if (lockInfo.locked) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(
        '🔒 Editing Locked',
        `This alarm rings in ${lockInfo.minutesUntilAlarm} min and is locked to prevent last-minute changes.`
      );
      return;
    }
    setEditorState({ visible: true, alarm, isNew: false });
  };

  const handleCreateAlarm = () => {
    setEditorState({
      visible: true,
      alarm: createDefaultAlarm(),
      isNew: true,
    });
  };

  const handleSaveAlarm = (saved: Alarm) => {
    updateAlarms((prev) => {
      const exists = prev.some((a) => a.id === saved.id);
      if (exists) {
        return prev.map((a) => (a.id === saved.id ? saved : a));
      }
      return [saved, ...prev];
    });
    setEditorState({ visible: false, alarm: null, isNew: false });
  };

  const handleDeleteAlarm = (alarmId: string) => {
    updateAlarms((prev) => prev.filter((a) => a.id !== alarmId));
    setEditorState({ visible: false, alarm: null, isNew: false });
  };

  const handleStartQuickNap = (minutes: number) => {
    const nap = createQuickNapAlarm(minutes);
    updateAlarms((prev) => [nap, ...prev]);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setActiveTab('alarms');
    Alert.alert(
      '⚡ Quick Nap Started',
      `Your alarm will ring in ${minutes} minutes (${formatTime24(nap.hour, nap.minute)})!`
    );
  };

  const handleAddCustomSound = (sound: CustomSoundItem) => {
    updateSettings({
      ...settings,
      customSounds: [sound, ...settings.customSounds],
    });
  };

  const handleSnooze = () => {
    if (!ringing) return;
    const { alarm, isPreview, snoozesUsed } = ringing;
    setRinging(null);
    if (isPreview) return;

    const nextCount = snoozesUsed + 1;
    const delayMs = Math.max(1, alarm.snooze.intervalMinutes) * 60 * 1000;
    const existing = snoozeTimersRef.current.get(alarm.id);
    if (existing) clearTimeout(existing);

    const timer = setTimeout(() => {
      setRinging({ alarm, isPreview: false, snoozesUsed: nextCount });
    }, delayMs);
    snoozeTimersRef.current.set(alarm.id, timer);
  };

  const handleDismissComplete = () => {
    if (!ringing) return;
    const { alarm, isPreview } = ringing;
    setRinging(null);

    if (isPreview) {
      Alert.alert('✅ Preview Complete!', 'All missions and audio worked as configured.');
      return;
    }

    // Disable one-time / quick-nap alarms after dismissal
    if (alarm.days.length === 0) {
      updateAlarms((prev) =>
        prev.map((a) => (a.id === alarm.id ? { ...a, enabled: false } : a))
      );
    }

    // Increment daily streak once per day
    const todayStr = new Date().toISOString().slice(0, 10);
    if (settings.lastDismissedDate !== todayStr) {
      updateSettings({
        ...settings,
        wakeStreak: settings.wakeStreak + 1,
        lastDismissedDate: todayStr,
      });
    }

    // Schedule Wake Up Check if enabled!
    if (alarm.wakeUpCheck.enabled) {
      const check: WakeUpCheckPending = {
        id: makeId('wuc'),
        alarmId: alarm.id,
        alarmLabel: alarm.label || 'Alarm',
        triggerAt: Date.now() + alarm.wakeUpCheck.delayMinutes * 60 * 1000,
        timeoutSeconds: alarm.wakeUpCheck.timeoutSeconds,
      };
      updatePendingChecks((prev) => [...prev.filter((c) => c.alarmId !== alarm.id), check]);
      void scheduleWakeUpCheckNotification(
        alarm.id,
        alarm.label || 'Alarm',
        alarm.wakeUpCheck.delayMinutes
      );
    }
  };

  const handleConfirmWakeUpCheck = (check: WakeUpCheckPending) => {
    setActiveWakeUpCheck(null);
    updatePendingChecks((prev) => prev.filter((c) => c.id !== check.id));
  };

  const handleWakeUpCheckFailed = (check: WakeUpCheckPending) => {
    setActiveWakeUpCheck(null);
    updatePendingChecks((prev) => prev.filter((c) => c.id !== check.id));
    const alarm = alarms.find((a) => a.id === check.alarmId);
    if (alarm) {
      // Restart alarm & all missions!
      setRinging({ alarm, isPreview: false, snoozesUsed: alarm.snooze.maxSnoozes });
    }
  };

  return (
    <SafeAreaProvider>
      <View style={styles.outerFrame}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <StatusBar style="light" />

        {/* Header */}
        <View style={styles.topHeader}>
          <Text style={styles.brand}>WAKEPROOF</Text>
          <View style={styles.streakPill}>
            <Ionicons name="flame" size={16} color={COLORS.secondary} />
            <Text style={styles.streakPillText}>{settings.wakeStreak}</Text>
          </View>
        </View>

        {/* Tab Content */}
        {activeTab === 'alarms' && (
          <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
            {/* Pending Wake Up Check Banner */}
            {pendingChecks.map((chk) => {
              const minsLeft = Math.max(1, Math.ceil((chk.triggerAt - nowTick) / 60000));
              return (
                <View key={chk.id} style={styles.wucBanner}>
                  <Ionicons name="eye-outline" size={20} color={COLORS.warning} />
                  <Text style={styles.wucText}>
                    Wake Up Check for "{chk.alarmLabel}" in {minsLeft} min
                  </Text>
                </View>
              );
            })}

            {/* Alarms List */}
            {alarms.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="alarm-outline" size={44} color={COLORS.textMuted} />
                <Text style={styles.emptyTitle}>No alarms yet</Text>
                <Text style={styles.emptySub}>
                  Create your first WakeProof alarm with stacked missions!
                </Text>
              </View>
            ) : (
              alarms.map((alarm) => {
                const lockInfo = isAlarmLockedForEdits(
                  alarm,
                  settings.globalPreventLastMinuteEdits,
                  settings.defaultLockWindowMinutes,
                  new Date(nowTick)
                );

                return (
                  <TouchableOpacity
                    key={alarm.id}
                    activeOpacity={0.85}
                    onPress={() => handleOpenEditor(alarm)}
                    style={[
                      styles.alarmCard,
                      !alarm.enabled && styles.alarmCardDisabled,
                      lockInfo.locked && styles.alarmCardLocked,
                    ]}
                  >
                    <View style={styles.alarmTopRow}>
                      <View>
                        <View style={styles.timeLine}>
                          <Text
                            style={[
                              styles.alarmTime,
                              !alarm.enabled && { color: COLORS.textMuted },
                            ]}
                          >
                            {formatTime24(alarm.hour, alarm.minute)}
                          </Text>
                          {lockInfo.locked && (
                            <View style={styles.lockBadge}>
                              <Ionicons name="lock-closed" size={12} color={COLORS.warning} />
                              <Text style={styles.lockBadgeText}>LOCKED</Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.alarmLabel}>
                          {alarm.label || 'Alarm'} •{' '}
                          {formatDaysLabel(alarm.days, alarm.isQuickNap)}
                        </Text>
                      </View>

                      <Switch
                        value={alarm.enabled}
                        onValueChange={() => handleToggleAlarm(alarm)}
                        trackColor={{ false: '#334155', true: COLORS.primary }}
                      />
                    </View>

                    {/* Missions chips */}
                    <View style={styles.missionChipsRow}>
                      {alarm.missions.length === 0 ? (
                        <View style={styles.missionChip}>
                          <Text style={styles.missionChipText}>No mission</Text>
                        </View>
                      ) : (
                        alarm.missions.map((m) => (
                          <View key={m.id} style={styles.missionChip}>
                            <Text style={styles.missionChipText}>
                              {describeMissionShort(m)}
                            </Text>
                          </View>
                        ))
                      )}
                    </View>

                    {/* Bottom meta + Test Preview button */}
                    <View style={styles.alarmFooter}>
                      <View style={styles.powerIcons}>
                        {alarm.wakeUpCheck.enabled && (
                          <Text style={styles.powerTag}>👀 Check</Text>
                        )}
                        {alarm.audio.extraLoudEnabled && (
                          <Text style={styles.powerTag}>🔥 40s Boost</Text>
                        )}
                        {!alarm.snooze.enabled && (
                          <Text style={styles.powerTag}>🚫 No snooze</Text>
                        )}
                        {(alarm.lock.preventLastMinuteEdits ||
                          settings.globalPreventLastMinuteEdits) && (
                          <Text style={styles.powerTag}>🔒 Lock</Text>
                        )}
                      </View>

                      <TouchableOpacity
                        style={styles.testBtn}
                        onPress={() =>
                          setRinging({ alarm, isPreview: true, snoozesUsed: 0 })
                        }
                      >
                        <Ionicons name="play" size={13} color={COLORS.white} />
                        <Text style={styles.testBtnText}>Test</Text>
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        )}

        {activeTab === 'nap' && <QuickNapTab onStartQuickNap={handleStartQuickNap} />}

        {activeTab === 'settings' && (
          <SettingsTab settings={settings} onUpdateSettings={updateSettings} />
        )}

        {/* Floating Add Button on Alarms Tab */}
        {activeTab === 'alarms' && (
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.fab}
            onPress={handleCreateAlarm}
          >
            <Ionicons name="add" size={32} color={COLORS.white} />
          </TouchableOpacity>
        )}

        {/* Bottom Tab Bar */}
        <View style={styles.tabBar}>
          <TouchableOpacity
            style={styles.tabItem}
            onPress={() => setActiveTab('alarms')}
          >
            <Ionicons
              name={activeTab === 'alarms' ? 'alarm' : 'alarm-outline'}
              size={24}
              color={activeTab === 'alarms' ? COLORS.primary : COLORS.textMuted}
            />
            <Text
              style={[
                styles.tabLabel,
                activeTab === 'alarms' && { color: COLORS.primary },
              ]}
            >
              Alarms
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tabItem}
            onPress={() => setActiveTab('nap')}
          >
            <Ionicons
              name={activeTab === 'nap' ? 'moon' : 'moon-outline'}
              size={24}
              color={activeTab === 'nap' ? COLORS.secondary : COLORS.textMuted}
            />
            <Text
              style={[
                styles.tabLabel,
                activeTab === 'nap' && { color: COLORS.secondary },
              ]}
            >
              Quick Nap
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tabItem}
            onPress={() => setActiveTab('settings')}
          >
            <Ionicons
              name={activeTab === 'settings' ? 'settings' : 'settings-outline'}
              size={24}
              color={activeTab === 'settings' ? COLORS.primary : COLORS.textMuted}
            />
            <Text
              style={[
                styles.tabLabel,
                activeTab === 'settings' && { color: COLORS.primary },
              ]}
            >
              Settings
            </Text>
          </TouchableOpacity>
        </View>

        {/* Alarm Editor Modal */}
        {editorState.alarm && (
          <AlarmEditorModal
            visible={editorState.visible}
            initialAlarm={editorState.alarm}
            customSounds={settings.customSounds}
            onAddCustomSound={handleAddCustomSound}
            onSave={handleSaveAlarm}
            onPreview={(draftAlarm) => {
              setEditorState((s) => ({ ...s, visible: false }));
              setRinging({ alarm: draftAlarm, isPreview: true, snoozesUsed: 0 });
            }}
            onDelete={editorState.isNew ? undefined : handleDeleteAlarm}
            onClose={() => setEditorState({ visible: false, alarm: null, isNew: false })}
          />
        )}

        {/* Full-screen Ringing / Mission Modal */}
        <Modal
          visible={Boolean(ringing)}
          animationType="fade"
          transparent={false}
          statusBarTranslucent
        >
          {ringing && (
            <RingingScreen
              alarm={ringing.alarm}
              isPreview={ringing.isPreview}
              snoozesUsed={ringing.snoozesUsed}
              onSnooze={handleSnooze}
              onDismissComplete={handleDismissComplete}
              onClosePreview={() => setRinging(null)}
            />
          )}
        </Modal>

        {/* Wake Up Check Modal */}
        <WakeUpCheckModal
          check={activeWakeUpCheck}
          onConfirmAwake={handleConfirmWakeUpCheck}
          onTimeoutFailed={handleWakeUpCheckFailed}
        />
      </SafeAreaView>
      </View>
    </SafeAreaProvider>
  );
}

export default WakeProofApp;

const styles = StyleSheet.create({
  outerFrame: {
    flex: 1,
    backgroundColor: '#050609',
    alignItems: 'center',
  },
  safeArea: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 430 : undefined,
    backgroundColor: COLORS.bg,
    ...(Platform.OS === 'web'
      ? {
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderColor: COLORS.cardBorder,
        }
      : {}),
  },
  topHeader: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  brandSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 1,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.secondarySoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  streakPillText: {
    color: COLORS.secondary,
    fontWeight: '900',
    fontSize: 14,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 130,
    gap: 12,
  },
  wucBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.warningSoft,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
    borderRadius: 14,
    padding: 12,
  },
  wucText: {
    color: COLORS.warning,
    fontWeight: '700',
    fontSize: 13,
    flex: 1,
  },
  emptyCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  emptyTitle: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '800',
  },
  emptySub: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
  alarmCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    gap: 10,
  },
  alarmCardDisabled: {
    opacity: 0.6,
  },
  alarmCardLocked: {
    borderColor: COLORS.warning,
  },
  alarmTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timeLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  alarmTime: {
    color: COLORS.white,
    fontSize: 40,
    fontWeight: '900',
    letterSpacing: -1,
  },
  lockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.warningSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  lockBadgeText: {
    color: COLORS.warning,
    fontSize: 10,
    fontWeight: '900',
  },
  alarmLabel: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  missionChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  missionChip: {
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  missionChipText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },
  alarmFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  powerIcons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    flex: 1,
  },
  powerTag: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  testBtnText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 88,
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 8,
  },
  tabBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 74,
    paddingBottom: 14,
    paddingTop: 8,
    backgroundColor: COLORS.bgElevated,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardBorder,
    flexDirection: 'row',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
});

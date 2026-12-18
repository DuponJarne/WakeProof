import React, { useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import {
  Alarm,
  BarcodeMissionConfig,
  CustomSoundItem,
  MathDifficulty,
  MemoryDifficulty,
  MissionConfig,
  MissionType,
  PhotoMissionConfig,
  ShakeSensitivity,
  VisualBackgroundType,
} from '../types/alarm';
import { COLORS, MOTIVATIONAL_QUOTES, RINGING_THEMES } from '../theme/colors';
import { DAY_SHORT_NL, formatTime24, WEEK_ORDER } from '../utils/alarmTime';
import { createDefaultMission, makeId, MISSION_META } from '../utils/defaults';
import { MATH_DIFFICULTY_LABELS } from '../utils/mathGenerator';
import { MEMORY_DIFFICULTY_SPECS } from '../utils/memoryGenerator';
import { BUILT_IN_SOUNDS } from '../utils/soundSynthesizer';
import { previewSound, stopSoundPreview } from '../services/alarmAudio';
import { CameraRegisterModal } from '../components/CameraRegisterModal';

interface Props {
  visible: boolean;
  initialAlarm: Alarm;
  customSounds: CustomSoundItem[];
  onAddCustomSound: (sound: CustomSoundItem) => void;
  onSave: (alarm: Alarm) => void;
  onPreview: (alarm: Alarm) => void;
  onDelete?: (alarmId: string) => void;
  onClose: () => void;
}

const MAX_MISSIONS = 5;

export const AlarmEditorModal: React.FC<Props> = ({
  visible,
  initialAlarm,
  customSounds,
  onAddCustomSound,
  onSave,
  onPreview,
  onDelete,
  onClose,
}) => {
  const [draft, setDraft] = useState<Alarm>(initialAlarm);
  const [showAddMission, setShowAddMission] = useState(false);
  const [soundCategory, setSoundCategory] = useState<
    'gentle' | 'classic' | 'energetic' | 'loud' | 'siren' | 'custom'
  >('siren');
  const [playingSoundId, setPlayingSoundId] = useState<string | null>(null);
  const [cameraModal, setCameraModal] = useState<{
    visible: boolean;
    mode: 'photo' | 'barcode';
    missionId: string;
    initialLabel: string;
  }>({ visible: false, mode: 'photo', missionId: '', initialLabel: '' });

  // Sync draft when modal opens with a different alarm
  React.useEffect(() => {
    setDraft(initialAlarm);
    setShowAddMission(false);
    return () => {
      void stopSoundPreview();
    };
  }, [initialAlarm, visible]);

  const adjustHour = (delta: number) => {
    setDraft((prev) => ({
      ...prev,
      hour: (prev.hour + delta + 24) % 24,
      oneTimeTimestamp: undefined,
      isQuickNap: false,
    }));
  };

  const adjustMinute = (delta: number) => {
    setDraft((prev) => ({
      ...prev,
      minute: (prev.minute + delta + 60) % 60,
      oneTimeTimestamp: undefined,
      isQuickNap: false,
    }));
  };

  const toggleDay = (day: number) => {
    setDraft((prev) => {
      const exists = prev.days.includes(day);
      const days = exists ? prev.days.filter((d) => d !== day) : [...prev.days, day];
      return { ...prev, days, oneTimeTimestamp: undefined, isQuickNap: false };
    });
  };

  const addMission = (type: MissionType) => {
    if (draft.missions.length >= MAX_MISSIONS) {
      Alert.alert('Limit Reached', 'You can stack up to 5 missions on a single alarm.');
      return;
    }
    setDraft((prev) => ({
      ...prev,
      missions: [...prev.missions, createDefaultMission(type)],
    }));
    setShowAddMission(false);
  };

  const updateMission = (id: string, updater: (m: MissionConfig) => MissionConfig) => {
    setDraft((prev) => ({
      ...prev,
      missions: prev.missions.map((m) => (m.id === id ? updater(m) : m)),
    }));
  };

  const removeMission = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      missions: prev.missions.filter((m) => m.id !== id),
    }));
  };

  const moveMission = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= draft.missions.length) return;
    setDraft((prev) => {
      const copy = [...prev.missions];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return { ...prev, missions: copy };
    });
  };

  const handleImportAudio = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      const item: CustomSoundItem = {
        id: makeId('sound'),
        name: asset.name || 'Custom Sound',
        uri: asset.uri,
        addedAt: Date.now(),
      };
      onAddCustomSound(item);
      setDraft((prev) => ({
        ...prev,
        audio: {
          ...prev.audio,
          soundId: item.id,
          customAudioUri: item.uri,
          customAudioName: item.name,
        },
      }));
      setSoundCategory('custom');
    } catch {
      Alert.alert('Error', 'Could not import audio file.');
    }
  };

  const handlePickBackgroundMedia = async (kind: 'photo' | 'video') => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: kind === 'photo' ? ['images'] : ['videos'],
      quality: 0.7,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const uri = result.assets[0].uri;
    setDraft((prev) => ({
      ...prev,
      visual: {
        ...prev.visual,
        backgroundType: kind,
        ...(kind === 'photo' ? { photoUri: uri } : { videoUri: uri }),
      },
    }));
  };

  const handlePlaySample = async (soundId: string, customUri?: string) => {
    if (playingSoundId === soundId) {
      await stopSoundPreview();
      setPlayingSoundId(null);
      return;
    }
    setPlayingSoundId(soundId);
    await previewSound(soundId, customUri);
  };

  const handleSavePress = () => {
    void stopSoundPreview();
    onSave({ ...draft, updatedAt: Date.now() });
  };

  const filteredBuiltIn = BUILT_IN_SOUNDS.filter((s) => s.category === soundCategory);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => {
              void stopSoundPreview();
              onClose();
            }}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Alarm</Text>
          <TouchableOpacity onPress={handleSavePress}>
            <Text style={styles.saveText}>Save</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* TIME PICKER */}
          <View style={styles.card}>
            <View style={styles.timePickerRow}>
              <View style={styles.timeCol}>
                <TouchableOpacity style={styles.stepBtn} onPress={() => adjustHour(1)}>
                  <Ionicons name="chevron-up" size={26} color={COLORS.white} />
                </TouchableOpacity>
                <Text style={styles.timeBig}>{String(draft.hour).padStart(2, '0')}</Text>
                <TouchableOpacity style={styles.stepBtn} onPress={() => adjustHour(-1)}>
                  <Ionicons name="chevron-down" size={26} color={COLORS.white} />
                </TouchableOpacity>
              </View>

              <Text style={styles.timeColon}>:</Text>

              <View style={styles.timeCol}>
                <TouchableOpacity style={styles.stepBtn} onPress={() => adjustMinute(1)}>
                  <Ionicons name="chevron-up" size={26} color={COLORS.white} />
                </TouchableOpacity>
                <Text style={styles.timeBig}>{String(draft.minute).padStart(2, '0')}</Text>
                <TouchableOpacity style={styles.stepBtn} onPress={() => adjustMinute(-1)}>
                  <Ionicons name="chevron-down" size={26} color={COLORS.white} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.quickTimes}>
              {[
                { h: 6, m: 0 },
                { h: 6, m: 30 },
                { h: 7, m: 0 },
                { h: 7, m: 30 },
                { h: 8, m: 0 },
              ].map((qt) => (
                <TouchableOpacity
                  key={`${qt.h}:${qt.m}`}
                  style={styles.chip}
                  onPress={() =>
                    setDraft((p) => ({
                      ...p,
                      hour: qt.h,
                      minute: qt.m,
                      oneTimeTimestamp: undefined,
                      isQuickNap: false,
                    }))
                  }
                >
                  <Text style={styles.chipText}>{formatTime24(qt.h, qt.m)}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              value={draft.label}
              onChangeText={(label) => setDraft((p) => ({ ...p, label }))}
              placeholder="Alarm name (e.g. Work, School, Gym)"
              placeholderTextColor={COLORS.textMuted}
              style={styles.textInput}
            />

            <View style={styles.daysRow}>
              {WEEK_ORDER.map((day) => {
                const active = draft.days.includes(day);
                return (
                  <TouchableOpacity
                    key={day}
                    style={[styles.dayCircle, active && styles.dayCircleActive]}
                    onPress={() => toggleDay(day)}
                  >
                    <Text style={[styles.dayText, active && styles.dayTextActive]}>
                      {DAY_SHORT_NL[day]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* WAKE-UP MISSIONS (STACK UP TO 5) */}
          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>
                  Wake-Up Missions ({draft.missions.length}/{MAX_MISSIONS})
                </Text>
                <Text style={styles.sectionSub}>
                  Stack up to 5 missions in order to dismiss this alarm
                </Text>
              </View>
            </View>

            {draft.missions.map((mission, idx) => {
              const meta = MISSION_META[mission.type];
              return (
                <View key={mission.id} style={styles.missionBox}>
                  <View style={styles.missionBoxTop}>
                    <View style={styles.missionTitleWrap}>
                      <View style={[styles.missionNum, { backgroundColor: `${meta.color}28` }]}>
                        <Text style={[styles.missionNumText, { color: meta.color }]}>
                          #{idx + 1}
                        </Text>
                      </View>
                      <Text style={styles.missionName}>{meta.title}</Text>
                    </View>
                    <View style={styles.missionActions}>
                      <TouchableOpacity
                        disabled={idx === 0}
                        onPress={() => moveMission(idx, -1)}
                        style={{ opacity: idx === 0 ? 0.3 : 1 }}
                      >
                        <Ionicons name="arrow-up-circle-outline" size={22} color={COLORS.textSecondary} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        disabled={idx === draft.missions.length - 1}
                        onPress={() => moveMission(idx, 1)}
                        style={{ opacity: idx === draft.missions.length - 1 ? 0.3 : 1 }}
                      >
                        <Ionicons name="arrow-down-circle-outline" size={22} color={COLORS.textSecondary} />
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => removeMission(mission.id)}>
                        <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Mission-specific controls */}
                  {mission.type === 'math' && (
                    <View style={styles.missionControls}>
                      <View style={styles.chipWrap}>
                        {(Object.keys(MATH_DIFFICULTY_LABELS) as MathDifficulty[]).map((diff) => {
                          const active = mission.difficulty === diff;
                          return (
                            <TouchableOpacity
                              key={diff}
                              style={[
                                styles.chip,
                                active && { backgroundColor: MATH_DIFFICULTY_LABELS[diff].color },
                              ]}
                              onPress={() =>
                                updateMission(mission.id, (m) =>
                                  m.type === 'math' ? { ...m, difficulty: diff } : m
                                )
                              }
                            >
                              <Text style={[styles.chipText, active && { color: COLORS.white }]}>
                                {MATH_DIFFICULTY_LABELS[diff].label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                      <View style={styles.stepperRow}>
                        <Text style={styles.rowLabel}>Problems (1–99)</Text>
                        <View style={styles.stepper}>
                          <TouchableOpacity
                            style={styles.smBtn}
                            onPress={() =>
                              updateMission(mission.id, (m) =>
                                m.type === 'math' ? { ...m, count: Math.max(1, m.count - 1) } : m
                              )
                            }
                          >
                            <Text style={styles.smBtnText}>−</Text>
                          </TouchableOpacity>
                          <Text style={styles.stepperVal}>{mission.count}</Text>
                          <TouchableOpacity
                            style={styles.smBtn}
                            onPress={() =>
                              updateMission(mission.id, (m) =>
                                m.type === 'math' ? { ...m, count: Math.min(99, m.count + 1) } : m
                              )
                            }
                          >
                            <Text style={styles.smBtnText}>+</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.smBtn}
                            onPress={() =>
                              updateMission(mission.id, (m) =>
                                m.type === 'math' ? { ...m, count: Math.min(99, m.count + 5) } : m
                              )
                            }
                          >
                            <Text style={styles.smBtnText}>+5</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  )}

                  {mission.type === 'memory' && (
                    <View style={styles.missionControls}>
                      <View style={styles.chipWrap}>
                        {(Object.keys(MEMORY_DIFFICULTY_SPECS) as MemoryDifficulty[]).map((diff) => {
                          const active = mission.difficulty === diff;
                          return (
                            <TouchableOpacity
                              key={diff}
                              style={[
                                styles.chip,
                                active && { backgroundColor: MEMORY_DIFFICULTY_SPECS[diff].color },
                              ]}
                              onPress={() =>
                                updateMission(mission.id, (m) =>
                                  m.type === 'memory' ? { ...m, difficulty: diff } : m
                                )
                              }
                            >
                              <Text style={[styles.chipText, active && { color: COLORS.white }]}>
                                {MEMORY_DIFFICULTY_SPECS[diff].label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                      <View style={styles.stepperRow}>
                        <Text style={styles.rowLabel}>Rounds (1–10)</Text>
                        <View style={styles.stepper}>
                          <TouchableOpacity
                            style={styles.smBtn}
                            onPress={() =>
                              updateMission(mission.id, (m) =>
                                m.type === 'memory'
                                  ? { ...m, rounds: Math.max(1, m.rounds - 1) }
                                  : m
                              )
                            }
                          >
                            <Text style={styles.smBtnText}>−</Text>
                          </TouchableOpacity>
                          <Text style={styles.stepperVal}>{mission.rounds}</Text>
                          <TouchableOpacity
                            style={styles.smBtn}
                            onPress={() =>
                              updateMission(mission.id, (m) =>
                                m.type === 'memory'
                                  ? { ...m, rounds: Math.min(10, m.rounds + 1) }
                                  : m
                              )
                            }
                          >
                            <Text style={styles.smBtnText}>+</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  )}

                  {mission.type === 'shake' && (
                    <View style={styles.missionControls}>
                      <View style={styles.chipWrap}>
                        {(['low', 'normal', 'high'] as ShakeSensitivity[]).map((sens) => {
                          const active = mission.sensitivity === sens;
                          const label =
                            sens === 'low' ? 'Hard' : sens === 'normal' ? 'Normal' : 'Light';
                          return (
                            <TouchableOpacity
                              key={sens}
                              style={[
                                styles.chip,
                                active && { backgroundColor: COLORS.secondary },
                              ]}
                              onPress={() =>
                                updateMission(mission.id, (m) =>
                                  m.type === 'shake' ? { ...m, sensitivity: sens } : m
                                )
                              }
                            >
                              <Text style={[styles.chipText, active && { color: COLORS.white }]}>
                                {label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                      <View style={styles.stepperRow}>
                        <Text style={styles.rowLabel}>Number of shakes</Text>
                        <View style={styles.stepper}>
                          <TouchableOpacity
                            style={styles.smBtn}
                            onPress={() =>
                              updateMission(mission.id, (m) =>
                                m.type === 'shake'
                                  ? { ...m, targetCount: Math.max(5, m.targetCount - 5) }
                                  : m
                              )
                            }
                          >
                            <Text style={styles.smBtnText}>−5</Text>
                          </TouchableOpacity>
                          <Text style={styles.stepperVal}>{mission.targetCount}</Text>
                          <TouchableOpacity
                            style={styles.smBtn}
                            onPress={() =>
                              updateMission(mission.id, (m) =>
                                m.type === 'shake'
                                  ? { ...m, targetCount: Math.min(200, m.targetCount + 5) }
                                  : m
                              )
                            }
                          >
                            <Text style={styles.smBtnText}>+5</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  )}

                  {mission.type === 'photo' && (
                    <View style={styles.missionControls}>
                      <View style={styles.photoRow}>
                        {mission.referencePhotoUri ? (
                          <Image
                            source={{ uri: mission.referencePhotoUri }}
                            style={styles.refPreviewImg}
                          />
                        ) : (
                          <View style={styles.refPlaceholder}>
                            <Ionicons name="image-outline" size={24} color={COLORS.textMuted} />
                          </View>
                        )}
                        <View style={{ flex: 1, gap: 6 }}>
                          <Text style={styles.rowLabel}>
                            {mission.referencePhotoUri
                              ? `Saved: ${mission.referenceLabel}`
                              : 'No reference photo set yet'}
                          </Text>
                          <TouchableOpacity
                            style={styles.registerBtn}
                            onPress={() =>
                              setCameraModal({
                                visible: true,
                                mode: 'photo',
                                missionId: mission.id,
                                initialLabel: mission.referenceLabel,
                              })
                            }
                          >
                            <Ionicons name="camera-outline" size={16} color={COLORS.white} />
                            <Text style={styles.registerBtnText}>
                              {mission.referencePhotoUri ? 'Change Photo' : 'Register Photo'}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  )}

                  {mission.type === 'barcode' && (
                    <View style={styles.missionControls}>
                      <Text style={styles.rowLabel}>
                        {mission.expectedCode
                          ? `Registered: ${mission.itemLabel} (${mission.expectedCode})`
                          : 'No barcode/QR registered yet'}
                      </Text>
                      <TouchableOpacity
                        style={[styles.registerBtn, { backgroundColor: COLORS.success }]}
                        onPress={() =>
                          setCameraModal({
                            visible: true,
                            mode: 'barcode',
                            missionId: mission.id,
                            initialLabel: mission.itemLabel,
                          })
                        }
                      >
                        <Ionicons name="barcode-outline" size={16} color={COLORS.white} />
                        <Text style={styles.registerBtnText}>
                          {mission.expectedCode ? 'Change Barcode' : 'Scan Barcode / QR'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              );
            })}

            {draft.missions.length < MAX_MISSIONS && (
              <>
                <TouchableOpacity
                  style={styles.addMissionBtn}
                  onPress={() => setShowAddMission((v) => !v)}
                >
                  <Ionicons name="add-circle" size={20} color={COLORS.primary} />
                  <Text style={styles.addMissionText}>
                    {showAddMission ? 'Close Mission Picker' : 'Add Mission'}
                  </Text>
                </TouchableOpacity>

                {showAddMission && (
                  <View style={styles.missionPickerGrid}>
                    {(['math', 'memory', 'shake', 'photo', 'barcode'] as MissionType[]).map(
                      (type) => {
                        const meta = MISSION_META[type];
                        return (
                          <TouchableOpacity
                            key={type}
                            style={styles.missionPickItem}
                            onPress={() => addMission(type)}
                          >
                            <Ionicons
                              name={meta.icon as any}
                              size={22}
                              color={meta.color}
                            />
                            <View style={{ flex: 1 }}>
                              <Text style={styles.missionPickTitle}>{meta.title}</Text>
                              <Text style={styles.missionPickSub}>{meta.subtitle}</Text>
                            </View>
                            <Ionicons name="add" size={20} color={COLORS.textSecondary} />
                          </TouchableOpacity>
                        );
                      }
                    )}
                  </View>
                )}
              </>
            )}
          </View>

          {/* ANTI-SNOOZE & STAY AWAKE */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Anti-Snooze & Stay Awake</Text>

            {/* Wake Up Check */}
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>Wake Up Check</Text>
                <Text style={styles.rowSub}>
                  Silent check after missions; miss the countdown and your alarm restarts!
                </Text>
              </View>
              <Switch
                value={draft.wakeUpCheck.enabled}
                onValueChange={(enabled) =>
                  setDraft((p) => ({ ...p, wakeUpCheck: { ...p.wakeUpCheck, enabled } }))
                }
                trackColor={{ false: '#334155', true: COLORS.primary }}
              />
            </View>
            {draft.wakeUpCheck.enabled && (
              <View style={styles.subSettingBox}>
                <Text style={styles.rowLabel}>Check after how many minutes?</Text>
                <View style={styles.chipWrap}>
                  {[1, 3, 5, 7, 10, 15].map((mins) => (
                    <TouchableOpacity
                      key={mins}
                      style={[
                        styles.chip,
                        draft.wakeUpCheck.delayMinutes === mins && styles.chipActive,
                      ]}
                      onPress={() =>
                        setDraft((p) => ({
                          ...p,
                          wakeUpCheck: { ...p.wakeUpCheck, delayMinutes: mins },
                        }))
                      }
                    >
                      <Text style={styles.chipText}>{mins} min</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            <View style={styles.divider} />

            {/* Snooze Limits */}
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>Allow Snooze</Text>
                <Text style={styles.rowSub}>Turn off to disable the snooze button completely</Text>
              </View>
              <Switch
                value={draft.snooze.enabled}
                onValueChange={(enabled) =>
                  setDraft((p) => ({ ...p, snooze: { ...p.snooze, enabled } }))
                }
                trackColor={{ false: '#334155', true: COLORS.primary }}
              />
            </View>
            {draft.snooze.enabled && (
              <View style={styles.subSettingBox}>
                <Text style={styles.rowLabel}>Max snoozes</Text>
                <View style={styles.chipWrap}>
                  {[1, 2, 3, 5, -1].map((max) => (
                    <TouchableOpacity
                      key={max}
                      style={[
                        styles.chip,
                        draft.snooze.maxSnoozes === max && styles.chipActive,
                      ]}
                      onPress={() =>
                        setDraft((p) => ({ ...p, snooze: { ...p.snooze, maxSnoozes: max } }))
                      }
                    >
                      <Text style={styles.chipText}>{max === -1 ? 'Unlimited' : `${max}×`}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={[styles.rowLabel, { marginTop: 8 }]}>Snooze interval</Text>
                <View style={styles.chipWrap}>
                  {[3, 5, 9, 10, 15].map((mins) => (
                    <TouchableOpacity
                      key={mins}
                      style={[
                        styles.chip,
                        draft.snooze.intervalMinutes === mins && styles.chipActive,
                      ]}
                      onPress={() =>
                        setDraft((p) => ({
                          ...p,
                          snooze: { ...p.snooze, intervalMinutes: mins },
                        }))
                      }
                    >
                      <Text style={styles.chipText}>{mins} min</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            <View style={styles.divider} />

            {/* Prevent Last-Minute Edits */}
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>🔒 Prevent Last-Minute Edits</Text>
                <Text style={styles.rowSub}>
                  Locks this alarm right before it goes off so you cannot turn it off or lower difficulty
                </Text>
              </View>
              <Switch
                value={draft.lock.preventLastMinuteEdits}
                onValueChange={(preventLastMinuteEdits) =>
                  setDraft((p) => ({
                    ...p,
                    lock: { ...p.lock, preventLastMinuteEdits },
                  }))
                }
                trackColor={{ false: '#334155', true: COLORS.warning }}
              />
            </View>
            {draft.lock.preventLastMinuteEdits && (
              <View style={styles.subSettingBox}>
                <Text style={styles.rowLabel}>Lock window before alarm:</Text>
                <View style={styles.chipWrap}>
                  {[15, 30, 45, 60].map((mins) => (
                    <TouchableOpacity
                      key={mins}
                      style={[
                        styles.chip,
                        draft.lock.lockWindowMinutes === mins && { backgroundColor: COLORS.warning },
                      ]}
                      onPress={() =>
                        setDraft((p) => ({
                          ...p,
                          lock: { ...p.lock, lockWindowMinutes: mins },
                        }))
                      }
                    >
                      <Text style={styles.chipText}>{mins} min before</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
          </View>

          {/* AUDIO & POWER-UPS */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Sound & Audio Power-Ups</Text>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {(
                  [
                    { key: 'siren', label: 'Sirens 🔥' },
                    { key: 'loud', label: 'Extra Loud' },
                    { key: 'energetic', label: 'Energetic' },
                    { key: 'classic', label: 'Classic' },
                    { key: 'gentle', label: 'Gentle' },
                    { key: 'custom', label: 'Custom Audio' },
                  ] as const
                ).map((cat) => (
                  <TouchableOpacity
                    key={cat.key}
                    style={[styles.chip, soundCategory === cat.key && styles.chipActive]}
                    onPress={() => setSoundCategory(cat.key)}
                  >
                    <Text style={styles.chipText}>{cat.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            {soundCategory === 'custom' ? (
              <View style={{ gap: 8 }}>
                <TouchableOpacity style={styles.importBtn} onPress={handleImportAudio}>
                  <Ionicons name="cloud-upload-outline" size={18} color={COLORS.white} />
                  <Text style={styles.importBtnText}>Import Custom Audio File</Text>
                </TouchableOpacity>
                {customSounds.map((cs) => {
                  const selected = draft.audio.soundId === cs.id;
                  return (
                    <TouchableOpacity
                      key={cs.id}
                      style={[styles.soundRow, selected && styles.soundRowActive]}
                      onPress={() =>
                        setDraft((p) => ({
                          ...p,
                          audio: {
                            ...p.audio,
                            soundId: cs.id,
                            customAudioUri: cs.uri,
                            customAudioName: cs.name,
                          },
                        }))
                      }
                    >
                      <Text style={styles.soundName} numberOfLines={1}>
                        {cs.name}
                      </Text>
                      <TouchableOpacity onPress={() => void handlePlaySample(cs.id, cs.uri)}>
                        <Ionicons
                          name={playingSoundId === cs.id ? 'stop-circle' : 'play-circle'}
                          size={26}
                          color={COLORS.primary}
                        />
                      </TouchableOpacity>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              <View style={{ gap: 6 }}>
                {filteredBuiltIn.map((snd) => {
                  const selected = draft.audio.soundId === snd.id && !draft.audio.customAudioUri;
                  return (
                    <TouchableOpacity
                      key={snd.id}
                      style={[styles.soundRow, selected && styles.soundRowActive]}
                      onPress={() =>
                        setDraft((p) => ({
                          ...p,
                          audio: {
                            ...p.audio,
                            soundId: snd.id,
                            customAudioUri: undefined,
                            customAudioName: undefined,
                          },
                        }))
                      }
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.soundName}>{snd.name}</Text>
                        <Text style={styles.soundDesc}>{snd.description}</Text>
                      </View>
                      <TouchableOpacity onPress={() => void handlePlaySample(snd.id)}>
                        <Ionicons
                          name={playingSoundId === snd.id ? 'stop-circle' : 'play-circle'}
                          size={28}
                          color={selected ? COLORS.primary : COLORS.textSecondary}
                        />
                      </TouchableOpacity>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            <View style={styles.divider} />

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>🔥 Extra Loud Effect (after 40s)</Text>
                <Text style={styles.rowSub}>
                  Triggers an extra-loud emergency siren boost if you remain unresponsive for 40s
                </Text>
              </View>
              <Switch
                value={draft.audio.extraLoudEnabled}
                onValueChange={(extraLoudEnabled) =>
                  setDraft((p) => ({ ...p, audio: { ...p.audio, extraLoudEnabled } }))
                }
                trackColor={{ false: '#334155', true: COLORS.primary }}
              />
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>🌅 Gentle Wake (Volume Ramp)</Text>
                <Text style={styles.rowSub}>Gradually increases alarm volume over 30 seconds</Text>
              </View>
              <Switch
                value={draft.audio.gentleWakeEnabled}
                onValueChange={(gentleWakeEnabled) =>
                  setDraft((p) => ({ ...p, audio: { ...p.audio, gentleWakeEnabled } }))
                }
                trackColor={{ false: '#334155', true: COLORS.primary }}
              />
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>🔇 Mute During Mission</Text>
                <Text style={styles.rowSub}>
                  Temporarily silences audio while actively solving (resumes after 15s idle)
                </Text>
              </View>
              <Switch
                value={draft.audio.muteDuringMissionEnabled}
                onValueChange={(muteDuringMissionEnabled) =>
                  setDraft((p) => ({ ...p, audio: { ...p.audio, muteDuringMissionEnabled } }))
                }
                trackColor={{ false: '#334155', true: COLORS.primary }}
              />
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>📳 Vibrate</Text>
              </View>
              <Switch
                value={draft.audio.vibrationEnabled}
                onValueChange={(vibrationEnabled) =>
                  setDraft((p) => ({ ...p, audio: { ...p.audio, vibrationEnabled } }))
                }
                trackColor={{ false: '#334155', true: COLORS.primary }}
              />
            </View>
          </View>

          {/* VISUALS & BACKGROUNDS */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Ringing Screen & Background</Text>

            <View style={styles.chipWrap}>
              {(
                [
                  { id: 'quote', label: 'Motivational Quote' },
                  { id: 'theme', label: 'Color Theme' },
                  { id: 'photo', label: 'Custom Photo' },
                  { id: 'video', label: 'Video Alarm' },
                ] as { id: VisualBackgroundType; label: string }[]
              ).map((bg) => (
                <TouchableOpacity
                  key={bg.id}
                  style={[
                    styles.chip,
                    draft.visual.backgroundType === bg.id && styles.chipActive,
                  ]}
                  onPress={() =>
                    setDraft((p) => ({
                      ...p,
                      visual: { ...p.visual, backgroundType: bg.id },
                    }))
                  }
                >
                  <Text style={styles.chipText}>{bg.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.chipWrap}>
              {(Object.keys(RINGING_THEMES) as Array<keyof typeof RINGING_THEMES>).map((tKey) => (
                <TouchableOpacity
                  key={tKey}
                  style={[
                    styles.chip,
                    draft.visual.themeId === tKey && {
                      backgroundColor: RINGING_THEMES[tKey].accent,
                    },
                  ]}
                  onPress={() =>
                    setDraft((p) => ({ ...p, visual: { ...p.visual, themeId: tKey } }))
                  }
                >
                  <Text style={styles.chipText}>{RINGING_THEMES[tKey].name}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {draft.visual.backgroundType === 'quote' && (
              <View style={{ gap: 8 }}>
                <TextInput
                  value={draft.visual.quoteText}
                  onChangeText={(quoteText) =>
                    setDraft((p) => ({ ...p, visual: { ...p.visual, quoteText } }))
                  }
                  placeholder="Your motivational quote..."
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.textInput}
                />
                <TouchableOpacity
                  style={styles.miniBtn}
                  onPress={() => {
                    const nextQuote =
                      MOTIVATIONAL_QUOTES[
                        Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)
                      ];
                    setDraft((p) => ({
                      ...p,
                      visual: { ...p.visual, quoteText: nextQuote },
                    }));
                  }}
                >
                  <Text style={styles.miniBtnText}>🎲 Random motivational quote</Text>
                </TouchableOpacity>
              </View>
            )}

            {draft.visual.backgroundType === 'photo' && (
              <TouchableOpacity
                style={styles.importBtn}
                onPress={() => void handlePickBackgroundMedia('photo')}
              >
                <Ionicons name="image-outline" size={18} color={COLORS.white} />
                <Text style={styles.importBtnText}>
                  {draft.visual.photoUri ? 'Change Background Photo' : 'Choose Photo from Library'}
                </Text>
              </TouchableOpacity>
            )}

            {draft.visual.backgroundType === 'video' && (
              <TouchableOpacity
                style={styles.importBtn}
                onPress={() => void handlePickBackgroundMedia('video')}
              >
                <Ionicons name="videocam-outline" size={18} color={COLORS.white} />
                <Text style={styles.importBtnText}>
                  {draft.visual.videoUri ? 'Change Alarm Video' : 'Choose Video from Library'}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* LIVE PREVIEW & DELETE */}
          <TouchableOpacity
            style={styles.previewFullBtn}
            onPress={() => {
              void stopSoundPreview();
              onPreview(draft);
            }}
          >
            <Ionicons name="play-circle" size={22} color={COLORS.white} />
            <Text style={styles.previewFullText}>PREVIEW / TEST ALARM (SOUND + MISSIONS)</Text>
          </TouchableOpacity>

          {onDelete && (
            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={() => {
                void stopSoundPreview();
                onDelete(draft.id);
              }}
            >
              <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
              <Text style={styles.deleteText}>Delete Alarm</Text>
            </TouchableOpacity>
          )}
        </ScrollView>

        <CameraRegisterModal
          visible={cameraModal.visible}
          mode={cameraModal.mode}
          initialLabel={cameraModal.initialLabel}
          onClose={() => setCameraModal((c) => ({ ...c, visible: false }))}
          onSavePhoto={(res) => {
            updateMission(cameraModal.missionId, (m) =>
              m.type === 'photo'
                ? ({
                    ...m,
                    referencePhotoUri: res.uri,
                    referenceSignature: res.signature,
                    referenceLabel: res.label,
                  } satisfies PhotoMissionConfig)
                : m
            );
          }}
          onSaveBarcode={(res) => {
            updateMission(cameraModal.missionId, (m) =>
              m.type === 'barcode'
                ? ({
                    ...m,
                    expectedCode: res.code,
                    expectedFormat: res.format,
                    itemLabel: res.label,
                  } satisfies BarcodeMissionConfig)
                : m
            );
          }}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    paddingTop: 54,
    paddingBottom: 14,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
    backgroundColor: COLORS.bgElevated,
  },
  headerTitle: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: '800',
  },
  cancelText: {
    color: COLORS.textSecondary,
    fontSize: 15,
    fontWeight: '600',
  },
  saveText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '800',
  },
  scroll: {
    padding: 16,
    gap: 16,
    paddingBottom: 56,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    gap: 12,
  },
  timePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingVertical: 6,
  },
  timeCol: {
    alignItems: 'center',
    gap: 4,
  },
  stepBtn: {
    width: 64,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeBig: {
    color: COLORS.white,
    fontSize: 56,
    fontWeight: '900',
    letterSpacing: -1,
  },
  timeColon: {
    color: COLORS.primary,
    fontSize: 48,
    fontWeight: '900',
    marginBottom: 4,
  },
  quickTimes: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  textInput: {
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: COLORS.white,
    fontSize: 15,
  },
  dayPresetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  miniBtn: {
    backgroundColor: COLORS.bgElevated,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    alignItems: 'center',
  },
  miniBtnText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  dayCircle: {
    flex: 1,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircleActive: {
    backgroundColor: COLORS.primary,
  },
  dayText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  dayTextActive: {
    color: COLORS.white,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: '800',
  },
  sectionSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  missionBox: {
    backgroundColor: COLORS.bgElevated,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    gap: 10,
  },
  missionBoxTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  missionTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  missionNum: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  missionNumText: {
    fontWeight: '800',
    fontSize: 12,
  },
  missionName: {
    color: COLORS.white,
    fontWeight: '800',
    fontSize: 15,
  },
  missionActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  missionControls: {
    gap: 10,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  smBtn: {
    minWidth: 34,
    height: 34,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smBtnText: {
    color: COLORS.white,
    fontWeight: '800',
    fontSize: 15,
  },
  stepperVal: {
    color: COLORS.white,
    fontWeight: '800',
    fontSize: 16,
    minWidth: 28,
    textAlign: 'center',
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  refPreviewImg: {
    width: 60,
    height: 60,
    borderRadius: 12,
  },
  refPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  registerBtn: {
    backgroundColor: COLORS.accentBlue,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  registerBtnText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 13,
  },
  addMissionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
  addMissionText: {
    color: COLORS.primary,
    fontWeight: '800',
    fontSize: 14,
  },
  missionPickerGrid: {
    gap: 8,
  },
  missionPickItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.bgElevated,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  missionPickTitle: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 14,
  },
  missionPickSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowTitle: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 14,
  },
  rowSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  rowLabel: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  subSettingBox: {
    backgroundColor: COLORS.bgElevated,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.cardBorder,
    marginVertical: 2,
  },
  soundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: 'transparent',
    gap: 10,
  },
  soundRowActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
  soundName: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 14,
  },
  soundDesc: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  importBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.accentBlue,
    paddingVertical: 12,
    borderRadius: 12,
  },
  importBtnText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 14,
  },
  previewFullBtn: {
    height: 56,
    borderRadius: 16,
    backgroundColor: COLORS.secondary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  previewFullText: {
    color: COLORS.white,
    fontWeight: '900',
    fontSize: 14,
    letterSpacing: 0.5,
  },
  deleteBtn: {
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.dangerSoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  deleteText: {
    color: COLORS.danger,
    fontWeight: '800',
    fontSize: 14,
  },
});

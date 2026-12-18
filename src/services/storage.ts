import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alarm, AppSettings, WakeUpCheckPending } from '../types/alarm';
import { createDefaultAlarm, DEFAULT_SETTINGS } from '../utils/defaults';

const KEYS = {
  ALARMS: 'wakeproof_alarms_v1',
  SETTINGS: 'wakeproof_settings_v1',
  WAKEUP_CHECKS: 'wakeproof_wakeup_checks_v1',
};

export async function loadAlarms(): Promise<Alarm[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.ALARMS);
    if (!raw) {
      const starter = [
        createDefaultAlarm({
          label: 'Work / School',
          hour: 7,
          minute: 0,
          days: [1, 2, 3, 4, 5],
        }),
        createDefaultAlarm({
          label: 'Weekend',
          hour: 9,
          minute: 30,
          days: [0, 6],
          enabled: false,
          missions: [
            {
              id: 'starter_shake',
              type: 'shake',
              targetCount: 25,
              sensitivity: 'normal',
            },
          ],
        }),
      ];
      await saveAlarms(starter);
      return starter;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveAlarms(alarms: Alarm[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.ALARMS, JSON.stringify(alarms));
}

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
}

export async function loadPendingWakeUpChecks(): Promise<WakeUpCheckPending[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.WAKEUP_CHECKS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function savePendingWakeUpChecks(checks: WakeUpCheckPending[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.WAKEUP_CHECKS, JSON.stringify(checks));
}

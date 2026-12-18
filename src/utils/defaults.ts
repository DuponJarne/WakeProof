import {
  Alarm,
  AppSettings,
  BarcodeMissionConfig,
  MathMissionConfig,
  MemoryMissionConfig,
  MissionConfig,
  MissionType,
  PhotoMissionConfig,
  ShakeMissionConfig,
} from '../types/alarm';
import { MOTIVATIONAL_QUOTES } from '../theme/colors';

export function makeId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createDefaultMission(type: MissionType): MissionConfig {
  const id = makeId(`mission_${type}`);
  switch (type) {
    case 'math':
      return {
        id,
        type: 'math',
        difficulty: 'normal',
        count: 3,
      } satisfies MathMissionConfig;
    case 'memory':
      return {
        id,
        type: 'memory',
        difficulty: 'normal',
        rounds: 3,
      } satisfies MemoryMissionConfig;
    case 'shake':
      return {
        id,
        type: 'shake',
        targetCount: 30,
        sensitivity: 'normal',
      } satisfies ShakeMissionConfig;
    case 'photo':
      return {
        id,
        type: 'photo',
        referencePhotoUri: '',
        referenceLabel: 'Bathroom Sink / Coffee Maker',
        referenceSignature: [],
        threshold: 0.65,
      } satisfies PhotoMissionConfig;
    case 'barcode':
      return {
        id,
        type: 'barcode',
        expectedCode: '',
        expectedFormat: undefined,
        itemLabel: 'Shampoo / Toothpaste',
      } satisfies BarcodeMissionConfig;
  }
}

export function createDefaultAlarm(overrides: Partial<Alarm> = {}): Alarm {
  const now = Date.now();
  return {
    id: makeId('alarm'),
    label: 'Morning Alarm',
    hour: 7,
    minute: 0,
    enabled: true,
    days: [1, 2, 3, 4, 5], // Weekdays
    missions: [createDefaultMission('math')],
    wakeUpCheck: {
      enabled: true,
      delayMinutes: 5,
      timeoutSeconds: 60,
    },
    snooze: {
      enabled: true,
      maxSnoozes: 2,
      intervalMinutes: 5,
    },
    lock: {
      preventLastMinuteEdits: false,
      lockWindowMinutes: 30,
    },
    audio: {
      soundId: 'siren_alarmy_classic',
      volume: 1.0,
      gentleWakeEnabled: false,
      gentleWakeDurationSec: 30,
      extraLoudEnabled: true,
      extraLoudDelaySec: 40,
      muteDuringMissionEnabled: true,
      muteInactivityTimeoutSec: 15,
      vibrationEnabled: true,
    },
    visual: {
      backgroundType: 'quote',
      themeId: 'crimson',
      quoteText: MOTIVATIONAL_QUOTES[0],
    },
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

export function createQuickNapAlarm(minutesFromNow: number): Alarm {
  const target = new Date(Date.now() + minutesFromNow * 60 * 1000);
  return createDefaultAlarm({
    label: `Quick Nap (${minutesFromNow} min)`,
    hour: target.getHours(),
    minute: target.getMinutes(),
    days: [],
    oneTimeTimestamp: target.getTime(),
    isQuickNap: true,
    missions: [
      {
        id: makeId('mission_shake'),
        type: 'shake',
        targetCount: 20,
        sensitivity: 'normal',
      },
    ],
    wakeUpCheck: {
      enabled: false,
      delayMinutes: 3,
      timeoutSeconds: 60,
    },
    snooze: {
      enabled: false,
      maxSnoozes: 0,
      intervalMinutes: 5,
    },
    audio: {
      soundId: 'energetic_pulse',
      volume: 0.9,
      gentleWakeEnabled: true,
      gentleWakeDurationSec: 20,
      extraLoudEnabled: true,
      extraLoudDelaySec: 40,
      muteDuringMissionEnabled: true,
      muteInactivityTimeoutSec: 15,
      vibrationEnabled: true,
    },
  });
}

export const DEFAULT_SETTINGS: AppSettings = {
  globalPreventLastMinuteEdits: false,
  defaultLockWindowMinutes: 30,
  customSounds: [],
  savedPhotos: [],
  savedBarcodes: [],
  wakeStreak: 0,
};

export const MISSION_META: Record<
  MissionType,
  { title: string; subtitle: string; icon: string; color: string }
> = {
  math: {
    title: 'Math Problems',
    subtitle: 'From Easy up to Hell Mode (up to 99 problems)',
    icon: 'calculator-outline',
    color: '#FF3B5C',
  },
  memory: {
    title: 'Memory Game',
    subtitle: 'Memorize and match highlighted tiles on a grid',
    icon: 'grid-outline',
    color: '#A855F7',
  },
  shake: {
    title: 'Shake',
    subtitle: 'Shake your iPhone until the counter hits zero',
    icon: 'phone-portrait-outline',
    color: '#FF8A3D',
  },
  photo: {
    title: 'Photo Match',
    subtitle: 'Take a photo matching your pre-registered spot',
    icon: 'camera-outline',
    color: '#3B82F6',
  },
  barcode: {
    title: 'QR / Barcode',
    subtitle: 'Scan a pre-registered barcode or QR code',
    icon: 'barcode-outline',
    color: '#22C55E',
  },
};

export function describeMissionShort(m: MissionConfig): string {
  switch (m.type) {
    case 'math':
      return `Math (${m.count}× ${m.difficulty === 'hell' ? 'Hell' : m.difficulty})`;
    case 'memory':
      return `Memory (${m.rounds} rounds)`;
    case 'shake':
      return `Shake (${m.targetCount}×)`;
    case 'photo':
      return `Photo (${m.referenceLabel || 'Not set'})`;
    case 'barcode':
      return `Barcode (${m.itemLabel || 'Not set'})`;
  }
}

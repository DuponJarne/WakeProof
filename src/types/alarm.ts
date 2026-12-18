export type MissionType = 'math' | 'memory' | 'shake' | 'photo' | 'barcode';

export type MathDifficulty = 'easy' | 'normal' | 'hard' | 'very_hard' | 'hell';
export type MemoryDifficulty = 'easy' | 'normal' | 'hard' | 'expert';
export type ShakeSensitivity = 'low' | 'normal' | 'high';

export interface MathMissionConfig {
  id: string;
  type: 'math';
  difficulty: MathDifficulty;
  count: number; // 1..99
}

export interface MemoryMissionConfig {
  id: string;
  type: 'memory';
  difficulty: MemoryDifficulty;
  rounds: number; // 1..10
}

export interface ShakeMissionConfig {
  id: string;
  type: 'shake';
  targetCount: number; // 5..200
  sensitivity: ShakeSensitivity;
}

export interface PhotoMissionConfig {
  id: string;
  type: 'photo';
  referencePhotoUri: string;
  referenceLabel: string;
  referenceSignature: number[]; // compact color/luma fingerprint
  threshold: number; // 0.50..0.85
}

export interface BarcodeMissionConfig {
  id: string;
  type: 'barcode';
  expectedCode: string;
  expectedFormat?: string;
  itemLabel: string;
}

export type MissionConfig =
  | MathMissionConfig
  | MemoryMissionConfig
  | ShakeMissionConfig
  | PhotoMissionConfig
  | BarcodeMissionConfig;

export interface WakeUpCheckConfig {
  enabled: boolean;
  delayMinutes: number; // 1..15
  timeoutSeconds: number; // 30..120
}

export interface SnoozeConfig {
  enabled: boolean;
  maxSnoozes: number; // 0 = disabled, 1..10, -1 = unlimited
  intervalMinutes: number; // 1..30
}

export interface LockConfig {
  preventLastMinuteEdits: boolean;
  lockWindowMinutes: number; // 15..120
}

export interface AudioConfig {
  soundId: string;
  customAudioUri?: string;
  customAudioName?: string;
  volume: number; // 0.2..1.0
  gentleWakeEnabled: boolean;
  gentleWakeDurationSec: number; // 15..120
  extraLoudEnabled: boolean;
  extraLoudDelaySec: number; // default 40
  muteDuringMissionEnabled: boolean;
  muteInactivityTimeoutSec: number; // default 15
  vibrationEnabled: boolean;
}

export type VisualBackgroundType = 'theme' | 'quote' | 'photo' | 'video';

export interface VisualConfig {
  backgroundType: VisualBackgroundType;
  themeId: 'crimson' | 'midnight' | 'sunrise' | 'neon' | 'obsidian';
  quoteText: string;
  photoUri?: string;
  videoUri?: string;
}

export interface Alarm {
  id: string;
  label: string;
  hour: number; // 0..23
  minute: number; // 0..59
  enabled: boolean;
  days: number[]; // 0=Sun, 1=Mon, ..., 6=Sat; empty = one-time
  oneTimeTimestamp?: number; // exact epoch ms for one-time or quick-nap
  isQuickNap?: boolean;
  missions: MissionConfig[]; // up to 5 stacked missions
  wakeUpCheck: WakeUpCheckConfig;
  snooze: SnoozeConfig;
  lock: LockConfig;
  audio: AudioConfig;
  visual: VisualConfig;
  createdAt: number;
  updatedAt: number;
}

export interface CustomSoundItem {
  id: string;
  name: string;
  uri: string;
  addedAt: number;
}

export interface SavedPhotoRef {
  id: string;
  label: string;
  uri: string;
  signature: number[];
  createdAt: number;
}

export interface SavedBarcodeRef {
  id: string;
  label: string;
  code: string;
  format?: string;
  createdAt: number;
}

export interface WakeUpCheckPending {
  id: string;
  alarmId: string;
  alarmLabel: string;
  triggerAt: number; // epoch ms when check pops up
  timeoutSeconds: number;
}

export interface AppSettings {
  globalPreventLastMinuteEdits: boolean;
  defaultLockWindowMinutes: number;
  customSounds: CustomSoundItem[];
  savedPhotos: SavedPhotoRef[];
  savedBarcodes: SavedBarcodeRef[];
  wakeStreak: number;
  lastDismissedDate?: string; // YYYY-MM-DD
}

export interface BuiltInSound {
  id: string;
  name: string;
  category: 'gentle' | 'classic' | 'energetic' | 'loud' | 'siren';
  intensity: 1 | 2 | 3 | 4 | 5;
  description: string;
  durationSec: number;
}

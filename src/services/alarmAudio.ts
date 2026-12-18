import { Platform } from 'react-native';
import { createAudioPlayer, setAudioModeAsync, AudioPlayer } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { AudioConfig } from '../types/alarm';
import { synthesizeWavBase64 } from '../utils/soundSynthesizer';

const cachedSoundUris = new Map<string, string>();

/**
 * Resolves a built-in sound ID or custom URI to a playable audio source URI.
 * Built-in sounds are synthesized to 16-bit PCM WAV files in cacheDirectory once.
 */
export async function resolveSoundUri(soundId: string, customAudioUri?: string): Promise<string> {
  if (customAudioUri) {
    return customAudioUri;
  }

  const cached = cachedSoundUris.get(soundId);
  if (cached) return cached;

  const base64 = synthesizeWavBase64(soundId);

  if (Platform.OS === 'web') {
    const dataUri = `data:audio/wav;base64,${base64}`;
    cachedSoundUris.set(soundId, dataUri);
    return dataUri;
  }

  try {
    const file = new File(Paths.cache, `wakeproof_sound_${soundId}.wav`);
    if (!file.exists) {
      file.create({ overwrite: true });
      file.write(base64, { encoding: 'base64' });
    }
    cachedSoundUris.set(soundId, file.uri);
    return file.uri;
  } catch (err) {
    console.warn('[WakeProof] Could not cache wav file, falling back to data URI:', err);
    return `data:audio/wav;base64,${base64}`;
  }
}

export async function configureAlarmAudioSession(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    });
  } catch (err) {
    console.warn('[WakeProof] Audio mode setup failed:', err);
  }
}

/**
 * Controller for an active ringing alarm:
 * - Plays looping sound (built-in or custom)
 * - Gentle Wake volume ramp
 * - Extra Loud 40s boost (switches to extreme siren at max volume)
 * - Mute During Mission with automatic inactivity resume
 */
export class AlarmAudioController {
  private player: AudioPlayer | null = null;
  private rampTimer: ReturnType<typeof setInterval> | null = null;
  private extraLoudTimer: ReturnType<typeof setTimeout> | null = null;
  private unmuteTimer: ReturnType<typeof setTimeout> | null = null;
  private currentVolume = 1.0;
  private targetVolume = 1.0;
  private isMuted = false;
  private isExtraLoudActive = false;
  private config: AudioConfig | null = null;
  private onExtraLoudChange?: (active: boolean) => void;
  private onMuteChange?: (muted: boolean) => void;

  async start(
    config: AudioConfig,
    callbacks?: {
      onExtraLoudChange?: (active: boolean) => void;
      onMuteChange?: (muted: boolean) => void;
    }
  ): Promise<void> {
    await this.stop();
    this.config = config;
    this.onExtraLoudChange = callbacks?.onExtraLoudChange;
    this.onMuteChange = callbacks?.onMuteChange;
    this.targetVolume = Math.max(0.15, Math.min(1.0, config.volume));
    this.isMuted = false;
    this.isExtraLoudActive = false;

    await configureAlarmAudioSession();
    const uri = await resolveSoundUri(config.soundId, config.customAudioUri);

    const player = createAudioPlayer({ uri });
    player.loop = true;

    if (config.gentleWakeEnabled) {
      this.currentVolume = 0.08;
      player.volume = this.currentVolume;
      const steps = Math.max(10, Math.round(config.gentleWakeDurationSec * 2));
      const increment = (this.targetVolume - 0.08) / steps;
      this.rampTimer = setInterval(() => {
        if (!this.player) return;
        this.currentVolume = Math.min(this.targetVolume, this.currentVolume + increment);
        if (!this.isMuted) {
          this.player.volume = this.currentVolume;
        }
        if (this.currentVolume >= this.targetVolume && this.rampTimer) {
          clearInterval(this.rampTimer);
          this.rampTimer = null;
        }
      }, 500);
    } else {
      this.currentVolume = this.targetVolume;
      player.volume = this.currentVolume;
    }

    player.play();
    this.player = player;

    if (config.extraLoudEnabled) {
      const delayMs = Math.max(5, config.extraLoudDelaySec || 40) * 1000;
      this.extraLoudTimer = setTimeout(() => {
        void this.triggerExtraLoud();
      }, delayMs);
    }
  }

  private async triggerExtraLoud(): Promise<void> {
    if (!this.player || this.isExtraLoudActive) return;
    this.isExtraLoudActive = true;
    this.onExtraLoudChange?.(true);

    if (this.rampTimer) {
      clearInterval(this.rampTimer);
      this.rampTimer = null;
    }

    try {
      const boostUri = await resolveSoundUri('siren_extra_loud_boost');
      this.player.replace({ uri: boostUri });
      this.player.loop = true;
      this.currentVolume = 1.0;
      this.targetVolume = 1.0;
      if (!this.isMuted) {
        this.player.volume = 1.0;
      }
      this.player.play();
    } catch {
      if (this.player && !this.isMuted) {
        this.player.volume = 1.0;
      }
    }
  }

  /**
   * Called whenever the user interacts with a mission (types, taps, shakes, scans).
   * Cancels the extra-loud 40s unresponsive trigger and temporarily mutes if enabled.
   */
  notifyMissionActivity(): void {
    if (this.extraLoudTimer) {
      clearTimeout(this.extraLoudTimer);
      this.extraLoudTimer = null;
    }

    if (!this.config?.muteDuringMissionEnabled || !this.player) return;

    if (!this.isMuted) {
      this.isMuted = true;
      this.player.volume = 0;
      this.onMuteChange?.(true);
    }

    if (this.unmuteTimer) {
      clearTimeout(this.unmuteTimer);
    }

    const timeoutMs = Math.max(5, this.config.muteInactivityTimeoutSec || 15) * 1000;
    this.unmuteTimer = setTimeout(() => {
      this.resumeSound();
    }, timeoutMs);
  }

  resumeSound(): void {
    if (this.unmuteTimer) {
      clearTimeout(this.unmuteTimer);
      this.unmuteTimer = null;
    }
    this.isMuted = false;
    this.onMuteChange?.(false);
    if (this.player) {
      this.player.volume = this.isExtraLoudActive ? 1.0 : this.currentVolume;
    }
  }

  async stop(): Promise<void> {
    if (this.rampTimer) {
      clearInterval(this.rampTimer);
      this.rampTimer = null;
    }
    if (this.extraLoudTimer) {
      clearTimeout(this.extraLoudTimer);
      this.extraLoudTimer = null;
    }
    if (this.unmuteTimer) {
      clearTimeout(this.unmuteTimer);
      this.unmuteTimer = null;
    }
    if (this.player) {
      try {
        this.player.pause();
        this.player.remove();
      } catch {
        // ignore cleanup errors
      }
      this.player = null;
    }
    this.isMuted = false;
    this.isExtraLoudActive = false;
  }
}

let previewPlayer: AudioPlayer | null = null;
let previewStopTimer: ReturnType<typeof setTimeout> | null = null;

export async function previewSound(soundId: string, customAudioUri?: string): Promise<void> {
  await stopSoundPreview();
  await configureAlarmAudioSession();
  const uri = await resolveSoundUri(soundId, customAudioUri);
  const player = createAudioPlayer({ uri });
  player.loop = true;
  player.volume = 0.85;
  player.play();
  previewPlayer = player;
  previewStopTimer = setTimeout(() => {
    void stopSoundPreview();
  }, 3500);
}

export async function stopSoundPreview(): Promise<void> {
  if (previewStopTimer) {
    clearTimeout(previewStopTimer);
    previewStopTimer = null;
  }
  if (previewPlayer) {
    try {
      previewPlayer.pause();
      previewPlayer.remove();
    } catch {
      // ignore
    }
    previewPlayer = null;
  }
}

import { BuiltInSound } from '../types/alarm';

export const BUILT_IN_SOUNDS: BuiltInSound[] = [
  // Gentle (1-2)
  {
    id: 'gentle_chimes',
    name: 'Morning Wind Chimes',
    category: 'gentle',
    intensity: 1,
    description: 'Soft harmonic chimes for a gentle wake-up.',
    durationSec: 4,
  },
  {
    id: 'gentle_sunrise_pad',
    name: 'Sunrise Chord',
    category: 'gentle',
    intensity: 1,
    description: 'Warm, slowly swelling ambient chords.',
    durationSec: 4,
  },
  {
    id: 'gentle_harp',
    name: 'Harp Arpeggio',
    category: 'gentle',
    intensity: 2,
    description: 'Bright rising harp notes.',
    durationSec: 4,
  },
  {
    id: 'gentle_birds',
    name: 'Morning Birds',
    category: 'gentle',
    intensity: 2,
    description: 'Light cheerful chirping tones.',
    durationSec: 4,
  },

  // Classic (2-3)
  {
    id: 'classic_digital',
    name: 'Classic Digital Alarm',
    category: 'classic',
    intensity: 3,
    description: 'Iconic beep-beep-beep-beep bedside alarm.',
    durationSec: 2,
  },
  {
    id: 'classic_twin_bell',
    name: 'Twin Bell',
    category: 'classic',
    intensity: 3,
    description: 'Old-school metallic twin-bell ring.',
    durationSec: 2,
  },
  {
    id: 'classic_radar',
    name: 'Radar Pulse',
    category: 'classic',
    intensity: 3,
    description: 'Sharp pulsing radar beep.',
    durationSec: 2,
  },
  {
    id: 'classic_marimba',
    name: 'Marimba Melody',
    category: 'classic',
    intensity: 2,
    description: 'Rhythmic marimba melody.',
    durationSec: 3,
  },

  // Energetic (3-4)
  {
    id: 'energetic_pulse',
    name: 'Morning Boost',
    category: 'energetic',
    intensity: 3,
    description: 'Upbeat synth pulse with driving tempo.',
    durationSec: 3,
  },
  {
    id: 'energetic_arcade',
    name: '8-Bit Arcade',
    category: 'energetic',
    intensity: 4,
    description: 'Fast retro-game wake-up tone.',
    durationSec: 2,
  },
  {
    id: 'energetic_sonar',
    name: 'Deep Sea Sonar',
    category: 'energetic',
    intensity: 3,
    description: 'Resonating submarine sonar pings.',
    durationSec: 3,
  },
  {
    id: 'energetic_countdown',
    name: 'Mission Countdown',
    category: 'energetic',
    intensity: 4,
    description: 'Rising tension countdown beeps.',
    durationSec: 2,
  },

  // Loud (4)
  {
    id: 'loud_horn',
    name: 'Air Horn',
    category: 'loud',
    intensity: 4,
    description: 'Powerful stadium & ship air horn.',
    durationSec: 2,
  },
  {
    id: 'loud_buzzer',
    name: 'Factory Buzzer',
    category: 'loud',
    intensity: 4,
    description: 'Raw, impossible-to-ignore industrial buzzer.',
    durationSec: 2,
  },
  {
    id: 'loud_rapid_beep',
    name: 'Turbo Beeper',
    category: 'loud',
    intensity: 4,
    description: 'Ultra-fast high-frequency alarm beep.',
    durationSec: 2,
  },
  {
    id: 'loud_klaxon',
    name: 'Ship Klaxon',
    category: 'loud',
    intensity: 4,
    description: 'Deep, penetrating emergency klaxon.',
    durationSec: 2,
  },

  // Extreme Sirens (5)
  {
    id: 'siren_alarmy_classic',
    name: 'Emergency Siren',
    category: 'siren',
    intensity: 5,
    description: 'Piercing alternating siren built for heavy sleepers.',
    durationSec: 2,
  },
  {
    id: 'siren_air_raid',
    name: 'Air Raid Siren',
    category: 'siren',
    intensity: 5,
    description: 'Rising and falling air-raid warning siren.',
    durationSec: 3,
  },
  {
    id: 'siren_fire_alarm',
    name: 'Fire Alarm',
    category: 'siren',
    intensity: 5,
    description: 'Sharp pulsing fire alarm.',
    durationSec: 2,
  },
  {
    id: 'siren_extra_loud_boost',
    name: 'EXTREME WAKE BOOST 🔥',
    category: 'siren',
    intensity: 5,
    description: 'Maximum-intensity dual-tone siren (also triggered after 40s).',
    durationSec: 2,
  },
];

const SAMPLE_RATE = 22050;

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let result = '';
  const len = bytes.length;
  for (let i = 0; i < len; i += 3) {
    const a = bytes[i];
    const b = i + 1 < len ? bytes[i + 1] : 0;
    const c = i + 2 < len ? bytes[i + 2] : 0;
    const triplet = (a << 16) | (b << 8) | c;
    result += chars[(triplet >> 18) & 63];
    result += chars[(triplet >> 12) & 63];
    result += i + 1 < len ? chars[(triplet >> 6) & 63] : '=';
    result += i + 2 < len ? chars[triplet & 63] : '=';
  }
  return result;
}

function sampleForSound(soundId: string, t: number, duration: number): number {
  const twoPi = Math.PI * 2;
  switch (soundId) {
    case 'gentle_chimes': {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      const idx = Math.floor((t / duration) * notes.length) % notes.length;
      const localT = t % (duration / notes.length);
      const env = Math.exp(-localT * 3.5);
      return (Math.sin(twoPi * notes[idx] * t) * 0.6 + Math.sin(twoPi * notes[idx] * 2 * t) * 0.2) * env;
    }
    case 'gentle_sunrise_pad': {
      const env = Math.sin((Math.PI * t) / duration);
      return (
        (Math.sin(twoPi * 261.63 * t) * 0.35 +
          Math.sin(twoPi * 329.63 * t) * 0.3 +
          Math.sin(twoPi * 392.0 * t) * 0.25) *
        env
      );
    }
    case 'gentle_harp': {
      const notes = [392, 493.88, 587.33, 783.99, 987.77, 783.99, 587.33, 493.88];
      const step = duration / notes.length;
      const idx = Math.floor(t / step) % notes.length;
      const localT = t % step;
      return Math.sin(twoPi * notes[idx] * t) * Math.exp(-localT * 6) * 0.7;
    }
    case 'gentle_birds': {
      const cycle = t % 1.0;
      if (cycle > 0.45) return 0;
      const freq = 1800 + Math.sin(twoPi * 9 * cycle) * 450;
      return Math.sin(twoPi * freq * t) * Math.sin((Math.PI * cycle) / 0.45) * 0.45;
    }
    case 'classic_digital': {
      const cycle = t % 1.0;
      const on =
        (cycle >= 0 && cycle < 0.1) ||
        (cycle >= 0.16 && cycle < 0.26) ||
        (cycle >= 0.32 && cycle < 0.42) ||
        (cycle >= 0.48 && cycle < 0.58);
      if (!on) return 0;
      return Math.sign(Math.sin(twoPi * 2048 * t)) * 0.65;
    }
    case 'classic_twin_bell': {
      const strike = (t * 18) % 1;
      const ring = Math.exp(-strike * 5);
      return (
        (Math.sin(twoPi * 1240 * t) * 0.45 +
          Math.sin(twoPi * 2480 * t) * 0.3 +
          Math.sin(twoPi * 3710 * t) * 0.2) *
        ring
      );
    }
    case 'classic_radar': {
      const beat = t % 0.5;
      if (beat > 0.18) return 0;
      const env = Math.exp(-beat * 12);
      return (Math.sin(twoPi * 1760 * t) * 0.6 + Math.sin(twoPi * 880 * t) * 0.3) * env;
    }
    case 'classic_marimba': {
      const notes = [523.25, 659.25, 783.99, 659.25, 880, 783.99];
      const step = duration / notes.length;
      const idx = Math.floor(t / step) % notes.length;
      const localT = t % step;
      return Math.sin(twoPi * notes[idx] * t) * Math.exp(-localT * 9) * 0.75;
    }
    case 'energetic_pulse': {
      const notes = [440, 554.37, 659.25, 880];
      const step = 0.25;
      const idx = Math.floor(t / step) % notes.length;
      const localT = t % step;
      const sq = Math.tanh(Math.sin(twoPi * notes[idx] * t) * 2.5);
      return sq * Math.exp(-localT * 5) * 0.75;
    }
    case 'energetic_arcade': {
      const notes = [587.33, 739.99, 880, 1174.66, 880, 1174.66, 1479.98, 1174.66];
      const step = duration / notes.length;
      const idx = Math.floor(t / step) % notes.length;
      return Math.sign(Math.sin(twoPi * notes[idx] * t)) * 0.6;
    }
    case 'energetic_sonar': {
      const cycle = t % 1.5;
      return Math.sin(twoPi * 1120 * t) * Math.exp(-cycle * 3.2) * 0.8;
    }
    case 'energetic_countdown': {
      const step = Math.floor(t / 0.25) % 8;
      const localT = t % 0.25;
      if (localT > 0.14) return 0;
      const freq = 600 + step * 140;
      return Math.tanh(Math.sin(twoPi * freq * t) * 3) * 0.8;
    }
    case 'loud_horn': {
      const on = t % 1.0 < 0.72;
      if (!on) return 0;
      return (
        Math.tanh(
          (Math.sin(twoPi * 311 * t) +
            Math.sin(twoPi * 392 * t) +
            Math.sin(twoPi * 622 * t) * 0.7) *
            2.2
        ) * 0.9
      );
    }
    case 'loud_buzzer': {
      const on = t % 0.6 < 0.42;
      if (!on) return 0;
      const saw = ((t * 180) % 1) * 2 - 1;
      const saw2 = ((t * 363) % 1) * 2 - 1;
      return Math.tanh((saw * 0.6 + saw2 * 0.5) * 2.5) * 0.9;
    }
    case 'loud_rapid_beep': {
      const on = t % 0.14 < 0.08;
      if (!on) return 0;
      return Math.sign(Math.sin(twoPi * 2600 * t)) * 0.85;
    }
    case 'loud_klaxon': {
      const cycle = t % 1.0;
      if (cycle > 0.65) return 0;
      const freq = 420 - cycle * 90;
      return Math.tanh((Math.sin(twoPi * freq * t) + Math.sin(twoPi * freq * 1.5 * t)) * 3) * 0.92;
    }
    case 'siren_alarmy_classic': {
      const high = Math.floor(t / 0.35) % 2 === 0;
      const freq = high ? 1550 : 960;
      return Math.tanh(Math.sin(twoPi * freq * t) * 3.5) * 0.95;
    }
    case 'siren_air_raid': {
      const sweep = 0.5 - 0.5 * Math.cos((twoPi * t) / duration);
      const freq = 420 + sweep * 880;
      return Math.tanh(Math.sin(twoPi * freq * t) * 3.2) * 0.95;
    }
    case 'siren_fire_alarm': {
      const cycle = t % 0.5;
      if (cycle > 0.35) return 0;
      const freq = 2850 + Math.sin(twoPi * 18 * t) * 200;
      return Math.tanh(Math.sin(twoPi * freq * t) * 3.5) * 0.95;
    }
    case 'siren_extra_loud_boost':
    default: {
      const mod = Math.sin(twoPi * 6 * t);
      const freq1 = 1400 + mod * 550;
      const freq2 = 2400 - mod * 450;
      return Math.tanh((Math.sin(twoPi * freq1 * t) + Math.sin(twoPi * freq2 * t)) * 3.5) * 0.98;
    }
  }
}

/**
 * Generates a 16-bit mono PCM WAV encoded as base64 for any built-in sound ID.
 */
export function synthesizeWavBase64(soundId: string): string {
  const meta = BUILT_IN_SOUNDS.find((s) => s.id === soundId) ?? BUILT_IN_SOUNDS[0];
  const duration = meta.durationSec;
  const numSamples = Math.floor(SAMPLE_RATE * duration);
  const dataSize = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  for (let i = 0; i < numSamples; i++) {
    const t = i / SAMPLE_RATE;
    const raw = sampleForSound(soundId, t, duration);
    const clamped = Math.max(-1, Math.min(1, raw));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }

  return bytesToBase64(new Uint8Array(buffer));
}

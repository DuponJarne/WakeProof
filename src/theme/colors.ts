export const COLORS = {
  // Core Alarmy-inspired dark surfaces
  bg: '#0B0D12',
  bgElevated: '#131722',
  card: '#181D2A',
  cardHover: '#1F2636',
  cardBorder: '#262E42',

  // Brand & Accents
  primary: '#FF3B5C', // Fiery Alarmy coral-red
  primaryDark: '#CC2342',
  primarySoft: 'rgba(255, 59, 92, 0.16)',
  secondary: '#FF8A3D', // Energetic sunrise orange
  secondarySoft: 'rgba(255, 138, 61, 0.16)',
  accentBlue: '#3B82F6',
  accentBlueSoft: 'rgba(59, 130, 246, 0.16)',
  accentPurple: '#A855F7',
  accentPurpleSoft: 'rgba(168, 85, 247, 0.16)',

  // Semantic
  success: '#22C55E',
  successSoft: 'rgba(34, 197, 94, 0.16)',
  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.16)',
  danger: '#EF4444',
  dangerSoft: 'rgba(239, 68, 68, 0.18)',

  // Text
  text: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  white: '#FFFFFF',
  black: '#000000',
} as const;

export const RINGING_THEMES: Record<
  'crimson' | 'midnight' | 'sunrise' | 'neon' | 'obsidian',
  { name: string; colors: [string, string, string]; accent: string }
> = {
  crimson: {
    name: 'Crimson',
    colors: ['#1A060B', '#4A0D1D', '#FF3B5C'],
    accent: '#FF3B5C',
  },
  midnight: {
    name: 'Midnight',
    colors: ['#070B19', '#122045', '#2563EB'],
    accent: '#60A5FA',
  },
  sunrise: {
    name: 'Sunrise',
    colors: ['#1C0F08', '#6B2810', '#F97316'],
    accent: '#FDBA74',
  },
  neon: {
    name: 'Neon Pulse',
    colors: ['#0F071E', '#3B0764', '#A855F7'],
    accent: '#E879F9',
  },
  obsidian: {
    name: 'Pure Black',
    colors: ['#050608', '#11141C', '#1E2433'],
    accent: '#F8FAFC',
  },
};

export const MOTIVATIONAL_QUOTES = [
  'Waking up on time is the first victory of the day.',
  'Snoozing steals time from your future self.',
  '5 seconds of discipline, a full day of momentum.',
  'Your bed is comfortable, but your goals are waiting.',
  'One foot out of bed. The rest will follow.',
  'No excuses today. Get up and crush it.',
  'Everyone else is still asleep — this is your head start.',
  'Yesterday you said tomorrow. Today is tomorrow.',
];

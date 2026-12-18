import { Alarm } from '../types/alarm';

export const DAY_SHORT_NL = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
// Display order starting Monday
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

export function formatTime24(hour: number, minute: number): string {
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatDaysLabel(days: number[], isQuickNap?: boolean): string {
  if (isQuickNap) return 'Quick Nap';
  if (!days || days.length === 0) return 'One-time';
  const sorted = [...new Set(days)].sort((a, b) => a - b);
  if (sorted.length === 7) return 'Every day';
  const isWeekdays =
    sorted.length === 5 &&
    sorted.every((d, i) => d === [1, 2, 3, 4, 5][i]);
  if (isWeekdays) return 'Weekdays';
  const isWeekend = sorted.length === 2 && sorted[0] === 0 && sorted[1] === 6;
  if (isWeekend) return 'Weekends';
  return WEEK_ORDER.filter((d) => sorted.includes(d))
    .map((d) => DAY_SHORT_NL[d])
    .join(', ');
}

/**
 * Returns the next trigger Date for an alarm (or null if disabled).
 */
export function getNextTriggerDate(alarm: Alarm, now: Date = new Date()): Date | null {
  if (!alarm.enabled) return null;

  if (alarm.oneTimeTimestamp && alarm.days.length === 0) {
    if (alarm.oneTimeTimestamp > now.getTime()) {
      return new Date(alarm.oneTimeTimestamp);
    }
  }

  // One-time alarm without explicit future timestamp: next occurrence of HH:MM
  if (alarm.days.length === 0) {
    const candidate = new Date(now);
    candidate.setSeconds(0, 0);
    candidate.setHours(alarm.hour, alarm.minute, 0, 0);
    if (candidate.getTime() <= now.getTime()) {
      candidate.setDate(candidate.getDate() + 1);
    }
    return candidate;
  }

  // Recurring alarm: find soonest day in 0..7 days ahead
  for (let offset = 0; offset <= 7; offset++) {
    const candidate = new Date(now);
    candidate.setSeconds(0, 0);
    candidate.setDate(candidate.getDate() + offset);
    candidate.setHours(alarm.hour, alarm.minute, 0, 0);
    if (alarm.days.includes(candidate.getDay()) && candidate.getTime() > now.getTime()) {
      return candidate;
    }
  }
  return null;
}

export function formatCountdownNL(target: Date, now: Date = new Date()): string {
  const diffMs = Math.max(0, target.getTime() - now.getTime());
  const totalMinutes = Math.ceil(diffMs / 60000);
  if (totalMinutes < 1) return 'In less than 1 min';
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (mins > 0 || parts.length === 0) parts.push(`${mins}m`);
  return `In ${parts.join(' ')}`;
}

/**
 * Checks whether an alarm is currently locked by "Prevent Last-Minute Edits".
 */
export function isAlarmLockedForEdits(
  alarm: Alarm,
  globalPreventEdits: boolean,
  globalLockWindowMinutes: number,
  now: Date = new Date()
): { locked: boolean; minutesUntilAlarm: number | null; lockWindow: number } {
  const preventEnabled = alarm.lock.preventLastMinuteEdits || globalPreventEdits;
  const lockWindow = alarm.lock.preventLastMinuteEdits
    ? alarm.lock.lockWindowMinutes
    : globalLockWindowMinutes;

  if (!alarm.enabled || !preventEnabled) {
    return { locked: false, minutesUntilAlarm: null, lockWindow };
  }

  const next = getNextTriggerDate(alarm, now);
  if (!next) {
    return { locked: false, minutesUntilAlarm: null, lockWindow };
  }

  const diffMinutes = (next.getTime() - now.getTime()) / 60000;
  return {
    locked: diffMinutes >= 0 && diffMinutes <= lockWindow,
    minutesUntilAlarm: Math.max(0, Math.ceil(diffMinutes)),
    lockWindow,
  };
}

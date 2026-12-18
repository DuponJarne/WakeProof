import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Alarm } from '../types/alarm';
import { getNextTriggerDate, formatTime24 } from '../utils/alarmTime';

// Ensure notifications show banner & play sound even when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.status === 'granted') return true;
    const requested = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowSound: true,
        allowBadge: false,
      },
    });
    return requested.status === 'granted';
  } catch {
    return false;
  }
}

/**
 * Cancels all scheduled WakeProof notifications and reschedules all enabled alarms.
 * On iOS, we schedule 3 staggered alerts (0s, +30s, +60s) for each alarm's next trigger
 * so locked-screen alerts keep pulsing until the user opens WakeProof.
 */
export async function syncAlarmNotifications(alarms: Alarm[]): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    const now = new Date();

    for (const alarm of alarms) {
      if (!alarm.enabled) continue;
      const next = getNextTriggerDate(alarm, now);
      if (!next) continue;

      const timeStr = formatTime24(alarm.hour, alarm.minute);
      const missionCount = alarm.missions.length;
      const body =
        missionCount > 0
          ? `${alarm.label || 'Alarm'} — Complete ${missionCount} mission${missionCount > 1 ? 's' : ''} to stop!`
          : `${alarm.label || 'Alarm'} — Time to wake up!`;

      // Schedule 3 staggered notifications (0s, +30s, +60s) for reliability on iOS lock screen
      for (const offsetSec of [0, 30, 60]) {
        const triggerDate = new Date(next.getTime() + offsetSec * 1000);
        if (triggerDate.getTime() <= Date.now() + 1000) continue;

        await Notifications.scheduleNotificationAsync({
          content: {
            title: `⏰ WakeProof ${timeStr}`,
            body,
            sound: 'default',
            data: {
              kind: 'alarm',
              alarmId: alarm.id,
            },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: triggerDate,
          },
        });
      }
    }
  } catch (err) {
    console.warn('[WakeProof] Notification sync failed:', err);
  }
}

export async function scheduleWakeUpCheckNotification(
  alarmId: string,
  alarmLabel: string,
  delayMinutes: number
): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  try {
    const triggerDate = new Date(Date.now() + delayMinutes * 60 * 1000);
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: '👀 Wake Up Check — Are you really awake?',
        body: `Tap to confirm for "${alarmLabel}" before time runs out, or the alarm will ring again!`,
        sound: undefined, // Silent prompt as specified!
        data: {
          kind: 'wakeup_check',
          alarmId,
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
      },
    });
  } catch {
    return null;
  }
}

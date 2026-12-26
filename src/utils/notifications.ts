import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

const DAILY_REMINDER_MESSAGES = [
  'Pip is cheering for you — ready for one tiny 2-minute step today?',
  'Small brave reps build real confidence. Want to check in with Pip?',
  'No pressure, just momentum. One gentle social rep keeps your streak warm.',
];

let handlerConfigured = false;

export function configureNotificationHandler(): void {
  if (Platform.OS === 'web' || handlerConfigured) return;
  handlerConfigured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function getNotificationPermissionGranted(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const settings = await Notifications.getPermissionsAsync();
    return settings.status === 'granted';
  } catch {
    return false;
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.status === 'granted') return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.status === 'granted';
  } catch {
    return false;
  }
}

export async function cancelAllReminders(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // Ignore if unavailable
  }
}

export async function scheduleDailyReminder(
  hour: number,
  minute: number,
): Promise<{ scheduled: boolean; reason?: string }> {
  if (Platform.OS === 'web') {
    return {
      scheduled: false,
      reason: 'Daily reminders are only available on iOS and Android.',
    };
  }

  try {
    configureNotificationHandler();
    const granted = await requestNotificationPermission();
    if (!granted) {
      return {
        scheduled: false,
        reason: 'Notification permission was not granted.',
      };
    }

    await Notifications.cancelAllScheduledNotificationsAsync();
    const body =
      DAILY_REMINDER_MESSAGES[
        Math.floor(Math.random() * DAILY_REMINDER_MESSAGES.length)
      ];

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Socialize Me',
        body,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
      },
    });

    return { scheduled: true };
  } catch {
    return {
      scheduled: false,
      reason: 'Could not schedule reminder on this device.',
    };
  }
}

export const SMART_REMINDER_CHANNEL_ID = 'smart-reminders';

const HOME_INACTIVITY_MESSAGES = [
  "Pip misses stepping out with you — it's been a few days at home. Ready for a tiny 2-minute outing?",
  'Fresh air and one small hello can shift the whole week. Want to pick a gentle step?',
  'No pressure at all — whenever you feel ready, Pip has a low-key outdoor step waiting for you.',
];

let channelConfigured = false;

export async function ensureNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android' || channelConfigured) return;
  try {
    await Notifications.setNotificationChannelAsync(SMART_REMINDER_CHANNEL_ID, {
      name: 'Smart Reminders',
      importance: AndroidImportance.DEFAULT,
    });
    channelConfigured = true;
  } catch {
    // Ignore if unavailable
  }
}

export async function cancelScheduledNotifications(
  ids: string[],
): Promise<void> {
  if (Platform.OS === 'web' || ids.length === 0) return;
  await Promise.all(
    ids.map(async (id) => {
      try {
        await Notifications.cancelScheduledNotificationAsync(id);
      } catch {
        // Ignore already-fired or unknown notification IDs
      }
    }),
  );
}

export async function scheduleSmartOutsideNudge(opts: {
  title: string;
  body: string;
  ladderItemId?: string;
  fireAt?: Date;
}): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  try {
    configureNotificationHandler();
    await ensureNotificationChannel();
    const granted = await getNotificationPermissionGranted();
    if (!granted) return null;

    const data: Record<string, string> = {
      kind: 'outside_challenge',
      route: '/log-step',
    };
    if (opts.ladderItemId) {
      data.ladderItemId = opts.ladderItemId;
    }

    const trigger: Notifications.NotificationTriggerInput = opts.fireAt
      ? {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: opts.fireAt,
          channelId:
            Platform.OS === 'android' ? SMART_REMINDER_CHANNEL_ID : undefined,
        }
      : null;

    return await Notifications.scheduleNotificationAsync({
      content: {
        title: opts.title,
        body: opts.body,
        data,
      },
      trigger,
    });
  } catch {
    return null;
  }
}

export async function scheduleSmartHomeNudgeBatch(
  dates: Date[],
): Promise<string[]> {
  if (Platform.OS === 'web' || dates.length === 0) return [];
  try {
    configureNotificationHandler();
    await ensureNotificationChannel();
    const granted = await getNotificationPermissionGranted();
    if (!granted) return [];

    const ids: string[] = [];
    for (let i = 0; i < dates.length; i++) {
      const body =
        HOME_INACTIVITY_MESSAGES[i % HOME_INACTIVITY_MESSAGES.length];
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Pip is checking in',
          body,
          data: {
            kind: 'home_inactivity',
            route: '/(tabs)/home',
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: dates[i],
          channelId:
            Platform.OS === 'android' ? SMART_REMINDER_CHANNEL_ID : undefined,
        },
      });
      ids.push(id);
    }
    return ids;
  } catch {
    return [];
  }
}

export function formatReminderTime(hour: number, minute: number): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  const displayMinute = minute.toString().padStart(2, '0');
  return `${displayHour}:${displayMinute} ${period}`;
}

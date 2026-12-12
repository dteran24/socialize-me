import * as Notifications from 'expo-notifications';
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

export function formatReminderTime(hour: number, minute: number): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  const displayMinute = minute.toString().padStart(2, '0');
  return `${displayHour}:${displayMinute} ${period}`;
}

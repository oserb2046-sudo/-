/**
 * קוד המכשיר להתראות (expo-notifications). אין כאן חישוב זמנים — רק תזמון של רשימה מוכנה.
 * בדפדפן נטען device.web.ts במקום הקובץ הזה.
 */
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { ScheduledNotification } from './scheduler';

export type PermissionState = 'granted' | 'denied' | 'undetermined' | 'unsupported';

export const notificationsSupported = true;

const CHANNEL_SOUND = 'reminders';
const CHANNEL_SILENT = 'reminders-silent';
const TEST_PREFIX = 'test:';

let initialized = false;

/** הצגת התראה גם כשהאפליקציה פתוחה, וערוצי אנדרואיד (עם צליל / שקט) */
export async function initNotifications(): Promise<void> {
  if (initialized) return;
  initialized = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_SOUND, {
      name: 'תזכורות',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
    });
    await Notifications.setNotificationChannelAsync(CHANNEL_SILENT, {
      name: 'תזכורות שקטות',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: null,
      enableVibrate: false,
    });
  }
}

function toState(p: Notifications.NotificationPermissionsStatus): PermissionState {
  if (p.granted || p.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) return 'granted';
  return p.canAskAgain ? 'undetermined' : 'denied';
}

export async function getPermission(): Promise<PermissionState> {
  return toState(await Notifications.getPermissionsAsync());
}

export async function requestPermission(): Promise<PermissionState> {
  await initNotifications(); // באנדרואיד 13 הבקשה מופיעה רק אחרי שיש ערוץ
  return toState(
    await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: true, allowBadge: false },
    }),
  );
}

/** אנדרואיד 12+: "שעונים מעוררים ותזכורות". באייפון ובאנדרואיד ישן תמיד true */
export async function getExactAlarmGranted(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    return (await Notifications.getExactAlarmPermissionsAsync()).granted;
  } catch {
    return true;
  }
}

/** פותח את מסך ההגדרות של המערכת וחוזר כשהמשתמש חוזר לאפליקציה */
export async function requestExactAlarm(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    return (await Notifications.requestExactAlarmPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

const content = (n: Pick<ScheduledNotification, 'title' | 'body' | 'sound'>): Notifications.NotificationContentInput => ({
  title: n.title,
  body: n.body,
  sound: n.sound ? 'default' : false,
  ...(Platform.OS === 'ios' ? { interruptionLevel: 'timeSensitive' as const } : {}),
});

/** מבטל את כל התזכורות שתוזמנו (חוץ מהתראת בדיקה) ומתזמן את הרשימה מחדש */
export async function scheduleAll(list: readonly ScheduledNotification[]): Promise<number> {
  await initNotifications();
  const pending = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    pending
      .filter((p) => !p.identifier.startsWith(TEST_PREFIX))
      .map((p) => Notifications.cancelScheduledNotificationAsync(p.identifier)),
  );
  let count = 0;
  for (const n of list) {
    await Notifications.scheduleNotificationAsync({
      identifier: n.id,
      content: content(n),
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: n.fireAt,
        channelId: n.sound ? CHANNEL_SOUND : CHANNEL_SILENT,
      },
    });
    count++;
  }
  return count;
}

/** התראת בדיקה: מיד, או בעוד X שניות (כדי לבדוק כשהאפליקציה סגורה) */
export async function sendTestNotification(n: Pick<ScheduledNotification, 'title' | 'body' | 'sound'>, delaySeconds = 0): Promise<void> {
  await initNotifications();
  await Notifications.scheduleNotificationAsync({
    identifier: `${TEST_PREFIX}${Date.now()}`,
    content: content(n),
    trigger:
      delaySeconds > 0
        ? {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: new Date(Date.now() + delaySeconds * 1000),
            channelId: n.sound ? CHANNEL_SOUND : CHANNEL_SILENT,
          }
        : Platform.OS === 'android'
          ? { channelId: n.sound ? CHANNEL_SOUND : CHANNEL_SILENT }
          : null,
  });
}

/** בדפדפן אין התראות מתוזמנות — המסך עובד, התזמון לא. */
import type { ScheduledNotification } from './scheduler';

export type PermissionState = 'granted' | 'denied' | 'undetermined' | 'unsupported';
export const notificationsSupported = false;
export async function initNotifications(): Promise<void> {}
export async function getPermission(): Promise<PermissionState> {
  return 'unsupported';
}
export async function requestPermission(): Promise<PermissionState> {
  return 'unsupported';
}
export async function getExactAlarmGranted(): Promise<boolean> {
  return true;
}
export async function requestExactAlarm(): Promise<boolean> {
  return true;
}
export async function scheduleAll(_list: readonly ScheduledNotification[]): Promise<number> {
  return 0;
}
export async function sendTestNotification(_n: Pick<ScheduledNotification, 'title' | 'body' | 'sound'>, _delaySeconds = 0): Promise<void> {}

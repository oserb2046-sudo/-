/**
 * חישוב + תזמון + שמירת "עד מתי מכוסה". משמש גם את האפליקציה וגם את משימת הרקע.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { REMINDERS_KEY, REMINDERS_META_KEY, SETTINGS_KEY } from '../state/storageKeys';
import { parseStored, Settings } from '../state/settingsModel';
import { parseRules, ReminderRule } from './rules';
import { buildSchedule, DEFAULT_WINDOW_DAYS } from './scheduler';
import { getPermission, scheduleAll } from './device';

export interface SyncMeta {
  /** עד מתי יש תזכורות מתוזמנות (ISO) */
  horizon: string | null;
  syncedAt: string;
  count: number;
}

export function parseMeta(raw: string | null): SyncMeta | null {
  if (!raw) return null;
  try {
    const m = JSON.parse(raw);
    return typeof m?.syncedAt === 'string' ? m : null;
  } catch {
    return null;
  }
}

/** מחשב את החלון המתגלגל ומתזמן אותו במכשיר. בלי הרשאה: לא מתזמן, ושומר אופק ריק */
export async function syncReminders(rules: readonly ReminderRule[], settings: Settings, now = new Date()): Promise<SyncMeta> {
  const permission = await getPermission();
  let meta: SyncMeta;
  if (permission !== 'granted') {
    meta = { horizon: null, syncedAt: now.toISOString(), count: 0 };
  } else {
    const schedule = buildSchedule(rules, now, DEFAULT_WINDOW_DAYS, { cities: settings.cities, minhagim: settings.minhagim });
    const count = await scheduleAll(schedule.notifications);
    const anyEnabled = rules.some((r) => r.enabled);
    meta = { horizon: anyEnabled ? schedule.horizon.toISOString() : null, syncedAt: now.toISOString(), count };
  }
  await AsyncStorage.setItem(REMINDERS_META_KEY, JSON.stringify(meta));
  return meta;
}

/** למשימת הרקע: קורא הכול מהאחסון */
export async function syncFromStorage(): Promise<SyncMeta> {
  const [s, r] = await Promise.all([AsyncStorage.getItem(SETTINGS_KEY), AsyncStorage.getItem(REMINDERS_KEY)]);
  return syncReminders(parseRules(r), parseStored(s));
}

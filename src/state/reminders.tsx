/**
 * כללי התזכורת של המשתמש + מצב ההרשאות והתזמון.
 * כל שינוי בכללים או בהגדרות → חישוב ותזמון מחדש. גם בכל חזרה לאפליקציה.
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { REMINDERS_KEY, REMINDERS_META_KEY } from './storageKeys';
import { useSettings } from './settings';
import { newRuleId, parseRules, ReminderRule, serializeRules } from '../reminders/rules';
import { parseMeta, syncReminders, SyncMeta } from '../reminders/sync';
import {
  getExactAlarmGranted,
  getPermission,
  initNotifications,
  notificationsSupported,
  PermissionState,
  requestExactAlarm,
  requestPermission,
} from '../reminders/device';
import { registerBackgroundTask } from '../reminders/background';

interface RemindersContextValue {
  loaded: boolean;
  rules: ReminderRule[];
  saveRule: (rule: Omit<ReminderRule, 'id'> & { id?: string }) => void;
  removeRule: (id: string) => void;
  toggleRule: (id: string, enabled: boolean) => void;
  supported: boolean;
  permission: PermissionState;
  exactAlarm: boolean;
  meta: SyncMeta | null;
  askPermission: () => Promise<PermissionState>;
  askExactAlarm: () => Promise<void>;
}

const RemindersContext = createContext<RemindersContextValue | null>(null);

export function RemindersProvider({ children }: { children: React.ReactNode }) {
  const { settings, loaded: settingsLoaded } = useSettings();
  const [loaded, setLoaded] = useState(false);
  const [rules, setRules] = useState<ReminderRule[]>([]);
  const [permission, setPermission] = useState<PermissionState>(notificationsSupported ? 'undetermined' : 'unsupported');
  const [exactAlarm, setExactAlarm] = useState(true);
  const [meta, setMeta] = useState<SyncMeta | null>(null);

  useEffect(() => {
    initNotifications().catch(() => {});
    registerBackgroundTask().catch(() => {});
    Promise.all([AsyncStorage.getItem(REMINDERS_KEY), AsyncStorage.getItem(REMINDERS_META_KEY)])
      .then(([r, m]) => {
        setRules(parseRules(r));
        setMeta(parseMeta(m));
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const refreshPermissions = useCallback(async () => {
    const [p, e] = await Promise.all([getPermission(), getExactAlarmGranted()]);
    setPermission(p);
    setExactAlarm(e);
    return p;
  }, []);

  // תזמון מחדש: אחרי שינוי (עם השהיה קצרה כדי לא לתזמן על כל לחיצה) ובחזרה לאפליקציה
  const latest = useRef({ rules, settings });
  latest.current = { rules, settings };
  const resync = useCallback(async () => {
    try {
      await refreshPermissions();
      setMeta(await syncReminders(latest.current.rules, latest.current.settings));
    } catch {
      // נשאר עם המצב הקודם; האזהרה במסך תופיע אם החלון נגמר
    }
  }, [refreshPermissions]);

  const ready = loaded && settingsLoaded;
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(resync, 600);
    return () => clearTimeout(t);
  }, [ready, rules, settings, resync]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active' && ready) resync();
    });
    return () => sub.remove();
  }, [ready, resync]);

  const persist = useCallback((fn: (r: ReminderRule[]) => ReminderRule[]) => {
    setRules((prev) => {
      const next = fn(prev);
      AsyncStorage.setItem(REMINDERS_KEY, serializeRules(next)).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo<RemindersContextValue>(
    () => ({
      loaded,
      rules,
      saveRule: (rule) =>
        persist((prev) => {
          if (rule.id && prev.some((r) => r.id === rule.id)) {
            return prev.map((r) => (r.id === rule.id ? ({ ...rule, id: r.id } as ReminderRule) : r));
          }
          return [...prev, { ...rule, id: newRuleId(prev) } as ReminderRule];
        }),
      removeRule: (id) => persist((prev) => prev.filter((r) => r.id !== id)),
      toggleRule: (id, enabled) => persist((prev) => prev.map((r) => (r.id === id ? { ...r, enabled } : r))),
      supported: notificationsSupported,
      permission,
      exactAlarm,
      meta,
      askPermission: async () => {
        const p = await requestPermission();
        setPermission(p);
        resync();
        return p;
      },
      askExactAlarm: async () => {
        setExactAlarm(await requestExactAlarm());
        resync();
      },
    }),
    [loaded, rules, persist, permission, exactAlarm, meta, resync],
  );

  return <RemindersContext.Provider value={value}>{children}</RemindersContext.Provider>;
}

export function useReminders(): RemindersContextValue {
  const v = useContext(RemindersContext);
  if (!v) throw new Error('useReminders must be used inside RemindersProvider');
  return v;
}

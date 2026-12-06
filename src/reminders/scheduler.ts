/**
 * חישוב רשימת ההתראות (SPEC.md 7.5) — פונקציה טהורה, נפרדת מקוד המכשיר.
 * זמן כל התראה = הזמן ההלכתי המוצג (מעוגל) לאותו יום ועיר + offset.
 */
import { City, DEFAULT_CITY_ID } from '../config/cities';
import type { Minhagim } from '../config/minhagim';
import { getZmanim } from '../core/zmanim';
import { DayInfo, getDayInfo, getRestPeriods, isRestTime, RestPeriod } from '../core/shabbat';
import { formatTime, israelCivilDate, israelMidnight, israelParts, roundDate } from '../core/format';
import { dayOfWeekName } from '../core/hebrewDate';
import { ReminderRule, REMINDER_ZMAN_LABELS, autoLabel } from './rules';

/** iOS מגביל ל־64 התראות ממתינות; משאירים מרווח */
export const MAX_NOTIFICATIONS = 60;
export const DEFAULT_WINDOW_DAYS = 10;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

export interface ScheduledNotification {
  /** `${ruleId}:YYYY-MM-DD` */
  id: string;
  ruleId: string;
  fireAt: Date;
  title: string;
  body: string;
  sound: boolean;
}

export interface Schedule {
  notifications: ScheduledNotification[];
  /** עד מתי התזכורות מכוסות (אחרי זה צריך לתזמן מחדש) */
  horizon: Date;
  /** האם נחתך בגלל התקרה */
  capped: boolean;
}

export interface ScheduleContext {
  cities: readonly City[];
  minhagim: Minhagim;
}

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function resolveCity(cityId: string, cities: readonly City[]): City {
  return cities.find((c) => c.id === cityId) ?? cities.find((c) => c.id === DEFAULT_CITY_ID) ?? cities[0];
}

function dayMatches(rule: ReminderRule, date: Date, info: DayInfo): boolean {
  const { days } = rule;
  if (Array.isArray(days)) return days.includes(date.getDay());
  switch (days) {
    case 'daily':
      return true;
    case 'weekdays':
      return !info.isShabbat && !info.isYomTov;
    case 'friday':
      return date.getDay() === 5;
    case 'erevShabbatOrChag':
      return info.isErevShabbatOrChag;
  }
}

/** הזמן ההלכתי של הכלל ביום הזה, כפי שמוצג באפליקציה; undefined אם אין כזה ביום הזה */
function zmanTime(rule: ReminderRule, date: Date, city: City, minhagim: Minhagim, info: DayInfo): Date | undefined {
  if (rule.zman === 'candleLighting') return info.isErevShabbatOrChag ? info.candleLighting : undefined;
  if (rule.zman === 'havdalah') return info.havdalah;
  return roundDate(getZmanim(date, city, minhagim)[rule.zman], minhagim.rounding[rule.zman]);
}

export function buildSchedule(
  rules: readonly ReminderRule[],
  now: Date,
  days: number = DEFAULT_WINDOW_DAYS,
  ctx: ScheduleContext,
  max: number = MAX_NOTIFICATIONS,
): Schedule {
  const start = israelCivilDate(now);
  const { minhagim } = ctx;
  const infoCache = new Map<string, DayInfo>();
  const restCache = new Map<string, RestPeriod[]>();
  const out: ScheduledNotification[] = [];

  for (const rule of rules) {
    if (!rule.enabled) continue;
    const city = resolveCity(rule.cityId, ctx.cities);
    if (minhagim.muteRemindersOnShabbatChag && !restCache.has(city.id)) {
      restCache.set(city.id, getRestPeriods(start, days, city, minhagim));
    }
    for (let i = 0; i < days; i++) {
      const date = addDays(start, i);
      const key = `${city.id}:${isoDay(date)}`;
      let info = infoCache.get(key);
      if (!info) {
        info = getDayInfo(date, city, minhagim);
        infoCache.set(key, info);
      }
      if (!dayMatches(rule, date, info)) continue;
      const zman = zmanTime(rule, date, city, minhagim, info);
      if (!zman || Number.isNaN(zman.getTime())) continue;
      const fireAt = new Date(zman.getTime() + rule.offsetMinutes * MINUTE);
      if (fireAt.getTime() <= now.getTime()) continue;
      if (minhagim.muteRemindersOnShabbatChag && isRestTime(fireAt, restCache.get(city.id)!)) continue;
      out.push({
        id: `${rule.id}:${isoDay(date)}`,
        ruleId: rule.id,
        fireAt,
        title: autoLabel(rule),
        body: `${REMINDER_ZMAN_LABELS[rule.zman]} ב${city.name}: ${formatTime(zman)}`,
        sound: rule.sound,
      });
    }
  }

  out.sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime() || a.id.localeCompare(b.id));
  const capped = out.length > max;
  const notifications = capped ? out.slice(0, max) : out;
  const horizon = capped ? notifications[notifications.length - 1].fireAt : israelMidnight(addDays(start, days));
  return { notifications, horizon, capped };
}

/** "היום, 16:12" / "מחר, 16:12" / "יום רביעי, 16:12" — לפי התאריך בישראל */
export function formatRelativeDay(at: Date, now: Date): string {
  const a = israelCivilDate(at);
  const b = israelCivilDate(now);
  const diff = Math.round((Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) - Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())) / (24 * HOUR));
  const time = formatTime(at);
  if (diff === 0) return `היום, ${time}`;
  if (diff === 1) return `מחר, ${time}`;
  if (diff > 1 && diff < 7) return `${dayOfWeekName(a)}, ${time}`;
  const p = israelParts(at);
  return `${p.day}.${p.month}, ${time}`;
}

/** אזהרה: נשארו פחות מ־48 שעות של תזכורות מתוזמנות (או שלא תוזמן כלום) */
export function windowEndsSoon(horizon: Date | null, now: Date): boolean {
  if (!horizon) return true;
  return horizon.getTime() - now.getTime() < 48 * HOUR;
}

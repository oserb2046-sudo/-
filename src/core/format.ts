/**
 * עיצוב שעות ותאריכים לפי שעון ישראל.
 * אסור להוסיף +2/+3 ידנית: אזור הזמן מגיע מ־Intl (Asia/Jerusalem), כולל שעון קיץ.
 */
import { TZID } from '../config/cities';
import type { Rounding } from '../config/minhagim';

const MINUTE = 60_000;

export function roundDate(date: Date, rounding: Rounding): Date {
  const t = date.getTime();
  if (Number.isNaN(t)) return date;
  const fn = rounding === 'floor' ? Math.floor : rounding === 'ceil' ? Math.ceil : Math.round;
  return new Date(fn(t / MINUTE) * MINUTE);
}

const timeFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZID,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const partsFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZID,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
  hourCycle: 'h23',
});

/** HH:mm בשעון ישראל */
export function formatTime(date: Date, rounding: Rounding = 'nearest'): string {
  return timeFmt.format(roundDate(date, rounding));
}

export interface IsraelParts {
  year: number;
  month: number; // 1–12
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export function israelParts(date: Date): IsraelParts {
  const p: Record<string, number> = {};
  for (const { type, value } of partsFmt.formatToParts(date)) {
    if (type !== 'literal') p[type] = Number(value);
  }
  return {
    year: p.year,
    month: p.month,
    day: p.day,
    hour: p.hour % 24,
    minute: p.minute,
    second: p.second,
  };
}

/**
 * "התאריך האזרחי" בישראל ברגע נתון, כ־Date של חצות מקומית.
 * זה הפורמט שכל פונקציות core/ מקבלות כ"יום".
 */
export function israelCivilDate(now: Date): Date {
  const { year, month, day } = israelParts(now);
  return new Date(year, month - 1, day);
}

/** משך בעברית: "42 דק׳", "שעה ו־5 דק׳", "שעתיים", "3 שע׳ ו־5 דק׳" */
export function formatDuration(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  const min = m === 1 ? 'דקה' : `${m} דק׳`;
  if (h === 0) return min;
  const hours = h === 1 ? 'שעה' : h === 2 ? 'שעתיים' : m === 0 ? `${h} שעות` : `${h} שע׳`;
  if (m === 0) return hours;
  return m === 1 ? `${hours} ודקה` : `${hours} ו־${min}`;
}

/** "סוף זמן ק"ש — גר"א בעוד 42 דק׳" */
export function countdownText(label: string, minutes: number): string {
  return `${label} בעוד ${formatDuration(minutes)}`;
}

/**
 * הרגע של חצות (00:00) בישראל בתאריך האזרחי הנתון.
 * ההפרש מ־UTC נלקח מ־Intl (Asia/Jerusalem), לא מקודד.
 */
export function israelMidnight(civilDate: Date): Date {
  const utc = Date.UTC(civilDate.getFullYear(), civilDate.getMonth(), civilDate.getDate());
  const offsetAt = (t: number) => {
    const p = israelParts(new Date(t));
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - t;
  };
  let t = utc - offsetAt(utc);
  t = utc - offsetAt(t); // תיקון אם המעבר לשעון קיץ נופל באמצע
  return new Date(t);
}

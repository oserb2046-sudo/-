/**
 * נתוני התצוגה החודשית — חודש עברי או לועזי — פונקציה טהורה.
 */
import { HDate } from '@hebcal/core';
import type { City } from '../config/cities';
import type { Minhagim } from '../config/minhagim';
import { getDayInfo } from './shabbat';
import { formatTime } from './format';
import { stripParasha } from './weekView';
import {
  toHebrew,
  hebrewDayLetters,
  hebrewMonthDays,
  gregorianMonthDays,
  hebrewMonthTitle,
  hebrewMonthName,
  hebrewYearLetters,
  gregorianMonthTitle,
  gregorianMonthName,
} from './hebrewDate';

export type MonthMode = 'hebrew' | 'gregorian';

/** חודש: לועזי 1–12, או עברי לפי מספור hebcal (ניסן = 1, תשרי = 7) */
export interface MonthRef {
  mode: MonthMode;
  year: number;
  month: number;
}

export interface MonthCell {
  date: Date;
  hebrewDay: string;
  gregorianDay: number;
  isShabbat: boolean;
  isYomTov: boolean;
  roshChodesh: boolean;
  isFast: boolean;
  /** שם חג/צום/ראש חודש קצר, אם יש */
  holiday?: string;
  /** בערב שבת / ערב חג */
  candleLighting?: string;
  /** בשבת, בלי המילה "פרשת" */
  parasha?: string;
}

export interface MonthView {
  ref: MonthRef;
  title: string;
  subtitle: string;
  /** שבועות של 7 תאים (ראשון–שבת); null = מחוץ לחודש */
  weeks: (MonthCell | null)[][];
}

export function monthOf(date: Date, mode: MonthMode): MonthRef {
  if (mode === 'gregorian') return { mode, year: date.getFullYear(), month: date.getMonth() + 1 };
  const h = toHebrew(date);
  return { mode, year: h.year, month: h.month };
}

export function monthDays(ref: MonthRef): Date[] {
  return ref.mode === 'gregorian'
    ? gregorianMonthDays(ref.year, ref.month)
    : hebrewMonthDays(ref.year, ref.month);
}

export function shiftMonth(ref: MonthRef, delta: number): MonthRef {
  if (ref.mode === 'gregorian') {
    const d = new Date(ref.year, ref.month - 1 + delta, 1);
    return { mode: 'gregorian', year: d.getFullYear(), month: d.getMonth() + 1 };
  }
  // עברי: מיום א׳ קופצים קדימה באורך החודש, או אחורה ליום שלפניו (אדר א׳/ב׳ מטופלים מעצמם)
  let hd = new HDate(1, ref.month, ref.year);
  for (let i = 0; i < Math.abs(delta); i++) {
    const target = delta > 0 ? new HDate(hd.abs() + hd.daysInMonth()) : new HDate(hd.abs() - 1);
    hd = new HDate(1, target.getMonth(), target.getFullYear());
  }
  return { mode: 'hebrew', year: hd.getFullYear(), month: hd.getMonth() };
}

/** שם קצר לתא: צום > ראש חודש ("ר״ח טבת") > החג הראשון; "חנוכה: ג׳ נרות" → "חנוכה" */
function cellHoliday(info: ReturnType<typeof getDayInfo>): string | undefined {
  if (info.isFastDay && info.fast) return info.fast.name;
  const rc = info.holidays.find((h) => h.startsWith('ראש חודש'));
  if (rc) return rc.replace(/^ראש חודש/, 'ר״ח');
  const first = info.holidays[0];
  return first?.split(':')[0];
}

function subtitleFor(ref: MonthRef, days: Date[]): string {
  const first = days[0];
  const last = days[days.length - 1];
  if (ref.mode === 'hebrew') {
    const a = first.getMonth() + 1;
    const b = last.getMonth() + 1;
    if (a === b) return gregorianMonthTitle(first.getFullYear(), a);
    if (first.getFullYear() === last.getFullYear()) {
      return `${gregorianMonthName(a)}–${gregorianMonthName(b)} ${last.getFullYear()}`;
    }
    return `${gregorianMonthTitle(first.getFullYear(), a)}–${gregorianMonthTitle(last.getFullYear(), b)}`;
  }
  const a = toHebrew(first);
  const b = toHebrew(last);
  if (a.month === b.month) return hebrewMonthTitle(a.year, a.month);
  if (a.year === b.year) {
    return `${hebrewMonthName(a.year, a.month)}–${hebrewMonthName(b.year, b.month)} ${hebrewYearLetters(a.year)}`;
  }
  return `${hebrewMonthTitle(a.year, a.month)}–${hebrewMonthTitle(b.year, b.month)}`;
}

export function buildMonthView(ref: MonthRef, city: City, minhagim: Minhagim): MonthView {
  const days = monthDays(ref);
  const cells: (MonthCell | null)[] = Array(days[0].getDay()).fill(null);
  for (const date of days) {
    const info = getDayInfo(date, city, minhagim);
    const cell: MonthCell = {
      date,
      hebrewDay: hebrewDayLetters(date),
      gregorianDay: date.getDate(),
      isShabbat: info.isShabbat,
      isYomTov: info.isYomTov,
      roshChodesh: info.roshChodesh,
      isFast: info.isFastDay,
    };
    const holiday = cellHoliday(info);
    if (holiday) cell.holiday = holiday;
    if (info.candleLighting && info.isErevShabbatOrChag) cell.candleLighting = formatTime(info.candleLighting);
    if (info.parasha) cell.parasha = stripParasha(info.parasha);
    cells.push(cell);
  }
  while (cells.length % 7) cells.push(null);
  const weeks: (MonthCell | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  return {
    ref,
    title: ref.mode === 'gregorian' ? gregorianMonthTitle(ref.year, ref.month) : hebrewMonthTitle(ref.year, ref.month),
    subtitle: subtitleFor(ref, days),
    weeks,
  };
}

/**
 * תאריך עברי ולועזי. מקבל "תאריך אזרחי" (Date של חצות מקומית), כמו כל core/.
 */
import { HDate, months, gematriya } from '@hebcal/core';

export const HebrewMonth = {
  NISAN: months.NISAN,
  IYYAR: months.IYYAR,
  SIVAN: months.SIVAN,
  TAMUZ: months.TAMUZ,
  AV: months.AV,
  ELUL: months.ELUL,
  TISHREI: months.TISHREI,
  CHESHVAN: months.CHESHVAN,
  KISLEV: months.KISLEV,
  TEVET: months.TEVET,
  SHVAT: months.SHVAT,
  /** בשנה פשוטה: "אדר" */
  ADAR_I: months.ADAR_I,
  ADAR_II: months.ADAR_II,
} as const;

export interface HebrewYMD {
  year: number;
  month: number;
  day: number;
}

export function toHebrew(date: Date): HebrewYMD {
  const hd = new HDate(date);
  return { year: hd.getFullYear(), month: hd.getMonth(), day: hd.getDate() };
}

export function fromHebrew(year: number, month: number, day: number): Date {
  return new HDate(day, month, year).greg();
}

/** "כ״ו כסלו תשפ״ז" */
export function hebrewDateString(date: Date): string {
  return new HDate(date).renderGematriya(true);
}

/** מספר היום באותיות: "ה׳", "ט״ו" */
export function hebrewDayLetters(date: Date): string {
  return gematriya(new HDate(date).getDate());
}

const DAY_NAMES = ['יום ראשון', 'יום שני', 'יום שלישי', 'יום רביעי', 'יום חמישי', 'יום שישי', 'שבת'];

export function dayOfWeekName(date: Date): string {
  return DAY_NAMES[date.getDay()];
}

/** "יום ראשון, ה׳ כסלו תשפ״ז" */
export function fullHebrewHeader(date: Date): string {
  return `${dayOfWeekName(date)}, ${hebrewDateString(date)}`;
}

const GREG_MONTHS = [
  'ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני',
  'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר',
];

/** "6 בדצמבר 2026" */
export function gregorianDateString(date: Date): string {
  return `${date.getDate()} ב${GREG_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** "דצמבר 2026" */
export function gregorianMonthTitle(year: number, month: number): string {
  return `${GREG_MONTHS[month - 1]} ${year}`;
}

/** "כסלו תשפ״ז", "אדר א׳ תשפ״ז" */
export function hebrewMonthTitle(year: number, month: number): string {
  const full = new HDate(1, month, year).renderGematriya(true); // "א׳ כסלו תשפ״ז"
  return full.slice(full.indexOf(' ') + 1);
}

/** כל ימי החודש העברי, כתאריכים אזרחיים */
export function hebrewMonthDays(year: number, month: number): Date[] {
  const n = HDate.daysInMonth(month, year);
  return Array.from({ length: n }, (_, i) => new HDate(i + 1, month, year).greg());
}

/** כל ימי החודש הלועזי (חודש 1–12) */
export function gregorianMonthDays(year: number, month: number): Date[] {
  const n = new Date(year, month, 0).getDate();
  return Array.from({ length: n }, (_, i) => new Date(year, month - 1, i + 1));
}

/** שם החודש העברי בלי שנה: "כסלו", "אדר א׳" */
export function hebrewMonthName(year: number, month: number): string {
  const t = hebrewMonthTitle(year, month);
  return t.slice(0, t.lastIndexOf(' '));
}

/** השנה העברית באותיות: "תשפ״ז" */
export function hebrewYearLetters(year: number): string {
  const t = hebrewMonthTitle(year, months.TISHREI);
  return t.slice(t.lastIndexOf(' ') + 1);
}

export function gregorianMonthName(month: number): string {
  return GREG_MONTHS[month - 1];
}

/** טווח עברי: "ג׳–ט׳ טבת תשפ״ז" / "כ״ז כסלו – ג׳ טבת תשפ״ז" / שנים שונות: מלא בשני הצדדים */
export function hebrewRangeTitle(from: Date, to: Date): string {
  const a = toHebrew(from);
  const b = toHebrew(to);
  if (a.year !== b.year) return `${hebrewDateString(from)} – ${hebrewDateString(to)}`;
  const year = hebrewYearLetters(a.year);
  if (a.month !== b.month) {
    return `${gematriya(a.day)} ${hebrewMonthName(a.year, a.month)} – ${gematriya(b.day)} ${hebrewMonthName(b.year, b.month)} ${year}`;
  }
  return `${gematriya(a.day)}–${gematriya(b.day)} ${hebrewMonthName(a.year, a.month)} ${year}`;
}

/** טווח לועזי: "13–19 בדצמבר 2026" / "27 בדצמבר 2026 – 2 בינואר 2027" */
export function gregorianRangeTitle(from: Date, to: Date): string {
  if (from.getFullYear() !== to.getFullYear()) {
    return `${gregorianDateString(from)} – ${gregorianDateString(to)}`;
  }
  if (from.getMonth() !== to.getMonth()) {
    return `${from.getDate()} ב${GREG_MONTHS[from.getMonth()]} – ${to.getDate()} ב${GREG_MONTHS[to.getMonth()]} ${to.getFullYear()}`;
  }
  return `${from.getDate()}–${to.getDate()} ב${GREG_MONTHS[to.getMonth()]} ${to.getFullYear()}`;
}

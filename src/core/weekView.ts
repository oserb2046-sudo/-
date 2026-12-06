/**
 * נתוני התצוגה השבועית (ראשון עד שבת) — פונקציה טהורה.
 */
import type { City } from '../config/cities';
import type { Minhagim, ZmanKey } from '../config/minhagim';
import { getZmanim, formatZman } from './zmanim';
import { getDayInfo } from './shabbat';
import { formatTime } from './format';
import {
  dayOfWeekName,
  hebrewDateString,
  gregorianDateString,
  hebrewRangeTitle,
  gregorianRangeTitle,
} from './hebrewDate';

export interface WeekDay {
  date: Date;
  dayName: string;
  hebrewDate: string;
  gregorianDate: string;
  isShabbatOrChag: boolean;
  main: { id: ZmanKey; label: string; text: string }[];
  candleLighting?: string;
  havdalah?: string;
  /** שם הפרשה בלי המילה "פרשת" */
  parasha?: string;
  tags: string[];
}

export interface WeekView {
  start: Date;
  hebrewTitle: string;
  gregorianTitle: string;
  days: WeekDay[];
}

const MAIN: [ZmanKey, string][] = [
  ['sunrise', 'הנץ'],
  ['sofZmanShma', 'סוף ק"ש'],
  ['sunset', 'שקיעה'],
  ['tzeit', 'צאה"כ'],
];

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export function weekStart(date: Date): Date {
  return addDays(date, -date.getDay());
}

export const stripParasha = (p: string) => p.replace(/^פרשת\s+/, '');

export function buildWeekView(anyDay: Date, city: City, minhagim: Minhagim): WeekView {
  const start = weekStart(anyDay);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(start, i);
    const z = getZmanim(date, city, minhagim);
    const info = getDayInfo(date, city, minhagim);
    const day: WeekDay = {
      date,
      dayName: dayOfWeekName(date),
      hebrewDate: hebrewDateString(date),
      gregorianDate: gregorianDateString(date),
      isShabbatOrChag: info.isShabbat || info.isYomTov,
      main: MAIN.map(([id, label]) => ({ id, label, text: formatZman(id, z[id], minhagim) })),
      tags: info.holidays,
    };
    if (info.candleLighting) day.candleLighting = formatTime(info.candleLighting);
    if (info.havdalah) day.havdalah = formatTime(info.havdalah);
    if (info.parasha) day.parasha = stripParasha(info.parasha);
    return day;
  });
  return {
    start,
    hebrewTitle: hebrewRangeTitle(days[0].date, days[6].date),
    gregorianTitle: gregorianRangeTitle(days[0].date, days[6].date),
    days,
  };
}

/**
 * מידע יומי: שבת וחגים, הדלקת נרות, הבדלה, פרשה, צומות, חמץ, חנוכה, עומר,
 * וטווחי "שבת/חג" (מהדלקת נרות ועד הבדלה) להשתקת תזכורות.
 *
 * מבנה הלוח (אילו ימים יש בהם הדלקה/הבדלה/צום) מגיע מ־HebrewCalendar של hebcal.
 * השעות עצמן מחושבות כאן מחדש לפי Minhagim, עם עיגול הלכתי:
 * הדלקה ותחילת צום כלפי מטה, הבדלה וסוף צום כלפי מעלה, זמני חמץ כלפי מטה.
 */
import {
  HebrewCalendar,
  CandleLightingEvent,
  HavdalahEvent,
  ParshaEvent,
  OmerEvent,
  HolidayEvent,
  FastDayEvent,
  TimedChanukahEvent,
  Event,
  flags,
} from '@hebcal/core';
import type { City } from '../config/cities';
import type { Minhagim } from '../config/minhagim';
import { toLocation } from './location';
import { makeZmanim, mgaDay, hoursInto } from './zmanim';
import { roundDate } from './format';
import { toHebrew, HebrewMonth } from './hebrewDate';

const MINUTE = 60_000;
const LOCALE = 'he-x-NoNikud';

export interface FastInfo {
  name: string;
  /** תחילת הצום ביום הזה (צום קל: עלות השחר; תשעה באב: השקיעה בערב) */
  start?: Date;
  /** סוף הצום ביום הזה */
  end?: Date;
}

export interface ChametzInfo {
  sofAchilaGRA: Date;
  sofAchilaMGA: Date;
  sofBiurGRA: Date;
  sofBiurMGA: Date;
}

export interface DayInfo {
  date: Date;
  isShabbat: boolean;
  isYomTov: boolean;
  /** יום צום (צום קל, תשעה באב, יום כיפור) — לא ערב הצום */
  isFastDay: boolean;
  /** יש הדלקת נרות היום לפני השקיעה (ערב שבת / ערב חג) */
  isErevShabbatOrChag: boolean;
  candleLighting?: Date;
  /** הדלקה במוצאי שבת/חג לכבוד יום טוב שני/שבת (אחרי צאת הכוכבים) */
  candleLightingAfterTzeit?: boolean;
  havdalah?: Date;
  rabbeinuTam?: Date;
  parasha?: string;
  holidays: string[];
  roshChodesh: boolean;
  omer?: { day: number };
  fast?: FastInfo;
  chametz?: ChametzInfo;
  chanukah?: { candles: number; time: Date };
}

const addMin = (d: Date, minutes: number) => new Date(d.getTime() + minutes * MINUTE);
const floor = (d: Date) => roundDate(d, 'floor');
const ceil = (d: Date) => roundDate(d, 'ceil');
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

function dayEvents(date: Date, city: City, minhagim: Minhagim): Event[] {
  return HebrewCalendar.calendar({
    start: date,
    end: date,
    location: toLocation(city),
    il: true,
    candlelighting: true,
    sedrot: true,
    omer: true,
    noModern: !minhagim.showModernHolidays,
  });
}

export function getDayInfo(date: Date, city: City, minhagim: Minhagim): DayInfo {
  const events = dayEvents(date, city, minhagim);
  const z = makeZmanim(date, city, minhagim);
  const sunset = z.sunset();

  const havdalahTime = ceil(
    minhagim.havdalahMethod === 'fixedMinutes'
      ? addMin(sunset, minhagim.havdalahMinutes)
      : z.tzeit(minhagim.havdalahDeg),
  );

  const info: DayInfo = {
    date,
    isShabbat: date.getDay() === 6,
    isYomTov: false,
    isFastDay: false,
    isErevShabbatOrChag: false,
    holidays: [],
    roshChodesh: false,
  };

  for (const ev of events) {
    const mask = ev.getFlags();

    if (ev instanceof CandleLightingEvent) {
      if (mask & flags.LIGHT_CANDLES_TZEIS) {
        info.candleLighting = havdalahTime;
        info.candleLightingAfterTzeit = true;
      } else {
        info.candleLighting = floor(addMin(sunset, -city.candleLightingMinutes));
        info.isErevShabbatOrChag = true;
      }
    } else if (ev instanceof HavdalahEvent) {
      info.havdalah = havdalahTime;
      if (minhagim.showRabbeinuTam) {
        info.rabbeinuTam = ceil(addMin(sunset, minhagim.rabbeinuTamMinutes));
      }
    } else if (ev instanceof ParshaEvent) {
      info.parasha = ev.render(LOCALE);
    } else if (ev instanceof OmerEvent) {
      info.omer = { day: ev.omer };
    } else if (ev instanceof HolidayEvent) {
      info.holidays.push(ev.render(LOCALE));
      if (mask & flags.CHAG) info.isYomTov = true;
      if (mask & flags.ROSH_CHODESH) info.roshChodesh = true;
      if (mask & (flags.MINOR_FAST | flags.MAJOR_FAST) && !(mask & flags.EREV)) info.isFastDay = true;

      if (ev instanceof FastDayEvent) {
        const fast: FastInfo = { name: ev.render(LOCALE) };
        if (ev.startEvent) {
          // ערב תשעה באב: מהשקיעה. צום קל: מעלות השחר (לפי שיטת עלות השחר)
          fast.start = floor(mask & flags.EREV ? sunset : mgaDay(z, minhagim).start);
        }
        if (ev.endEvent) {
          fast.end = ceil(z.tzeit(minhagim.fastEndDeg));
        }
        info.fast = fast;
      }

      if (ev instanceof TimedChanukahEvent) {
        const m = /(\d+) Candle/.exec(ev.getDesc());
        if (m) info.chanukah = { candles: Number(m[1]), time: new Date(NaN) };
      }
    }
  }

  // זמן הדלקת חנוכה: ערב שבת — עם נרות שבת; מוצאי שבת — אחרי הבדלה; חול — לפי ההגדרה
  if (info.chanukah) {
    info.chanukah.time =
      info.candleLighting && info.isErevShabbatOrChag
        ? info.candleLighting
        : info.havdalah
          ? info.havdalah
          : minhagim.chanukahLighting === 'sunset'
            ? floor(sunset)
            : ceil(z.tzeit(minhagim.tzeitDeg));
  }

  const h = toHebrew(date);
  if (h.month === HebrewMonth.NISAN && h.day === 14) {
    const sunrise = z.sunrise();
    const mga = mgaDay(z, minhagim);
    info.chametz = {
      sofAchilaGRA: floor(hoursInto(sunrise, sunset, 4)),
      sofBiurGRA: floor(hoursInto(sunrise, sunset, 5)),
      sofAchilaMGA: floor(hoursInto(mga.start, mga.end, 4)),
      sofBiurMGA: floor(hoursInto(mga.start, mga.end, 5)),
    };
  }

  return info;
}

export interface RestPeriod {
  start: Date;
  end: Date;
}

/**
 * טווחי שבת/חג (מהדלקת נרות ועד הבדלה) שנוגעים בימים [from, from+days).
 * שבת+חג רצופים נותנים טווח אחד.
 */
export function getRestPeriods(
  from: Date,
  days: number,
  city: City,
  minhagim: Minhagim,
): RestPeriod[] {
  const LOOKAROUND = 3; // ר"ה + שבת = עד 3 ימים רצופים
  const windowStart = from.getTime();
  const windowEnd = addDays(from, days).getTime();
  const periods: RestPeriod[] = [];
  let openStart: Date | null = null;

  for (let i = -LOOKAROUND; i < days + LOOKAROUND; i++) {
    const info = getDayInfo(addDays(from, i), city, minhagim);
    if (info.candleLighting && !openStart && info.isErevShabbatOrChag) {
      openStart = info.candleLighting;
    }
    if (info.havdalah && openStart) {
      periods.push({ start: openStart, end: info.havdalah });
      openStart = null;
    }
  }

  return periods.filter((p) => p.end.getTime() > windowStart && p.start.getTime() < windowEnd);
}

export function isRestTime(instant: Date, periods: readonly RestPeriod[]): boolean {
  const t = instant.getTime();
  return periods.some((p) => t >= p.start.getTime() && t < p.end.getTime());
}

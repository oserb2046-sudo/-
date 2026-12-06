/**
 * זמני היום. מחזיר זמנים מדויקים (בלי עיגול); העיגול נעשה רק בתצוגה (formatZman).
 * כל השיטות נקבעות ב־Minhagim — אין כאן מנהג קשיח.
 */
import { Zmanim } from '@hebcal/core';
import type { City } from '../config/cities';
import type { Minhagim, ZmanKey } from '../config/minhagim';
import { toLocation, effectiveUseElevation } from './location';
import { formatTime } from './format';

const MINUTE = 60_000;

export type ZmanimResult = Record<ZmanKey, Date>;

export function makeZmanim(date: Date, city: City, minhagim: Minhagim): Zmanim {
  return new Zmanim(toLocation(city), date, effectiveUseElevation(city, minhagim));
}

const nextDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);

const addMs = (d: Date, ms: number) => new Date(d.getTime() + ms);

/** תחילת וסוף היום לשיטת המג"א, לפי שיטת עלות השחר */
export function mgaDay(z: Zmanim, minhagim: Minhagim): { start: Date; end: Date } {
  if (minhagim.alotMethod === 'min72') {
    return { start: addMs(z.sunrise(), -72 * MINUTE), end: addMs(z.sunset(), 72 * MINUTE) };
  }
  return { start: z.alotHaShachar(), end: z.tzeit(16.1) };
}

/** שעה זמנית מתחילת היום */
export function hoursInto(start: Date, end: Date, hours: number): Date {
  return addMs(start, ((end.getTime() - start.getTime()) / 12) * hours);
}

export function getZmanim(date: Date, city: City, minhagim: Minhagim): ZmanimResult {
  const z = makeZmanim(date, city, minhagim);
  const sunrise = z.sunrise();
  const sunset = z.sunset();
  const mga = mgaDay(z, minhagim);

  return {
    alotHaShachar: mga.start,
    misheyakir: z.misheyakir(),
    sunrise,
    sofZmanShmaMGA: hoursInto(mga.start, mga.end, 3),
    sofZmanShma: hoursInto(sunrise, sunset, 3),
    sofZmanTfillaMGA: hoursInto(mga.start, mga.end, 4),
    sofZmanTfilla: hoursInto(sunrise, sunset, 4),
    chatzot: hoursInto(sunrise, sunset, 6),
    minchaGedola: hoursInto(sunrise, sunset, 6.5),
    minchaKetana: hoursInto(sunrise, sunset, 9.5),
    plagHaMincha: hoursInto(sunrise, sunset, 10.75),
    sunset,
    tzeit: z.tzeit(minhagim.tzeitDeg),
    // ב־hebcal, chatzotNight() הוא חצות הלילה *שלפני* היום. חצות הלילה הבא = של מחר
    chatzotNight: makeZmanim(nextDay(date), city, minhagim).chatzotNight(),
  };
}

export function formatZman(key: ZmanKey, date: Date, minhagim: Minhagim): string {
  return formatTime(date, minhagim.rounding[key]);
}

export interface NextZman {
  key: ZmanKey;
  time: Date;
  minutesUntil: number;
}

/** הזמן הבא (מבין המפתחות המוצגים, בסדרם) אחרי `now`, או null */
export function nextZman(
  now: Date,
  zmanim: ZmanimResult,
  keys: readonly ZmanKey[],
): NextZman | null {
  const upcoming = keys
    .map((key) => ({ key, time: zmanim[key] }))
    .filter(({ time }) => time.getTime() > now.getTime())
    .sort((a, b) => a.time.getTime() - b.time.getTime());
  if (!upcoming.length) return null;
  const { key, time } = upcoming[0];
  return { key, time, minutesUntil: Math.ceil((time.getTime() - now.getTime()) / MINUTE) };
}

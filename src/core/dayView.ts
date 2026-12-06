/**
 * נתוני התצוגה היומית — פונקציה טהורה (בלי React), כדי שאפשר לבדוק אותה.
 */
import { gematriya } from '@hebcal/core';
import type { City } from '../config/cities';
import { Minhagim, ZmanKey, ZMAN_ORDER, ZMAN_LABELS } from '../config/minhagim';
import { getZmanim, formatZman, nextZman, NextZman } from './zmanim';
import { getDayInfo } from './shabbat';
import { formatTime, israelCivilDate } from './format';
import { fullHebrewHeader, gregorianDateString } from './hebrewDate';

export interface DayRow {
  id: string;
  label: string;
  time: Date;
  text: string;
  emphasis?: boolean;
}

export interface DayView {
  date: Date;
  hebrewTitle: string;
  gregorianTitle: string;
  /** פרשה, חגים, ראש חודש, עומר */
  tags: string[];
  isShabbatOrChag: boolean;
  /** שורות מיוחדות ליום הזה (הדלקה, הבדלה, צום, חמץ, חנוכה) */
  special: DayRow[];
  zmanim: (DayRow & { id: ZmanKey })[];
}

const row = (id: string, label: string, time: Date, emphasis = false): DayRow => ({
  id,
  label,
  time,
  text: formatTime(time), // זמנים מיוחדים כבר מעוגלים לפי ההלכה ב־shabbat.ts
  ...(emphasis ? { emphasis } : {}),
});

export function visibleKeys(minhagim: Minhagim): ZmanKey[] {
  return ZMAN_ORDER.filter((k) => minhagim.visibleZmanim[k]);
}

export function buildDayView(date: Date, city: City, minhagim: Minhagim): DayView {
  const z = getZmanim(date, city, minhagim);
  const info = getDayInfo(date, city, minhagim);

  const tags: string[] = [];
  if (info.parasha) tags.push(info.parasha);
  tags.push(...info.holidays);
  if (info.omer) tags.push(`${gematriya(info.omer.day)} בעומר`);

  const special: DayRow[] = [];
  if (info.fast?.start) special.push(row('fastStart', 'תחילת הצום', info.fast.start));
  if (info.chametz) {
    const c = info.chametz;
    special.push(
      row('sofAchilaMGA', 'סוף זמן אכילת חמץ — מג"א', c.sofAchilaMGA),
      row('sofAchilaGRA', 'סוף זמן אכילת חמץ — גר"א', c.sofAchilaGRA),
      row('sofBiurMGA', 'סוף זמן ביעור חמץ — מג"א', c.sofBiurMGA),
      row('sofBiurGRA', 'סוף זמן ביעור חמץ — גר"א', c.sofBiurGRA),
    );
  }
  if (info.fast?.end) special.push(row('fastEnd', 'סוף הצום', info.fast.end));
  if (info.havdalah) {
    const label = info.isShabbat && info.isYomTov ? 'צאת שבת וחג' : info.isShabbat ? 'צאת השבת' : 'צאת החג';
    special.push(row('havdalah', label, info.havdalah, true));
    if (info.rabbeinuTam) special.push(row('rabbeinuTam', `${label} — רבנו תם`, info.rabbeinuTam));
  }
  if (info.candleLighting) {
    const label = info.candleLightingAfterTzeit ? 'הדלקת נרות (לא לפני)' : 'הדלקת נרות';
    special.push(row('candleLighting', label, info.candleLighting, true));
  }
  if (info.chanukah) {
    special.push(
      row('chanukah', `הדלקת נרות חנוכה (${gematriya(info.chanukah.candles)} נרות)`, info.chanukah.time),
    );
  }
  special.sort((a, b) => a.time.getTime() - b.time.getTime());

  return {
    date,
    hebrewTitle: fullHebrewHeader(date),
    gregorianTitle: gregorianDateString(date),
    tags,
    isShabbatOrChag: info.isShabbat || info.isYomTov,
    special,
    zmanim: visibleKeys(minhagim).map((id) => ({
      id,
      label: ZMAN_LABELS[id],
      time: z[id],
      text: formatZman(id, z[id], minhagim),
    })),
  };
}

/** הזמן הבא מעכשיו, לפי היום האזרחי בישראל; אחרי הזמן האחרון — הראשון של מחר */
export function nextZmanFrom(
  now: Date,
  city: City,
  minhagim: Minhagim,
): (NextZman & { isTomorrow: boolean }) | null {
  const keys = visibleKeys(minhagim);
  const today = israelCivilDate(now);
  const n = nextZman(now, getZmanim(today, city, minhagim), keys);
  if (n) return { ...n, isTomorrow: false };
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const t = nextZman(now, getZmanim(tomorrow, city, minhagim), keys);
  return t ? { ...t, isTomorrow: true } : null;
}

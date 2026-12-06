import { getDayInfo, getRestPeriods, isRestTime } from '../core/shabbat';
import { getZmanim } from '../core/zmanim';
import { roundDate } from '../core/format';
import { DEFAULT_CITIES } from '../config/cities';
import { d, city, minhagim, MIN } from './helpers';

const j = city('jerusalem');
const floorMin = (t: number) => roundDate(new Date(t), 'floor').getTime();
const ceilMin = (t: number) => roundDate(new Date(t), 'ceil').getTime();

describe('הדלקת נרות', () => {
  it('ערב שבת: שקיעה פחות 40 דק׳, מעוגל כלפי מטה (ירושלים, 11.12.2026 = 15:55)', () => {
    const info = getDayInfo(d(2026, 12, 11), j, minhagim());
    const z = getZmanim(d(2026, 12, 11), j, minhagim());
    expect(info.candleLighting?.getTime()).toBe(floorMin(z.sunset.getTime() - 40 * MIN));
    expect(info.isErevShabbatOrChag).toBe(true);
  });

  it('כל עיר לפי הדקות שלה, ושינוי ההגדרה משנה את התוצאה', () => {
    for (const c of DEFAULT_CITIES) {
      const info = getDayInfo(d(2026, 12, 11), c, minhagim());
      const z = getZmanim(d(2026, 12, 11), c, minhagim());
      expect(info.candleLighting?.getTime()).toBe(floorMin(z.sunset.getTime() - c.candleLightingMinutes * MIN));
    }
    const m30 = { ...city('modiinIllit'), candleLightingMinutes: 30 };
    const z = getZmanim(d(2026, 12, 11), m30, minhagim());
    expect(getDayInfo(d(2026, 12, 11), m30, minhagim()).candleLighting?.getTime()).toBe(
      floorMin(z.sunset.getTime() - 30 * MIN),
    );
  });

  it('ביום חול אין הדלקת נרות', () => {
    const info = getDayInfo(d(2026, 12, 9), j, minhagim());
    expect(info.candleLighting).toBeUndefined();
    expect(info.havdalah).toBeUndefined();
    expect(info.isErevShabbatOrChag).toBe(false);
  });

  it('ערב חג: ערב שבועות תשפ״ז (10.6.2027)', () => {
    const info = getDayInfo(d(2027, 6, 10), j, minhagim());
    const z = getZmanim(d(2027, 6, 10), j, minhagim());
    expect(info.candleLighting?.getTime()).toBe(floorMin(z.sunset.getTime() - 40 * MIN));
    expect(info.isErevShabbatOrChag).toBe(true);
  });

  it('חג ביום שישי (שבועות 11.6.2027): הדלקה לשבת לפני השקיעה, בלי הבדלה', () => {
    const info = getDayInfo(d(2027, 6, 11), j, minhagim());
    const z = getZmanim(d(2027, 6, 11), j, minhagim());
    expect(info.isYomTov).toBe(true);
    expect(info.candleLighting?.getTime()).toBe(floorMin(z.sunset.getTime() - 40 * MIN));
    expect(info.havdalah).toBeUndefined();
  });

  it('שבת שלפני יום טוב (ר״ה תשפ״ח, 2.10.2027): הדלקה אחרי צאת השבת, בלי הבדלה', () => {
    const info = getDayInfo(d(2027, 10, 2), j, minhagim());
    const z = getZmanim(d(2027, 10, 2), j, minhagim());
    expect(info.isShabbat).toBe(true);
    expect(info.havdalah).toBeUndefined();
    expect(info.candleLightingAfterTzeit).toBe(true);
    expect(info.candleLighting!.getTime()).toBeGreaterThan(z.sunset.getTime());
    expect(info.isErevShabbatOrChag).toBe(false);
  });
});

describe('הבדלה ורבנו תם', () => {
  it('מוצאי שבת: 8.5° כלפי מעלה, ורבנו תם = שקיעה + 72 כלפי מעלה', () => {
    const info = getDayInfo(d(2026, 12, 12), j, minhagim());
    const z = getZmanim(d(2026, 12, 12), j, minhagim());
    expect(info.havdalah?.getTime()).toBe(ceilMin(z.tzeit.getTime()));
    expect(info.rabbeinuTam?.getTime()).toBe(ceilMin(z.sunset.getTime() + 72 * MIN));
  });

  it('הבדלה לפי דקות קבועות כשנבחר', () => {
    const m = minhagim({ havdalahMethod: 'fixedMinutes', havdalahMinutes: 42 });
    const info = getDayInfo(d(2026, 12, 12), j, m);
    const z = getZmanim(d(2026, 12, 12), j, m);
    expect(info.havdalah?.getTime()).toBe(ceilMin(z.sunset.getTime() + 42 * MIN));
  });

  it('הבדלה לפי מעלות אחרות מההגדרה', () => {
    const info = getDayInfo(d(2026, 12, 12), j, minhagim({ havdalahDeg: 7.083 }));
    const base = getDayInfo(d(2026, 12, 12), j, minhagim());
    expect(info.havdalah!.getTime()).toBeLessThan(base.havdalah!.getTime());
  });

  it('רבנו תם מוסתר כשכבוי', () => {
    expect(getDayInfo(d(2026, 12, 12), j, minhagim({ showRabbeinuTam: false })).rabbeinuTam).toBeUndefined();
  });

  it('מוצאי יום כיפור (11.10.2027): הבדלה', () => {
    const info = getDayInfo(d(2027, 10, 11), j, minhagim());
    expect(info.isYomTov).toBe(true);
    expect(info.havdalah).toBeDefined();
  });
});

describe('פרשה, חגים, ראש חודש, עומר', () => {
  it('פרשת השבוע', () => {
    expect(getDayInfo(d(2026, 12, 12), j, minhagim()).parasha).toBe('פרשת מקץ');
    expect(getDayInfo(d(2026, 12, 11), j, minhagim()).parasha).toBeUndefined();
  });

  it('מנהג ארץ ישראל: 30.5.2026 = בהעלתך (בחו״ל: נשא)', () => {
    expect(getDayInfo(d(2026, 5, 30), j, minhagim()).parasha).toBe('פרשת בהעלתך');
  });

  it('ראש חודש וחנוכה, בלי ניקוד', () => {
    const info = getDayInfo(d(2026, 12, 11), j, minhagim());
    expect(info.roshChodesh).toBe(true);
    expect(info.holidays).toContain('ראש חודש טבת');
    expect(info.holidays.some((h) => h.startsWith('חנוכה'))).toBe(true);
    expect(getDayInfo(d(2026, 12, 9), j, minhagim()).roshChodesh).toBe(false);
  });

  it('ימים ממלכתיים מודרניים (יום השפה העברית) מוסתרים כברירת מחדל, ומוצגים לפי הגדרה', () => {
    expect(getDayInfo(d(2026, 12, 31), j, minhagim()).holidays).toEqual([]);
    expect(getDayInfo(d(2026, 12, 31), j, minhagim({ showModernHolidays: true })).holidays).toContain(
      'יום השפה העברית',
    );
  });

  it('ספירת העומר', () => {
    expect(getDayInfo(d(2027, 6, 10), j, minhagim()).omer?.day).toBe(49);
    expect(getDayInfo(d(2027, 4, 23), j, minhagim()).omer?.day).toBe(1);
    expect(getDayInfo(d(2027, 7, 1), j, minhagim()).omer).toBeUndefined();
  });
});

describe('צומות', () => {
  it('צום קל (עשרה בטבת, 20.12.2026): מעלות השחר עד צאת לפי ההגדרה', () => {
    const info = getDayInfo(d(2026, 12, 20), j, minhagim());
    const z = getZmanim(d(2026, 12, 20), j, minhagim());
    expect(info.fast?.name).toBe('עשרה בטבת');
    expect(info.fast?.start?.getTime()).toBe(floorMin(z.alotHaShachar.getTime()));
    expect(info.fast?.end?.getTime()).toBe(ceilMin(z.tzeit.getTime())); // fastEndDeg = 8.5 = tzeitDeg
  });

  it('סוף הצום משתנה עם fastEndDeg', () => {
    const a = getDayInfo(d(2026, 12, 20), j, minhagim({ fastEndDeg: 6.45 }));
    const b = getDayInfo(d(2026, 12, 20), j, minhagim());
    expect(a.fast!.end!.getTime()).toBeLessThan(b.fast!.end!.getTime());
  });

  it('תשעה באב: מתחיל בשקיעה בערב (11.8.2027) ונגמר למחרת (12.8.2027)', () => {
    const erev = getDayInfo(d(2027, 8, 11), j, minhagim());
    const zErev = getZmanim(d(2027, 8, 11), j, minhagim());
    expect(erev.fast?.start?.getTime()).toBe(floorMin(zErev.sunset.getTime()));
    expect(erev.fast?.end).toBeUndefined();
    const day = getDayInfo(d(2027, 8, 12), j, minhagim());
    expect(day.fast?.name).toBe('תשעה באב');
    expect(day.fast?.start).toBeUndefined();
    expect(day.fast?.end).toBeDefined();
  });

  it('isFastDay: יום הצום עצמו בלבד (לא ערב תשעה באב), כולל יום כיפור', () => {
    expect(getDayInfo(d(2026, 12, 20), j, minhagim()).isFastDay).toBe(true);
    expect(getDayInfo(d(2027, 8, 11), j, minhagim()).isFastDay).toBe(false);
    expect(getDayInfo(d(2027, 8, 12), j, minhagim()).isFastDay).toBe(true);
    expect(getDayInfo(d(2027, 10, 11), j, minhagim()).isFastDay).toBe(true);
    expect(getDayInfo(d(2026, 12, 16), j, minhagim()).isFastDay).toBe(false);
  });

  it('יום רגיל: אין צום', () => {
    expect(getDayInfo(d(2026, 12, 9), j, minhagim()).fast).toBeUndefined();
  });
});

describe('ערב פסח (21.4.2027)', () => {
  it('סוף אכילת חמץ = 4 שעות, סוף ביעור = 5 שעות (גר"א ומג"א), כלפי מטה', () => {
    const info = getDayInfo(d(2027, 4, 21), j, minhagim());
    const z = getZmanim(d(2027, 4, 21), j, minhagim());
    const gra = (z.sunset.getTime() - z.sunrise.getTime()) / 12;
    expect(info.chametz?.sofAchilaGRA.getTime()).toBe(floorMin(z.sunrise.getTime() + 4 * gra));
    expect(info.chametz?.sofBiurGRA.getTime()).toBe(floorMin(z.sunrise.getTime() + 5 * gra));
    expect(info.chametz!.sofAchilaMGA.getTime()).toBeLessThan(info.chametz!.sofAchilaGRA.getTime());
    expect(info.chametz!.sofBiurMGA.getTime()).toBeLessThan(info.chametz!.sofBiurGRA.getTime());
    expect(info.chametz?.sofAchilaMGA.getTime()).toBe(floorMin(z.sofZmanTfillaMGA.getTime()));
  });

  it('רק בערב פסח', () => {
    expect(getDayInfo(d(2027, 4, 20), j, minhagim()).chametz).toBeUndefined();
  });
});

describe('חנוכה', () => {
  it('יום חול: לפי ההגדרה (צאת / שקיעה)', () => {
    const z = getZmanim(d(2026, 12, 6), j, minhagim());
    const t = getDayInfo(d(2026, 12, 6), j, minhagim({ chanukahLighting: 'tzeit' }));
    expect(t.chanukah?.candles).toBe(3);
    expect(t.chanukah?.time.getTime()).toBe(ceilMin(z.tzeit.getTime()));
    const s = getDayInfo(d(2026, 12, 6), j, minhagim({ chanukahLighting: 'sunset' }));
    expect(s.chanukah?.time.getTime()).toBe(floorMin(z.sunset.getTime()));
  });

  it('ערב שבת: עם הדלקת נרות שבת. מוצאי שבת: אחרי ההבדלה', () => {
    const fri = getDayInfo(d(2026, 12, 11), j, minhagim());
    expect(fri.chanukah?.candles).toBe(8);
    expect(fri.chanukah?.time.getTime()).toBe(fri.candleLighting?.getTime());
    const sat = getDayInfo(d(2026, 12, 5), j, minhagim());
    expect(sat.chanukah?.candles).toBe(2);
    expect(sat.chanukah?.time.getTime()).toBe(sat.havdalah?.getTime());
  });

  it('לא בחנוכה', () => {
    expect(getDayInfo(d(2026, 12, 20), j, minhagim()).chanukah).toBeUndefined();
  });
});

describe('טווחי שבת/חג (להשתקת תזכורות)', () => {
  it('שבת רגילה: מהדלקת נרות ועד הבדלה', () => {
    const periods = getRestPeriods(d(2026, 12, 9), 5, j, minhagim());
    expect(periods).toHaveLength(1);
    expect(periods[0].start.getTime()).toBe(getDayInfo(d(2026, 12, 11), j, minhagim()).candleLighting!.getTime());
    expect(periods[0].end.getTime()).toBe(getDayInfo(d(2026, 12, 12), j, minhagim()).havdalah!.getTime());
  });

  it('מתחיל באמצע שבת: הטווח כולל את תחילתה ביום שישי', () => {
    const periods = getRestPeriods(d(2026, 12, 12), 1, j, minhagim());
    expect(periods).toHaveLength(1);
    expect(periods[0].start.getTime()).toBe(getDayInfo(d(2026, 12, 11), j, minhagim()).candleLighting!.getTime());
  });

  it('שבת + ראש השנה תשפ״ח: טווח רציף אחד מ־1.10 עד 3.10', () => {
    const periods = getRestPeriods(d(2027, 9, 29), 7, j, minhagim());
    const rh = periods.filter((p) => p.start.getTime() < d(2027, 10, 4).getTime());
    expect(rh).toHaveLength(1);
    expect(rh[0].start.getTime()).toBe(getDayInfo(d(2027, 10, 1), j, minhagim()).candleLighting!.getTime());
    expect(rh[0].end.getTime()).toBe(getDayInfo(d(2027, 10, 3), j, minhagim()).havdalah!.getTime());
  });

  it('isRestTime', () => {
    const periods = getRestPeriods(d(2026, 12, 9), 5, j, minhagim());
    const fri = getDayInfo(d(2026, 12, 11), j, minhagim()).candleLighting!;
    expect(isRestTime(new Date(fri.getTime() - MIN), periods)).toBe(false);
    expect(isRestTime(new Date(fri.getTime() + MIN), periods)).toBe(true);
    expect(isRestTime(new Date('2026-12-12T10:00:00Z'), periods)).toBe(true);
    expect(isRestTime(new Date('2026-12-13T10:00:00Z'), periods)).toBe(false);
  });
});

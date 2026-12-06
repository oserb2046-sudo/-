import { Zmanim } from '@hebcal/core';
import { DEFAULT_CITIES } from '../config/cities';
import { ZMAN_ORDER } from '../config/minhagim';
import { getZmanim, nextZman, formatZman } from '../core/zmanim';
import { toLocation, effectiveUseElevation } from '../core/location';
import { formatTime } from '../core/format';
import { d, city, minhagim, ilHHmm, MIN } from './helpers';

const offset = (date: Date) => Zmanim.timeZoneOffset('Asia/Jerusalem', date);

describe('location', () => {
  it('ממיר עיר ל־Location של hebcal עם Asia/Jerusalem וארץ ישראל', () => {
    const loc = toLocation(city('jerusalem'));
    expect(loc.getTzid()).toBe('Asia/Jerusalem');
    expect(loc.getIsrael()).toBe(true);
    expect(loc.getLatitude()).toBeCloseTo(31.778);
    expect(loc.getElevation()).toBe(754);
  });

  it('גובה: הגדרת העיר גוברת על ההגדרה הגלובלית', () => {
    const j = city('jerusalem');
    expect(effectiveUseElevation(j, minhagim())).toBe(false);
    expect(effectiveUseElevation(j, minhagim({ useElevation: true }))).toBe(true);
    expect(effectiveUseElevation({ ...j, useElevation: true }, minhagim())).toBe(true);
    expect(effectiveUseElevation({ ...j, useElevation: false }, minhagim({ useElevation: true }))).toBe(false);
  });
});

describe('getZmanim', () => {
  const date = d(2026, 12, 11);
  const z = getZmanim(date, city('jerusalem'), minhagim());

  it('מחזיר את כל 14 הזמנים, תקינים ובסדר כרונולוגי', () => {
    expect(Object.keys(z).sort()).toEqual([...ZMAN_ORDER].sort());
    for (let i = 1; i < ZMAN_ORDER.length; i++) {
      const prev = z[ZMAN_ORDER[i - 1]];
      const cur = z[ZMAN_ORDER[i]];
      expect(Number.isNaN(cur.getTime())).toBe(false);
      // סדר התצוגה כרונולוגי, חוץ ממג"א/גר"א שהסדר ביניהם לפי השיטה
      if (!(ZMAN_ORDER[i - 1].endsWith('MGA') || ZMAN_ORDER[i].endsWith('MGA'))) {
        expect(cur.getTime()).toBeGreaterThan(prev.getTime());
      }
    }
  });

  it('ירושלים, 11.12.2026: שקיעה מישורית בטווח הצפוי', () => {
    // hebcal.com: הדלקת נרות 15:55 = שקיעה (16:35) פחות 40
    expect(ilHHmm(z.sunset)).toBe('16:35');
    expect(z.sunset.getTime()).toBe(
      new Zmanim(toLocation(city('jerusalem')), date, false).seaLevelSunset().getTime(),
    );
  });

  it('עלות השחר 16.1° כברירת מחדל, ו־72 דק׳ לפי הגדרה', () => {
    const ref = new Zmanim(toLocation(city('jerusalem')), date, false);
    expect(z.alotHaShachar.getTime()).toBe(ref.alotHaShachar().getTime());
    const z72 = getZmanim(date, city('jerusalem'), minhagim({ alotMethod: 'min72' }));
    expect(z72.sunrise.getTime() - z72.alotHaShachar.getTime()).toBeCloseTo(72 * MIN, -4);
  });

  it('מג"א לפי 16.1° תואם את פונקציית hebcal', () => {
    const ref = new Zmanim(toLocation(city('jerusalem')), date, false);
    expect(Math.abs(z.sofZmanShmaMGA.getTime() - ref.sofZmanShmaMGA16Point1().getTime())).toBeLessThan(1000);
    expect(Math.abs(z.sofZmanTfillaMGA.getTime() - ref.sofZmanTfillaMGA16Point1().getTime())).toBeLessThan(1000);
  });

  it('מג"א לפי 72 דק׳ תואם את פונקציית hebcal', () => {
    const ref = new Zmanim(toLocation(city('jerusalem')), date, false);
    const z72 = getZmanim(date, city('jerusalem'), minhagim({ alotMethod: 'min72' }));
    expect(Math.abs(z72.sofZmanShmaMGA.getTime() - ref.sofZmanShmaMGA().getTime())).toBeLessThan(1000);
  });

  it('גר"א: סוף ק"ש = 3 שעות זמניות אחרי הנץ', () => {
    const hour = (z.sunset.getTime() - z.sunrise.getTime()) / 12;
    expect(Math.abs(z.sofZmanShma.getTime() - (z.sunrise.getTime() + 3 * hour))).toBeLessThan(1000);
    expect(Math.abs(z.plagHaMincha.getTime() - (z.sunrise.getTime() + 10.75 * hour))).toBeLessThan(1000);
  });

  it('צאת הכוכבים לפי המעלות שבהגדרה', () => {
    const ref = new Zmanim(toLocation(city('jerusalem')), date, false);
    expect(z.tzeit.getTime()).toBe(ref.tzeit(8.5).getTime());
    const z7 = getZmanim(date, city('jerusalem'), minhagim({ tzeitDeg: 7.083 }));
    expect(z7.tzeit.getTime()).toBeLessThan(z.tzeit.getTime());
  });

  it('גובה מופעל: הנץ מוקדם יותר והשקיעה מאוחרת יותר בירושלים', () => {
    const ze = getZmanim(date, city('jerusalem'), minhagim({ useElevation: true }));
    expect(ze.sunrise.getTime()).toBeLessThan(z.sunrise.getTime());
    expect(ze.sunset.getTime()).toBeGreaterThan(z.sunset.getTime());
    const diffMin = (ze.sunset.getTime() - z.sunset.getTime()) / MIN;
    expect(diffMin).toBeGreaterThan(2);
    expect(diffMin).toBeLessThan(7);
  });

  it('חצות הלילה: אחרי צאת הכוכבים, באמצע בין השקיעה להנץ של מחר', () => {
    const tomorrow = getZmanim(d(2026, 12, 12), city('jerusalem'), minhagim());
    const mid = (z.sunset.getTime() + tomorrow.sunrise.getTime()) / 2;
    expect(Math.abs(z.chatzotNight.getTime() - mid)).toBeLessThan(1000);
    expect(z.chatzotNight.getTime()).toBeGreaterThan(z.tzeit.getTime());
    expect(ilHHmm(z.chatzotNight) < '01:00' || ilHHmm(z.chatzotNight) > '22:00').toBe(true);
  });

  it('כל חמש הערים מחושבות בלי שגיאה', () => {
    for (const c of DEFAULT_CITIES) {
      const zz = getZmanim(date, c, minhagim());
      for (const k of ZMAN_ORDER) expect(Number.isNaN(zz[k].getTime())).toBe(false);
    }
  });
});

describe('טבריה (גובה שלילי)', () => {
  it('מחושבת בלי שגיאה, גם עם גובה מופעל', () => {
    for (const useElevation of [false, true]) {
      const z = getZmanim(d(2027, 6, 21), city('tiberias'), minhagim({ useElevation }));
      for (const k of ZMAN_ORDER) expect(Number.isNaN(z[k].getTime())).toBe(false);
      expect(ilHHmm(z.sunset) > '19:30' && ilHHmm(z.sunset) < '20:00').toBe(true);
    }
  });

  it('גובה שלילי לא מקדים את השקיעה יותר מהמישורי (hebcal מתייחס לגובה שלילי כ־0)', () => {
    const flat = getZmanim(d(2027, 6, 21), city('tiberias'), minhagim());
    const elev = getZmanim(d(2027, 6, 21), city('tiberias'), minhagim({ useElevation: true }));
    expect(elev.sunset.getTime()).toBeGreaterThanOrEqual(flat.sunset.getTime());
  });
});

describe('שעון קיץ (מעבר 26.3.2027, חזרה 31.10.2027)', () => {
  const j = city('jerusalem');

  it('מעבר לשעון קיץ: היום שלפני ב־+02:00, היום שאחרי ב־+03:00', () => {
    const before = getZmanim(d(2027, 3, 25), j, minhagim());
    const after = getZmanim(d(2027, 3, 26), j, minhagim());
    expect(offset(before.sunset)).toBe('+02:00');
    expect(offset(after.sunset)).toBe('+03:00');
    expect(ilHHmm(before.sunset).startsWith('17:')).toBe(true); // ~17:55
    expect(ilHHmm(after.sunset).startsWith('18:')).toBe(true);
    // בשעון ישראל השקיעה "קופצת" בשעה ועוד כדקה של התארכות היום
    const [bh, bm] = ilHHmm(before.sunset).split(':').map(Number);
    const [ah, am] = ilHHmm(after.sunset).split(':').map(Number);
    const jump = ah * 60 + am - (bh * 60 + bm);
    expect(jump).toBeGreaterThanOrEqual(60);
    expect(jump).toBeLessThanOrEqual(62);
  });

  it('חזרה לשעון חורף: היום שלפני ב־+03:00, היום שאחרי ב־+02:00', () => {
    const before = getZmanim(d(2027, 10, 30), j, minhagim());
    const after = getZmanim(d(2027, 10, 31), j, minhagim());
    expect(offset(before.sunset)).toBe('+03:00');
    expect(offset(after.sunset)).toBe('+02:00');
    const [bh, bm] = ilHHmm(before.sunset).split(':').map(Number);
    const [ah, am] = ilHHmm(after.sunset).split(':').map(Number);
    const jump = bh * 60 + bm - (ah * 60 + am);
    expect(jump).toBeGreaterThanOrEqual(60);
    expect(jump).toBeLessThanOrEqual(62);
  });

  it('הנץ ביום המעבר מחושב לפי שעון החורף (המעבר ב־02:00 בלילה)', () => {
    const z = getZmanim(d(2027, 3, 26), j, minhagim());
    expect(offset(z.sunrise)).toBe('+03:00');
    expect(ilHHmm(z.sunrise).startsWith('06:')).toBe(true);
  });
});

describe('formatZman', () => {
  it('מעגל לפי טבלת העיגול שבהגדרות', () => {
    const z = getZmanim(d(2026, 12, 11), city('jerusalem'), minhagim());
    expect(formatZman('sunset', z.sunset, minhagim())).toBe(formatTime(z.sunset, 'floor'));
    expect(formatZman('tzeit', z.tzeit, minhagim())).toBe(formatTime(z.tzeit, 'ceil'));
    const m = minhagim({ rounding: { ...minhagim().rounding, sunset: 'ceil' } });
    expect(formatZman('sunset', z.sunset, m)).toBe(formatTime(z.sunset, 'ceil'));
  });
});

describe('nextZman', () => {
  const z = getZmanim(d(2026, 12, 11), city('jerusalem'), minhagim());

  it('מחזיר את הזמן הבא ואת הדקות שנותרו', () => {
    const now = new Date(z.sofZmanShma.getTime() - 42 * MIN + 10_000);
    const next = nextZman(now, z, ZMAN_ORDER.filter((k) => !k.endsWith('MGA')));
    expect(next?.key).toBe('sofZmanShma');
    expect(next?.minutesUntil).toBe(42);
  });

  it('מדלג על זמנים מוסתרים', () => {
    const now = new Date(z.sunrise.getTime() + MIN);
    const next = nextZman(now, z, ZMAN_ORDER.filter((k) => !k.endsWith('MGA')));
    expect(next?.key).toBe('sofZmanShma');
  });

  it('אחרי חצות הלילה אין זמן הבא באותו יום', () => {
    expect(nextZman(new Date(z.chatzotNight.getTime() + MIN), z, ZMAN_ORDER)).toBeNull();
  });
});

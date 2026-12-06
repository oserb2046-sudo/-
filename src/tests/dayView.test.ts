import { formatDuration, countdownText } from '../core/format';
import { buildDayView, nextZmanFrom } from '../core/dayView';
import { getZmanim } from '../core/zmanim';
import { ZMAN_ORDER } from '../config/minhagim';
import { d, city, minhagim, MIN } from './helpers';

const j = city('jerusalem');

describe('formatDuration / countdownText', () => {
  it.each([
    [1, 'דקה'],
    [42, '42 דק׳'],
    [60, 'שעה'],
    [65, 'שעה ו־5 דק׳'],
    [120, 'שעתיים'],
    [121, 'שעתיים ודקה'],
    [130, 'שעתיים ו־10 דק׳'],
    [180, '3 שעות'],
    [185, '3 שע׳ ו־5 דק׳'],
  ])('%i דקות → %s', (m, text) => {
    expect(formatDuration(m)).toBe(text);
  });

  it('טקסט ספירה לאחור', () => {
    expect(countdownText('סוף זמן ק"ש — גר"א', 42)).toBe('סוף זמן ק"ש — גר"א בעוד 42 דק׳');
  });
});

describe('buildDayView', () => {
  it('כותרת, פרשה ותגיות (שבת חנוכה, 12.12.2026)', () => {
    const v = buildDayView(d(2026, 12, 12), j, minhagim());
    expect(v.hebrewTitle).toBe('שבת, ב׳ טבת תשפ״ז');
    expect(v.gregorianTitle).toBe('12 בדצמבר 2026');
    expect(v.tags).toContain('פרשת מקץ');
    expect(v.tags.some((t) => t.startsWith('חנוכה'))).toBe(true);
    expect(v.isShabbatOrChag).toBe(true);
  });

  it('14 שורות זמנים בסדר, עם HH:mm לפי העיגול; ביום חול רגיל אין שורות מיוחדות', () => {
    const v = buildDayView(d(2026, 12, 16), j, minhagim());
    expect(v.zmanim.map((r) => r.id)).toEqual(ZMAN_ORDER);
    expect(v.zmanim[0].label).toBe('עלות השחר');
    for (const r of v.zmanim) expect(r.text).toMatch(/^\d\d:\d\d$/);
    expect(v.special).toEqual([]);
  });

  it('מסתיר זמנים שכובו בהגדרות', () => {
    const m = minhagim({
      visibleZmanim: { ...minhagim().visibleZmanim, sofZmanShmaMGA: false, sofZmanTfillaMGA: false },
    });
    const v = buildDayView(d(2026, 12, 9), j, m);
    expect(v.zmanim).toHaveLength(12);
    expect(v.zmanim.some((r) => r.id.endsWith('MGA'))).toBe(false);
  });

  it('ערב שבת: הדלקת נרות מודגשת + חנוכה', () => {
    const v = buildDayView(d(2026, 12, 11), j, minhagim());
    const candle = v.special.find((r) => r.id === 'candleLighting');
    expect(candle).toMatchObject({ label: 'הדלקת נרות', text: '15:55', emphasis: true });
    expect(v.special.find((r) => r.id === 'chanukah')?.label).toBe('הדלקת נרות חנוכה (ח׳ נרות)');
  });

  it('מוצאי שבת: צאת השבת ורבנו תם', () => {
    const v = buildDayView(d(2026, 12, 19), j, minhagim());
    expect(v.special.map((r) => [r.id, r.label])).toEqual([
      ['havdalah', 'צאת השבת'],
      ['rabbeinuTam', 'צאת השבת — רבנו תם'],
    ]);
  });

  it('מוצאי חג שאינו שבת: "צאת החג"', () => {
    const v = buildDayView(d(2027, 4, 22), j, minhagim()); // פסח א׳, יום חמישי
    expect(v.special.find((r) => r.id === 'havdalah')?.label).toBe('צאת החג');
  });

  it('הדלקה במוצאי שבת לכבוד חג: "לא לפני"', () => {
    const v = buildDayView(d(2027, 10, 2), j, minhagim()); // שבת ר״ה
    expect(v.special.find((r) => r.id === 'candleLighting')?.label).toBe('הדלקת נרות (לא לפני)');
  });

  it('צום וערב פסח', () => {
    const fast = buildDayView(d(2026, 12, 20), j, minhagim());
    expect(fast.special.map((r) => r.id)).toEqual(['fastStart', 'fastEnd']);
    const pesach = buildDayView(d(2027, 4, 21), j, minhagim());
    const ids = pesach.special.map((r) => r.id);
    expect(ids).toEqual(
      expect.arrayContaining(['sofAchilaMGA', 'sofAchilaGRA', 'sofBiurMGA', 'sofBiurGRA', 'candleLighting']),
    );
  });

  it('ספירת העומר בתגיות', () => {
    expect(buildDayView(d(2027, 6, 10), j, minhagim()).tags).toContain('מ״ט בעומר');
  });
});

describe('nextZmanFrom', () => {
  it('הזמן הבא היום', () => {
    const z = getZmanim(d(2026, 12, 9), j, minhagim());
    const now = new Date(z.sunset.getTime() - 30 * MIN);
    const n = nextZmanFrom(now, j, minhagim());
    expect(n).toMatchObject({ key: 'sunset', minutesUntil: 30, isTomorrow: false });
  });

  it('אחרי חצות הלילה: הזמן הראשון של מחר', () => {
    const z = getZmanim(d(2026, 12, 9), j, minhagim());
    const n = nextZmanFrom(new Date(z.chatzotNight.getTime() + MIN), j, minhagim());
    expect(n?.key).toBe('alotHaShachar');
  });

  it('אחרי 00:00 ולפני עלות השחר: הזמן הראשון של אותו יום אזרחי', () => {
    const now = new Date('2026-12-09T23:30:00Z'); // 01:30 ב־10.12 בישראל
    const n = nextZmanFrom(now, j, minhagim());
    expect(n?.key).toBe('alotHaShachar');
    expect(n?.isTomorrow).toBe(false);
  });
});

import { DEFAULT_CITIES, DEFAULT_CITY_ID, TZID } from '../config/cities';
import { DEFAULT_MINHAGIM, ZMAN_ORDER, ZMAN_LABELS } from '../config/minhagim';

describe('ברירות מחדל (החלטות המשתמש, 6.12.2026)', () => {
  it('חמש ערים, 40 דק׳ הדלקה בכולן, ירושלים כברירת מחדל', () => {
    expect(DEFAULT_CITIES.map((c) => c.id)).toEqual([
      'jerusalem',
      'givatZeev',
      'beitarIllit',
      'modiinIllit',
      'tiberias',
    ]);
    for (const c of DEFAULT_CITIES) expect(c.candleLightingMinutes).toBe(40);
    expect(DEFAULT_CITY_ID).toBe('jerusalem');
    expect(TZID).toBe('Asia/Jerusalem');
  });

  it('מישורי, עלות 16.1°, צאת שבת 8.5°, רבנו תם מוצג, השתקה בשבת', () => {
    expect(DEFAULT_MINHAGIM.useElevation).toBe(false);
    expect(DEFAULT_MINHAGIM.alotMethod).toBe('deg16.1');
    expect(DEFAULT_MINHAGIM.havdalahMethod).toBe('deg');
    expect(DEFAULT_MINHAGIM.havdalahDeg).toBe(8.5);
    expect(DEFAULT_MINHAGIM.showRabbeinuTam).toBe(true);
    expect(DEFAULT_MINHAGIM.rabbeinuTamMinutes).toBe(72);
    expect(DEFAULT_MINHAGIM.muteRemindersOnShabbatChag).toBe(true);
  });

  it('לכל זמן יש שם בעברית, כיוון עיגול והגדרת תצוגה', () => {
    expect(ZMAN_ORDER).toHaveLength(14);
    for (const k of ZMAN_ORDER) {
      expect(ZMAN_LABELS[k]).toBeTruthy();
      expect(DEFAULT_MINHAGIM.rounding[k]).toBeTruthy();
      expect(DEFAULT_MINHAGIM.visibleZmanim[k]).toBe(true);
    }
  });
});

describe('Temporal בלי החלפת Intl (תיקון קריסה באנדרואיד)', () => {
  it('hebcal נטענה, Temporal מוגדר, ו־Intl.DateTimeFormat נשאר המקורי', () => {
    require('@hebcal/core');
    expect(typeof (globalThis as any).Temporal?.PlainDate).toBe('function');
    expect(Intl.DateTimeFormat.toString()).toContain('[native code]');
  });
});

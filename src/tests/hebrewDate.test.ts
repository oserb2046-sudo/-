import {
  toHebrew,
  fromHebrew,
  hebrewDateString,
  hebrewDayLetters,
  dayOfWeekName,
  fullHebrewHeader,
  gregorianDateString,
  hebrewMonthTitle,
  hebrewMonthDays,
  gregorianMonthDays,
  HebrewMonth,
} from '../core/hebrewDate';
import { d } from './helpers';

const ymd = (x: Date) => [x.getFullYear(), x.getMonth() + 1, x.getDate()];

describe('המרת תאריכים', () => {
  it('לועזי → עברי: 6.12.2026 = כ״ו כסלו תשפ״ז', () => {
    expect(toHebrew(d(2026, 12, 6))).toEqual({ year: 5787, month: HebrewMonth.KISLEV, day: 26 });
    expect(hebrewDateString(d(2026, 12, 6))).toBe('כ״ו כסלו תשפ״ז');
  });

  it('עברי → לועזי: א׳ תשרי תשפ״ח = 2.10.2027', () => {
    expect(ymd(fromHebrew(5788, HebrewMonth.TISHREI, 1))).toEqual([2027, 10, 2]);
  });

  it('הלוך וחזור לאורך שנתיים נותן את אותו תאריך', () => {
    for (let t = d(2026, 9, 1).getTime(); t < d(2028, 9, 1).getTime(); t += 86_400_000 * 3) {
      const g = new Date(t);
      const civil = new Date(g.getFullYear(), g.getMonth(), g.getDate());
      const h = toHebrew(civil);
      expect(ymd(fromHebrew(h.year, h.month, h.day))).toEqual(ymd(civil));
    }
  });

  it('שנה מעוברת תשפ״ז: אדר א׳ ואדר ב׳, פורים ב־14 באדר ב׳ = 23.3.2027', () => {
    expect(ymd(fromHebrew(5787, HebrewMonth.ADAR_II, 14))).toEqual([2027, 3, 23]);
    expect(hebrewDateString(d(2027, 3, 23))).toBe('י״ד אדר ב׳ תשפ״ז');
    expect(hebrewDateString(d(2027, 2, 21))).toBe('י״ד אדר א׳ תשפ״ז');
    expect(hebrewMonthTitle(5787, HebrewMonth.ADAR_I)).toBe('אדר א׳ תשפ״ז');
  });

  it('שנה פשוטה תשפ״ח: אדר אחד בלבד', () => {
    expect(hebrewMonthTitle(5788, HebrewMonth.ADAR_I)).toBe('אדר תשפ״ח');
    expect(hebrewDateString(fromHebrew(5788, HebrewMonth.ADAR_I, 14))).toBe('י״ד אדר תשפ״ח');
  });
});

describe('תצוגת תאריך', () => {
  it('מספר יום באותיות', () => {
    expect(hebrewDayLetters(d(2026, 11, 15))).toBe('ה׳'); // ה׳ כסלו
    expect(hebrewDayLetters(d(2026, 11, 25))).toBe('ט״ו');
    expect(hebrewDayLetters(d(2026, 11, 26))).toBe('ט״ז');
  });

  it('שם היום בשבוע', () => {
    expect(dayOfWeekName(d(2026, 12, 6))).toBe('יום ראשון');
    expect(dayOfWeekName(d(2026, 12, 11))).toBe('יום שישי');
    expect(dayOfWeekName(d(2026, 12, 12))).toBe('שבת');
  });

  it('כותרת מלאה', () => {
    expect(fullHebrewHeader(d(2026, 11, 15))).toBe('יום ראשון, ה׳ כסלו תשפ״ז');
  });

  it('תאריך לועזי בעברית', () => {
    expect(gregorianDateString(d(2026, 12, 6))).toBe('6 בדצמבר 2026');
    expect(gregorianDateString(d(2027, 1, 1))).toBe('1 בינואר 2027');
  });
});

describe('ימי חודש לרשת', () => {
  it('חודש עברי: כסלו תשפ״ז', () => {
    const days = hebrewMonthDays(5787, HebrewMonth.KISLEV);
    expect(hebrewMonthTitle(5787, HebrewMonth.KISLEV)).toBe('כסלו תשפ״ז');
    expect([29, 30]).toContain(days.length);
    expect(toHebrew(days[0])).toEqual({ year: 5787, month: HebrewMonth.KISLEV, day: 1 });
    expect(ymd(days[25])).toEqual([2026, 12, 6]);
  });

  it('חודש לועזי: פברואר 2028 (שנה מעוברת לועזית) = 29 ימים', () => {
    const days = gregorianMonthDays(2028, 2);
    expect(days.length).toBe(29);
    expect(ymd(days[0])).toEqual([2028, 2, 1]);
    expect(ymd(days[28])).toEqual([2028, 2, 29]);
  });
});

import { buildWeekView, weekStart } from '../core/weekView';
import { buildMonthView, shiftMonth, monthOf, MonthRef } from '../core/monthView';
import { HebrewMonth } from '../core/hebrewDate';
import { getDayInfo } from '../core/shabbat';
import { formatTime } from '../core/format';
import { d, city, minhagim } from './helpers';

const j = city('jerusalem');
const ymd = (x: Date) => [x.getFullYear(), x.getMonth() + 1, x.getDate()];

describe('weekStart', () => {
  it('ראשון של השבוע, מכל יום בשבוע', () => {
    expect(ymd(weekStart(d(2026, 12, 16)))).toEqual([2026, 12, 13]);
    expect(ymd(weekStart(d(2026, 12, 13)))).toEqual([2026, 12, 13]);
    expect(ymd(weekStart(d(2026, 12, 19)))).toEqual([2026, 12, 13]);
  });
});

describe('buildWeekView', () => {
  const w = buildWeekView(d(2026, 12, 16), j, minhagim());

  it('7 ימים, ראשון עד שבת', () => {
    expect(w.days).toHaveLength(7);
    expect(ymd(w.days[0].date)).toEqual([2026, 12, 13]);
    expect(ymd(w.days[6].date)).toEqual([2026, 12, 19]);
    expect(w.days[0].dayName).toBe('יום ראשון');
    expect(w.days[6].dayName).toBe('שבת');
  });

  it('כותרת: טווח עברי ולועזי', () => {
    expect(w.hebrewTitle).toBe('ג׳–ט׳ טבת תשפ״ז');
    expect(w.gregorianTitle).toBe('13–19 בדצמבר 2026');
  });

  it('כותרת שבוע שחוצה חודש ושנה', () => {
    const x = buildWeekView(d(2026, 12, 30), j, minhagim());
    expect(x.gregorianTitle).toBe('27 בדצמבר 2026 – 2 בינואר 2027');
    expect(x.hebrewTitle).toBe('י״ז–כ״ג טבת תשפ״ז');
  });

  it('זמנים עיקריים: הנץ, סוף ק"ש גר"א, שקיעה, צאת הכוכבים', () => {
    expect(w.days[3].main.map((r) => r.label)).toEqual(['הנץ', 'סוף ק"ש', 'שקיעה', 'צאה"כ']);
    for (const r of w.days[3].main) expect(r.text).toMatch(/^\d\d:\d\d$/);
  });

  it('שישי: הדלקת נרות. שבת: צאת שבת ופרשה', () => {
    const fri = getDayInfo(d(2026, 12, 18), j, minhagim());
    expect(w.days[5].candleLighting).toBe(formatTime(fri.candleLighting!));
    expect(w.days[5].havdalah).toBeUndefined();
    expect(w.days[6].havdalah).toBe('17:19');
    expect(w.days[6].parasha).toBe('ויגש');
    expect(w.days[6].isShabbatOrChag).toBe(true);
    expect(w.days[3].isShabbatOrChag).toBe(false);
  });

  it('תגיות של חגים וצומות (שבוע עשרה בטבת)', () => {
    const x = buildWeekView(d(2026, 12, 20), j, minhagim());
    expect(x.days[0].tags).toContain('עשרה בטבת');
  });
});

describe('shiftMonth / monthOf', () => {
  it('חודש לועזי: קדימה ואחורה, כולל מעבר שנה', () => {
    expect(shiftMonth({ mode: 'gregorian', year: 2026, month: 12 }, 1)).toEqual({ mode: 'gregorian', year: 2027, month: 1 });
    expect(shiftMonth({ mode: 'gregorian', year: 2027, month: 1 }, -1)).toEqual({ mode: 'gregorian', year: 2026, month: 12 });
  });

  it('חודש עברי בשנה מעוברת: שבט → אדר א׳ → אדר ב׳ → ניסן', () => {
    let m: MonthRef = { mode: 'hebrew', year: 5787, month: HebrewMonth.SHVAT };
    m = shiftMonth(m, 1);
    expect(m.month).toBe(HebrewMonth.ADAR_I);
    m = shiftMonth(m, 1);
    expect(m.month).toBe(HebrewMonth.ADAR_II);
    m = shiftMonth(m, 1);
    expect(m.month).toBe(HebrewMonth.NISAN);
  });

  it('חודש עברי בשנה פשוטה: אדר → ניסן; ומעבר שנה: אלול → תשרי', () => {
    expect(shiftMonth({ mode: 'hebrew', year: 5788, month: HebrewMonth.ADAR_I }, 1).month).toBe(HebrewMonth.NISAN);
    expect(shiftMonth({ mode: 'hebrew', year: 5787, month: HebrewMonth.ELUL }, 1)).toEqual({
      mode: 'hebrew',
      year: 5788,
      month: HebrewMonth.TISHREI,
    });
  });

  it('חודש עברי אחורה: ניסן → אדר ב׳ (מעוברת), תשרי → אלול של השנה הקודמת', () => {
    expect(shiftMonth({ mode: 'hebrew', year: 5787, month: HebrewMonth.NISAN }, -1).month).toBe(HebrewMonth.ADAR_II);
    expect(shiftMonth({ mode: 'hebrew', year: 5788, month: HebrewMonth.TISHREI }, -1)).toEqual({
      mode: 'hebrew',
      year: 5787,
      month: HebrewMonth.ELUL,
    });
  });

  it('monthOf: החודש שמכיל תאריך, בכל אחד מהמצבים', () => {
    expect(monthOf(d(2026, 12, 6), 'gregorian')).toEqual({ mode: 'gregorian', year: 2026, month: 12 });
    expect(monthOf(d(2026, 12, 6), 'hebrew')).toEqual({ mode: 'hebrew', year: 5787, month: HebrewMonth.KISLEV });
  });
});

describe('buildMonthView', () => {
  it('חודש לועזי דצמבר 2026: רשת של שבועות ראשון–שבת, עם ריפוד', () => {
    const v = buildMonthView({ mode: 'gregorian', year: 2026, month: 12 }, j, minhagim());
    expect(v.title).toBe('דצמבר 2026');
    expect(v.subtitle).toBe('כסלו–טבת תשפ״ז');
    for (const week of v.weeks) expect(week).toHaveLength(7);
    // 1.12.2026 = יום שלישי → שני תאים ריקים בשבוע הראשון
    expect(v.weeks[0][0]).toBeNull();
    expect(v.weeks[0][1]).toBeNull();
    expect(v.weeks[0][2]?.gregorianDay).toBe(1);
    const cells = v.weeks.flat().filter(Boolean);
    expect(cells).toHaveLength(31);
  });

  it('חודש עברי כסלו תשפ״ז: כותרת ותאים', () => {
    const v = buildMonthView({ mode: 'hebrew', year: 5787, month: HebrewMonth.KISLEV }, j, minhagim());
    expect(v.title).toBe('כסלו תשפ״ז');
    expect(v.subtitle).toBe('נובמבר–דצמבר 2026');
    const cells = v.weeks.flat().filter((c) => c !== null);
    expect(cells[0]?.hebrewDay).toBe('א׳');
    expect([29, 30]).toContain(cells.length);
  });

  it('סימונים בתאים: שבת, ראש חודש, חג, צום; הדלקה בשישי ופרשה בשבת', () => {
    const v = buildMonthView({ mode: 'gregorian', year: 2026, month: 12 }, j, minhagim());
    const cell = (day: number) => v.weeks.flat().find((c) => c?.gregorianDay === day)!;
    expect(cell(11).roshChodesh).toBe(true);
    expect(cell(11).candleLighting).toBe('15:55');
    expect(cell(11).holiday).toBe('ר״ח טבת');
    expect(cell(12).isShabbat).toBe(true);
    expect(cell(12).parasha).toBe('מקץ');
    expect(cell(20).isFast).toBe(true);
    expect(cell(20).holiday).toBe('עשרה בטבת');
    expect(cell(16).holiday).toBeUndefined();
    expect(cell(6).holiday).toBe('חנוכה');
  });

  it('יום טוב מסומן (פסח א׳ תשפ״ז, אפריל 2027)', () => {
    const v = buildMonthView({ mode: 'gregorian', year: 2027, month: 4 }, j, minhagim());
    const c = v.weeks.flat().find((x) => x?.gregorianDay === 22)!;
    expect(c.isYomTov).toBe(true);
    const erev = v.weeks.flat().find((x) => x?.gregorianDay === 21)!;
    expect(erev.candleLighting).toMatch(/^\d\d:\d\d$/);
  });
});

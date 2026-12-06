import {
  ReminderRule,
  REMINDER_TEMPLATES,
  autoLabel,
  daysLabel,
  parseRules,
  serializeRules,
  newRuleId,
} from '../reminders/rules';
import { buildSchedule, formatRelativeDay, windowEndsSoon, MAX_NOTIFICATIONS } from '../reminders/scheduler';
import { getZmanim } from '../core/zmanim';
import { getDayInfo, getRestPeriods, isRestTime } from '../core/shabbat';
import { roundDate, israelParts } from '../core/format';
import { DEFAULT_CITIES } from '../config/cities';
import { d, city, minhagim, ilHHmm, MIN } from './helpers';

const j = city('jerusalem');
const ctx = (over = {}) => ({ cities: DEFAULT_CITIES, minhagim: minhagim(over) });

const rule = (over: Partial<ReminderRule> = {}): ReminderRule => ({
  id: 'r1',
  enabled: true,
  zman: 'sunset',
  offsetMinutes: -30,
  cityId: 'jerusalem',
  days: 'daily',
  sound: true,
  ...over,
});

/** "עכשיו" = 6:00 בבוקר בישראל ביום הנתון (בדצמבר UTC+2) */
const morning = (y: number, m: number, day: number) => new Date(Date.UTC(y, m - 1, day, 4, 0));
/** תאריך ישראלי של רגע, "YYYY-MM-DD" */
const ilDay = (t: Date) => {
  const p = israelParts(t);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
};

describe('buildSchedule — כלל יומי', () => {
  it('מייצר התראה אחת בכל יום (בלי השתקה), 10 ימים', () => {
    const s = buildSchedule([rule()], morning(2026, 12, 6), 10, ctx({ muteRemindersOnShabbatChag: false }));
    expect(s.notifications).toHaveLength(10);
    const days = s.notifications.map((n) => ilDay(n.fireAt));
    expect(new Set(days).size).toBe(10);
    expect(days[0]).toBe('2026-12-06');
    expect(days[9]).toBe('2026-12-15');
  });

  it('זמן ההתראה = השקיעה המוצגת (מעוגלת) פחות 30 דק׳, לפי היום והעיר', () => {
    const s = buildSchedule([rule()], morning(2026, 12, 6), 3, ctx());
    for (const n of s.notifications) {
      const [y, m, dd] = ilDay(n.fireAt).split('-').map(Number);
      const sunset = roundDate(getZmanim(d(y, m, dd), j, minhagim()).sunset, 'floor');
      expect(n.fireAt.getTime()).toBe(sunset.getTime() - 30 * MIN);
    }
  });

  it('לא כולל זמנים שכבר עברו היום', () => {
    // 6.12.2026 בשעה 15:00 בישראל: שקיעה ~16:36, פחות 30 = ~16:06 עוד לא עבר
    const at1500 = new Date(Date.UTC(2026, 11, 6, 13, 0));
    expect(ilDay(buildSchedule([rule()], at1500, 2, ctx()).notifications[0].fireAt)).toBe('2026-12-06');
    // בשעה 16:30 כבר עבר → הראשונה מחר
    const at1630 = new Date(Date.UTC(2026, 11, 6, 14, 30));
    expect(ilDay(buildSchedule([rule()], at1630, 2, ctx()).notifications[0].fireAt)).toBe('2026-12-07');
  });

  it('כלל כבוי לא מייצר התראות', () => {
    expect(buildSchedule([rule({ enabled: false })], morning(2026, 12, 6), 10, ctx()).notifications).toHaveLength(0);
  });

  it('העיר של הכלל קובעת (טבריה שונה מירושלים)', () => {
    const now = morning(2026, 12, 6);
    const a = buildSchedule([rule()], now, 1, ctx()).notifications[0];
    const b = buildSchedule([rule({ cityId: 'tiberias' })], now, 1, ctx()).notifications[0];
    expect(a.fireAt.getTime()).not.toBe(b.fireAt.getTime());
    expect(b.body).toContain('טבריה');
  });

  it('עיר שנמחקה: נופל לעיר ברירת המחדל במקום לקרוס', () => {
    const s = buildSchedule([rule({ cityId: 'custom-9' })], morning(2026, 12, 6), 1, ctx());
    expect(s.notifications).toHaveLength(1);
    expect(s.notifications[0].body).toContain('ירושלים');
  });
});

describe('buildSchedule — שבת וחג', () => {
  it('כשההשתקה פעילה: אין אף התראה בין הדלקת הנרות לצאת השבת', () => {
    const rules = [
      rule({ id: 'a', zman: 'sunset', offsetMinutes: -30 }),
      rule({ id: 'b', zman: 'sofZmanShma', offsetMinutes: -15 }),
      rule({ id: 'c', zman: 'tzeit', offsetMinutes: 0 }),
    ];
    const now = morning(2026, 12, 6);
    const s = buildSchedule(rules, now, 10, ctx());
    const periods = getRestPeriods(d(2026, 12, 6), 10, j, minhagim());
    expect(periods.length).toBeGreaterThan(0);
    for (const n of s.notifications) expect(isRestTime(n.fireAt, periods)).toBe(false);
    // ובשבת 12.12 אין התראת סוף זמן ק"ש
    expect(s.notifications.some((n) => n.ruleId === 'b' && ilDay(n.fireAt) === '2026-12-12')).toBe(false);
  });

  it('כשההשתקה כבויה: יש התראות גם בשבת', () => {
    const s = buildSchedule([rule({ zman: 'sofZmanShma', offsetMinutes: -15 })], morning(2026, 12, 6), 10, ctx({ muteRemindersOnShabbatChag: false }));
    expect(s.notifications.some((n) => ilDay(n.fireAt) === '2026-12-12')).toBe(true);
  });

  it('השתקה לפי העיר של הכלל (בטבריה צאת השבת שונה)', () => {
    const s = buildSchedule([rule({ zman: 'havdalah', offsetMinutes: 1, cityId: 'tiberias' })], morning(2026, 12, 6), 10, ctx());
    expect(s.notifications.some((n) => ilDay(n.fireAt) === '2026-12-12')).toBe(true);
  });
});

describe('buildSchedule — ימים', () => {
  it('כלל "ערב שבת וחג" מייצר התראה רק בשישי (בשבוע רגיל)', () => {
    const r = rule({ zman: 'candleLighting', offsetMinutes: -60, days: 'erevShabbatOrChag' });
    const s = buildSchedule([r], morning(2026, 12, 6), 14, ctx());
    expect(s.notifications.map((n) => ilDay(n.fireAt))).toEqual(['2026-12-11', '2026-12-18']);
    const info = getDayInfo(d(2026, 12, 11), j, minhagim());
    expect(s.notifications[0].fireAt.getTime()).toBe(info.candleLighting!.getTime() - 60 * MIN);
  });

  it('כלל "ערב שבת וחג" כולל ערב חג באמצע השבוע (ערב פסח תשפ"ז, יום רביעי 21.4.2027)', () => {
    const r = rule({ zman: 'candleLighting', offsetMinutes: -60, days: 'erevShabbatOrChag' });
    const s = buildSchedule([r], new Date(Date.UTC(2027, 3, 18, 3, 0)), 10, ctx());
    const days = s.notifications.map((n) => ilDay(n.fireAt));
    expect(days).toContain('2027-04-21');
    expect(days).toContain('2027-04-23');
    for (const day of days) {
      const [y, m, dd] = day.split('-').map(Number);
      expect(getDayInfo(d(y, m, dd), j, minhagim()).isErevShabbatOrChag).toBe(true);
    }
    // בחג עצמו (22.4) אין
    expect(days).not.toContain('2027-04-22');
  });

  it('"ימי חול" מדלג על שבת וחג גם בלי השתקה', () => {
    const r = rule({ zman: 'plagHaMincha', offsetMinutes: -10, days: 'weekdays' });
    const s = buildSchedule([r], new Date(Date.UTC(2027, 3, 18, 3, 0)), 7, ctx({ muteRemindersOnShabbatChag: false }));
    const days = s.notifications.map((n) => ilDay(n.fireAt));
    expect(days).not.toContain('2027-04-22'); // פסח
    expect(days).not.toContain('2027-04-24'); // שבת
    expect(days).toContain('2027-04-23'); // חול המועד, יום שישי
    expect(days).toHaveLength(5);
  });

  it('"שישי" ורשימת ימים בשבוע', () => {
    const fri = buildSchedule([rule({ days: 'friday' })], morning(2026, 12, 6), 14, ctx({ muteRemindersOnShabbatChag: false }));
    expect(fri.notifications.map((n) => ilDay(n.fireAt))).toEqual(['2026-12-11', '2026-12-18']);
    const sunTue = buildSchedule([rule({ days: [0, 2] })], morning(2026, 12, 6), 7, ctx());
    expect(sunTue.notifications.map((n) => ilDay(n.fireAt))).toEqual(['2026-12-06', '2026-12-08']);
  });

  it('הבדלה: התראה רק בימים שיש בהם צאת שבת/חג', () => {
    const s = buildSchedule([rule({ zman: 'havdalah', offsetMinutes: 5 })], morning(2026, 12, 6), 14, ctx());
    expect(s.notifications.map((n) => ilDay(n.fireAt))).toEqual(['2026-12-12', '2026-12-19']);
    const info = getDayInfo(d(2026, 12, 12), j, minhagim());
    expect(s.notifications[0].fireAt.getTime()).toBe(info.havdalah!.getTime() + 5 * MIN);
  });
});

describe('buildSchedule — חמש הדוגמאות מ־SPEC 7.2 יחד', () => {
  const rules = REMINDER_TEMPLATES.map((t, i) => ({ ...t, id: `t${i}`, enabled: true, cityId: 'jerusalem' }) as ReminderRule);

  it('כל הדוגמאות מייצרות התראות, ממוינות לפי זמן', () => {
    expect(rules).toHaveLength(5);
    const s = buildSchedule(rules, morning(2026, 12, 6), 10, ctx());
    for (const r of rules) expect(s.notifications.some((n) => n.ruleId === r.id)).toBe(true);
    const times = s.notifications.map((n) => n.fireAt.getTime());
    expect([...times].sort((a, b) => a - b)).toEqual(times);
  });

  it('שעון קיץ: התראה לפני השקיעה ביום שאחרי המעבר זזה בשעה (26.3.2027)', () => {
    const s = buildSchedule([rule()], new Date(Date.UTC(2027, 2, 24, 3, 0)), 4, ctx({ muteRemindersOnShabbatChag: false }));
    const byDay = Object.fromEntries(s.notifications.map((n) => [ilDay(n.fireAt), ilHHmm(n.fireAt)]));
    // לפני המעבר (25.3) בסביבות 17:2x, אחרי המעבר (26.3) בסביבות 18:2x
    expect(byDay['2027-03-25'].startsWith('17:')).toBe(true);
    expect(byDay['2027-03-26'].startsWith('18:')).toBe(true);
  });
});

describe('buildSchedule — תקרה וחלון', () => {
  it(`לא יותר מ־${MAX_NOTIFICATIONS} התראות, המוקדמות ביותר`, () => {
    const many = Array.from({ length: 10 }, (_, i) => rule({ id: `m${i}`, offsetMinutes: -i * 5 }));
    const all = buildSchedule(many, morning(2026, 12, 6), 10, ctx({ muteRemindersOnShabbatChag: false }), 1000);
    expect(all.notifications.length).toBe(100);
    const s = buildSchedule(many, morning(2026, 12, 6), 10, ctx({ muteRemindersOnShabbatChag: false }));
    expect(s.notifications).toHaveLength(MAX_NOTIFICATIONS);
    expect(s.notifications).toEqual(all.notifications.slice(0, MAX_NOTIFICATIONS));
    expect(s.capped).toBe(true);
    // האופק = ההתראה האחרונה שנכנסה
    expect(s.horizon.getTime()).toBe(s.notifications[MAX_NOTIFICATIONS - 1].fireAt.getTime());
  });

  it('בלי תקרה: האופק = סוף היום האחרון בחלון', () => {
    const s = buildSchedule([rule()], morning(2026, 12, 6), 10, ctx());
    expect(s.capped).toBe(false);
    expect(ilDay(new Date(s.horizon.getTime() - 1))).toBe('2026-12-15');
  });

  it('מזהים ייחודיים ויציבים לכל כלל ויום', () => {
    const s = buildSchedule([rule({ id: 'x' })], morning(2026, 12, 6), 2, ctx());
    expect(s.notifications.map((n) => n.id)).toEqual(['x:2026-12-06', 'x:2026-12-07']);
  });

  it('windowEndsSoon: פחות מ־48 שעות לאופק', () => {
    const now = morning(2026, 12, 6);
    expect(windowEndsSoon(new Date(now.getTime() + 47 * 60 * MIN), now)).toBe(true);
    expect(windowEndsSoon(new Date(now.getTime() + 72 * 60 * MIN), now)).toBe(false);
    expect(windowEndsSoon(null, now)).toBe(true);
  });
});

describe('טקסטים', () => {
  it('כותרת אוטומטית', () => {
    expect(autoLabel(rule())).toBe('30 דק׳ לפני השקיעה');
    expect(autoLabel(rule({ zman: 'sofZmanShma', offsetMinutes: -15 }))).toBe('15 דק׳ לפני סוף זמן ק"ש — גר"א');
    expect(autoLabel(rule({ zman: 'candleLighting', offsetMinutes: -60 }))).toBe('שעה לפני הדלקת נרות');
    expect(autoLabel(rule({ zman: 'havdalah', offsetMinutes: 5 }))).toBe('5 דק׳ אחרי צאת שבת וחג');
    expect(autoLabel(rule({ zman: 'chatzot', offsetMinutes: 0 }))).toBe('חצות היום');
    expect(autoLabel(rule({ label: '  מנחה  ' }))).toBe('מנחה');
  });

  it('תוכן ההתראה: הזמן עצמו, העיר והשעה', () => {
    const n = buildSchedule([rule()], morning(2026, 12, 6), 1, ctx()).notifications[0];
    expect(n.title).toBe('30 דק׳ לפני השקיעה');
    const sunset = roundDate(getZmanim(d(2026, 12, 6), j, minhagim()).sunset, 'floor');
    expect(n.body).toBe(`שקיעה בירושלים: ${ilHHmm(sunset)}`);
    expect(n.sound).toBe(true);
  });

  it('ימים', () => {
    expect(daysLabel('daily')).toBe('כל יום');
    expect(daysLabel('weekdays')).toBe('ימי חול');
    expect(daysLabel('friday')).toBe('יום שישי');
    expect(daysLabel('erevShabbatOrChag')).toBe('ערב שבת וחג');
    expect(daysLabel([0, 2, 4])).toBe('א׳, ג׳, ה׳');
  });

  it('formatRelativeDay: היום / מחר / שם היום', () => {
    const now = morning(2026, 12, 6); // יום ראשון
    expect(formatRelativeDay(new Date(Date.UTC(2026, 11, 6, 14, 12)), now)).toBe('היום, 16:12');
    expect(formatRelativeDay(new Date(Date.UTC(2026, 11, 7, 14, 12)), now)).toBe('מחר, 16:12');
    expect(formatRelativeDay(new Date(Date.UTC(2026, 11, 9, 14, 12)), now)).toBe('יום רביעי, 16:12');
    // מעבר לחצות בישראל (23:30 UTC = 01:30 בישראל) הוא כבר "מחר"
    expect(formatRelativeDay(new Date(Date.UTC(2026, 11, 6, 23, 30)), now)).toBe('מחר, 01:30');
  });
});

describe('שמירה וקריאה של כללים', () => {
  it('הלוך ושוב', () => {
    const rules = [rule(), rule({ id: 'r2', days: [5], label: 'בדיקה', sound: false })];
    expect(parseRules(serializeRules(rules))).toEqual(rules);
  });

  it('מתעלם מקלט פגום ומכללים לא תקינים', () => {
    expect(parseRules(null)).toEqual([]);
    expect(parseRules('not json')).toEqual([]);
    expect(parseRules('{"rules": 5}')).toEqual([]);
    const raw = JSON.stringify({
      version: 1,
      rules: [
        rule({ id: 'ok' }),
        { ...rule({ id: 'badZman' }), zman: 'nope' },
        { ...rule({ id: 'badOffset' }), offsetMinutes: 'x' },
        { ...rule({ id: 'badDays' }), days: [9] },
        { ...rule({ id: 'ok' }) }, // מזהה כפול
      ],
    });
    expect(parseRules(raw).map((r) => r.id)).toEqual(['ok']);
  });

  it('offset מוגבל ל־±6 שעות ומעוגל לדקה', () => {
    const raw = JSON.stringify({ version: 1, rules: [rule({ offsetMinutes: -1000 }), rule({ id: 'b', offsetMinutes: 2.6 })] });
    expect(parseRules(raw).map((r) => r.offsetMinutes)).toEqual([-360, 3]);
  });

  it('newRuleId לא מתנגש', () => {
    expect(newRuleId([rule({ id: 'rule-1' }), rule({ id: 'rule-2' })])).toBe('rule-3');
    expect(newRuleId([])).toBe('rule-1');
  });
});

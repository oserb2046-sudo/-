import { formatTime, roundDate, israelCivilDate } from '../core/format';

describe('formatTime', () => {
  // 2026-12-11 14:35:41Z = 16:35:41 בישראל (חורף, +02:00)
  const t = new Date('2026-12-11T14:35:41Z');

  it('מציג HH:mm בשעון ישראל, בלי תלות באזור הזמן של המכשיר', () => {
    expect(process.env.TZ).toBe('America/New_York');
    expect(formatTime(t, 'floor')).toBe('16:35');
  });

  it('עיגול כלפי מטה / מעלה / לקרוב', () => {
    expect(formatTime(t, 'floor')).toBe('16:35');
    expect(formatTime(t, 'ceil')).toBe('16:36');
    expect(formatTime(t, 'nearest')).toBe('16:36');
    const t2 = new Date('2026-12-11T14:35:29Z');
    expect(formatTime(t2, 'nearest')).toBe('16:35');
  });

  it('זמן עגול לדקה לא משתנה בעיגול כלפי מעלה', () => {
    const exact = new Date('2026-12-11T14:35:00Z');
    expect(formatTime(exact, 'ceil')).toBe('16:35');
    expect(roundDate(exact, 'ceil').getTime()).toBe(exact.getTime());
  });

  it('שעון קיץ: אותה שעת UTC מוצגת שעה אחת מאוחר יותר', () => {
    expect(formatTime(new Date('2027-07-01T12:00:00Z'), 'floor')).toBe('15:00');
    expect(formatTime(new Date('2027-01-01T12:00:00Z'), 'floor')).toBe('14:00');
  });

  it('פורמט 24 שעות עם אפס מוביל', () => {
    expect(formatTime(new Date('2026-12-11T03:05:00Z'), 'floor')).toBe('05:05');
    expect(formatTime(new Date('2026-12-11T22:30:00Z'), 'floor')).toBe('00:30');
  });
});

describe('israelCivilDate', () => {
  it('מחזיר את התאריך בישראל גם כשבמכשיר עדיין היום הקודם', () => {
    // 23:30Z ב־6.12 = 01:30 ב־7.12 בישראל, אבל 18:30 ב־6.12 בניו יורק
    const civil = israelCivilDate(new Date('2026-12-06T23:30:00Z'));
    expect([civil.getFullYear(), civil.getMonth() + 1, civil.getDate()]).toEqual([2026, 12, 7]);
    expect([civil.getHours(), civil.getMinutes()]).toEqual([0, 0]);
  });
});

describe('israelMidnight', () => {
  const { israelMidnight, israelParts } = require('../core/format');
  it.each([
    [2026, 12, 6],
    [2027, 3, 26], // יום המעבר לשעון קיץ
    [2027, 7, 1],
    [2027, 10, 31],
  ])('%i-%i-%i: 00:00 בישראל', (y, m, day) => {
    const t: Date = israelMidnight(new Date(y, m - 1, day));
    expect(israelParts(t)).toMatchObject({ year: y, month: m, day, hour: 0, minute: 0, second: 0 });
  });
});

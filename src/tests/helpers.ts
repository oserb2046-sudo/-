import { DEFAULT_CITIES, City } from '../config/cities';
import { DEFAULT_MINHAGIM, Minhagim } from '../config/minhagim';

/** תאריך אזרחי (חצות מקומית). חודש 1–12 */
export const d = (y: number, m: number, day: number) => new Date(y, m - 1, day);

export const city = (id: string): City => {
  const c = DEFAULT_CITIES.find((x) => x.id === id);
  if (!c) throw new Error(`no city ${id}`);
  return { ...c };
};

export const minhagim = (over: Partial<Minhagim> = {}): Minhagim => ({
  ...DEFAULT_MINHAGIM,
  ...over,
});

/** HH:mm בשעון ישראל, בלי עיגול (קיצוץ שניות) — בדיקה עצמאית מ־format.ts */
export const ilHHmm = (date: Date) =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jerusalem',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);

export const MIN = 60_000;

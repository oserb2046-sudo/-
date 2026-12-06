/**
 * ערים וערכי ברירת מחדל.
 * כל הערכים ניתנים לעריכה מתוך מסך ההגדרות; זה המקור היחיד לברירות המחדל.
 *
 * קואורדינטות וגובה הם ערכים התחלתיים מ־SPEC.md סעיף 4,
 * ויש לאמת אותם מול מקור אמין בשלב 1 (בדיקת התאמה מול לוח).
 * דקות הדלקת נרות: 40 בכל הערים (החלטת המשתמש, 6.12.2026).
 */

export type CityId =
  | 'jerusalem'
  | 'givatZeev'
  | 'beitarIllit'
  | 'modiinIllit'
  | 'tiberias';

export interface City {
  id: string;
  /** שם בתצוגה */
  name: string;
  /** שם באנגלית (לספרייה ולתיעוד) */
  nameEn: string;
  latitude: number;
  longitude: number;
  /** גובה במטרים. משמש רק אם `useElevation` פעיל (בהגדרות הגלובליות או של העיר) */
  elevation: number;
  /** כמה דקות לפני השקיעה מדליקים נרות */
  candleLightingMinutes: number;
  /** null = לפי ההגדרה הגלובלית ב־minhagim.ts */
  useElevation: boolean | null;
}

export const TZID = 'Asia/Jerusalem' as const;
export const IL = true as const;

export const DEFAULT_CITIES: readonly City[] = [
  {
    id: 'jerusalem',
    name: 'ירושלים',
    nameEn: 'Jerusalem',
    latitude: 31.778,
    longitude: 35.235,
    elevation: 754,
    candleLightingMinutes: 40,
    useElevation: null,
  },
  {
    id: 'givatZeev',
    name: 'גבעת זאב',
    nameEn: "Giv'at Ze'ev",
    latitude: 31.862,
    longitude: 35.169,
    elevation: 750,
    candleLightingMinutes: 40,
    useElevation: null,
  },
  {
    id: 'beitarIllit',
    name: 'ביתר עילית',
    nameEn: 'Beitar Illit',
    latitude: 31.697,
    longitude: 35.115,
    elevation: 750,
    candleLightingMinutes: 40,
    useElevation: null,
  },
  {
    id: 'modiinIllit',
    name: 'מודיעין עילית',
    nameEn: "Modi'in Illit",
    latitude: 31.932,
    longitude: 35.042,
    elevation: 300,
    candleLightingMinutes: 40,
    useElevation: null,
  },
  {
    id: 'tiberias',
    name: 'טבריה',
    nameEn: 'Tiberias',
    latitude: 32.792,
    longitude: 35.531,
    elevation: -200,
    candleLightingMinutes: 40,
    useElevation: null,
  },
] as const;

export const DEFAULT_CITY_ID: CityId = 'jerusalem';

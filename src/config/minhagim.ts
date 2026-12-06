/**
 * פרמטרים הלכתיים — ערכי ברירת מחדל גלובליים.
 * אסור לקודד מנהג בתוך הלוגיקה: כל חישוב ב־core/ מקבל את ההגדרות האלה כפרמטר.
 * החלטות המשתמש (6.12.2026): מישורי, עלות השחר 16.1°, צאת שבת 8.5°, רבנו תם מוצג,
 * סוף צום 8.5°, נרות חנוכה בצאת הכוכבים.
 */

export type AlotMethod = 'deg16.1' | 'min72';
export type TzeitMethod = 'deg' | 'fixedMinutes';
/** עיגול לדקה: כלפי מטה, כלפי מעלה או לקרוב */
export type Rounding = 'floor' | 'ceil' | 'nearest';
export type ChanukahLighting = 'sunset' | 'tzeit';

export type ZmanKey =
  | 'alotHaShachar'
  | 'misheyakir'
  | 'sunrise'
  | 'sofZmanShmaMGA'
  | 'sofZmanShma'
  | 'sofZmanTfillaMGA'
  | 'sofZmanTfilla'
  | 'chatzot'
  | 'minchaGedola'
  | 'minchaKetana'
  | 'plagHaMincha'
  | 'sunset'
  | 'tzeit'
  | 'chatzotNight';

/** סדר התצוגה לפי SPEC.md סעיף 5 */
export const ZMAN_ORDER: readonly ZmanKey[] = [
  'alotHaShachar',
  'misheyakir',
  'sunrise',
  'sofZmanShmaMGA',
  'sofZmanShma',
  'sofZmanTfillaMGA',
  'sofZmanTfilla',
  'chatzot',
  'minchaGedola',
  'minchaKetana',
  'plagHaMincha',
  'sunset',
  'tzeit',
  'chatzotNight',
];

export const ZMAN_LABELS: Record<ZmanKey, string> = {
  alotHaShachar: 'עלות השחר',
  misheyakir: 'זמן טלית ותפילין (משיכיר)',
  sunrise: 'הנץ החמה',
  sofZmanShmaMGA: 'סוף זמן ק"ש — מג"א',
  sofZmanShma: 'סוף זמן ק"ש — גר"א',
  sofZmanTfillaMGA: 'סוף זמן תפילה — מג"א',
  sofZmanTfilla: 'סוף זמן תפילה — גר"א',
  chatzot: 'חצות היום',
  minchaGedola: 'מנחה גדולה',
  minchaKetana: 'מנחה קטנה',
  plagHaMincha: 'פלג המנחה',
  sunset: 'שקיעה',
  tzeit: 'צאת הכוכבים',
  chatzotNight: 'חצות הלילה',
};

export interface Minhagim {
  /** false = זריחה ושקיעה מישוריות (גובה פני הים) */
  useElevation: boolean;
  alotMethod: AlotMethod;
  /** מעלות מתחת לאופק לצאת הכוכבים ביום חול */
  tzeitDeg: number;
  /** שיטת צאת שבת/חג (הבדלה) */
  havdalahMethod: TzeitMethod;
  havdalahDeg: number;
  /** בשימוש רק אם havdalahMethod === 'fixedMinutes' */
  havdalahMinutes: number;
  /** סוף תענית (צום קל ותשעה באב): מעלות מתחת לאופק */
  fastEndDeg: number;
  /** זמן הדלקת נרות חנוכה בימי חול */
  chanukahLighting: ChanukahLighting;
  /** כיוון העיגול של כל זמן בתצוגה */
  rounding: Record<ZmanKey, Rounding>;
  showRabbeinuTam: boolean;
  rabbeinuTamMinutes: number;
  /** ימים ממלכתיים מודרניים (יום העצמאות, יום ירושלים, יום בן־גוריון וכו') */
  showModernHolidays: boolean;
  /** השתקת תזכורות מהדלקת נרות ועד הבדלה */
  muteRemindersOnShabbatChag: boolean;
  /** אילו זמנים מוצגים */
  visibleZmanim: Record<ZmanKey, boolean>;
}

export const DEFAULT_MINHAGIM: Minhagim = {
  useElevation: false,
  alotMethod: 'deg16.1',
  tzeitDeg: 8.5,
  havdalahMethod: 'deg',
  havdalahDeg: 8.5,
  havdalahMinutes: 40,
  // החלטת המשתמש: סוף צום 8.5° (כמו צאת שבת)
  fastEndDeg: 8.5,
  // החלטת המשתמש: נרות חנוכה בימי חול בצאת הכוכבים
  chanukahLighting: 'tzeit',
  rounding: {
    alotHaShachar: 'nearest',
    misheyakir: 'ceil', // זמן "מ־" — לא להקדים
    sunrise: 'nearest',
    sofZmanShmaMGA: 'floor', // זמן "עד" — לא לאחר
    sofZmanShma: 'floor',
    sofZmanTfillaMGA: 'floor',
    sofZmanTfilla: 'floor',
    chatzot: 'nearest',
    minchaGedola: 'ceil',
    minchaKetana: 'ceil',
    plagHaMincha: 'nearest',
    sunset: 'floor',
    tzeit: 'ceil',
    chatzotNight: 'nearest',
  },
  showRabbeinuTam: true,
  rabbeinuTamMinutes: 72,
  // החלטת המשתמש: לא להציג ימים ממלכתיים
  showModernHolidays: false,
  muteRemindersOnShabbatChag: true,
  visibleZmanim: Object.fromEntries(ZMAN_ORDER.map((k) => [k, true])) as Record<
    ZmanKey,
    boolean
  >,
};

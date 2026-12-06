/**
 * כללי תזכורת (SPEC.md סעיף 7.1): מבנה, טקסטים, תבניות, ושמירה/קריאה עמידה.
 * בלי React ובלי קוד מכשיר — נבדק ב־Jest.
 */
import { ZmanKey, ZMAN_ORDER, ZMAN_LABELS } from '../config/minhagim';
import { formatDuration } from '../core/format';

export type ReminderZman = ZmanKey | 'candleLighting' | 'havdalah';
/** 0 = ראשון ... 6 = שבת */
export type ReminderDays = 'daily' | 'weekdays' | 'friday' | 'erevShabbatOrChag' | number[];

export interface ReminderRule {
  id: string;
  enabled: boolean;
  zman: ReminderZman;
  /** שלילי = לפני, חיובי = אחרי (‎-30 = חצי שעה לפני) */
  offsetMinutes: number;
  cityId: string;
  days: ReminderDays;
  /** טקסט חופשי; אחרת נוצר אוטומטית */
  label?: string;
  sound: boolean;
}

export const MAX_OFFSET_MINUTES = 360;

/** סדר הזמנים בבורר: הזמנים מסעיף 5, ואחריהם הדלקת נרות וצאת שבת */
export const REMINDER_ZMANIM: readonly ReminderZman[] = [...ZMAN_ORDER, 'candleLighting', 'havdalah'];

/** שם הזמן כשהוא עומד לבד (בגוף ההתראה, ברשימה) */
export const REMINDER_ZMAN_LABELS: Record<ReminderZman, string> = {
  ...ZMAN_LABELS,
  candleLighting: 'הדלקת נרות',
  havdalah: 'צאת שבת וחג',
};

/** שם הזמן אחרי "לפני"/"אחרי" — עם ה"א הידיעה היכן שצריך */
const AFTER_PREPOSITION: Partial<Record<ReminderZman, string>> = {
  sunset: 'השקיעה',
};

const DAY_LETTERS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];

export const DAYS_OPTIONS: { value: Exclude<ReminderDays, number[]>; label: string }[] = [
  { value: 'daily', label: 'כל יום' },
  { value: 'weekdays', label: 'ימי חול' },
  { value: 'friday', label: 'יום שישי' },
  { value: 'erevShabbatOrChag', label: 'ערב שבת וחג' },
];

export function dayLetter(dow: number): string {
  return DAY_LETTERS[dow];
}

export function daysLabel(days: ReminderDays): string {
  if (Array.isArray(days)) return [...days].sort((a, b) => a - b).map(dayLetter).join(', ');
  return DAYS_OPTIONS.find((o) => o.value === days)!.label;
}

export function offsetLabel(offsetMinutes: number): string {
  if (offsetMinutes === 0) return 'בדיוק בזמן';
  return `${formatDuration(Math.abs(offsetMinutes))} ${offsetMinutes < 0 ? 'לפני' : 'אחרי'}`;
}

export function autoLabel(rule: Pick<ReminderRule, 'zman' | 'offsetMinutes' | 'label'>): string {
  const custom = rule.label?.trim();
  if (custom) return custom;
  if (rule.offsetMinutes === 0) return REMINDER_ZMAN_LABELS[rule.zman];
  const name = AFTER_PREPOSITION[rule.zman] ?? REMINDER_ZMAN_LABELS[rule.zman];
  return `${offsetLabel(rule.offsetMinutes)} ${name}`;
}

export type RuleTemplate = Omit<ReminderRule, 'id' | 'enabled' | 'cityId'>;

/** הדוגמאות מ־SPEC 7.2, כקיצורי דרך להוספה מהירה */
export const REMINDER_TEMPLATES: RuleTemplate[] = [
  { zman: 'sunset', offsetMinutes: -30, days: 'daily', sound: true },
  { zman: 'sofZmanShma', offsetMinutes: -15, days: 'daily', sound: true },
  { zman: 'plagHaMincha', offsetMinutes: -10, days: 'weekdays', sound: true },
  { zman: 'candleLighting', offsetMinutes: -60, days: 'erevShabbatOrChag', sound: true },
  { zman: 'havdalah', offsetMinutes: 5, days: 'daily', sound: true },
];

export function newRuleId(existing: readonly ReminderRule[]): string {
  const used = new Set(existing.map((r) => r.id));
  let n = 1;
  while (used.has(`rule-${n}`)) n++;
  return `rule-${n}`;
}

// --- שמירה וקריאה ---

export function serializeRules(rules: readonly ReminderRule[]): string {
  return JSON.stringify({ version: 1, rules });
}

const DAY_MODES = new Set(['daily', 'weekdays', 'friday', 'erevShabbatOrChag']);

function parseRule(x: unknown): ReminderRule | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  if (typeof o.id !== 'string' || !o.id) return null;
  if (typeof o.zman !== 'string' || !(REMINDER_ZMANIM as readonly string[]).includes(o.zman)) return null;
  if (typeof o.offsetMinutes !== 'number' || !Number.isFinite(o.offsetMinutes)) return null;
  if (typeof o.cityId !== 'string' || !o.cityId) return null;

  let days: ReminderDays;
  if (typeof o.days === 'string' && DAY_MODES.has(o.days)) days = o.days as ReminderDays;
  else if (
    Array.isArray(o.days) &&
    o.days.length > 0 &&
    o.days.every((v) => Number.isInteger(v) && v >= 0 && v <= 6)
  )
    days = [...new Set(o.days as number[])].sort((a, b) => a - b);
  else return null;

  const offset = Math.max(-MAX_OFFSET_MINUTES, Math.min(MAX_OFFSET_MINUTES, Math.round(o.offsetMinutes)));
  const rule: ReminderRule = {
    id: o.id,
    enabled: o.enabled !== false,
    zman: o.zman as ReminderZman,
    offsetMinutes: offset === 0 ? 0 : offset, // בלי ‎-0
    cityId: o.cityId,
    days,
    sound: o.sound !== false,
  };
  if (typeof o.label === 'string' && o.label.trim()) rule.label = o.label.slice(0, 60);
  return rule;
}

/** קריאה סלחנית: כלל פגום נזרק, השאר נשמרים */
export function parseRules(raw: string | null): ReminderRule[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  const list = (data as { rules?: unknown })?.rules;
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: ReminderRule[] = [];
  for (const x of list) {
    const r = parseRule(x);
    if (r && !seen.has(r.id)) {
      seen.add(r.id);
      out.push(r);
    }
  }
  return out;
}

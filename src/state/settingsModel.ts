/**
 * מודל ההגדרות — פונקציות טהורות (בלי React ובלי אחסון), כדי שאפשר לבדוק אותן.
 * הקריאה מהאחסון סלחנית: כל שדה חסר או לא תקין חוזר לברירת המחדל שלו בלבד.
 */
import { City, DEFAULT_CITIES, DEFAULT_CITY_ID } from '../config/cities';
import { DEFAULT_MINHAGIM, Minhagim, ZMAN_ORDER } from '../config/minhagim';

export interface Settings {
  cityId: string;
  cities: City[];
  minhagim: Minhagim;
  /** מצב תצוגה: לפי הטלפון / בהיר / כהה (מצב לילה) */
  appearance: Appearance;
}

export type Appearance = 'system' | 'light' | 'dark';
const APPEARANCES: readonly string[] = ['system', 'light', 'dark'];

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

export function defaultSettings(): Settings {
  return { cityId: DEFAULT_CITY_ID, cities: clone(DEFAULT_CITIES) as City[], minhagim: clone(DEFAULT_MINHAGIM), appearance: 'system' };
}

export function serialize(s: Settings): string {
  return JSON.stringify({ version: 1, ...s });
}

const ENUMS: Partial<Record<keyof Minhagim, readonly string[]>> = {
  alotMethod: ['deg16.1', 'min72'],
  havdalahMethod: ['deg', 'fixedMinutes'],
  chanukahLighting: ['sunset', 'tzeit'],
};
const ROUNDINGS = ['floor', 'ceil', 'nearest'];

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

function mergeMinhagim(stored: unknown): Minhagim {
  const out = clone(DEFAULT_MINHAGIM);
  if (!isObj(stored)) return out;
  const target = out as unknown as Record<string, unknown>;
  for (const key of Object.keys(DEFAULT_MINHAGIM) as (keyof Minhagim)[]) {
    const v = stored[key];
    const def = DEFAULT_MINHAGIM[key];
    if (key === 'rounding' || key === 'visibleZmanim') {
      if (!isObj(v)) continue;
      for (const z of ZMAN_ORDER) {
        const zv = v[z];
        if (key === 'rounding' && typeof zv === 'string' && ROUNDINGS.includes(zv)) out.rounding[z] = zv as never;
        if (key === 'visibleZmanim' && typeof zv === 'boolean') out.visibleZmanim[z] = zv;
      }
    } else if (ENUMS[key]) {
      if (typeof v === 'string' && ENUMS[key]!.includes(v)) target[key] = v;
    } else if (typeof def === 'number') {
      if (isNum(v)) target[key] = v;
    } else if (typeof def === 'boolean') {
      if (typeof v === 'boolean') target[key] = v;
    }
  }
  return out;
}

function parseCity(x: unknown): City | null {
  if (!isObj(x)) return null;
  const { id, name, nameEn, latitude, longitude, elevation, candleLightingMinutes, useElevation } = x;
  if (typeof id !== 'string' || typeof name !== 'string' || !name.trim()) return null;
  if (![latitude, longitude, elevation, candleLightingMinutes].every(isNum)) return null;
  if (!(useElevation === null || typeof useElevation === 'boolean')) return null;
  return {
    id,
    name,
    nameEn: typeof nameEn === 'string' ? nameEn : name,
    latitude: latitude as number,
    longitude: longitude as number,
    elevation: elevation as number,
    candleLightingMinutes: candleLightingMinutes as number,
    useElevation,
  };
}

function mergeCities(stored: unknown): City[] {
  const parsed = Array.isArray(stored) ? (stored.map(parseCity).filter(Boolean) as City[]) : [];
  const byId = new Map(parsed.map((c) => [c.id, c]));
  // ערי ברירת המחדל תמיד קיימות (בסדר הקבוע), ואחריהן ערים שהמשתמש הוסיף
  const defaults = DEFAULT_CITIES.map((d) => byId.get(d.id) ?? (clone(d) as City));
  const custom = parsed.filter((c) => isCustomCity(c.id));
  return [...defaults, ...custom];
}

export function parseStored(raw: string | null): Settings {
  if (!raw) return defaultSettings();
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return defaultSettings();
  }
  if (!isObj(data)) return defaultSettings();
  const cities = mergeCities(data.cities);
  const cityId =
    typeof data.cityId === 'string' && cities.some((c) => c.id === data.cityId) ? data.cityId : DEFAULT_CITY_ID;
  const appearance =
    typeof data.appearance === 'string' && APPEARANCES.includes(data.appearance) ? (data.appearance as Appearance) : 'system';
  return { cityId, cities, minhagim: mergeMinhagim(data.minhagim), appearance };
}

export function selectedCity(s: Settings): City {
  return s.cities.find((c) => c.id === s.cityId) ?? s.cities.find((c) => c.id === DEFAULT_CITY_ID) ?? s.cities[0];
}

export function setMinhag<K extends keyof Minhagim>(s: Settings, key: K, value: Minhagim[K]): Settings {
  return { ...s, minhagim: { ...s.minhagim, [key]: value } };
}

export function updateCity(s: Settings, id: string, patch: Partial<Omit<City, 'id'>>): Settings {
  return { ...s, cities: s.cities.map((c) => (c.id === id ? { ...c, ...patch } : c)) };
}

const CUSTOM_PREFIX = 'custom-';
export const isCustomCity = (id: string) => id.startsWith(CUSTOM_PREFIX);

export function addCity(s: Settings, city: Omit<City, 'id'> & { id?: string }): Settings {
  const used = s.cities.filter((c) => isCustomCity(c.id)).map((c) => Number(c.id.slice(CUSTOM_PREFIX.length)) || 0);
  const id = `${CUSTOM_PREFIX}${Math.max(0, ...used) + 1}`;
  return { ...s, cities: [...s.cities, { ...city, id }] };
}

/** מוחק רק עיר שהמשתמש הוסיף; אם היא הנבחרת — חוזרים לירושלים */
export function removeCity(s: Settings, id: string): Settings {
  if (!isCustomCity(id)) return s;
  return {
    ...s,
    cities: s.cities.filter((c) => c.id !== id),
    cityId: s.cityId === id ? DEFAULT_CITY_ID : s.cityId,
  };
}

export interface CityInput {
  name: string;
  latitude: string;
  longitude: string;
  elevation: string;
  candleLightingMinutes: string;
}

export type CityValidation =
  | { ok: true; city: Omit<City, 'id'> }
  | { ok: false; errors: Partial<Record<keyof CityInput, string>> };

/** טווחים: ארץ ישראל בלבד (מחוץ לתחום בגרסה הראשונה) */
export function validateCityInput(input: CityInput, existing: readonly City[]): CityValidation {
  const errors: Partial<Record<keyof CityInput, string>> = {};
  const num = (s: string) => (s.trim() === '' ? NaN : Number(s.trim()));
  const name = input.name.trim();
  const lat = num(input.latitude);
  const lon = num(input.longitude);
  const elev = num(input.elevation);
  const candle = num(input.candleLightingMinutes);

  if (!name) errors.name = 'יש להזין שם';
  else if (name.length > 30) errors.name = 'שם ארוך מדי';
  else if (existing.some((c) => c.name === name)) errors.name = 'כבר יש עיר בשם הזה';
  if (!(lat >= 29 && lat <= 33.5)) errors.latitude = 'קו רוחב בארץ ישראל: בין 29 ל־33.5';
  if (!(lon >= 34 && lon <= 36)) errors.longitude = 'קו אורך בארץ ישראל: בין 34 ל־36';
  if (!(elev >= -450 && elev <= 1300)) errors.elevation = 'גובה במטרים: בין 450- ל־1300';
  if (!(Number.isInteger(candle) && candle >= 0 && candle <= 90)) {
    errors.candleLightingMinutes = 'מספר שלם של דקות, בין 0 ל־90';
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    city: {
      name,
      nameEn: name,
      latitude: lat,
      longitude: lon,
      elevation: elev,
      candleLightingMinutes: candle,
      useElevation: null,
    },
  };
}

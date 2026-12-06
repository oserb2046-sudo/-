import {
  defaultSettings,
  parseStored,
  serialize,
  validateCityInput,
  addCity,
  updateCity,
  removeCity,
  setMinhag,
  isCustomCity,
  selectedCity,
} from '../state/settingsModel';
import { DEFAULT_CITIES } from '../config/cities';
import { DEFAULT_MINHAGIM } from '../config/minhagim';

const validInput = {
  name: 'בני ברק',
  latitude: '32.0807',
  longitude: '34.8338',
  elevation: '35',
  candleLightingMinutes: '30',
};

describe('defaultSettings', () => {
  it('ירושלים, חמש הערים וברירות המחדל של המנהגים', () => {
    const s = defaultSettings();
    expect(s.cityId).toBe('jerusalem');
    expect(s.cities).toEqual(DEFAULT_CITIES);
    expect(s.minhagim).toEqual(DEFAULT_MINHAGIM);
  });

  it('עותק חדש בכל קריאה (שינוי לא דולף לברירות המחדל)', () => {
    const s = defaultSettings();
    s.cities[0].candleLightingMinutes = 1;
    s.minhagim.visibleZmanim.sunrise = false;
    expect(DEFAULT_CITIES[0].candleLightingMinutes).toBe(40);
    expect(DEFAULT_MINHAGIM.visibleZmanim.sunrise).toBe(true);
  });
});

describe('parseStored', () => {
  it('ריק / JSON שבור → ברירות מחדל', () => {
    expect(parseStored(null)).toEqual(defaultSettings());
    expect(parseStored('{not json')).toEqual(defaultSettings());
  });

  it('הלוך וחזור: serialize → parseStored', () => {
    let s = defaultSettings();
    s = setMinhag(s, 'alotMethod', 'min72');
    s = updateCity(s, 'tiberias', { candleLightingMinutes: 30 });
    s = { ...s, cityId: 'tiberias' };
    expect(parseStored(serialize(s))).toEqual(s);
  });

  it('תאימות לאחור: הפורמט של שלב 2 ({cityId} בלבד)', () => {
    const s = parseStored(JSON.stringify({ cityId: 'beitarIllit' }));
    expect(s.cityId).toBe('beitarIllit');
    expect(s.minhagim).toEqual(DEFAULT_MINHAGIM);
  });

  it('שדות חסרים או מסוג שגוי → ברירת המחדל של אותו שדה בלבד', () => {
    const s = parseStored(
      JSON.stringify({
        cityId: 'jerusalem',
        minhagim: { alotMethod: 'min72', tzeitDeg: 'abc', visibleZmanim: { sunrise: false, bogus: true } },
      }),
    );
    expect(s.minhagim.alotMethod).toBe('min72');
    expect(s.minhagim.tzeitDeg).toBe(8.5);
    expect(s.minhagim.visibleZmanim.sunrise).toBe(false);
    expect(s.minhagim.visibleZmanim.sunset).toBe(true);
    expect('bogus' in s.minhagim.visibleZmanim).toBe(false);
  });

  it('ערך enum לא מוכר נדחה', () => {
    const s = parseStored(JSON.stringify({ minhagim: { alotMethod: 'deg19.8' } }));
    expect(s.minhagim.alotMethod).toBe('deg16.1');
  });

  it('עיר שמורה עם מספרים לא תקינים נזרקת; עיר ברירת מחדל חסרה מוחזרת', () => {
    const cities = [
      { ...DEFAULT_CITIES[0], candleLightingMinutes: 35 },
      { ...DEFAULT_CITIES[1], latitude: 'x' },
    ];
    const s = parseStored(JSON.stringify({ cities }));
    expect(s.cities.find((c) => c.id === 'jerusalem')?.candleLightingMinutes).toBe(35);
    expect(s.cities.find((c) => c.id === 'givatZeev')).toEqual(DEFAULT_CITIES[1]);
    expect(s.cities.map((c) => c.id)).toEqual(DEFAULT_CITIES.map((c) => c.id));
  });

  it('cityId שלא קיים → ירושלים', () => {
    expect(parseStored(JSON.stringify({ cityId: 'nowhere' })).cityId).toBe('jerusalem');
  });
});

describe('validateCityInput', () => {
  it('קלט תקין → עיר', () => {
    const r = validateCityInput(validInput, defaultSettings().cities);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.city).toMatchObject({
        name: 'בני ברק',
        latitude: 32.0807,
        longitude: 34.8338,
        elevation: 35,
        candleLightingMinutes: 30,
        useElevation: null,
      });
    }
  });

  it('שגיאות בעברית לכל שדה לא תקין', () => {
    const r = validateCityInput(
      { name: ' ', latitude: '40', longitude: 'abc', elevation: '5000', candleLightingMinutes: '-3' },
      defaultSettings().cities,
    );
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(Object.keys(r.errors).sort()).toEqual(
        ['candleLightingMinutes', 'elevation', 'latitude', 'longitude', 'name'].sort(),
      );
      expect(r.errors.latitude).toMatch(/ארץ ישראל/);
    }
  });

  it('שם שכבר קיים נדחה', () => {
    const r = validateCityInput({ ...validInput, name: 'טבריה' }, defaultSettings().cities);
    expect(r.ok).toBe(false);
  });

  it('גובה שלילי (ים המלח) מותר', () => {
    const r = validateCityInput({ ...validInput, name: 'ים המלח', elevation: '-400' }, defaultSettings().cities);
    expect(r.ok).toBe(true);
  });
});

describe('עדכון ערים ומנהגים', () => {
  it('addCity מוסיף עם מזהה ייחודי; removeCity מוחק רק עיר שנוספה', () => {
    let s = defaultSettings();
    const r = validateCityInput(validInput, s.cities);
    if (!r.ok) throw new Error();
    s = addCity(s, r.city);
    const added = s.cities[s.cities.length - 1];
    expect(isCustomCity(added.id)).toBe(true);
    expect(s.cities).toHaveLength(6);

    s = { ...s, cityId: added.id };
    s = removeCity(s, added.id);
    expect(s.cities).toHaveLength(5);
    expect(s.cityId).toBe('jerusalem');

    expect(removeCity(s, 'tiberias').cities).toHaveLength(5);
  });

  it('updateCity משנה רק את העיר המבוקשת, בלי לשנות את המצב הקודם', () => {
    const s = defaultSettings();
    const t = updateCity(s, 'tiberias', { candleLightingMinutes: 20, useElevation: true });
    expect(t.cities.find((c) => c.id === 'tiberias')).toMatchObject({ candleLightingMinutes: 20, useElevation: true });
    expect(t.cities.find((c) => c.id === 'jerusalem')?.candleLightingMinutes).toBe(40);
    expect(s.cities.find((c) => c.id === 'tiberias')?.candleLightingMinutes).toBe(40);
  });

  it('setMinhag', () => {
    const s = setMinhag(defaultSettings(), 'showRabbeinuTam', false);
    expect(s.minhagim.showRabbeinuTam).toBe(false);
    expect(defaultSettings().minhagim.showRabbeinuTam).toBe(true);
  });

  it('selectedCity', () => {
    expect(selectedCity({ ...defaultSettings(), cityId: 'modiinIllit' }).name).toBe('מודיעין עילית');
  });
});

describe('מצב תצוגה (לילה)', () => {
  const { parseStored, serialize, defaultSettings } = require('../state/settingsModel');
  const { resolveScheme, palettes } = require('../ui/theme');

  it('ברירת מחדל: לפי הטלפון', () => {
    expect(defaultSettings().appearance).toBe('system');
    expect(parseStored(null).appearance).toBe('system');
  });

  it('נשמר ונקרא, וערך לא תקין חוזר לברירת המחדל', () => {
    const s = { ...defaultSettings(), appearance: 'dark' };
    expect(parseStored(serialize(s)).appearance).toBe('dark');
    expect(parseStored(JSON.stringify({ appearance: 'purple' })).appearance).toBe('system');
  });

  it('resolveScheme', () => {
    expect(resolveScheme('system', 'dark')).toBe('dark');
    expect(resolveScheme('system', 'light')).toBe('light');
    expect(resolveScheme('system', null)).toBe('light');
    expect(resolveScheme('light', 'dark')).toBe('light');
    expect(resolveScheme('dark', 'light')).toBe('dark');
  });

  it('לשני המצבים אותם מפתחות צבע', () => {
    expect(Object.keys(palettes.dark).sort()).toEqual(Object.keys(palettes.light).sort());
  });
});

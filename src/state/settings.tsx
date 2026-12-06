/**
 * הגדרות המשתמש, נשמרות במכשיר (AsyncStorage). אין שרת.
 * הלוגיקה עצמה (קריאה, אימות, עדכון) ב־settingsModel.ts ונבדקת ב־Jest.
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { City } from '../config/cities';
import type { Minhagim } from '../config/minhagim';
import * as model from './settingsModel';

import { SETTINGS_KEY as STORAGE_KEY } from './storageKeys';

interface SettingsContextValue {
  loaded: boolean;
  settings: model.Settings;
  cities: City[];
  city: City;
  minhagim: Minhagim;
  setCityId: (id: string) => void;
  setMinhag: <K extends keyof Minhagim>(key: K, value: Minhagim[K]) => void;
  updateCity: (id: string, patch: Partial<Omit<City, 'id'>>) => void;
  addCity: (city: Omit<City, 'id'>) => void;
  removeCity: (id: string) => void;
  resetAll: () => void;
  setAppearance: (a: model.Appearance) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [settings, setSettings] = useState<model.Settings>(model.defaultSettings);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => setSettings(model.parseStored(raw)))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const apply = useCallback((fn: (s: model.Settings) => model.Settings) => {
    setSettings((prev) => {
      const next = fn(prev);
      AsyncStorage.setItem(STORAGE_KEY, model.serialize(next)).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo<SettingsContextValue>(
    () => ({
      loaded,
      settings,
      cities: settings.cities,
      city: model.selectedCity(settings),
      minhagim: settings.minhagim,
      setCityId: (id) => apply((s) => ({ ...s, cityId: id })),
      setMinhag: (key, v) => apply((s) => model.setMinhag(s, key, v)),
      updateCity: (id, patch) => apply((s) => model.updateCity(s, id, patch)),
      addCity: (city) => apply((s) => model.addCity(s, city)),
      removeCity: (id) => apply((s) => model.removeCity(s, id)),
      resetAll: () => apply(() => model.defaultSettings()),
      setAppearance: (a) => apply((s) => ({ ...s, appearance: a })),
    }),
    [loaded, settings, apply],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const v = useContext(SettingsContext);
  if (!v) throw new Error('useSettings must be used inside SettingsProvider');
  return v;
}

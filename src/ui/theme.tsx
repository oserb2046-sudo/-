/**
 * צבעים וגופנים, במצב יום ובמצב לילה.
 * המצב נקבע לפי ההגדרה (לפי הטלפון / בהיר / כהה). רכיבים משתמשים ב־useTheme() וב־makeStyles().
 */
import React, { createContext, useContext, useMemo } from 'react';
import { ImageStyle, StyleSheet, TextStyle, useColorScheme, ViewStyle } from 'react-native';

type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };

export type Scheme = 'light' | 'dark';
export type Appearance = 'system' | Scheme;

export interface Palette {
  bg: string;
  card: string;
  text: string;
  muted: string;
  border: string;
  accent: string;
  /** טקסט על רקע accent */
  onAccent: string;
  onAccentMuted: string;
  accentSoft: string;
  /** שבת וחג — צבע עדין ואחיד */
  shabbat: string;
  shabbatSoft: string;
  shabbatBorder: string;
  danger: string;
  dangerSoft: string;
  dangerBorder: string;
  trackOff: string;
  thumb: string;
}

export const palettes: Record<Scheme, Palette> = {
  light: {
    bg: '#F7F5F0',
    card: '#FFFFFF',
    text: '#1F2328',
    muted: '#6B7280',
    border: '#E5E1D8',
    accent: '#1D4E89',
    onAccent: '#FFFFFF',
    onAccentMuted: '#DCE7F5',
    accentSoft: '#E3ECF7',
    shabbat: '#8A5A00',
    shabbatSoft: '#FBF3E2',
    shabbatBorder: '#EAD9B5',
    danger: '#B42318',
    dangerSoft: '#FDECEC',
    dangerBorder: '#F3C4C4',
    trackOff: '#D1D5DB',
    thumb: '#FFFFFF',
  },
  // מצב לילה: רקע כהה ולא שחור מוחלט, טקסט לא לבן בוהק, accent בהיר עם טקסט כהה עליו
  dark: {
    bg: '#121417',
    card: '#1C1F24',
    text: '#E8E6E1',
    muted: '#9AA0A8',
    border: '#2E333A',
    accent: '#8AB4F8',
    onAccent: '#0B1A2E',
    onAccentMuted: '#24364F',
    accentSoft: '#1E2A3A',
    shabbat: '#E3B866',
    shabbatSoft: '#2A2316',
    shabbatBorder: '#4A3B1E',
    danger: '#F97066',
    dangerSoft: '#2C1A19',
    dangerBorder: '#5C2B28',
    trackOff: '#4B5058',
    thumb: '#F2F2F2',
  },
};

export const fonts = {
  regular: 'Heebo_400Regular',
  medium: 'Heebo_500Medium',
  bold: 'Heebo_700Bold',
};

interface ThemeValue {
  scheme: Scheme;
  colors: Palette;
}

const ThemeContext = createContext<ThemeValue>({ scheme: 'light', colors: palettes.light });

export function resolveScheme(appearance: Appearance, system: string | null | undefined): Scheme {
  if (appearance !== 'system') return appearance;
  return system === 'dark' ? 'dark' : 'light';
}

export function ThemeProvider({ appearance, children }: { appearance: Appearance; children: React.ReactNode }) {
  const system = useColorScheme();
  const scheme = resolveScheme(appearance, system);
  const value = useMemo(() => ({ scheme, colors: palettes[scheme] }), [scheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  return useContext(ThemeContext);
}

/** סגנונות שתלויים בצבעים: נוצרים פעם אחת לכל מצב */
export function makeStyles<T extends NamedStyles<T>>(fn: (c: Palette) => T | NamedStyles<T>): () => T {
  const cache: Partial<Record<Scheme, T>> = {};
  return function useStyles() {
    const { scheme, colors } = useTheme();
    return (cache[scheme] ??= StyleSheet.create(fn(colors) as T) as T);
  };
}

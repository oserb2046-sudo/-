/**
 * תחליף ל־'temporal-polyfill/global' (ש־@hebcal/core טוען).
 * המקורי גם מחליף את Intl.DateTimeFormat המובנה בגרסה עוטפת משלו — וזה החשוד בקריסה
 * באנדרואיד (מנוע Hermes). hebcal מעבירה ל־Intl רק אובייקטי Date רגילים, ולכן מספיק
 * להגדיר את Temporal הגלובלי, בלי לגעת ב־Intl.
 * החיבור: metro.config.js (באפליקציה) ו־jest.config.js (בבדיקות).
 */
import { Temporal, toTemporalInstant } from 'temporal-polyfill';

if (typeof globalThis.Temporal === 'undefined') {
  Object.defineProperty(globalThis, 'Temporal', { value: Temporal, writable: true, configurable: true });
}
if (typeof Date.prototype.toTemporalInstant !== 'function') {
  Object.defineProperty(Date.prototype, 'toTemporalInstant', { value: toTemporalInstant, writable: true, configurable: true });
}

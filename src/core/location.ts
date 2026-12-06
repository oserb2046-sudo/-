import { Location } from '@hebcal/core';
import { City, TZID, IL } from '../config/cities';
import type { Minhagim } from '../config/minhagim';

/** הגדרת העיר (אם נקבעה) גוברת על ההגדרה הגלובלית */
export function effectiveUseElevation(city: City, minhagim: Minhagim): boolean {
  return city.useElevation ?? minhagim.useElevation;
}

export function toLocation(city: City): Location {
  return new Location(
    city.latitude,
    city.longitude,
    IL,
    TZID,
    city.nameEn,
    'IL',
    undefined,
    city.elevation,
  );
}

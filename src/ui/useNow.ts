import { useEffect, useState } from 'react';

/** השעה הנוכחית, מתעדכנת כל `intervalMs` (ברירת מחדל: 20 שניות) */
export function useNow(intervalMs = 20_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

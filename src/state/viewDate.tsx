/**
 * התאריך שנבחר לתצוגה, משותף לכל המסכים (לחיצה על יום בשבוע/חודש → התצוגה היומית שלו).
 * null = "היום" (עוקב אחרי מעבר יום).
 */
import React, { createContext, useContext, useMemo, useState } from 'react';

interface ViewDateValue {
  selected: Date | null;
  setSelected: (d: Date | null) => void;
}

const Ctx = createContext<ViewDateValue | null>(null);

export function ViewDateProvider({ children }: { children: React.ReactNode }) {
  const [selected, setSelected] = useState<Date | null>(null);
  const value = useMemo(() => ({ selected, setSelected }), [selected]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useViewDate(): ViewDateValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useViewDate must be used inside ViewDateProvider');
  return v;
}

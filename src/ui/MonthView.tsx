/**
 * תצוגה חודשית: רשת ראשון–שבת, מתג חודש עברי / לועזי.
 * בכל תא: יום עברי באותיות + יום לועזי, סימון חג/ר"ח/צום/שבת, הדלקה בשישי ופרשה בשבת.
 * לחיצה על יום פותחת את התצוגה היומית שלו.
 */
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { useSettings } from '../state/settings';
import { useViewDate } from '../state/viewDate';
import { buildMonthView, monthOf, shiftMonth, MonthCell, MonthMode, MonthRef } from '../core/monthView';
import { israelCivilDate } from '../core/format';
import { CityPicker } from './CityPicker';
import { NavHeader } from './NavHeader';
import { useNow } from './useNow';
import { fonts, makeStyles, useTheme } from './theme';

const WEEKDAYS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
const sameRef = (a: MonthRef, b: MonthRef) => a.mode === b.mode && a.year === b.year && a.month === b.month;

export function MonthView() {
  const { colors } = useTheme();
  const styles = useStyles();
  const { cities, city, minhagim, setCityId } = useSettings();
  const { selected, setSelected } = useViewDate();
  const today = israelCivilDate(useNow(60_000));
  const [mode, setMode] = useState<MonthMode>('hebrew');
  const [ref, setRef] = useState<MonthRef>(() => monthOf(selected ?? today, 'hebrew'));

  useFocusEffect(
    useCallback(() => {
      setRef((r) => monthOf(selected ?? israelCivilDate(new Date()), r.mode));
    }, [selected]),
  );

  const switchMode = (m: MonthMode) => {
    setMode(m);
    // החודש שמכיל את היום הראשון של החודש המוצג (או היום, אם הוא בחודש הזה)
    const current = buildMonthView(ref, city, minhagim).weeks.flat().filter(Boolean) as MonthCell[];
    const inView = current.some((c) => c.date.getTime() === today.getTime());
    setRef(monthOf(inView ? today : current[0].date, m));
  };

  const view = useMemo(() => buildMonthView(ref, city, minhagim), [ref, city, minhagim]);
  const isThisMonth = sameRef(ref, monthOf(today, ref.mode));

  const open = (d: Date) => {
    setSelected(d.getTime() === today.getTime() ? null : d);
    router.navigate('/');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <CityPicker cities={cities} selectedId={city.id} onSelect={setCityId} />
      <View style={styles.toggle} accessibilityRole="radiogroup">
        {(['hebrew', 'gregorian'] as const).map((m) => (
          <Pressable
            key={m}
            onPress={() => switchMode(m)}
            accessibilityRole="radio"
            accessibilityState={{ checked: mode === m }}
            aria-checked={mode === m}
            style={[styles.toggleItem, mode === m && styles.toggleItemOn]}
          >
            <Text style={[styles.toggleText, mode === m && styles.toggleTextOn]}>
              {m === 'hebrew' ? 'חודש עברי' : 'חודש לועזי'}
            </Text>
          </Pressable>
        ))}
      </View>
      <NavHeader
        title={view.title}
        subtitle={view.subtitle}
        onPrev={() => setRef(shiftMonth(ref, -1))}
        onNext={() => setRef(shiftMonth(ref, 1))}
        prevLabel="החודש הקודם"
        nextLabel="החודש הבא"
        resetLabel={isThisMonth ? undefined : 'החודש'}
        onReset={() => setRef(monthOf(today, ref.mode))}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.weekRow}>
          {WEEKDAYS.map((w, i) => (
            <Text key={w} style={[styles.weekday, i === 6 && { color: colors.shabbat }]}>
              {w}
            </Text>
          ))}
        </View>
        {view.weeks.map((week, wi) => (
          <View key={wi} style={styles.weekRow}>
            {week.map((cell, ci) =>
              cell ? (
                <Cell
                  key={ci}
                  cell={cell}
                  mode={ref.mode}
                  isToday={cell.date.getTime() === today.getTime()}
                  onPress={() => open(cell.date)}
                />
              ) : (
                <View key={ci} style={[styles.cell, styles.cellEmpty]} />
              ),
            )}
          </View>
        ))}
        <View style={styles.legend}>
          <Legend color={colors.shabbatSoft} border={colors.shabbatBorder} text="שבת / חג" />
          <Legend color={colors.card} border={colors.accent} text="היום" />
          <Legend color={colors.dangerSoft} border={colors.dangerBorder} text="צום" />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Cell({ cell, mode, isToday, onPress }: { cell: MonthCell; mode: MonthMode; isToday: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const tint = cell.isShabbat || cell.isYomTov;
  const primary = mode === 'hebrew' ? cell.hebrewDay : String(cell.gregorianDay);
  const secondary = mode === 'hebrew' ? String(cell.gregorianDay) : cell.hebrewDay;
  const note = cell.parasha ?? cell.holiday;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${cell.hebrewDay} ${cell.gregorianDay}${cell.holiday ? ' ' + cell.holiday : ''}`}
      style={[
        styles.cell,
        tint && styles.cellShabbat,
        cell.isFast && styles.cellFast,
        isToday && styles.cellToday,
      ]}
    >
      <View style={styles.cellTop}>
        <Text style={[styles.primary, tint && { color: colors.shabbat }]}>{primary}</Text>
        <Text style={styles.secondary}>{secondary}</Text>
      </View>
      {cell.roshChodesh && !cell.parasha && <View style={styles.dot} />}
      {note && (
        <Text style={[styles.note, tint && { color: colors.shabbat }]} numberOfLines={2}>
          {note}
        </Text>
      )}
      {cell.candleLighting && <Text style={styles.candle}>{cell.candleLighting}</Text>}
    </Pressable>
  );
}

function Legend({ color, border, text }: { color: string; border: string; text: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendSwatch, { backgroundColor: color, borderColor: border }]} />
      <Text style={styles.legendText}>{text}</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 8, paddingBottom: 16, gap: 4 },
  toggle: {
    flexDirection: 'row',
    alignSelf: 'center',
    backgroundColor: colors.card,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 3,
    marginBottom: 4,
  },
  toggleItem: { paddingHorizontal: 16, paddingVertical: 5, borderRadius: 999 },
  toggleItemOn: { backgroundColor: colors.accent },
  toggleText: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  toggleTextOn: { color: colors.onAccent },
  weekRow: { flexDirection: 'row', gap: 4 },
  weekday: { flex: 1, textAlign: 'center', fontFamily: fonts.bold, fontSize: 13, color: colors.muted },
  cell: {
    flex: 1,
    minHeight: 78,
    backgroundColor: colors.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 3,
    alignItems: 'center',
  },
  cellEmpty: { backgroundColor: 'transparent', borderColor: 'transparent' },
  cellShabbat: { backgroundColor: colors.shabbatSoft, borderColor: colors.shabbatBorder },
  cellFast: { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder },
  cellToday: { borderColor: colors.accent, borderWidth: 2 },
  cellTop: { flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch', alignItems: 'baseline' },
  primary: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  secondary: { fontFamily: fonts.regular, fontSize: 10, color: colors.muted },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.accent, marginTop: 1 },
  note: { fontFamily: fonts.medium, fontSize: 9.5, lineHeight: 12, color: colors.text, textAlign: 'center', marginTop: 1 },
  candle: { fontFamily: fonts.bold, fontSize: 11, color: colors.shabbat, marginTop: 'auto', fontVariant: ['tabular-nums'] },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 14, marginTop: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendSwatch: { width: 14, height: 14, borderRadius: 4, borderWidth: 1 },
  legendText: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
}));

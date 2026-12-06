/**
 * תצוגה יומית (מסך הבית): כותרת תאריך, בורר עיר, פרשה/חג, שורות מיוחדות,
 * כל הזמנים, והזמן הבא מודגש עם ספירה לאחור.
 * כל החישובים ב־core/dayView.ts (נבדקים ב־Jest); כאן רק תצוגה.
 */
import React, { useMemo, useRef } from 'react';
import { PanResponder, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSettings } from '../state/settings';
import { useViewDate } from '../state/viewDate';
import { buildDayView, nextZmanFrom, DayRow } from '../core/dayView';
import { countdownText, israelCivilDate } from '../core/format';
import { ZMAN_LABELS } from '../config/minhagim';
import { CityPicker } from './CityPicker';
import { NavHeader } from './NavHeader';
import { useNow } from './useNow';
import { fonts, makeStyles, useTheme } from './theme';

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const sameDay = (a: Date, b: Date) => a.getTime() === b.getTime();
const SWIPE_DISTANCE = 60;

export function DayView() {
  const { colors } = useTheme();
  const styles = useStyles();
  const { cities, city, minhagim, setCityId } = useSettings();
  const now = useNow();
  const today = israelCivilDate(now);
  const { selected, setSelected } = useViewDate();
  const date = selected ?? today;
  const isToday = sameDay(date, today);

  const view = useMemo(() => buildDayView(date, city, minhagim), [date.getTime(), city, minhagim]);
  const next = isToday ? nextZmanFrom(now, city, minhagim) : null;
  const highlightId = next && !next.isTomorrow ? next.key : null;

  const go = (delta: number) => setSelected(addDays(date, delta));
  const goRef = useRef(go);
  goRef.current = go;

  // החלקה: בממשק מימין לשמאל היום הבא נמצא משמאל, ולכן גרירה ימינה = היום הבא
  const pan = useRef(
    PanResponder.create({
      // Capture: אחרת ה־ScrollView תופס את המגע לפני שמזהים החלקה אופקית
      onMoveShouldSetPanResponderCapture: (_, g) =>
        Math.abs(g.dx) > 20 && Math.abs(g.dx) > 2 * Math.abs(g.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_, g) => {
        if (g.dx > SWIPE_DISTANCE) goRef.current(1);
        else if (g.dx < -SWIPE_DISTANCE) goRef.current(-1);
      },
    }),
  ).current;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <CityPicker cities={cities} selectedId={city.id} onSelect={setCityId} />

      <NavHeader
        title={view.hebrewTitle}
        subtitle={view.gregorianTitle}
        highlightTitle={view.isShabbatOrChag}
        onPrev={() => go(-1)}
        onNext={() => go(1)}
        prevLabel="היום הקודם"
        nextLabel="היום הבא"
        resetLabel={isToday ? undefined : 'היום'}
        onReset={() => setSelected(null)}
      />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} {...pan.panHandlers}>
        {next && (
          <View style={styles.countdown}>
            <Text style={styles.countdownText}>
              {countdownText(ZMAN_LABELS[next.key], next.minutesUntil)}
            </Text>
          </View>
        )}

        {view.tags.length > 0 && (
          <View style={styles.tags}>
            {view.tags.map((t) => (
              <View key={t} style={[styles.tag, view.isShabbatOrChag && styles.tagShabbat]}>
                <Text style={[styles.tagText, view.isShabbatOrChag && { color: colors.shabbat }]}>{t}</Text>
              </View>
            ))}
          </View>
        )}

        {view.special.length > 0 && (
          <View style={[styles.card, styles.specialCard]}>
            {view.special.map((r, i) => (
              <Row key={r.id} row={r} first={i === 0} special />
            ))}
          </View>
        )}

        <View style={styles.card}>
          {view.zmanim.map((r, i) => (
            <Row key={r.id} row={r} first={i === 0} highlighted={r.id === highlightId} />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({
  row,
  first,
  highlighted,
  special,
}: {
  row: DayRow;
  first: boolean;
  highlighted?: boolean;
  special?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  const strong = highlighted || row.emphasis;
  return (
    <View
      style={[styles.row, !first && styles.rowBorder, highlighted && styles.rowHighlighted]}
      accessibilityLabel={`${row.label} ${row.text}`}
    >
      <Text style={[styles.label, strong && styles.strong, special && { color: colors.shabbat }]}>
        {row.label}
      </Text>
      <Text style={[styles.time, strong && styles.strong, special && { color: colors.shabbat }]}>{row.text}</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { flex: 1 },
  content: { padding: 16, paddingTop: 4, gap: 12 },
  countdown: { backgroundColor: colors.accent, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14 },
  countdownText: { fontFamily: fonts.medium, fontSize: 16, color: colors.onAccent, textAlign: 'center' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  tag: { backgroundColor: colors.card, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
  tagShabbat: { backgroundColor: colors.shabbatSoft },
  tagText: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  specialCard: { backgroundColor: colors.shabbatSoft, borderColor: colors.shabbatBorder },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  rowHighlighted: { backgroundColor: colors.accentSoft },
  label: { fontFamily: fonts.regular, fontSize: 16, color: colors.text, flexShrink: 1 },
  time: { fontFamily: fonts.medium, fontSize: 17, color: colors.text, fontVariant: ['tabular-nums'] },
  strong: { fontFamily: fonts.bold, color: colors.accent },
}));

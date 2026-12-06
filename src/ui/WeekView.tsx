/**
 * תצוגה שבועית: ראשון עד שבת, זמנים עיקריים לכל יום, הדלקה בשישי, צאת שבת ופרשה בשבת.
 * לחיצה על יום פותחת את התצוגה היומית שלו.
 */
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { useSettings } from '../state/settings';
import { useViewDate } from '../state/viewDate';
import { buildWeekView, weekStart, WeekDay } from '../core/weekView';
import { israelCivilDate } from '../core/format';
import { CityPicker } from './CityPicker';
import { NavHeader } from './NavHeader';
import { useNow } from './useNow';
import { fonts, makeStyles, useTheme } from './theme';

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export function WeekView() {
  const { colors } = useTheme();
  const styles = useStyles();
  const { cities, city, minhagim, setCityId } = useSettings();
  const { selected, setSelected } = useViewDate();
  const today = israelCivilDate(useNow(60_000));
  const [anchor, setAnchor] = useState<Date>(() => selected ?? today);

  // בכל כניסה למסך: השבוע של היום שנבחר בתצוגה היומית
  useFocusEffect(
    useCallback(() => {
      setAnchor(selected ?? israelCivilDate(new Date()));
    }, [selected]),
  );

  const view = useMemo(() => buildWeekView(anchor, city, minhagim), [anchor.getTime(), city, minhagim]);
  const isThisWeek = weekStart(today).getTime() === view.start.getTime();

  const open = (d: Date) => {
    setSelected(d.getTime() === today.getTime() ? null : d);
    router.navigate('/');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <CityPicker cities={cities} selectedId={city.id} onSelect={setCityId} />
      <NavHeader
        title={view.hebrewTitle}
        subtitle={view.gregorianTitle}
        onPrev={() => setAnchor(addDays(view.start, -7))}
        onNext={() => setAnchor(addDays(view.start, 7))}
        prevLabel="השבוע הקודם"
        nextLabel="השבוע הבא"
        resetLabel={isThisWeek ? undefined : 'השבוע'}
        onReset={() => setAnchor(today)}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {view.days.map((day) => (
          <DayCard
            key={day.date.getTime()}
            day={day}
            isToday={day.date.getTime() === today.getTime()}
            onPress={() => open(day.date)}
          />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function DayCard({ day, isToday, onPress }: { day: WeekDay; isToday: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const tint = day.isShabbatOrChag;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${day.dayName}, ${day.hebrewDate}`}
      style={[styles.card, tint && styles.cardShabbat, isToday && styles.cardToday]}
    >
      <View style={styles.topRow}>
        <Text style={[styles.dayTitle, tint && { color: colors.shabbat }]}>
          {day.dayName}, {day.hebrewDate}
        </Text>
        <Text style={styles.greg}>{day.gregorianDate}</Text>
      </View>

      {(day.parasha || day.tags.length > 0) && (
        <Text style={[styles.tags, tint && { color: colors.shabbat }]} numberOfLines={1}>
          {[day.parasha && `פרשת ${day.parasha}`, ...day.tags].filter(Boolean).join(' · ')}
        </Text>
      )}

      <View style={styles.zmanim}>
        {day.main.map((z) => (
          <View key={z.id} style={styles.zman}>
            <Text style={styles.zmanLabel}>{z.label}</Text>
            <Text style={styles.zmanTime}>{z.text}</Text>
          </View>
        ))}
      </View>

      {(day.candleLighting || day.havdalah) && (
        <View style={styles.specialRow}>
          {day.havdalah && <Text style={styles.special}>צאת {day.date.getDay() === 6 ? 'השבת' : 'החג'}: {day.havdalah}</Text>}
          {day.candleLighting && <Text style={styles.special}>הדלקת נרות: {day.candleLighting}</Text>}
        </View>
      )}
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingTop: 0, gap: 10 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 6,
  },
  cardShabbat: { backgroundColor: colors.shabbatSoft, borderColor: colors.shabbatBorder },
  cardToday: { borderColor: colors.accent, borderWidth: 2 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
  dayTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.text, flexShrink: 1 },
  greg: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  tags: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted },
  zmanim: { flexDirection: 'row', justifyContent: 'space-between' },
  zman: { alignItems: 'center', flex: 1 },
  zmanLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  zmanTime: { fontFamily: fonts.medium, fontSize: 16, color: colors.text, fontVariant: ['tabular-nums'] },
  specialRow: { flexDirection: 'row', justifyContent: 'center', gap: 16 },
  special: { fontFamily: fonts.bold, fontSize: 15, color: colors.shabbat },
}));

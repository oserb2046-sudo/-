/**
 * מסך ההגדרות (SPEC.md סעיף 8). כל שינוי נשמר מיד במכשיר ומשפיע על כל המסכים.
 */
import React from 'react';
import { Alert, Platform, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSettings } from '../../state/settings';
import { ZMAN_LABELS, ZMAN_ORDER } from '../../config/minhagim';
import { Button, ChoiceRow, Section, Stepper, SwitchRow } from './controls';
import { CitiesSection } from './CitiesSection';
import { fonts, makeStyles, useTheme } from '../theme';

export const DISCLAIMER =
  'הזמנים מחושבים ועשויים להיות שונים בדקה–שתיים מלוחות אחרים. בכל ספק הלכתי יש לנהוג לפי הלוח המקומי ולשאול רב.';

const DEG_OPTIONS = [
  { value: 8.5, label: '8.5°' },
  { value: 7.083, label: '7.083°' },
  { value: 6.45, label: '6.45°' },
];

function confirmReset(onYes: () => void) {
  const msg = 'כל ההגדרות, כולל ערים שנוספו, יחזרו לברירת המחדל.';
  if (Platform.OS === 'web') {
    if (window.confirm(`איפוס לברירות מחדל?\n${msg}`)) onYes();
    return;
  }
  Alert.alert('איפוס לברירות מחדל?', msg, [
    { text: 'ביטול', style: 'cancel' },
    { text: 'איפוס', style: 'destructive', onPress: onYes },
  ]);
}

export function SettingsView() {
  const { colors } = useTheme();
  const styles = useStyles();
  const { settings, cities, city, minhagim: m, setCityId, setMinhag, resetAll, setAppearance } = useSettings();

  const havdalahChoice = m.havdalahMethod === 'fixedMinutes' ? 'fixed' : String(m.havdalahDeg);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title} accessibilityRole="header">
          הגדרות
        </Text>

        <Section title="עיר ברירת מחדל">
          <ChoiceRow
            first
            label="העיר שמוצגת בפתיחה"
            value={city.id}
            options={cities.map((c) => ({ value: c.id, label: c.name }))}
            onChange={setCityId}
          />
        </Section>

        <CitiesSection />

        <Section title="שיטות חישוב">
          <ChoiceRow
            first
            label="זריחה ושקיעה"
            hint="לכל הערים, אלא אם נקבע אחרת בעיר עצמה"
            value={m.useElevation}
            options={[
              { value: false, label: 'מישורי (גובה פני הים)' },
              { value: true, label: 'לפי גובה העיר' },
            ]}
            onChange={(v) => setMinhag('useElevation', v)}
          />
          <ChoiceRow
            label="עלות השחר (וזמני מג״א)"
            value={m.alotMethod}
            options={[
              { value: 'deg16.1', label: '16.1°' },
              { value: 'min72', label: '72 דקות לפני הנץ' },
            ]}
            onChange={(v) => setMinhag('alotMethod', v)}
          />
          <ChoiceRow
            label="צאת הכוכבים (ימי חול)"
            value={m.tzeitDeg}
            options={DEG_OPTIONS}
            onChange={(v) => setMinhag('tzeitDeg', v)}
          />
          <ChoiceRow
            label="צאת שבת וחג"
            value={havdalahChoice}
            options={[
              { value: '8.5', label: '8.5°' },
              { value: '7.083', label: '7.083°' },
              { value: 'fixed', label: 'מספר דקות קבוע' },
            ]}
            onChange={(v) => {
              if (v === 'fixed') setMinhag('havdalahMethod', 'fixedMinutes');
              else {
                setMinhag('havdalahMethod', 'deg');
                setMinhag('havdalahDeg', Number(v));
              }
            }}
          />
          {m.havdalahMethod === 'fixedMinutes' && (
            <Stepper
              label="דקות אחרי השקיעה"
              value={m.havdalahMinutes}
              min={20}
              max={90}
              suffix="דק׳"
              onChange={(v) => setMinhag('havdalahMinutes', v)}
            />
          )}
          <SwitchRow label="הצגת זמן רבנו תם" value={m.showRabbeinuTam} onChange={(v) => setMinhag('showRabbeinuTam', v)} />
          {m.showRabbeinuTam && (
            <Stepper
              label="רבנו תם"
              hint="דקות אחרי השקיעה"
              value={m.rabbeinuTamMinutes}
              min={60}
              max={120}
              suffix="דק׳"
              onChange={(v) => setMinhag('rabbeinuTamMinutes', v)}
            />
          )}
          <ChoiceRow
            label="סוף צום (צום קל ותשעה באב)"
            value={m.fastEndDeg}
            options={DEG_OPTIONS}
            onChange={(v) => setMinhag('fastEndDeg', v)}
          />
          <ChoiceRow
            label="נרות חנוכה בימי חול"
            value={m.chanukahLighting}
            options={[
              { value: 'tzeit', label: 'צאת הכוכבים' },
              { value: 'sunset', label: 'שקיעה' },
            ]}
            onChange={(v) => setMinhag('chanukahLighting', v)}
          />
        </Section>

        <Section title="תצוגה">
          <ChoiceRow
            first
            label="מצב לילה"
            value={settings.appearance}
            options={[
              { value: 'system', label: 'לפי הטלפון' },
              { value: 'light', label: 'בהיר' },
              { value: 'dark', label: 'כהה' },
            ]}
            onChange={setAppearance}
          />
          <SwitchRow
            label="ימים ממלכתיים"
            hint="יום העצמאות, יום ירושלים, יום בן־גוריון וכו׳"
            value={m.showModernHolidays}
            onChange={(v) => setMinhag('showModernHolidays', v)}
          />
        </Section>

        <Section title="זמנים מוצגים">
          {ZMAN_ORDER.map((k, i) => (
            <SwitchRow
              key={k}
              first={i === 0}
              label={ZMAN_LABELS[k]}
              value={m.visibleZmanim[k]}
              onChange={(v) => setMinhag('visibleZmanim', { ...m.visibleZmanim, [k]: v })}
            />
          ))}
        </Section>

        <Section title="תזכורות">
          <SwitchRow
            first
            label="השתקת תזכורות בשבת ובחג"
            hint="מהדלקת הנרות ועד צאת השבת או החג"
            value={m.muteRemindersOnShabbatChag}
            onChange={(v) => setMinhag('muteRemindersOnShabbatChag', v)}
          />
        </Section>

        <Button title="איפוס לברירות מחדל" kind="danger" onPress={() => confirmReset(resetAll)} />

        <Text style={styles.disclaimer}>{DISCLAIMER}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 18, paddingBottom: 32 },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.text, textAlign: 'center' },
  disclaimer: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: colors.muted,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
}));

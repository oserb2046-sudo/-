/** הוספה/עריכה של כלל תזכורת (SPEC 7.3) */
import React, { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useSettings } from '../../state/settings';
import {
  autoLabel,
  dayLetter,
  DAYS_OPTIONS,
  MAX_OFFSET_MINUTES,
  ReminderDays,
  ReminderRule,
  REMINDER_ZMANIM,
  REMINDER_ZMAN_LABELS,
} from '../../reminders/rules';
import { buildSchedule, formatRelativeDay } from '../../reminders/scheduler';
import { Button, ChoiceRow, Row, Section, SwitchRow, useControlStyles } from '../settings/controls';
import { fonts, makeStyles, useTheme } from '../theme';

type Direction = 'before' | 'after' | 'at';
type DaysMode = Exclude<ReminderDays, number[]> | 'custom';

const QUICK_MINUTES = [5, 10, 15, 20, 30, 45, 60];

export function RuleEditor({
  initial,
  onSave,
  onCancel,
  onDelete,
}: {
  initial: Omit<ReminderRule, 'id'> & { id?: string };
  onSave: (r: Omit<ReminderRule, 'id'> & { id?: string }) => void;
  onCancel: () => void;
  onDelete?: () => void;
}) {
  const { colors } = useTheme();
  const s = useControlStyles();
  const { cities, minhagim } = useSettings();
  const [zman, setZman] = useState(initial.zman);
  const [direction, setDirection] = useState<Direction>(
    initial.offsetMinutes < 0 ? 'before' : initial.offsetMinutes > 0 ? 'after' : 'at',
  );
  const [minutesText, setMinutesText] = useState(String(Math.abs(initial.offsetMinutes) || 15));
  const [daysMode, setDaysMode] = useState<DaysMode>(Array.isArray(initial.days) ? 'custom' : initial.days);
  const [customDays, setCustomDays] = useState<number[]>(Array.isArray(initial.days) ? initial.days : [0, 1, 2, 3, 4]);
  const [cityId, setCityId] = useState(initial.cityId);
  const [sound, setSound] = useState(initial.sound);
  const [label, setLabel] = useState(initial.label ?? '');

  const minutes = Number(minutesText.trim());
  const minutesValid = direction === 'at' || (Number.isInteger(minutes) && minutes >= 1 && minutes <= MAX_OFFSET_MINUTES);
  const daysValid = daysMode !== 'custom' || customDays.length > 0;

  const draft: Omit<ReminderRule, 'id'> & { id?: string } = {
    ...(initial.id ? { id: initial.id } : {}),
    enabled: initial.enabled,
    zman,
    offsetMinutes: direction === 'at' || !minutesValid ? 0 : direction === 'before' ? -minutes : minutes,
    cityId,
    days: daysMode === 'custom' ? [...customDays].sort((a, b) => a - b) : daysMode,
    sound,
    ...(label.trim() ? { label: label.trim() } : {}),
  };

  const preview = useMemo(() => {
    if (!minutesValid || !daysValid) return null;
    const now = new Date();
    const n = buildSchedule([{ ...draft, id: 'preview', enabled: true }], now, 14, { cities, minhagim }, 1).notifications[0];
    return n ? `${formatRelativeDay(n.fireAt, now)} · ${n.body}` : 'אין מועד בשבועיים הקרובים';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(draft), minutesValid, daysValid, cities, minhagim]);

  const toggleDay = (d: number) =>
    setCustomDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));

  return (
    <View style={{ gap: 18 }}>
      <Section title={initial.id ? 'עריכת תזכורת' : 'תזכורת חדשה'}>
        <ChoiceRow
          first
          label="הזמן"
          value={zman}
          options={REMINDER_ZMANIM.map((z) => ({ value: z, label: REMINDER_ZMAN_LABELS[z] }))}
          onChange={setZman}
        />
        <ChoiceRow
          label="מתי"
          value={direction}
          options={[
            { value: 'before', label: 'לפני' },
            { value: 'after', label: 'אחרי' },
            { value: 'at', label: 'בדיוק בזמן' },
          ]}
          onChange={setDirection}
        />
        {direction !== 'at' && (
          <View style={[s.block, s.rowBorder]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={[s.label, { flex: 1 }]}>כמה דקות</Text>
              <TextInput
                value={minutesText}
                onChangeText={setMinutesText}
                keyboardType="number-pad"
                accessibilityLabel="כמה דקות"
                style={[s.field, !minutesValid && s.fieldError]}
              />
              <Text style={s.suffix}>דק׳</Text>
            </View>
            {!minutesValid && <Text style={{ color: colors.danger, fontFamily: fonts.regular, fontSize: 13 }}>מספר שלם בין 1 ל־{MAX_OFFSET_MINUTES}</Text>}
            <View style={s.choices}>
              {QUICK_MINUTES.map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setMinutesText(String(m))}
                  style={[s.choice, minutes === m && s.choiceOn]}
                  accessibilityRole="button"
                  accessibilityLabel={`${m} דקות`}
                >
                  <Text style={[s.choiceText, minutes === m && s.choiceTextOn]}>{m}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
        <ChoiceRow
          label="ימים"
          value={daysMode}
          options={[...DAYS_OPTIONS, { value: 'custom' as const, label: 'ימים נבחרים' }]}
          onChange={setDaysMode}
        />
        {daysMode === 'custom' && (
          <View style={[s.block, { paddingTop: 0 }]}>
            <View style={s.choices} accessibilityLabel="ימים בשבוע">
              {[0, 1, 2, 3, 4, 5, 6].map((d) => {
                const on = customDays.includes(d);
                return (
                  <Pressable
                    key={d}
                    onPress={() => toggleDay(d)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    aria-checked={on}
                    style={[s.choice, { minWidth: 40, alignItems: 'center' }, on && s.choiceOn]}
                  >
                    <Text style={[s.choiceText, on && s.choiceTextOn]}>{dayLetter(d)}</Text>
                  </Pressable>
                );
              })}
            </View>
            {!daysValid && <Text style={{ color: colors.danger, fontFamily: fonts.regular, fontSize: 13 }}>יש לבחור לפחות יום אחד</Text>}
          </View>
        )}
        <ChoiceRow label="לפי העיר" value={cityId} options={cities.map((c) => ({ value: c.id, label: c.name }))} onChange={setCityId} />
        <SwitchRow label="צליל" hint="כבוי = התראה שקטה" value={sound} onChange={setSound} />
        <View style={[s.block, s.rowBorder]}>
          <Text style={s.label}>כותרת (לא חובה)</Text>
          <TextInput
            value={label}
            onChangeText={setLabel}
            placeholder={autoLabel({ ...draft, label: undefined })}
            placeholderTextColor={colors.muted}
            maxLength={60}
            accessibilityLabel="כותרת"
            style={[s.field, { textAlign: 'right' }]}
          />
        </View>
        <Row label="התזכורת הבאה" hint={preview ?? '—'} />
      </Section>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Button title="שמירה" kind="primary" onPress={() => minutesValid && daysValid && onSave(draft)} />
        </View>
        <View style={{ flex: 1 }}>
          <Button title="ביטול" onPress={onCancel} />
        </View>
      </View>
      {onDelete && <Button title="מחיקת התזכורת" kind="danger" onPress={onDelete} />}
    </View>
  );
}

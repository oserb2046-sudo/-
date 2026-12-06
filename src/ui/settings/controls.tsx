/** רכיבי בקרה למסך ההגדרות */
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { fonts, makeStyles, useTheme } from '../theme';

export function Section({ title, children, note }: { title: string; children: React.ReactNode; note?: string }) {
  const { colors } = useTheme();
  const styles = useControlStyles();
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.card}>{children}</View>
      {note && <Text style={styles.note}>{note}</Text>}
    </View>
  );
}

export function Row({ label, hint, children, first }: { label: string; hint?: string; children?: React.ReactNode; first?: boolean }) {
  const { colors } = useTheme();
  const styles = useControlStyles();
  return (
    <View style={[styles.row, !first && styles.rowBorder]}>
      <View style={styles.rowText}>
        <Text style={styles.label}>{label}</Text>
        {hint && <Text style={styles.hint}>{hint}</Text>}
      </View>
      {children}
    </View>
  );
}

export function SwitchRow(p: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void; first?: boolean }) {
  const { colors } = useTheme();
  const styles = useControlStyles();
  return (
    <Row label={p.label} hint={p.hint} first={p.first}>
      <Toggle value={p.value} onChange={p.onChange} label={p.label} />
    </Row>
  );
}

/**
 * מתג. לא משתמשים ב־Switch של React Native כי בדפדפן ב־RTL הידית יוצאת מהמסילה.
 * בכיוון עברי "פועל" = ידית בצד שמאל (end), כמו במתגי המערכת.
 */
export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const { colors } = useTheme();
  const styles = useControlStyles();
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      aria-checked={value}
      accessibilityLabel={label}
      hitSlop={8}
      style={[styles.track, value && styles.trackOn]}
    >
      <View style={[styles.thumb, { alignSelf: value ? 'flex-end' : 'flex-start' }]} />
    </Pressable>
  );
}

export interface ChoiceOption<T> {
  value: T;
  label: string;
}

/** בחירה אחת מכמה אפשרויות. מוצג מתחת לכותרת, כדי שיהיה מקום לטקסט בעברית */
export function ChoiceRow<T extends string | number | boolean | null>(p: {
  label: string;
  hint?: string;
  value: T;
  options: ChoiceOption<T>[];
  onChange: (v: T) => void;
  first?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useControlStyles();
  return (
    <View style={[styles.block, !p.first && styles.rowBorder]}>
      <Text style={styles.label}>{p.label}</Text>
      {p.hint && <Text style={styles.hint}>{p.hint}</Text>}
      <View style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel={p.label}>
        {p.options.map((o) => {
          const on = o.value === p.value;
          return (
            <Pressable
              key={String(o.value)}
              onPress={() => p.onChange(o.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              aria-checked={on}
              style={[styles.choice, on && styles.choiceOn]}
            >
              <Text style={[styles.choiceText, on && styles.choiceTextOn]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Stepper(p: {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix: string;
  onChange: (v: number) => void;
  first?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useControlStyles();
  const step = p.step ?? 1;
  const set = (v: number) => p.onChange(Math.min(p.max, Math.max(p.min, v)));
  return (
    <Row label={p.label} hint={p.hint} first={p.first}>
      <View style={styles.stepper}>
        <Pressable
          onPress={() => set(p.value + step)}
          style={styles.stepBtn}
          accessibilityLabel={`${p.label}: הוספה`}
          disabled={p.value >= p.max}
        >
          <Text style={styles.stepText}>+</Text>
        </Pressable>
        <Text style={styles.stepValue} accessibilityLabel={`${p.label}: ${p.value} ${p.suffix}`}>
          {p.value} {p.suffix}
        </Text>
        <Pressable
          onPress={() => set(p.value - step)}
          style={styles.stepBtn}
          accessibilityLabel={`${p.label}: הפחתה`}
          disabled={p.value <= p.min}
        >
          <Text style={styles.stepText}>−</Text>
        </Pressable>
      </View>
    </Row>
  );
}

/** שדה מספרי שנשמר רק כשהערך תקין (ביציאה מהשדה) */
export function NumberField(p: {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  suffix: string;
  onChange: (v: number) => void;
  first?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useControlStyles();
  const [text, setText] = useState(String(p.value));
  const [error, setError] = useState(false);
  useEffect(() => setText(String(p.value)), [p.value]);
  const commit = () => {
    const n = Number(text.trim());
    if (text.trim() !== '' && Number.isFinite(n) && n >= p.min && n <= p.max) {
      setError(false);
      if (n !== p.value) p.onChange(n);
    } else {
      setError(true);
    }
  };
  return (
    <Row label={p.label} hint={error ? `ערך בין ${p.min} ל־${p.max}` : p.hint} first={p.first}>
      <View style={styles.fieldWrap}>
        <TextInput
          value={text}
          onChangeText={setText}
          onBlur={commit}
          onSubmitEditing={commit}
          keyboardType="numbers-and-punctuation"
          accessibilityLabel={p.label}
          style={[styles.field, error && styles.fieldError]}
        />
        <Text style={styles.suffix}>{p.suffix}</Text>
      </View>
    </Row>
  );
}

export function Button({ title, onPress, kind = 'normal' }: { title: string; onPress: () => void; kind?: 'normal' | 'danger' | 'primary' }) {
  const { colors } = useTheme();
  const styles = useControlStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={[styles.button, kind === 'danger' && styles.buttonDanger, kind === 'primary' && styles.buttonPrimary]}
    >
      <Text style={[styles.buttonText, kind === 'danger' && { color: colors.danger }, kind === 'primary' && { color: colors.onAccent }]}>
        {title}
      </Text>
    </Pressable>
  );
}

export const useControlStyles = makeStyles((colors) => ({
  section: { gap: 6 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.muted, paddingHorizontal: 4 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  note: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, paddingHorizontal: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 14, paddingVertical: 10 },
  rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  rowText: { flex: 1 },
  block: { paddingHorizontal: 14, paddingVertical: 10, gap: 6 },
  label: { fontFamily: fonts.medium, fontSize: 16, color: colors.text },
  hint: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  choice: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg },
  choiceOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  choiceText: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  choiceTextOn: { color: colors.onAccent },
  track: { width: 48, height: 28, borderRadius: 14, backgroundColor: colors.trackOff, padding: 3, justifyContent: 'center' },
  trackOn: { backgroundColor: colors.accent },
  thumb: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.thumb, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 2 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 20, lineHeight: 22, color: colors.accent, fontFamily: fonts.bold },
  stepValue: { minWidth: 64, textAlign: 'center', fontFamily: fonts.medium, fontSize: 15, color: colors.text },
  fieldWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  field: {
    minWidth: 80,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontFamily: fonts.medium,
    fontSize: 15,
    color: colors.text,
    textAlign: 'center',
  },
  fieldError: { borderColor: colors.danger },
  suffix: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
  button: { alignItems: 'center', paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  buttonDanger: { borderColor: colors.dangerBorder, backgroundColor: colors.dangerSoft },
  buttonPrimary: { backgroundColor: colors.accent, borderColor: colors.accent },
  buttonText: { fontFamily: fonts.bold, fontSize: 16, color: colors.accent },
}));

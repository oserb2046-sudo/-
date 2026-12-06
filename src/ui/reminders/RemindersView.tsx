/** מסך ניהול תזכורות (SPEC 7.3–7.5) */
import React, { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSettings } from '../../state/settings';
import { useReminders } from '../../state/reminders';
import { autoLabel, daysLabel, ReminderRule, REMINDER_TEMPLATES } from '../../reminders/rules';
import { buildSchedule, formatRelativeDay, resolveCity, windowEndsSoon } from '../../reminders/scheduler';
import { sendTestNotification } from '../../reminders/device';
import { Button, Section, Toggle, useControlStyles } from '../settings/controls';
import { RuleEditor } from './RuleEditor';
import { useNow } from '../useNow';
import { fonts, makeStyles, useTheme } from '../theme';

type Draft = Omit<ReminderRule, 'id'> & { id?: string };

export function RemindersView() {
  const { colors } = useTheme();
  const styles = useStyles();
  const s = useControlStyles();
  const { cities, city, minhagim } = useSettings();
  const r = useReminders();
  const now = useNow(30_000);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [testMsg, setTestMsg] = useState<string | null>(null);

  const schedule = useMemo(
    () => buildSchedule(r.rules, now, 14, { cities, minhagim }, Infinity),
    [r.rules, now, cities, minhagim],
  );
  const nextByRule = useMemo(() => {
    const m = new Map<string, Date>();
    for (const n of schedule.notifications) if (!m.has(n.ruleId)) m.set(n.ruleId, n.fireAt);
    return m;
  }, [schedule]);
  const next = schedule.notifications[0];
  const anyEnabled = r.rules.some((x) => x.enabled);
  const horizon = r.meta?.horizon ? new Date(r.meta.horizon) : null;
  const showWindowWarning = r.supported && r.permission === 'granted' && anyEnabled && r.meta && windowEndsSoon(horizon, now);

  const startNew = (t?: (typeof REMINDER_TEMPLATES)[number]) =>
    setEditing({ enabled: true, cityId: city.id, ...(t ?? { zman: 'sunset', offsetMinutes: -15, days: 'daily', sound: true }) });

  const save = async (d: Draft) => {
    r.saveRule(d);
    setEditing(null);
    if (r.supported && r.permission === 'undetermined') await r.askPermission();
  };

  const test = async (delaySeconds: number) => {
    if (!r.supported) return setTestMsg('בדפדפן אין התראות. הבדיקה עובדת באפליקציה בטלפון.');
    let p = r.permission;
    if (p !== 'granted') p = await r.askPermission();
    if (p !== 'granted') return setTestMsg('צריך לאשר התראות כדי לקבל תזכורות.');
    await sendTestNotification(
      { title: 'תזכורת לבדיקה', body: next ? `התזכורת הבאה: ${formatRelativeDay(next.fireAt, new Date())}` : 'ההתראות פועלות', sound: true },
      delaySeconds,
    );
    setTestMsg(delaySeconds ? 'התראה תגיע בעוד דקה. אפשר לסגור את האפליקציה עכשיו.' : 'נשלחה התראת בדיקה.');
  };

  if (editing) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <RuleEditor
            initial={editing}
            onSave={save}
            onCancel={() => setEditing(null)}
            onDelete={editing.id ? () => (r.removeRule(editing.id!), setEditing(null)) : undefined}
          />
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title} accessibilityRole="header">
          תזכורות
        </Text>

        {!r.supported && (
          <Notice text="בדפדפן אפשר להגדיר תזכורות ולראות מתי יגיעו, אבל ההתראות עצמן מגיעות רק באפליקציה בטלפון." />
        )}
        {r.supported && r.permission === 'undetermined' && r.rules.length > 0 && (
          <Notice
            text="כדי שהתזכורות יגיעו גם כשהאפליקציה סגורה, צריך לאשר לה לשלוח התראות. ההתראות נוצרות בטלפון עצמו ולא נשלח שום מידע החוצה."
            action={{ title: 'אישור התראות', onPress: r.askPermission }}
          />
        )}
        {r.supported && r.permission === 'denied' && (
          <Notice
            warn
            text="ההתראות של האפליקציה חסומות, ולכן התזכורות לא יגיעו. אפשר להפעיל אותן בהגדרות הטלפון."
            action={{ title: 'פתיחת הגדרות הטלפון', onPress: () => Linking.openSettings() }}
          />
        )}
        {r.supported && r.permission === 'granted' && !r.exactAlarm && anyEnabled && (
          <Notice
            warn
            text="באנדרואיד צריך לאפשר 'שעונים מעוררים ותזכורות', אחרת המערכת עלולה לאחר תזכורת בכמה דקות כדי לחסוך בסוללה."
            action={{ title: 'פתיחת ההגדרה', onPress: r.askExactAlarm }}
          />
        )}
        {showWindowWarning && (
          <Notice
            warn
            text={
              horizon
                ? `התזכורות מתוזמנות רק עד ${formatRelativeDay(horizon, now)}. יש הרבה תזכורות, ולכן הטלפון מחזיק רק חלק מהן מראש. פתיחה של האפליקציה מדי פעם מתזמנת את הבאות.`
                : 'לא תוזמנו תזכורות. פתח את האפליקציה שוב כדי לתזמן.'
            }
          />
        )}

        {anyEnabled && (
          <View style={styles.nextCard} accessibilityLabel="התזכורת הבאה">
            <Text style={styles.nextLabel}>התזכורת הבאה</Text>
            {next ? (
              <>
                <Text style={styles.nextWhen}>{formatRelativeDay(next.fireAt, now)}</Text>
                <Text style={styles.nextTitle}>
                  {next.title} · {next.body}
                </Text>
              </>
            ) : (
              <Text style={styles.nextTitle}>אין תזכורת בשבועיים הקרובים</Text>
            )}
          </View>
        )}

        <Section
          title="התזכורות שלי"
          note={minhagim.muteRemindersOnShabbatChag ? 'בשבת ובחג (מהדלקת הנרות ועד צאת השבת) לא נשלחות תזכורות. אפשר לשנות במסך ההגדרות.' : undefined}
        >
          {r.rules.length === 0 && (
            <View style={s.block}>
              <Text style={s.hint}>עדיין אין תזכורות. אפשר להוסיף חדשה או לבחור מהרשימה למטה.</Text>
            </View>
          )}
          {r.rules.map((rule, i) => {
            const n = nextByRule.get(rule.id);
            return (
              <View key={rule.id} style={[s.row, i > 0 && s.rowBorder]}>
                <Pressable
                  style={s.rowText}
                  onPress={() => setEditing(rule)}
                  accessibilityRole="button"
                  accessibilityLabel={`עריכה: ${autoLabel(rule)}`}
                >
                  <Text style={[s.label, !rule.enabled && { color: colors.muted }]}>{autoLabel(rule)}</Text>
                  <Text style={s.hint}>
                    {daysLabel(rule.days)} · {resolveCity(rule.cityId, cities).name}
                    {rule.sound ? '' : ' · שקטה'}
                  </Text>
                  {rule.enabled && <Text style={[s.hint, { color: colors.accent }]}>{n ? `הבאה: ${formatRelativeDay(n, now)}` : 'אין מועד בשבועיים הקרובים'}</Text>}
                </Pressable>
                <Toggle value={rule.enabled} onChange={(v) => r.toggleRule(rule.id, v)} label={`הפעלה: ${autoLabel(rule)}`} />
              </View>
            );
          })}
        </Section>

        <Button title="+ תזכורת חדשה" kind="primary" onPress={() => startNew()} />

        <Section title="הוספה מהירה">
          {REMINDER_TEMPLATES.map((t, i) => (
            <Pressable key={i} style={[s.row, i > 0 && s.rowBorder]} onPress={() => startNew(t)} accessibilityRole="button">
              <View style={s.rowText}>
                <Text style={s.label}>{autoLabel(t)}</Text>
                <Text style={s.hint}>{daysLabel(t.days)}</Text>
              </View>
              <Text style={{ color: colors.accent, fontFamily: fonts.bold, fontSize: 20 }}>+</Text>
            </Pressable>
          ))}
        </Section>

        <Section title="בדיקה">
          <View style={[s.block, { gap: 8 }]}>
            <Button title="שלח תזכורת לבדיקה עכשיו" onPress={() => test(0)} />
            <Button title="בדיקה בעוד דקה (לבדיקה כשהאפליקציה סגורה)" onPress={() => test(60)} />
            {testMsg && <Text style={[s.hint, { textAlign: 'center' }]}>{testMsg}</Text>}
          </View>
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

function Notice({ text, action, warn }: { text: string; action?: { title: string; onPress: () => unknown }; warn?: boolean }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const s = useControlStyles();
  return (
    <View style={[styles.notice, warn && styles.noticeWarn]} accessibilityRole="alert">
      <Text style={styles.noticeText}>{text}</Text>
      {action && <Button title={action.title} kind="primary" onPress={() => void action.onPress()} />}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 18, paddingBottom: 32 },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.text, textAlign: 'center' },
  notice: { backgroundColor: colors.accentSoft, borderRadius: 14, padding: 14, gap: 10 },
  noticeWarn: { backgroundColor: colors.shabbatSoft, borderWidth: 1, borderColor: colors.shabbatBorder },
  noticeText: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.text },
  nextCard: { backgroundColor: colors.accent, borderRadius: 16, padding: 16, gap: 2 },
  nextLabel: { fontFamily: fonts.medium, fontSize: 14, color: colors.onAccentMuted },
  nextWhen: { fontFamily: fonts.bold, fontSize: 26, color: colors.onAccent },
  nextTitle: { fontFamily: fonts.regular, fontSize: 15, color: colors.onAccent },
}));

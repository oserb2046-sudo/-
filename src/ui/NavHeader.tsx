/** כותרת עם חצים (קודם מימין, הבא משמאל — כיוון עברי) וכפתור חזרה להיום */
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { fonts, makeStyles, useTheme } from './theme';

interface Props {
  title: string;
  subtitle: string;
  onPrev: () => void;
  onNext: () => void;
  prevLabel: string;
  nextLabel: string;
  /** טקסט הכפתור ("היום" / "השבוע" / "החודש"); לא מוצג אם undefined */
  resetLabel?: string;
  onReset?: () => void;
  highlightTitle?: boolean;
}

export function NavHeader(p: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View>
      <View style={styles.header}>
        <Pressable onPress={p.onPrev} style={styles.arrow} accessibilityLabel={p.prevLabel} hitSlop={8}>
          <Text style={styles.arrowText}>›</Text>
        </Pressable>
        <View style={styles.titles}>
          <Text style={[styles.title, p.highlightTitle && { color: colors.shabbat }]}>{p.title}</Text>
          <Text style={styles.subtitle}>{p.subtitle}</Text>
        </View>
        <Pressable onPress={p.onNext} style={styles.arrow} accessibilityLabel={p.nextLabel} hitSlop={8}>
          <Text style={styles.arrowText}>‹</Text>
        </Pressable>
      </View>
      <View style={styles.resetRow}>
        {p.resetLabel && (
          <Pressable onPress={p.onReset} style={styles.resetButton} accessibilityRole="button">
            <Text style={styles.resetText}>{p.resetLabel}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontSize: 34, lineHeight: 38, color: colors.accent, fontFamily: fonts.medium },
  titles: { flex: 1, alignItems: 'center' },
  title: { fontFamily: fonts.bold, fontSize: 21, color: colors.text, textAlign: 'center' },
  subtitle: { fontFamily: fonts.regular, fontSize: 15, color: colors.muted, marginTop: 2, textAlign: 'center' },
  resetRow: { height: 34, alignItems: 'center', justifyContent: 'center' },
  resetButton: { paddingHorizontal: 16, paddingVertical: 4, borderRadius: 999, backgroundColor: colors.accentSoft },
  resetText: { fontFamily: fonts.medium, color: colors.accent, fontSize: 14 },
}));

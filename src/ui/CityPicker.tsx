import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { City } from '../config/cities';
import { fonts, makeStyles, useTheme } from './theme';

interface Props {
  cities: City[];
  selectedId: string;
  onSelect: (id: string) => void;
}

/** כל הערים גלויות תמיד (שורה נשברת), כדי שהעיר הנבחרת לא תוסתר מחוץ למסך */
export function CityPicker({ cities, selectedId, onSelect }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {cities.map((c) => {
        const selected = c.id === selectedId;
        return (
          <Pressable
            key={c.id}
            onPress={() => onSelect(c.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            aria-selected={selected}
            style={[styles.chip, selected && styles.chipSelected]}
          >
            <Text style={[styles.text, selected && styles.textSelected]}>{c.name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 6,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  text: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  textSelected: { color: colors.onAccent },
}));

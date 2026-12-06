/** עריכת ערים: דקות הדלקה, גובה, שימוש בגובה; הוספת עיר ומחיקת עיר שנוספה */
import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import type { City } from '../../config/cities';
import { useSettings } from '../../state/settings';
import { CityInput, isCustomCity, validateCityInput } from '../../state/settingsModel';
import { Button, ChoiceRow, NumberField, Section, Stepper, useControlStyles } from './controls';
import { fonts, makeStyles, useTheme } from '../theme';

export function CitiesSection() {
  const { colors } = useTheme();
  const s = useControlStyles();
  const { cities } = useSettings();
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  return (
    <Section title="ערים" note="קואורדינטות וגובה משמשים לחישוב. הגובה משפיע רק כשהשימוש בגובה מופעל.">
      {cities.map((c, i) => (
        <CityItem key={c.id} city={c} first={i === 0} open={open === c.id} onToggle={() => setOpen(open === c.id ? null : c.id)} />
      ))}
      <View style={[s.block, s.rowBorder]}>
        {adding ? <AddCityForm onDone={() => setAdding(false)} /> : <Button title="+ הוספת עיר" onPress={() => setAdding(true)} />}
      </View>
    </Section>
  );
}

function CityItem({ city, first, open, onToggle }: { city: City; first: boolean; open: boolean; onToggle: () => void }) {
  const { colors } = useTheme();
  const s = useControlStyles();
  const { updateCity, removeCity } = useSettings();
  const custom = isCustomCity(city.id);
  return (
    <View style={!first && s.rowBorder}>
      <Pressable onPress={onToggle} style={s.row} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <View style={s.rowText}>
          <Text style={s.label}>
            {city.name}
            {custom ? '  (נוספה)' : ''}
          </Text>
          <Text style={s.hint}>
            הדלקת נרות {city.candleLightingMinutes} דק׳ לפני השקיעה · גובה {city.elevation} מ׳
          </Text>
        </View>
        <Text style={{ color: colors.accent, fontSize: 18, fontFamily: fonts.bold }}>{open ? '▴' : '▾'}</Text>
      </Pressable>
      {open && (
        <View style={{ backgroundColor: colors.bg }}>
          <Stepper
            first
            label="הדלקת נרות"
            hint="דקות לפני השקיעה"
            value={city.candleLightingMinutes}
            min={0}
            max={90}
            suffix="דק׳"
            onChange={(v) => updateCity(city.id, { candleLightingMinutes: v })}
          />
          <NumberField
            label="גובה"
            value={city.elevation}
            min={-450}
            max={1300}
            suffix="מ׳"
            onChange={(v) => updateCity(city.id, { elevation: v })}
          />
          <ChoiceRow
            label="שימוש בגובה בעיר הזו"
            value={city.useElevation}
            options={[
              { value: null, label: 'לפי ההגדרה הכללית' },
              { value: true, label: 'כן' },
              { value: false, label: 'לא' },
            ]}
            onChange={(v) => updateCity(city.id, { useElevation: v })}
          />
          <View style={[s.block, s.rowBorder]}>
            <Text style={s.hint}>
              קו רוחב {city.latitude} · קו אורך {city.longitude}
            </Text>
            {custom && <Button title={`מחיקת ${city.name}`} kind="danger" onPress={() => removeCity(city.id)} />}
          </View>
        </View>
      )}
    </View>
  );
}

const EMPTY: CityInput = { name: '', latitude: '', longitude: '', elevation: '0', candleLightingMinutes: '40' };

const FIELDS: { key: keyof CityInput; label: string; placeholder: string }[] = [
  { key: 'name', label: 'שם', placeholder: 'למשל: בני ברק' },
  { key: 'latitude', label: 'קו רוחב', placeholder: '32.0807' },
  { key: 'longitude', label: 'קו אורך', placeholder: '34.8338' },
  { key: 'elevation', label: 'גובה (מ׳)', placeholder: '35' },
  { key: 'candleLightingMinutes', label: 'הדלקת נרות (דק׳ לפני השקיעה)', placeholder: '40' },
];

function AddCityForm({ onDone }: { onDone: () => void }) {
  const { colors } = useTheme();
  const s = useControlStyles();
  const { cities, addCity } = useSettings();
  const [input, setInput] = useState<CityInput>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof CityInput, string>>>({});

  const save = () => {
    const r = validateCityInput(input, cities);
    if (!r.ok) return setErrors(r.errors);
    addCity(r.city);
    onDone();
  };

  return (
    <View style={{ gap: 8 }}>
      <Text style={s.label}>עיר חדשה</Text>
      {FIELDS.map((f) => (
        <View key={f.key} style={{ gap: 3 }}>
          <Text style={s.hint}>{f.label}</Text>
          <TextInput
            value={input[f.key]}
            onChangeText={(t) => setInput({ ...input, [f.key]: t })}
            placeholder={f.placeholder}
            keyboardType={f.key === 'name' ? 'default' : 'numbers-and-punctuation'}
            accessibilityLabel={f.label}
            style={[s.field, { textAlign: f.key === 'name' ? 'right' : 'center' }, errors[f.key] && s.fieldError]}
          />
          {errors[f.key] && <Text style={{ color: colors.danger, fontFamily: fonts.regular, fontSize: 13 }}>{errors[f.key]}</Text>}
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Button title="שמירה" kind="primary" onPress={save} />
        </View>
        <View style={{ flex: 1 }}>
          <Button title="ביטול" onPress={onDone} />
        </View>
      </View>
    </View>
  );
}

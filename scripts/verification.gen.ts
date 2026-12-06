/**
 * מייצר את docs/verification.md: טבלת השוואה מול לוח אמיתי (SPEC.md 9.2).
 * הרצה: npm run verify:table (רץ דרך Jest, שכבר מוגדר לטעון את @hebcal/core)
 */
import { writeFileSync } from 'node:fs';
import { DEFAULT_CITIES } from '../src/config/cities';
import { DEFAULT_MINHAGIM } from '../src/config/minhagim';
import { getZmanim, formatZman } from '../src/core/zmanim';
import { getDayInfo } from '../src/core/shabbat';
import { formatTime } from '../src/core/format';
import { fullHebrewHeader, gregorianDateString } from '../src/core/hebrewDate';

const SEASONS: [string, Date][] = [
  ['חורף', new Date(2026, 11, 18)],
  ['אביב', new Date(2027, 2, 19)],
  ['קיץ', new Date(2027, 5, 25)],
  ['סתיו', new Date(2027, 9, 22)],
];

const m = DEFAULT_MINHAGIM;
const elev = { ...m, useElevation: true };
let out = `# טבלת השוואה מול לוח אמיתי (SPEC.md 9.2)

נוצר אוטומטית ע"י \`npm run verify:table\` — לא לערוך ידנית.

**הגדרות:** זמנים מישוריים · עלות השחר ${m.alotMethod === 'deg16.1' ? '16.1°' : '72 דק׳'} (מג"א) ·
הדלקת נרות לפי העיר · צאת שבת ${m.havdalahDeg}° · רבנו תם ${m.rabbeinuTamMinutes} דק׳.
עיגול: הדלקה כלפי מטה, צאת שבת כלפי מעלה, סוף זמן ק"ש כלפי מטה, הנץ לקרוב.

**איך משווים:** לכל שורה, לרשום ליד את הזמן מהלוח שלך. סטייה מותרת: עד 2 דקות.
בסוגריים: אותו זמן *עם* גובה העיר (זריחה/שקיעה נראית). אם הלוח שלך קרוב יותר לערך שבסוגריים,
כנראה שהוא לפי גובה, וצריך לשנות את ההגדרה.

`;

for (const [season, fri] of SEASONS) {
  const sat = new Date(fri.getFullYear(), fri.getMonth(), fri.getDate() + 1);
  out += `## ${season}: ${fullHebrewHeader(fri)} (${gregorianDateString(fri)}) ומוצאי שבת\n\n`;
  out += '| עיר | הנץ (שישי) | סוף ק"ש מג"א | סוף ק"ש גר"א | שקיעה (שישי) | הדלקת נרות | צאת שבת | רבנו תם |\n';
  out += '|-----|-----|-----|-----|-----|-----|-----|-----|\n';
  for (const c of DEFAULT_CITIES) {
    const z = getZmanim(fri, c, m);
    const ze = getZmanim(fri, c, elev);
    const f = getDayInfo(fri, c, m);
    const s = getDayInfo(sat, c, m);
    const cells = [
      `${c.name}`,
      `${formatZman('sunrise', z.sunrise, m)} (${formatZman('sunrise', ze.sunrise, m)})`,
      formatZman('sofZmanShmaMGA', z.sofZmanShmaMGA, m),
      `${formatZman('sofZmanShma', z.sofZmanShma, m)} (${formatZman('sofZmanShma', ze.sofZmanShma, m)})`,
      `${formatZman('sunset', z.sunset, m)} (${formatZman('sunset', ze.sunset, m)})`,
      f.candleLighting ? formatTime(f.candleLighting) : '—',
      s.havdalah ? formatTime(s.havdalah) : '—',
      s.rabbeinuTam ? formatTime(s.rabbeinuTam) : '—',
    ];
    out += `| ${cells.join(' | ')} |\n`;
  }
  out += '\n';
}

out += `## קואורדינטות שבשימוש (לאימות)

| עיר | קו רוחב | קו אורך | גובה (מ') | דק' הדלקה |
|-----|---------|---------|-----------|-----------|
${DEFAULT_CITIES.map((c) => `| ${c.name} | ${c.latitude} | ${c.longitude} | ${c.elevation} | ${c.candleLightingMinutes} |`).join('\n')}
`;

test('generate docs/verification.md', () => {
  writeFileSync('docs/verification.md', out);
});

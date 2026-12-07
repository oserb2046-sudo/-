#!/usr/bin/env bash
# בונה את גרסת הדפדפן ל־GitHub Pages (כתובת: https://oserb2046-sudo.github.io/-/)
# ומוציאה אותה לתיקייה web-dist. הגדרת baseUrl זמנית, רק לבנייה הזו.
set -euo pipefail
cd "$(dirname "$0")/.."
cp app.json /tmp/app.json.bak
trap 'cp /tmp/app.json.bak app.json' EXIT
node -e "
const fs=require('fs');const c=JSON.parse(fs.readFileSync('app.json','utf8'));
c.expo.experiments={...(c.expo.experiments||{}),baseUrl:'/-'};
fs.writeFileSync('app.json',JSON.stringify(c,null,2)+'\n');"
rm -rf web-dist
EXPO_OFFLINE=1 CI=1 npx expo export -p web --output-dir web-dist
# עברית ומימין לשמאל כבר ב־HTML, עוד לפני שהקוד נטען (גם בדפדפנים שבהם הקוד רץ מאוחר)
sed -i 's|<html lang="en">|<html lang="he" dir="rtl" translate="no">|' web-dist/index.html
sed -i 's|<meta charset="utf-8" />|<meta charset="utf-8" /><meta name="google" content="notranslate" />|' web-dist/index.html
grep -q 'dir="rtl"' web-dist/index.html
python3 scripts/make-web-manifest.py web-dist /-/
cp web-dist/index.html web-dist/404.html   # כתובות פנימיות (‎/-/week וכו') נטענות גם ברענון
touch web-dist/.nojekyll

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
cp web-dist/index.html web-dist/404.html   # כתובות פנימיות (‎/-/week וכו') נטענות גם ברענון
touch web-dist/.nojekyll

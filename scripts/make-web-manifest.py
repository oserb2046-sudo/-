"""
מוסיף לגרסת הדפדפן (web-dist) אייקונים וקובץ manifest,
כדי ש"הוספה למסך הבית" תציג את האייקון של האפליקציה ותיפתח בלי שורת הכתובת.
הרצה (מתוך build-web-pages.sh): python3 scripts/make-web-manifest.py web-dist /-/
"""
import json, os, sys
from PIL import Image

out, base = sys.argv[1], sys.argv[2]
assets = os.path.join(os.path.dirname(__file__), '..', 'assets')
icon = Image.open(os.path.join(assets, 'icon.png')).convert('RGBA')
for s in (192, 512):
    icon.resize((s, s), Image.LANCZOS).save(os.path.join(out, f'icon-{s}.png'))
icon.resize((180, 180), Image.LANCZOS).convert('RGB').save(os.path.join(out, 'apple-touch-icon.png'))
# maskable: האנדרואיד חותך לעיגול/צורה — הסמל בתוך האזור הבטוח
bg = Image.open(os.path.join(assets, 'android-icon-background.png')).convert('RGBA').resize((512, 512))
bg.alpha_composite(Image.open(os.path.join(assets, 'android-icon-foreground.png')).convert('RGBA').resize((512, 512)))
bg.save(os.path.join(out, 'icon-maskable-512.png'))

manifest = {
    'name': 'לוח וזמנים',
    'short_name': 'לוח וזמנים',
    'lang': 'he',
    'dir': 'rtl',
    'start_url': base,
    'scope': base,
    'display': 'standalone',
    'background_color': '#F7F5F0',
    'theme_color': '#1D4E89',
    'icons': [
        {'src': f'{base}icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
        {'src': f'{base}icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
        {'src': f'{base}icon-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
    ],
}
with open(os.path.join(out, 'manifest.webmanifest'), 'w', encoding='utf-8') as f:
    json.dump(manifest, f, ensure_ascii=False, indent=2)

p = os.path.join(out, 'index.html')
html = open(p, encoding='utf-8').read()
links = (
    f'<link rel="manifest" href="{base}manifest.webmanifest" />'
    f'<link rel="apple-touch-icon" href="{base}apple-touch-icon.png" />'
    f'<link rel="icon" type="image/png" sizes="192x192" href="{base}icon-192.png" />'
    '<meta name="theme-color" content="#1D4E89" />'
    '<meta name="mobile-web-app-capable" content="yes" />'
    '<meta name="apple-mobile-web-app-title" content="לוח וזמנים" />'
)
assert '</head>' in html
open(p, 'w', encoding='utf-8').write(html.replace('</head>', links + '</head>', 1))

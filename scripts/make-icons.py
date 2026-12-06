"""
מייצר את האייקון ואת תמונת מסך הפתיחה (assets/).
הסמל: דף לוח שנה, ובתוכו שמש שוקעת מעל קו אופק — לוח וזמני היום.
הרצה: python3 scripts/make-icons.py
"""
from PIL import Image, ImageDraw
import os

OUT = os.path.join(os.path.dirname(__file__), '..', 'assets')
BLUE = (29, 78, 137, 255)      # accent
DARK_BLUE = (18, 52, 94, 255)
CREAM = (247, 245, 240, 255)   # bg
GOLD = (214, 160, 52, 255)
GOLD_LIGHT = (240, 196, 98, 255)
SS = 4  # supersampling


def symbol(size, mono=False, page=CREAM, band=DARK_BLUE):
    """הסמל על רקע שקוף, בגודל size×size (ממלא את כל הריבוע)"""
    S = size * SS
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    fg = (255, 255, 255, 255)
    u = S / 100.0
    # דף הלוח
    x0, y0, x1, y1 = 14 * u, 18 * u, 86 * u, 88 * u
    r = 10 * u
    d.rounded_rectangle([x0, y0, x1, y1], r, fill=fg if mono else page)
    if not mono:
        # פס עליון
        d.rounded_rectangle([x0, y0, x1, 36 * u], r, fill=band)
        d.rectangle([x0, 28 * u, x1, 36 * u], fill=band)
    else:
        d.rectangle([x0 + 4 * u, 34 * u, x1 - 4 * u, 36 * u], fill=(0, 0, 0, 0))
    # טבעות
    for cx in (33 * u, 67 * u):
        d.rounded_rectangle([cx - 3.5 * u, 10 * u, cx + 3.5 * u, 26 * u], 3.5 * u,
                            fill=fg if mono else GOLD_LIGHT)
    # שמש שוקעת: חצי עיגול מעל קו האופק
    cx, cy, R = 50 * u, 70 * u, 17 * u
    sun = (0, 0, 0, 0) if mono else GOLD
    d.pieslice([cx - R, cy - R, cx + R, cy + R], 180, 360, fill=sun)
    # קרניים
    import math
    for ang in (200, 235, 270, 305, 340):
        a = math.radians(ang)
        r1, r2 = R + 4 * u, R + 9 * u
        d.line([cx + r1 * math.cos(a), cy + r1 * math.sin(a), cx + r2 * math.cos(a), cy + r2 * math.sin(a)],
               fill=sun, width=int(3.2 * u))
    # קו אופק
    d.rounded_rectangle([24 * u, cy + 1 * u, 76 * u, cy + 5 * u], 2 * u, fill=sun if not mono else (0, 0, 0, 0))
    return im.resize((size, size), Image.LANCZOS)


def on_bg(size, bg, scale):
    im = Image.new('RGBA', (size, size), bg)
    s = int(size * scale)
    sym = symbol(s)
    im.alpha_composite(sym, ((size - s) // 2, (size - s) // 2))
    return im


def main():
    # אייקון ראשי (iOS מעגל פינות בעצמו)
    on_bg(1024, BLUE, 0.78).convert('RGB').save(os.path.join(OUT, 'icon.png'))
    # אנדרואיד adaptive: חזית שקופה בתוך האזור הבטוח (66%), רקע אחיד, ומונוכרום
    fg = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
    s = int(1024 * 0.64)
    fg.alpha_composite(symbol(s), ((1024 - s) // 2, (1024 - s) // 2))
    fg.save(os.path.join(OUT, 'android-icon-foreground.png'))
    Image.new('RGBA', (1024, 1024), BLUE).save(os.path.join(OUT, 'android-icon-background.png'))
    mono = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
    mono.alpha_composite(symbol(s, mono=True), ((1024 - s) // 2, (1024 - s) // 2))
    mono.save(os.path.join(OUT, 'android-icon-monochrome.png'))
    # מסך פתיחה: הסמל על שקוף (צבע הרקע נקבע ב־app.json)
    symbol(1024).save(os.path.join(OUT, 'splash-icon.png'))
    # favicon
    on_bg(192, BLUE, 0.8).resize((48, 48), Image.LANCZOS).save(os.path.join(OUT, 'favicon.png'))
    # התראות אנדרואיד: לבן על שקוף, 96×96
    symbol(96, mono=True).save(os.path.join(OUT, 'notification-icon.png'))


if __name__ == '__main__':
    main()

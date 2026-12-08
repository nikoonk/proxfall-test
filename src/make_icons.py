# -*- coding: utf-8 -*-
"""Draw the app icons from the palette the app already uses.

The mark is Proxfall's: three cards falling down-right, the front one solid and
the two behind it fading back. It is pure silhouette, which is why it survives
being 24px in a browser tab -- there is no detail to lose.

Two families, because Android treats them differently:
  - `any`      the icon as drawn, edge to edge
  - `maskable` the same mark shrunk into the middle 80%, because the launcher
               crops it to whatever shape the device prefers (circle, squircle,
               teardrop) and anything outside that safe zone can be cut off
"""
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(HERE, 'icons')
os.makedirs(OUT, exist_ok=True)

PAPER = (244, 239, 228)
ACCENT = (59, 69, 133)          # Proxfall indigo
INK = (36, 31, 25)
OG_PAPER = (243, 240, 234)      # the page's --paper, so the card matches the app

SS = 4  # supersample, then downscale: cheap antialiasing


def rounded(d, box, r, fill):
    d.rounded_rectangle(box, radius=r, fill=fill)


def draw(size, maskable, paper=PAPER):
    S = size * SS
    img = Image.new('RGB', (S, S), paper)
    d = ImageDraw.Draw(img)

    # Safe zone: a maskable icon may be cropped to ~80% of its width.
    inset = 0.18 if maskable else 0.10
    pad = S * inset
    w = S - 2 * pad

    # Three cards, cascading. Drawn back to front so the front one overlaps,
    # and faded by blending toward the paper rather than by alpha, because the
    # image is RGB and a launcher may composite it on anything.
    cw, ch = w * 0.46, w * 0.61
    step_x, step_y = w * 0.20, w * 0.155
    x0 = S / 2 - (cw + 2 * step_x) / 2
    y0 = S / 2 - (ch + 2 * step_y) / 2

    def toward_paper(colour, t):
        return tuple(int(c + (p - c) * t) for c, p in zip(colour, paper))

    for i, fade in enumerate((0.74, 0.46, 0.0)):
        cx = x0 + i * step_x
        cy = y0 + i * step_y
        rounded(d, [cx, cy, cx + cw, cy + ch], cw * 0.13, toward_paper(ACCENT, fade))

    return img.resize((size, size), Image.LANCZOS)


made = []
for size in (192, 512):
    for maskable in (False, True):
        name = 'icon-%d%s.png' % (size, '-maskable' if maskable else '')
        draw(size, maskable).save(os.path.join(OUT, name), optimize=True)
        made.append(name)

# Favicon: the same mark. Silhouette only, so 64px costs it nothing.
draw(64, False).save(os.path.join(OUT, 'favicon-64.png'), optimize=True)
made.append('favicon-64.png')

# Link preview card: the mark at the left, the name beside it, on the same paper.
def draw_card():
    W, H = 1200, 630
    img = Image.new('RGB', (W, H), OG_PAPER)
    mark = draw(480, False, OG_PAPER)
    img.paste(mark, (90, (H - 480) // 2))
    d = ImageDraw.Draw(img)
    d.text((640, 250), 'Proxfall', font=ImageFont.load_default(size=120), fill=ACCENT)
    return img


draw_card().save(os.path.join(OUT, 'og.png'), optimize=True)
made.append('og.png')

# A 1024 for anywhere that wants a big one (store listing, readme banner).
draw(1024, False).save(os.path.join(OUT, 'icon-1024.png'), optimize=True)
made.append('icon-1024.png')

for n in made:
    print('  %-24s %5.1f KB' % (n, os.path.getsize(os.path.join(OUT, n)) / 1024))

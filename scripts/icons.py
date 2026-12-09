# Renders the app icon (calendar glyph on accent square) to PNGs.
import sys
from PIL import Image, ImageDraw

out = sys.argv[1]
ACCENT = (29, 78, 216)

def icon(size, pad_ratio=0.0):
    s = 4  # supersample
    S = size * s
    img = Image.new('RGB', (S, S), ACCENT)
    d = ImageDraw.Draw(img)
    u = S / 24 * (1 - pad_ratio * 2) * 0.62
    ox = S / 2 - 12 * u
    oy = S / 2 - 12 * u
    w = max(1, int(2.0 * u))
    P = lambda x, y: (ox + x * u, oy + y * u)
    d.rounded_rectangle([P(3, 4), P(21, 21)], radius=int(2.2 * u), outline='white', width=w)
    d.line([P(3, 9), P(21, 9)], fill='white', width=w)
    for x in (8, 16):
        d.line([P(x, 2), P(x, 6)], fill='white', width=w)
    # three bars like workout blocks
    for i, (h) in enumerate((4.5, 8, 6)):
        x0 = 6.5 + i * 4
        d.rectangle([P(x0, 19 - h + 0.5), P(x0 + 2.6, 19)], fill='white')
    return img.resize((size, size), Image.LANCZOS)

icon(180).save(f'{out}/apple-touch-icon.png')
icon(192).save(f'{out}/icon-192.png')
icon(512, 0.08).save(f'{out}/icon-512.png')

#!/usr/bin/env python3
"""Draws the blades of the HUD into ui/hud-*.png (run it from the repository root: python3 tools/hud_kit.py).
Original pixel art: crimson and steel blades, diamonds, plates. Painted at 1x, saved at 2x (one art pixel = one pixel of the game)."""
from PIL import Image, ImageDraw
def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
RED = ('#ffb0a0', '#e8483c', '#a81c2c', '#5c0c1c')          # lit edge, light, middle, shade
SIL = ('#ffffff', '#c8d4e4', '#8494ac', '#4a546c')
BLUE = ('#d8f0ff', '#58a8e8', '#2a64b4', '#14345c')
GOLD = ('#fff4c0', '#f2c85a', '#c08a2c', '#7a4e1c')

def shade(w, h, draw, pal, out='#120a10'):
    """draw(d) paints a mask; it becomes metal: light above, dark below, a lit upper edge and a dark outline"""
    m = Image.new('L', (w, h), 0); draw(ImageDraw.Draw(m)); P = m.load(); im = Image.new('RGBA', (w, h))
    on = lambda x, y: 0 <= x < w and 0 <= y < h and P[x, y] > 0
    ys = [y for y in range(h) for x in range(w) if P[x, y]]; y0, y1 = min(ys), max(ys)
    for y in range(h):
        for x in range(w):
            if on(x, y):
                t = (y - y0) / max(1, y1 - y0); c = pal[1] if t < .38 else pal[2] if t < .72 else pal[3]
                if not on(x, y - 1) or not on(x - 1, y): c = pal[0]
                elif not on(x, y + 1) or not on(x + 1, y): c = pal[3]
                im.putpixel((x, y), rgb(c))
            elif any(on(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): im.putpixel((x, y), rgb(out))
    return im
def save(im, n): im.resize((im.width * 2, im.height * 2), 0).save(f'ui/hud-{n}.png')
poly = lambda pts: (lambda d: d.polygon(pts, fill=255))
def gem(w, pal): c = w // 2; return shade(w, w, poly([(c, 1), (w - 2, c), (c, w - 2), (1, c)]), pal)

def nine(c, pal, fill, deco=None):
    """nine-slice: a thin metal rim around a dark middle"""
    n = 3 * c
    def rim(d): d.rectangle((1, 1, n - 2, n - 2), fill=255); d.rectangle((3, 3, n - 4, n - 4), fill=0)
    im = Image.new('RGBA', (n, n)); ImageDraw.Draw(im).rectangle((3, 3, n - 4, n - 4), fill=fill); im.alpha_composite(shade(n, n, rim, pal))
    if deco:
        for x, y in ((0, 0), (n - deco.width, 0), (0, n - deco.height), (n - deco.width, n - deco.height)): im.alpha_composite(deco, (x, y))
    return im

# the casing of every life and stamina bar, and the blade at its end
save(nine(5, SIL, (16, 10, 20, 235)), 'bar')
save(shade(30, 13, poly([(1, 3), (12, 2), (28, 1), (16, 6), (22, 7), (5, 11), (9, 6)]), RED), 'blade')
# the wing of blades of a great enemy's bar (the right one is this one turned around)
wing = shade(54, 23, poly([(52, 6), (2, 2), (30, 10), (8, 12), (40, 13), (20, 20), (52, 16)]), RED)
wing.alpha_composite(shade(54, 23, poly([(52, 8), (22, 6), (42, 11), (28, 16), (52, 14)]), SIL))
save(wing, 'wing'); save(wing.transpose(Image.FLIP_LEFT_RIGHT), 'wing-r')
# the crest over his name: a diamond between two blades
def crest(d):
    d.polygon([(17, 1), (22, 7), (17, 12), (12, 7)], fill=255); d.polygon([(1, 3), (11, 7), (1, 8)], fill=255); d.polygon([(33, 3), (23, 7), (33, 8)], fill=255)
save(shade(34, 13, crest, SIL), 'crest')
# the frame of the portrait
def face(d): d.polygon([(24, 0), (47, 24), (24, 47), (0, 24)], fill=255); d.polygon([(24, 6), (41, 24), (24, 41), (6, 24)], fill=0)
f = shade(48, 48, face, RED)
for x, y in ((19, 0), (19, 39), (0, 19), (39, 19)): f.alpha_composite(gem(9, SIL), (x, y))
save(f, 'face')
# the diamond of an item slot
def slot():
    n, c = 40, 20
    im = Image.new('RGBA', (n, n)); ImageDraw.Draw(im).polygon([(c, 3), (n - 4, c), (c, n - 4), (3, c)], fill=rgb('#16080c'))
    def rim(d): d.polygon([(c, 1), (n - 2, c), (c, n - 2), (1, c)], fill=255); d.polygon([(c, 4), (n - 5, c), (c, n - 5), (4, c)], fill=0)
    im.alpha_composite(shade(n, n, rim, RED)); return im
save(slot(), 'slot')
# the plates of the move lists: crimson, and the colours a fruit's form turns them
for name, pal in (('panel', RED), ('panel-gold', GOLD), ('panel-pale', SIL), ('panel-blue', BLUE)): save(nine(8, pal, (14, 8, 12, 236), gem(7, pal)), name)
save(gem(11, RED), 'gem')

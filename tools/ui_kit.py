#!/usr/bin/env python3
"""Draws the interface kit of Mare dei Sogni into ui/*.png (run it from the repository root: python3 tools/ui_kit.py).
Everything is original pixel art made here, for a pirate ship: planks, brass corners, rope, parchment, a ship's wheel as crest, small anchors.
Every image is painted once at 1x and saved at 3x, because CSS border-image does not keep pixels sharp in every browser."""
from PIL import Image
import glob, math, os, random
T = {'0': '#2a181c', '1': '#4a2a26', '2': '#744331', '3': '#985c3e', '4': '#b2724c', '5': '#d2905e', '6': '#f2c088',       # wood, the same as in the windows of the ship
     'g': '#7a4a1c', 'G': '#c08428', 'y': '#f0c44c', 'Y': '#fff0a8',                                                          # brass
     'q': '#8a6238', 'Q': '#c49a5c', 'P': '#ecd09a',                                                                          # rope
     's': '#c8a468', 'S': '#dcc08a', 'p': '#efdfb8', 'w': '#fbf0d0', 'r': '#a8302c', 'R': '#d85040'}                          # paper, wax
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
def art(rows, w=None):
    w = w or max(map(len, rows)); im = Image.new('RGBA', (w, len(rows)))
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c in T: im.putpixel((x, y), rgb(T[c]))
    return im
def save(im, n, z=3): im.resize((im.width * z, im.height * z), 0).save(f'ui/{n}.png')
mirror = lambda rows: [r + r[::-1][1:] for r in rows]          # left half + the same half turned around, with one shared column

def frame(c, side, corner, dark=()):
    """nine-slice. side = the colours of the border from the outside in, corner = drawn over the joint at the top left. dark = {row: colour} for the two sides in the shade"""
    n = 3 * c; im = Image.new('RGBA', (n, n)); lo = dict(dark)
    for y in range(n):
        for x in range(n):
            d = min(x, y, n - 1 - x, n - 1 - y)
            if d < len(side):
                shade = min(n - 1 - x, n - 1 - y) == d and min(x, y) != d; k = lo.get(d, side[d]) if shade else side[d]
                if k in T: im.putpixel((x, y), rgb(T[k]))
    co = art(corner, c); W, H = n, n
    for f, at in ((None, (0, 0)), (Image.FLIP_LEFT_RIGHT, (n - c, 0)), (Image.FLIP_TOP_BOTTOM, (0, n - c)), (Image.ROTATE_180, (n - c, n - c))):
        q = co.transpose(f) if f is not None else co; im.paste(q, at, q)
    for x, y in ((0, 0), (n - 1, 0), (0, n - 1), (n - 1, n - 1)): im.putpixel((x, y), (0, 0, 0, 0))
    return im

# ---- windows: a thick frame of wood, brass on the corners
BRASS = ['.0000000000', '0GyyyyyyyG0', '0yYyyyyyGg0', '0yyy0yyGg0.', '0yy0000000.', '0yyy0333321', '0yyG0......', '0yGg0......', '0yg00......', '0Gg0.......', '000........']
save(frame(16, '0543210s', BRASS, {1: '3', 2: '2', 3: '2'}), 'window')
# ---- boxes: the same, thinner
save(frame(9, '05320', ['.00000', '0yyyG0', '0yYG0.', '0yG0..', '0G0...', '00....'], {1: '3', 2: '2'}), 'box')
# ---- slots: a square of wood with a nail in each corner
save(frame(8, '0420', ['.000', '0555', '05Y0', '05G0'], {1: '2'}), 'slot')
save(frame(8, '0yG0', ['.000', '0YYY', '0YwY', '0YYr'], {1: 'G', 2: 'g'}), 'slot-on')
# ---- rows and buttons
save(frame(5, '0420', ['.00', '05'], {1: '1', 2: '1'}), 'thin')
save(frame(5, '0yG', ['.00', '0Y'], {1: 'G', 2: 'g'}), 'thin-on')
save(frame(5, 's', ['.s'], {}), 'thin-off')

# ---- planks and parchment, to repeat
def planks(seed, tones, n=4, h=9, w=96):
    a, b, c, d = tones; R = random.Random(seed); im = Image.new('RGBA', (w, n * h), rgb(T[b]))
    for j in range(n):
        for x in range(w): im.putpixel((x, j * h + h - 1), rgb(T[a])); im.putpixel((x, j * h), rgb(T[c]))
        for _ in range(17):
            x, y, l, k = R.randrange(w), j * h + R.randrange(2, h - 2), R.randrange(3, 10), T[R.choice([a, a, c])]
            for i in range(l): im.putpixel(((x + i) % w, y), rgb(k))
        x = (j * 41 + 13) % w
        for y in range(j * h, j * h + h): im.putpixel((x, y), rgb(T[a]))
        for q in (x - 3, x + 3):
            for y in (2, h - 4): im.putpixel((q % w, j * h + y), rgb(T[d]))
    return im
save(planks(3, '2345'), 'planks'); T['7'] = '#5c3329'; T['8'] = '#6a3c2e'; save(planks(8, '1782'), 'planks-dark')
R = random.Random(5); paper = Image.new('RGBA', (64, 64), rgb('#efdfb8'))
for _ in range(34):
    x, y, l = R.randrange(64), R.randrange(64), R.randrange(1, 4)
    for i in range(l): paper.putpixel(((x + i) % 64, y), rgb('#e5d2a6'))
save(paper, 'paper')
# ---- a rope: along the titles
save(art(['.0000000', '0PPQ0PPQ'[:8], 'PQQ0PQQ0', 'QQq0QQq0', 'Qq0QQq0Q', '00000000']), 'rope')

# ---- crest: the upper half of a ship's wheel (centre of titles and windows)
def wheel():
    im = Image.new('RGBA', (29, 13)); cx, cy = 14, 13
    def dot(x, y, c):
        if 0 <= x < 29 and 0 <= y < 13: im.putpixel((x, y), rgb(T[c]))
    for a in (0, 45, 90, 135, 180):
        for i in range(2, 28):
            r = i / 2; x, y = round(cx + math.cos(math.radians(a)) * r), round(cy - math.sin(math.radians(a)) * r)
            for ox, oy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                if 0 <= x + ox < 29 and 0 <= y + oy < 13 and im.getpixel((x + ox, y + oy))[3] == 0: dot(x + ox, y + oy, '0')
    for y in range(13):
        for x in range(29):
            d = math.hypot(x - cx, y - cy)
            if 6.2 < d < 10.4: dot(x, y, '0' if d < 7 or d > 9.6 else '5' if x + y < 16 else '3')
    for a in (0, 45, 90, 135, 180):
        for i in range(4, 26):
            r = i / 2; dot(round(cx + math.cos(math.radians(a)) * r), round(cy - math.sin(math.radians(a)) * r), 'y' if r > 10.5 else '4')
    for y in range(13):
        for x in range(29):
            d = math.hypot(x - cx, y - cy)
            if d < 4.3: dot(x, y, '0' if d > 3.4 else 'y' if d > 1.5 else 'Y')
    return im
W = wheel().crop((0, 1, 29, 13)); save(W, 'crest'); save(W.transpose(Image.FLIP_TOP_BOTTOM), 'crest-down')
# small one: for slots, bars and thin plates: a brass plate with a nail
MINI = mirror(['..00000', '.0yyyyy', '0yYy000', '0GGG0Y0'[:7], '.000000'])
save(art(MINI), 'mini'); save(art(MINI).transpose(Image.FLIP_TOP_BOTTOM), 'mini-down')
# ---- beside a title plate: a small anchor
ANCHOR = ['..000..', '.0yYy0.', '.0y0y0.', '.00y00.', '0yyyyy0', '.00y00.', '..0y0..', '00.0y00'[:7], '0y00y00', '0yy0y0y', '0Gyyyyy', '.0GGGG0', '..0000.']
ANCHOR = ['..000..', '.0yYy0.', '.0y0G0.', '000y000', '0yyyyG0', '000y000', '..0y0..', '00.y.00', '0y0y0G0', '0yyyyG0', '.0yyG0.', '..0G0..', '...0...']
save(art(ANCHOR), 'shell-l'); save(art(ANCHOR).transpose(Image.FLIP_LEFT_RIGHT), 'shell-r')
# ---- bars: a brass cap on the left, on the right the end of a rope
save(art(['.00000', '0yyyG0', '0yYyG0', '0yy0G0', '0yyyG0', '0GGGg0', '.00000']), 'bar-l')
save(art(['0000.........', '0yG000.......', '0yG0PQ00.....', '0yG0QQPQ00...', '0yG0QqQQPQ0..', '0GG000QqQQ0..', '0000..0000...']), 'bar-r')
# ---- arrow head of the messages, selection mark, coin, knot of the scroll bar
save(art(['....00.', '..00y0.', '00yyY0.', '0yYYG0.', '00yGG0.', '..00G0.', '....00.']), 'arrow')
save(art(['00.....', '0R000..', '0RRRR00', '0RrrrrR'[:7], '0rrrr00', '0r000..', '00.....']), 'mark')
save(art(['..000..', '.0sSs0.', '0sssss0', '0sssss0', '0sssss0', '.0sss0.', '..000..']), 'gem')
save(art(['..000..', '.0Yyy0.', '0YyyyG0', '0yygyG0', '0yyyGG0', '.0GGG0.', '..000..']), 'gem-on')
save(art(['..000..', '.0PQ00.', '0PQQQ00', '0QQq0P0', '00q0PQ0', '0P0PQQ0', '0QPQQq0', '0QQQq00', '0Qq00Q0', '00PQQQ0', '0PQQq00', '.0Qq00.', '..000..']), 'knob')
# ---- sheet to look at everything together
F = sorted(f for f in glob.glob('ui/*.png'))
if os.environ.get('SHEET'):
    W = Image.new('RGBA', (900, 700), rgb('#7aa85a')); x = y = 10; h = 0
    for f in F:
        i = Image.open(f)
        if x + i.width > 890: x, y, h = 10, y + h + 14, 0
        W.paste(i, (x, y), i); x += i.width + 14; h = max(h, i.height)
    W.save(os.environ['SHEET'])
print(len(F), 'images')

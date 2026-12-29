#!/usr/bin/env python3
"""Draws the interface kit of the menus into ui/*.png (run it from the repository root: python3 tools/ui_kit.py).
Everything is original pixel art made here, in the "crimson blades" look of the HUD: dark plates, crimson and steel rims, diamonds, blades.
Every image is painted once at 1x and saved at 3x, because CSS border-image does not keep pixels sharp in every browser."""
from PIL import Image, ImageDraw
import glob, os, random
T = {}
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
def art(rows, w=None):
    w = w or max(map(len, rows)); im = Image.new('RGBA', (w, len(rows)))
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c in T: im.putpixel((x, y), rgb(T[c]))
    return im
def save(im, n, z=3): im.resize((im.width * z, im.height * z), 0).save(f'ui/{n}.png')
mirror = lambda rows: [r + r[::-1][1:] for r in rows]          # left half + the same half turned around, with one shared column

# the colours of the blades, the same as in tools/hud_kit.py: k outline; a b c d crimson (lit edge, light, middle, shade); e f g h steel; i j the dark plate
T.update({'k': '#120a10', 'a': '#ffb0a0', 'b': '#e8483c', 'c': '#a81c2c', 'd': '#5c0c1c', 'e': '#ffffff', 'f': '#c8d4e4', 'g': '#8494ac', 'h': '#4a546c', 'i': '#160c13', 'j': '#2a1620', 'l': '#4a2834'})

def frame(c, side, corner=()):
    """nine-slice. side = the colours of the border from the outside in ('.' = nothing), corner = drawn over the joint at the top left and mirrored into the others"""
    n = 3 * c; im = Image.new('RGBA', (n, n))
    for y in range(n):
        for x in range(n):
            d = min(x, y, n - 1 - x, n - 1 - y)
            if d < len(side) and side[d] in T: im.putpixel((x, y), rgb(T[side[d]]))
    if corner:
        co = art(corner, c)
        for f, at in ((None, (0, 0)), (Image.FLIP_LEFT_RIGHT, (n - c, 0)), (Image.FLIP_TOP_BOTTOM, (0, n - c)), (Image.ROTATE_180, (n - c, n - c))):
            q = co.transpose(f) if f is not None else co; im.paste(q, at, q)
    return im

# ---- windows: a rim of crimson steel, at every corner a diamond with a blade running out along each side
BIG = [
    '...k............',
    '..kek...........',
    '.keffk..........',
    'keffggkkkkkkkkkk',
    '.kfggkaaaaabbbk.',
    '..kgkbbbbccck...',
    '...kabccccdk....',
    '...kabcdddk.....',
    '...kabcdkk......',
    '...kabck........',
    '...kacdk........',
    '...kbcdk........',
    '...kbdk.........',
    '...kbk..........',
    '...kk...........',
    '...k............']
save(frame(16, '.kkabcdk.k.h', BIG), 'window')
# ---- boxes: the same, thinner
save(frame(9, '.kbck.h', ['...k.....', '..kek....', '.kfggkkk.', 'keggbbbk.', '.kgbkcc..', '..kbcd...', '..kbd....', '..kk.....', '.........']), 'box')
# ---- slots: a dark square in a steel rim; picked, it turns crimson
save(frame(8, 'khk', ['kkkk.', 'kfgk', 'kgh', 'kk']), 'slot')
save(frame(8, 'kbc', ['..k.', '.kek', 'kefk', '.kk']), 'slot-on')
# ---- rows and buttons
save(frame(5, 'kl', ['kk', 'kh']), 'thin')
save(frame(5, 'kbd', ['kkk', 'kaa', 'kab']), 'thin-on')
save(frame(5, 'j'), 'thin-off')

# ---- dark plates with slanted cuts, to repeat (the names are the old ones: planks for headers and buttons, paper for what is read)
def plates(base, lit, low, w=96, h=36, step=24):
    im = Image.new('RGBA', (w, h), rgb(base))
    for y in range(h):
        for x in range(w):
            t = (x + y // 2 * 1) % step
            if t == 0: im.putpixel((x, y), rgb(lit))
            elif t == 1: im.putpixel((x, y), rgb(low))
    return im
save(plates('#22101a', '#34141f', '#1a0c14', step=16, h=32), 'planks')
save(plates('#120b11', '#1b0f17', '#0e080d'), 'planks-dark')
R = random.Random(5); paper = Image.new('RGBA', (64, 64), rgb('#150e14'))
for _ in range(30):
    x, y, l = R.randrange(64), R.randrange(64), R.randrange(1, 3)
    for i in range(l): paper.putpixel(((x + i) % 64, (y - i) % 64), rgb('#1c121b'))
save(paper, 'paper')
# ---- a blade's edge: along the titles
save(art(['kkkkkkkk', 'aaaaaaaa', 'bbbbbbbb', 'cccccccc', 'dddddddd', 'kkkkkkkk'], 8), 'rope')

# ---- crest: a steel diamond between two crimson blades (centre of titles and windows)
def crest():
    im = Image.new('L', (29, 12), 0); steel = Image.new('L', (29, 12), 0); D, S = ImageDraw.Draw(im), ImageDraw.Draw(steel)
    D.polygon([(1, 3), (11, 6), (13, 8), (7, 8)], fill=255); D.polygon([(27, 3), (17, 6), (15, 8), (21, 8)], fill=255)
    D.polygon([(5, 9), (12, 9), (14, 10), (9, 10)], fill=255); D.polygon([(23, 9), (16, 9), (14, 10), (19, 10)], fill=255)
    S.polygon([(14, 1), (19, 6), (14, 11), (9, 6)], fill=255)
    out = Image.new('RGBA', (29, 12))
    for mask, pal in ((im, 'abcd'), (steel, 'efgh')):
        P = mask.load(); on = lambda x, y: 0 <= x < 29 and 0 <= y < 12 and P[x, y] > 0
        for y in range(12):
            for x in range(29):
                if on(x, y):
                    c = pal[0] if not on(x, y - 1) or not on(x - 1, y) else pal[3] if not on(x, y + 1) or not on(x + 1, y) else pal[1] if y < 6 else pal[2]
                    out.putpixel((x, y), rgb(T[c]))
                elif any(on(x + p, y + q) for p, q in ((1, 0), (-1, 0), (0, 1), (0, -1))): out.putpixel((x, y), rgb(T['k']))
    return out
W = crest(); save(W, 'crest'); save(W.transpose(Image.FLIP_TOP_BOTTOM), 'crest-down')
# small one: for slots, bars and thin plates
MINI = mirror(['..kkk', '.kaab', 'kabck', '.kcdk', '..kkk'])
save(art(MINI), 'mini'); save(art(MINI).transpose(Image.FLIP_TOP_BOTTOM), 'mini-down')
# ---- beside a title plate: a standing blade
BLADE = ['...k...', '..kek..', '..kfk..', '.kafbk.', '.kabck.', 'kabbcck', 'kabccdk', 'kabccdk', '.kbcdk.', '.kbcdk.', '..kdk..', '..kdk..', '...k...']
save(art(BLADE), 'shell-l'); save(art(BLADE).transpose(Image.FLIP_LEFT_RIGHT), 'shell-r')
# ---- bars: a diamond on the left, on the right a point
save(art(['...k..', '..kak.', '.kabck', 'kabbcdk', '.kbcdk', '..kdk.', '...k..']), 'bar-l')
save(art(['kkkkk........', 'kaaaakkk.....', 'kbbbbbbbkk...', 'kccccccccccke', 'kddddddkkk...', 'kdddkkk......', 'kkkk.........']), 'bar-r')
# ---- arrow head of the messages, selection mark, coin, knot of the scroll bar
save(art(['kk.....', 'kakk...', 'kbbbkk.', 'kbccccke'[:7], 'kcccdk.', 'kdkk...', 'kk.....']), 'arrow')
save(art(['kk.....', 'kakk...', '.kbbkk.', '..kbccke'[:7], '.kccdk.', 'kdkk...', 'kk.....']), 'mark')
save(art(['...k...', '..khk..', '.khjjk.', 'khjjjhk', '.kjjhk.', '..khk..', '...k...']), 'gem')
save(art(['...k...', '..kak..', '.kabbk.', 'kabecdk', '.kbcdk.', '..kdk..', '...k...']), 'gem-on')
save(art(['...k...', '..kak..', '..kak..', '.kabbk.', '.kabck.', 'kabbcdk', 'kabbcdk', 'kabccdk', '.kbcdk.', '.kbcdk.', '..kdk..', '..kdk..', '...k...']), 'knob')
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

"""Three face directions on Nick's two bodies. 1 and 2 keep the body's own pixels; 3 redraws only the head on pixels half as big."""
from PIL import Image, ImageDraw, ImageFont
from dress import *

def coarse(fn, rows_m, rows_w, key):
    b, ls = fn()
    who = fn.__name__
    x, y, art = (11, 4, rows_m) if who == 'man' else (9, 5, rows_w)
    ls = [(n, stamp(x, y, art, key) if n == 'face' else l) for n, l in ls]
    return b, ls

KEY = {'l': SKIN['l'], 'm': SKIN['m'], 'k': hx('#2a0c18'), 'e': hx('#2f9a78'), 'b': hx('#ff9c90'), 'r': hx('#d85064'), 'w': hx('#ffffff'), 'n': hx('#5a2e18')}
KM = dict(KEY, e=hx('#2c6ad0'), r=hx('#9e4636'))
# 1: two dark eyes, nothing else to crowd the head
F1M = ['lllllll', 'lllllll', 'lklllkl', 'lelllel', 'mlllllm', 'mmlrlmm']
F1W = ['lllllll', 'lklllkl', 'lelllel', 'blllllb', 'mllrllm']
# 2: smiling, eyes shut
F2M = ['lllllll', 'lllllll', 'lklllkl', 'klklklk', 'llrrrll', 'mmlllmm']
F2W = ['lllllll', 'lklllkl', 'klklklk', 'bblrlbb', 'mllllm' + 'm']

def fine(fn):
    """the same figure at twice the pixels, with a head drawn at that size"""
    who = fn.__name__
    b, ls = fn()
    w, h = body(who)[1:]
    W, H = (w + PAD * 2) * 2, 140
    ox, oy = PAD * 2, PAD * 2
    cx = (14 if who == 'man' else 12) * 2 + 1          # centre line, between two fine pixels
    head_cols = range(10, 19) if who == 'man' else range(7, 18)
    head_rows = 9 if who == 'man' else 10
    def big(layer, drop=False):
        im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
        for (x, y), c in layer.items():
            if drop and y < head_rows and x in head_cols: continue
            d.rectangle((ox + x * 2, oy + y * 2, ox + x * 2 + 1, oy + y * 2 + 1), fill=c)
        return im
    out = Image.new('RGBA', (W, H), hx('#2e6064'))

    def P(half):  # points given as (distance from the centre, row) for the left side; returns the mirrored polygon
        L = [(ox + cx - dx, oy + y) for dx, y in half]
        R = [(ox + cx - 1 + dx, oy + y) for dx, y in reversed(half)]
        return L + R
    def poly(im, pts, fill, line=None):
        ImageDraw.Draw(im).polygon(pts, fill=fill, outline=line)
    def abs_(pts): return [(ox + cx + x, oy + y) for x, y in pts]

    ink = hx('#000000')
    if who == 'woman':
        hd, hm, hl, hg = hx('#5c1240'), hx('#b8243e'), hx('#ee4a50'), hx('#ff9a72')
        back = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        poly(back, P([(3, -2), (8, 0), (11, 4), (12, 10), (12, 20), (14, 27), (12, 33), (16, 36), (9, 36), (7, 26)]), hm, ink)
        poly(back, P([(7, 17), (9, 24), (8, 32), (3, 28), (1, 18)]), hd)
        out.alpha_composite(back)
    for name, layer in ls:
        if name in ('face', 'hair', 'hair_front', 'hair_back'): continue
        out.alpha_composite(big(layer, drop=True))

    head = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    jaw = [(3, 1), (6, 2), (8, 5), (9, 9), (9, 13), (8, 15), (6, 17), (3, 19), (1, 20)]
    if who == 'man': jaw = [(3, 1), (6, 2), (8, 5), (9, 9), (9, 15), (8, 17), (5, 19), (2, 20), (1, 20)]
    poly(head, P(jaw), SKIN['l'], ink)
    d = ImageDraw.Draw(head)
    for side in (lambda x: ox + cx - x, lambda x: ox + cx - 1 + x):       # soft shade along cheek and jaw
        d.line([(side(8), oy + 10), (side(8), oy + 14), (side(6), oy + 16), (side(3), oy + 18)], fill=SKIN['m'])
    d.line([(ox + cx - 2, oy + 21), (ox + cx + 1, oy + 21)], fill=SKIN['d'])
    px = head.load()
    def put(dx, y, c, flip=False):           # dx: pixels left of the centre (1 = next to it)
        x = ox + cx - dx if not flip else ox + cx - 1 + dx
        px[x, oy + y] = c
    lash = hx('#2a0c18'); white = hx('#ffffff')
    if who == 'woman':
        iris_d, iris_l = hx('#0c5c3c'), hx('#35d080')
        for f in (False, True):
            for dx in (6, 5, 4, 3): put(dx, 9, lash, f)
            put(7, 10, lash, f); put(7, 9, lash, f)
            for y, row in ((10, (iris_d, iris_d, iris_d)), (11, (iris_d, lash, iris_d)), (12, (iris_d, iris_d, iris_d)), (13, (iris_l, iris_l, iris_l))):
                for dx, c in zip((5, 4, 3), row): put(dx, y, c, f)
                if y in (11, 12): put(6, y, white, f)
            put(4, 14, hx('#b4564e'), f)
            put(7, 15, hx('#ff9c90'), f); put(6, 15, hx('#ff9c90'), f)
            put(2, 17, SKIN['d'], f); put(1, 17, hx('#a8284c'), f); put(1, 18, hx('#f0687c'), f)
        for x in (cx - 5, cx + 3): px[ox + x, oy + 10] = white; px[ox + x, oy + 11] = white; px[ox + x + 1, oy + 10] = white
        put(1, 15, SKIN['m'], True)
    else:
        iris_d, iris_l = hx('#173a72'), hx('#3f8ae0')
        brow = hx('#4a2210')
        for f in (False, True):
            for dx in (7, 6, 5, 4, 3): put(dx, 8, brow, f)
            for dx in (4, 3, 2): put(dx, 9, brow, f)
            for dx in (6, 5, 4, 3): put(dx, 11, lash, f)
            for y, row in ((12, (white, iris_d, lash, iris_d)), (13, (white, iris_l, iris_l, iris_d))):
                for dx, c in zip((6, 5, 4, 3), row): put(dx, y, c, f)
            put(3, 17, hx('#9e4636'), f); put(2, 17, hx('#9e4636'), f); put(1, 17, hx('#9e4636'), f)
        for x in (cx - 5, cx + 3): px[ox + x, oy + 12] = white
        put(1, 14, SKIN['d'], True); put(1, 15, SKIN['m'], True); put(2, 15, SKIN['m'], True)
    out.alpha_composite(head)

    front = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(front)
    if who == 'woman':
        cap = P([(2, -1), (6, 0), (9, 3), (11, 8), (11, 12)])
        d.polygon(abs_([(-11, 14), (-11, 7), (-9, 2), (-5, -1), (0, -2), (5, -1), (9, 2), (11, 7), (11, 14), (9, 9), (8, 11), (6, 7), (4, 9), (3, 6), (0, 8), (-2, 5), (-4, 9), (-5, 6), (-7, 10), (-8, 8), (-9, 11)]), fill=hl, outline=hd)
        for s in (-1, 1):
            lock = [(s * 9, 7), (s * 12, 12), (s * 12, 22), (s * 10, 28), (s * 12, 33), (s * 7, 29), (s * 8, 22), (s * 9, 16), (s * 8, 10)]
            lock = [(x if s < 0 else x - 1, y) for x, y in lock]
            d.polygon(abs_(lock), fill=hm, outline=hd)
        d.line(abs_([(-8, 3), (-5, 1), (-2, 1)]), fill=hg); d.line(abs_([(3, 0), (6, 2)]), fill=hg)
    else:
        hd, hm, hl, hg = hx('#3a1c14'), hx('#6e3a1e'), hx('#a8642c'), hx('#e09a48')
        d.polygon(abs_([(-10, 12), (-11, 5), (-9, 4), (-10, 1), (-6, 0), (-6, -4), (-2, -2), (1, -5), (3, -2), (7, -3), (7, 0), (10, 1), (9, 4), (10, 6), (9, 12), (7, 8), (6, 5), (4, 8), (3, 4), (0, 7), (-1, 4), (-4, 7), (-5, 4), (-7, 8), (-8, 6)]), fill=hm, outline=ink)
        d.polygon(abs_([(-8, 3), (-4, -1), (-4, 2), (0, -2), (0, 1), (-3, 3), (-6, 5)]), fill=hl)
        d.polygon(abs_([(3, 0), (6, -1), (8, 3), (5, 3)]), fill=hl)
        d.line(abs_([(-6, 2), (-3, 0)]), fill=hg)
    out.alpha_composite(front)
    return out

font = ImageFont.load_default(size=30)
def panel(title, a, b):
    im = Image.new('RGBA', (a.width + b.width + 10, a.height + 50), hx('#1e1824'))
    ImageDraw.Draw(im).text((10, 8), title, font=font, fill=hx('#f4e8c8'))
    im.paste(a, (0, 50)); im.paste(b, (a.width + 10, 50)); return im

def small(fn, mr, wr):
    key = KM if fn.__name__ == 'man' else KEY
    b, ls = coarse(fn, mr, wr, key)
    return render(body(fn.__name__), ls)

p1 = panel('1  Simple', small(man, F1M, F1W), small(woman, F1M, F1W))
p2 = panel('2  Smiling', small(man, F2M, F2W), small(woman, F2M, F2W))
def scaled(fn):
    f = fine(fn); return f.resize((f.width * 5, f.height * 5), Image.NEAREST)
p3 = panel('3  Detailed head', scaled(man), scaled(woman))
W = p1.width + p2.width + p3.width + 80
out = Image.new('RGBA', (W, max(p1.height, p3.height) + 20), hx('#1e1824'))
x = 20
for p in (p1, p2, p3): out.paste(p, (x, 10)); x += p.width + 20
out.save('choices.png')
def head(fn_im): return fn_im
crops = []
for im in (small(man, F1M, F1W), small(woman, F1M, F1W), small(man, F2M, F2W), small(woman, F2M, F2W)):
    crops.append(im.crop((im.width//2 - 100, 10, im.width//2 + 100, 210)).resize((300, 300), Image.NEAREST))
for fn in (man, woman):
    f = fine(fn); cx = PAD * 2 + (29 if fn is man else 25)
    crops.append(f.crop((cx - 20, 0, cx + 20, 40)).resize((300, 300), Image.NEAREST))
z = Image.new('RGBA', (3 * 610 + 40, 350), hx('#1e1824')); d = ImageDraw.Draw(z)
for i, c in enumerate(crops):
    xx = 10 + (i // 2) * 620 + (i % 2) * 305
    z.paste(c, (xx, 45))
for i, t in enumerate(('1  Simple', '2  Smiling', '3  Detailed head')): d.text((10 + i * 620, 6), t, font=font, fill=hx('#f4e8c8'))
z.save('zoom.png')

"""The chosen face (number 3): Nick's bodies as they are, with only the head drawn on pixels half as big, by hand."""
from PIL import Image, ImageDraw
from dress import *

# left half of the head, the last letter is next to the centre line
SHAPE = {'woman': ['......kkk', '....kksss', '...ksssss', '..kssssss', '.ksssssss'] + ['kssssssss'] * 11 + ['.ksssssss', '..kssssss', '...ksssss', '.....ksss', '.......kk'],
         'man':   ['......kkk', '....kksss', '...ksssss', '..kssssss', '.ksssssss'] + ['kssssssss'] * 12 + ['.ksssssss', '..kssssss', '...kkssss', '.....kkkk']}

def fine(fn, hair=True):
    who = fn.__name__
    b, ls = fn()
    w = body(who)[1]
    W, H = (w + PAD * 2) * 2, 140
    ox = oy = PAD * 2
    cx = ox + (14 if who == 'man' else 12) * 2 + 1
    cols, rows_ = (range(10, 19), 9) if who == 'man' else (range(7, 18), 10)
    def new(): return Image.new('RGBA', (W, H), (0, 0, 0, 0))
    def at(dx, y, right=False): return (cx + dx - 1 if right else cx - dx, oy + y)
    def poly(im, pts, fill, line): ImageDraw.Draw(im).polygon([(cx + x, oy + y) for x, y in pts], fill=fill, outline=line)
    def grid(im, x, y, art, key):
        for j, r in enumerate(art):
            for i, ch in enumerate(r):
                if ch != '.': im.putpixel((x + i, oy + y + j), key[ch])
    out = Image.new('RGBA', (W, H), hx('#2e6064'))
    ink = hx('#000000')

    if who == 'woman' and hair:
        hd, hm = hx('#5c1240'), hx('#b8243e')
        back = new()
        poly(back, [(-4, -2), (3, -2), (8, 1), (11, 6), (12, 14), (12, 22), (14, 28), (10, 31), (8, 24), (-8, 24), (-10, 31), (-14, 28), (-12, 22), (-12, 14), (-11, 6), (-9, 1)], hm, ink)
        poly(back, [(-9, 8), (8, 8), (8, 18), (6, 17), (-7, 17), (-9, 18)], hd, hd)
        out.alpha_composite(back, (0, 0), (0, 2))

    for name, layer in ls:
        if name in ('face', 'hair', 'hair_front', 'hair_back'): continue
        im = new(); d = ImageDraw.Draw(im)
        for (x, y), c in layer.items():
            if y < rows_ and x in cols: continue
            d.rectangle((ox + x * 2, oy + y * 2, ox + x * 2 + 1, oy + y * 2 + 1), fill=c)
        out.alpha_composite(im)

    # neck, in the shade of the chin
    n = 4 if who == 'woman' else 5
    d = ImageDraw.Draw(out)
    d.rectangle((cx - n, oy + 16, cx + n - 1, oy + 22), fill=SKIN['l'])
    d.rectangle((cx - n, oy + 16, cx + n - 1, oy + 20), fill=SKIN['m'])
    for x in (cx - n - 1, cx + n): d.line((x, oy + 16, x, oy + 21), fill=ink)

    head = new()
    for y, half in enumerate(SHAPE[who]):
        for i, ch in enumerate(half):
            if ch == '.': continue
            for right in (False, True): head.putpixel(at(9 - i, y, right), ink if ch == 'k' else SKIN['l'])
    def put(dx, y, c, sides=(False, True)):
        for r in sides: head.putpixel(at(dx, y, r), c)
    for dx, y in ((8, 13), (8, 14), (8, 15), (7, 16), (6, 17), (5, 18), (4, 18), (3, 19)): put(dx, y, SKIN['m'])   # soft edge of cheek and jaw

    K = {'K': hx('#2a0c18'), 'S': hx('#e8e0f4'), 'w': hx('#ffffff')}
    if who == 'woman':
        K.update(G=hx('#0f6e48'), L=hx('#4ee08c'))
        eye = ['KKKKK', 'SGKGS', 'SwKGS', 'SGKGS', '.LLL.']
        for x in (cx - 7, cx + 2): grid(head, x, 10, eye, K)
        put(8, 10, K['K']); put(8, 9, K['K'])                                  # the flick of the lashes
        for dx in (7, 6): put(dx, 15, hx('#ff9c90'))
        put(1, 15, SKIN['m'], (True,))
        put(3, 16, hx('#b4564e'))                                              # corners of the smile
        put(2, 17, hx('#b02c50')); put(1, 17, hx('#b02c50'))
        put(2, 18, hx('#ff7c94')); put(1, 18, hx('#ff7c94'))
    else:
        K.update(G=hx('#2c6ad0'), L=hx('#6cb0f4'), B=hx('#4a2210'))
        eye = ['KKKKK', 'SGKGS', 'SwKGS', '.LLL.']
        for x in (cx - 7, cx + 2): grid(head, x, 11, eye, K)
        for dx in (7, 6, 5, 4, 3): put(dx, 9, K['B'])
        put(1, 14, SKIN['m'], (True,)); put(1, 15, SKIN['d'], (True,))
        put(4, 16, hx('#a8503c'))
        for dx in (3, 2, 1): put(dx, 17, hx('#a8503c'))
    out.alpha_composite(head, (0, 0), (0, 2))

    if hair:
        front = new()
        if who == 'woman':
            hd, hm, hl, hg = hx('#5c1240'), hx('#b8243e'), hx('#ee4a50'), hx('#ff9a72')
            poly(front, [(-11, 12), (-11, 7), (-9, 2), (-5, -1), (0, -2), (4, -1), (8, 2), (10, 7), (10, 12), (8, 8), (7, 10), (5, 6), (3, 9), (2, 5), (-1, 8), (-3, 4), (-5, 9), (-6, 6), (-8, 10), (-9, 8)], hl, hd)
            for s in (-1, 1):
                lock = [(9, 6), (11, 10), (12, 18), (11, 26), (13, 30), (10, 30), (9, 25), (10, 19), (9, 12)]
                poly(front, [(x if s > 0 else -x - 1, y) for x, y in lock], hm, hd)
            ImageDraw.Draw(front).line([(cx - 8, oy + 3), (cx - 5, oy + 1), (cx - 2, oy + 1)], fill=hg)
            ImageDraw.Draw(front).line([(cx + 3, oy + 1), (cx + 6, oy + 3)], fill=hg)
        else:
            hm, hl, hg = hx('#6e3a1e'), hx('#a8642c'), hx('#e09a48')
            poly(front, [(-10, 12), (-11, 5), (-9, 1), (-6, -2), (-4, -1), (-1, -5), (2, -2), (6, -3), (8, 0), (10, 3), (9, 12), (7, 8), (6, 5), (3, 7), (2, 4), (-2, 7), (-3, 4), (-6, 7), (-7, 5), (-9, 8)], hm, ink)
            poly(front, [(-8, 3), (-4, -1), (-4, 2), (0, -2), (0, 1), (-3, 3), (-6, 5)], hl, hl)
            poly(front, [(3, 0), (6, -1), (8, 3), (5, 3)], hl, hl)
            ImageDraw.Draw(front).line([(cx - 6, oy + 2), (cx - 3, oy)], fill=hg)
        out.alpha_composite(front, (0, 0), (0, 2))
    return out

if __name__ == '__main__':
    a, b = fine(man), fine(woman)
    big = lambda im: im.resize((im.width * 6, im.height * 6), Image.NEAREST)
    A, B = big(a), big(b)
    full = Image.new('RGBA', (A.width + B.width + 30, A.height + 20), hx('#1e1824'))
    full.paste(A, (10, 10)); full.paste(B, (A.width + 20, 10)); full.save('three.png')
    z = Image.new('RGBA', (1030, 520), hx('#1e1824'))
    for i, (im, c) in enumerate(((a, 37), (b, 33))):
        z.paste(im.crop((c - 20, 0, c + 20, 40)).resize((500, 500), Image.NEAREST), (10 + i * 510, 10))
    z.save('three_zoom.png')

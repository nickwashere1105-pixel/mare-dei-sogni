#!/usr/bin/env python3
"""The Salvage Enforcer's pictures: a jointed figure posed and rendered on the art grid (one pixel here = 2x2 on the canvas).

    python3 tools/make_enforcer.py

Writes art/story/enforcer.png (one row of poses), art/story/anchor.png (the anchor in 16 directions) and enforcer-frames.js
(where every frame is, and where his hands are in it). He faces right; the game mirrors him."""
import json, math, os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H, FX, FY = 76, 64, 38, 61  # a frame, and where his feet are in it
OUT = (24, 14, 24, 255)

def ramp(*c):
    return [tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,) for h in c]
COAT = ramp('16323a', '23505a', '326f74', '4a938e')
COATD = ramp('101f28', '19353e', '234a52', '2f6266')
SKIN = ramp('6e3b2c', '9c5a3e', 'c67f55', 'e6a873')
BRASS = ramp('6a421c', 'a8712a', 'd8a244', 'f8da7c')
IRON = ramp('262a38', '434a5e', '6a7388', 'a2acc0')
LEATH = ramp('2a1a18', '482c22', '6c4430', '90603e')
PANT = ramp('1e1820', '342a34', '4a3c48', '63525e')
BEARD = ramp('1a1216', '30222a', '4a363e', '6a5058')
GLASS = ramp('1c5668', '2f8aa0', '68cce0', 'd8fbff')
RED = ramp('5a1a20', '8e2a2a', 'c24434', 'e87850')

def inside(poly, x, y):
    n, c = len(poly), False
    for i in range(n):
        (x1, y1), (x2, y2) = poly[i], poly[(i + 1) % n]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            c = not c
    return c

def segd(px, py, a, b):
    (ax, ay), (bx, by) = a, b
    dx, dy = bx - ax, by - ay
    k = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy or 1)))
    return math.hypot(px - ax - dx * k, py - ay - dy * k), k

class Frame:
    def __init__(self, w=W, h=H):
        self.im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        self.p = self.im.load()
        self.w, self.h = w, h

    def part(self, mask, col, line=True, flat=None):
        """mask: set of (x, y). Lit from the upper left; a dark line where it lies over something else."""
        if not mask:
            return
        for x, y in mask:
            if not (0 <= x < self.w and 0 <= y < self.h):
                continue
            if flat is not None:
                v = flat
            else:
                lit = (x - 1, y - 1) not in mask or (x, y - 2) not in mask
                lit2 = (x - 2, y - 2) not in mask
                dark = (x + 1, y + 1) not in mask or (x + 2, y) not in mask
                dark2 = (x + 3, y + 2) not in mask
                v = 3 if lit and not dark else 0 if dark and not lit else 2 if lit2 and not dark2 else 1 if dark2 else 2
            self.p[x, y] = col[v]
        if line:
            for x, y in mask:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    q = (x + dx, y + dy)
                    if q not in mask and 0 <= q[0] < self.w and 0 <= q[1] < self.h and self.p[q][3]:
                        self.p[q] = OUT

    def poly(self, pts, col, **k):
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        self.part({(x, y) for x in range(int(min(xs)) - 1, int(max(xs)) + 2) for y in range(int(min(ys)) - 1, int(max(ys)) + 2) if inside(pts, x + .5, y + .5)}, col, **k)

    def limb(self, a, b, r1, r2, col, **k):
        m = set()
        for x in range(int(min(a[0], b[0]) - 9), int(max(a[0], b[0]) + 10)):
            for y in range(int(min(a[1], b[1]) - 9), int(max(a[1], b[1]) + 10)):
                d, t = segd(x + .5, y + .5, a, b)
                if d <= r1 + (r2 - r1) * t:
                    m.add((x, y))
        self.part(m, col, **k)

    def disc(self, c, rx, ry, col, **k):
        self.part({(x, y) for x in range(int(c[0] - rx) - 1, int(c[0] + rx) + 2) for y in range(int(c[1] - ry) - 1, int(c[1] + ry) + 2) if ((x + .5 - c[0]) / rx) ** 2 + ((y + .5 - c[1]) / ry) ** 2 <= 1}, col, **k)

    def dot(self, x, y, col, w=1, h=1):
        for i in range(w):
            for j in range(h):
                if 0 <= x + i < self.w and 0 <= y + j < self.h:
                    self.p[x + i, y + j] = col

    def outline(self):
        src = self.im.copy().load()
        for x in range(self.w):
            for y in range(self.h):
                if not src[x, y][3] and any(0 <= x + dx < self.w and 0 <= y + dy < self.h and src[x + dx, y + dy][3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    self.p[x, y] = OUT
        return self.im

def add(a, b):
    return (a[0] + b[0], a[1] + b[1])

def enforcer(P):
    """P: hip (dx, dy), lean, head (dx, dy), feet (back, front), hands (far, near), elbows, coat (swing)"""
    f = Frame()
    hx, hy = FX + P.get('hip', (0, 0))[0], FY - 19 + P.get('hip', (0, 0))[1]
    lean, crouch = P.get('lean', 1), P.get('hip', (0, 0))[1]
    chest = (hx + lean, hy - 12 + crouch * .2)
    sf, sn = add(chest, (-9, -3)), add(chest, (8, -2))  # far (behind) and near shoulder
    feet = P.get('feet', ((-8, 0), (7, 0)))
    hands = P.get('hands', ((-12, 4), (13, 8)))
    hf, hn = add(chest, hands[0]), add(chest, hands[1])
    def elbow(s, h, bend):
        mx, my = (s[0] + h[0]) / 2, (s[1] + h[1]) / 2
        dx, dy = h[0] - s[0], h[1] - s[1]
        L = math.hypot(dx, dy) or 1
        k = max(0, 17 - L) * .5 + 1.5
        return (mx - dy / L * k * bend, my + dx / L * k * bend)
    bend = P.get('bend', (1, 1))
    ef, en = elbow(sf, hf, bend[0]), elbow(sn, hn, bend[1])
    sw = P.get('coat', 0)

    def leg(i, col):
        foot = (FX + feet[i][0], FY + feet[i][1])
        hip = (hx + (-4 if i == 0 else 4), hy)
        knee = ((hip[0] + foot[0]) / 2 + (2 + crouch * .5) * (1 if i else .3), (hip[1] + foot[1] - 4) / 2)
        f.limb(hip, knee, 4.6, 4, col)
        f.limb(knee, (foot[0], foot[1] - 5), 4, 3.6, col)
        # a heavy diving boot with a brass toe
        f.poly([(foot[0] - 5, foot[1] - 8), (foot[0] + 3, foot[1] - 8), (foot[0] + 4, foot[1] - 5), (foot[0] + 8, foot[1] - 3), (foot[0] + 8, foot[1] + 1), (foot[0] - 5, foot[1] + 1)], IRON)
        f.poly([(foot[0] + 3, foot[1] - 4), (foot[0] + 8, foot[1] - 3), (foot[0] + 8, foot[1]), (foot[0] + 3, foot[1])], BRASS)
        f.limb((foot[0] - 4, foot[1] - 8), (foot[0] + 3, foot[1] - 8), 1.2, 1.2, LEATH)

    def arm(s, e, h, col, glove):
        f.limb(s, e, 5.2, 4.2, col)
        f.limb(e, ((e[0] + h[0] * 2) / 3, (e[1] + h[1] * 2) / 3), 4.2, 3.2, SKIN)
        mid = ((e[0] + h[0] * 2) / 3, (e[1] + h[1] * 2) / 3)
        f.limb(mid, h, 3.6, 3.6, glove)
        f.disc(h, 4.2, 4, glove)
        f.limb(((e[0] + h[0]) / 2, (e[1] + h[1]) / 2 - 1), mid, 3.8, 3.8, BRASS)

    arm(sf, ef, hf, COATD, LEATH)
    leg(0, PANT)
    # the coat's tails, behind the near leg
    f.poly([(hx - 9, hy - 4), (hx + 3, hy - 3), (hx - 3 - sw * .4, hy + 12 - crouch * .6), (hx - 13 - sw, hy + 13 - crouch * .6), (hx - 11 - sw * .5, hy + 4)], COATD)
    leg(1, PANT)
    # torso: a great barrel of a chest in a salvage coat
    f.poly([add(chest, (-11, -5)), add(chest, (-5, -8)), add(chest, (6, -8)), add(chest, (12, -3)), add(chest, (11, 4)), (hx + 8, hy + 1), (hx - 8, hy + 1), add(chest, (-12, 3))], COAT)
    # the coat's open front, a ribbed undershirt and the strap across it
    f.poly([add(chest, (2, -7)), add(chest, (8, -6)), add(chest, (7, 6)), (hx + 3, hy - 2), add(chest, (1, 3))], LEATH)
    f.limb(add(chest, (-9, -5)), (hx + 6, hy - 3), 1.6, 1.6, LEATH)
    f.disc(add(chest, (-2, 1)), 2.6, 2.6, BRASS)
    f.dot(int(chest[0] - 3), int(chest[1]), GLASS[2], 2, 2)
    f.dot(int(chest[0] - 3), int(chest[1]), GLASS[3])
    # the front tail of the coat
    f.poly([(hx + 3, hy - 1), (hx + 9, hy - 1), (hx + 12 - sw * .3, hy + 10 - crouch * .6), (hx + 6 - sw * .5, hy + 11 - crouch * .6)], COAT)
    # belt and buckle, with a float and a hook hung from it
    f.poly([(hx - 9, hy - 3), (hx + 9, hy - 3), (hx + 9, hy + 1), (hx - 9, hy + 1)], LEATH)
    f.poly([(hx + 1, hy - 4), (hx + 7, hy - 4), (hx + 7, hy + 2), (hx + 1, hy + 2)], BRASS)
    f.dot(int(hx + 3), int(hy - 2), OUT, 2, 2)
    f.disc((hx - 6, hy + 3), 3, 3.4, RED)
    f.dot(int(hx - 8), int(hy + 2), (240, 226, 196, 255), 5, 1)
    # the diver's collar of brass
    f.poly([add(chest, (-8, -9)), add(chest, (8, -9)), add(chest, (10, -4)), add(chest, (3, -2)), add(chest, (-9, -5))], BRASS)
    for dx in (-6, -1, 4, 7):
        f.dot(int(chest[0] + dx), int(chest[1] - 6 + (dx > 5)), OUT)
    # head: shaved, heavy jaw, a full beard and goggles
    hd = P.get('head', (0, 0))
    c = (chest[0] + 2 + hd[0], chest[1] - 14 + hd[1])
    f.disc(c, 6.2, 6.6, SKIN)
    f.poly([(c[0] - 5, c[1] + 1), (c[0] + 7, c[1] + 1), (c[0] + 7, c[1] + 5), (c[0] + 4, c[1] + 9), (c[0] - 1, c[1] + 8), (c[0] - 5, c[1] + 4)], BEARD)
    cx, cy = int(c[0]), int(c[1])
    f.dot(cx + 2, cy + 3, BEARD[0], 4, 1)          # moustache line
    f.dot(cx + 3, cy + 5, SKIN[0], 3 if P.get('roar') else 2, 2 if P.get('roar') else 1)
    f.disc((c[0] - 3.5, c[1] + .5), 1.8, 2.2, SKIN)  # ear
    f.dot(cx - 4, cy + 3, BRASS[3])
    f.poly([(c[0] - 6, c[1] - 3), (c[0] + 7, c[1] - 3), (c[0] + 7, c[1]), (c[0] - 6, c[1])], LEATH)
    for gx in (0, 5):
        f.disc((c[0] + gx + .5, c[1] - 1.2), 2.6, 2.6, BRASS)
        f.dot(cx + gx - 1, cy - 2, GLASS[1], 3, 2)
        f.dot(cx + gx - 1, cy - 2, GLASS[3])
    f.dot(cx + 1, cy + 1, OUT, 2, 1)
    f.dot(cx + 5, cy + 1, OUT, 2, 1)                # eyes under the goggles
    f.dot(cx - 3, cy - 6, SKIN[3], 3, 1)
    f.dot(cx + 2, cy - 5, SKIN[0], 1, 2)            # an old cut
    # the near arm last, over everything, and the porthole pauldron
    arm(sn, en, hn, COAT, LEATH)
    f.disc(add(sn, (0, -1)), 6.6, 5.6, BRASS)
    f.disc(add(sn, (0, -1)), 3.2, 2.8, IRON)
    f.dot(int(sn[0]) - 1, int(sn[1]) - 2, GLASS[2], 2, 2)
    for dx, dy in ((-5, -1), (4, -1), (0, -6), (0, 3)):
        f.dot(int(sn[0]) + dx, int(sn[1]) + dy, BRASS[3])
    rel = lambda q: [round(q[0] - FX), round(q[1] - FY)]
    return f.outline(), rel(hf), rel(hn)

# name: pose. Hands are from the chest, feet from the point he stands on
POSES = {
    'idle0': {}, 'idle1': {'hip': (0, 1), 'hands': ((-12, 4), (13, 7)), 'coat': 1},
    'walk0': {'feet': ((-10, 0), (10, 0)), 'hip': (0, 1), 'hands': ((-9, 7), (10, 7)), 'coat': 3},
    'walk1': {'feet': ((-2, -3), (3, 0)), 'hands': ((-11, 5), (13, 8)), 'coat': 1},
    'walk2': {'feet': ((8, 0), (-6, 0)), 'hip': (0, 1), 'hands': ((-13, 2), (14, 5)), 'coat': 3},
    'walk3': {'feet': ((2, 0), (0, -3)), 'hands': ((-11, 5), (13, 8)), 'coat': 1},
    'back0': {'lean': -3, 'hands': ((-6, 0), (-13, -1)), 'bend': (1, -1), 'feet': ((-9, 0), (9, 0)), 'coat': -2, 'hip': (-1, 2)},  # drawn back for a swing
    'cut0': {'lean': 4, 'hands': ((6, 4), (18, 1)), 'feet': ((-9, 0), (11, 0)), 'coat': 6, 'hip': (2, 2), 'head': (1, 1)},
    'cut1': {'lean': 6, 'hands': ((14, 10), (10, 13)), 'feet': ((-10, 0), (11, 0)), 'coat': 8, 'hip': (3, 4), 'head': (1, 2), 'roar': 1},
    'raise': {'lean': -2, 'hands': ((-3, -23), (7, -22)), 'bend': (-1, 1), 'head': (-1, 1), 'roar': 1, 'coat': -1},
    'slam': {'lean': 7, 'hip': (1, 7), 'hands': ((13, 13), (17, 14)), 'feet': ((-12, 0), (10, 0)), 'head': (1, 3), 'roar': 1, 'coat': 5},
    'throw0': {'lean': -4, 'hands': ((8, -1), (-15, -9)), 'bend': (1, -1), 'feet': ((-11, 0), (8, 0)), 'coat': -3, 'hip': (-2, 2)},
    'throw1': {'lean': 6, 'hands': ((-13, 5), (20, -3)), 'feet': ((-12, 0), (11, 0)), 'coat': 8, 'hip': (2, 3), 'head': (2, 1), 'roar': 1},
    'pull': {'lean': -7, 'hands': ((11, 2), (14, 4)), 'feet': ((-7, 0), (13, 0)), 'coat': -5, 'hip': (-3, 4), 'head': (-1, 1)},
    'charge': {'lean': 10, 'hands': ((-17, 2), (-10, 10)), 'bend': (1, -1), 'feet': ((-13, -1), (10, 0)), 'coat': 11, 'hip': (3, 5), 'head': (3, 4), 'roar': 1},
    'spin0': {'lean': -1, 'hands': ((-14, 2), (6, -21)), 'feet': ((-10, 0), (9, 0)), 'hip': (0, 2), 'coat': 6, 'roar': 1},
    'spin1': {'lean': 2, 'hands': ((14, 3), (-4, -21)), 'feet': ((-9, 0), (10, 0)), 'hip': (0, 3), 'coat': -5, 'roar': 1},
    'air': {'lean': -1, 'hip': (0, -4), 'hands': ((-6, -20), (6, -21)), 'bend': (-1, 1), 'feet': ((-9, -12), (8, -8)), 'coat': 6, 'roar': 1},
    'hurt': {'lean': -5, 'hands': ((-15, -2), (7, 9)), 'head': (-2, 1), 'feet': ((-8, 0), (10, 0)), 'coat': -3, 'roar': 1},
    'down': {'lean': 7, 'hip': (-1, 10), 'hands': ((2, 17), (14, 17)), 'feet': ((-13, 0), (9, 0)), 'head': (0, 6), 'coat': 2},
    'fall': {'lean': -9, 'hip': (-4, 13), 'hands': ((-14, 14), (12, 15)), 'feet': ((2, 0), (16, 0)), 'head': (-4, 2)},
    'point': {'lean': 1, 'hands': ((-12, 4), (19, -5)), 'roar': 1},
    'crack': {'lean': 0, 'hands': ((5, 3), (8, 3)), 'bend': (1, -1), 'head': (0, 1)},
}

def anchor(a):
    """the anchor, its ring at the middle of the picture's left side of its shank, pointing along angle a (0 = right, turning down)"""
    S = 40
    f = Frame(S, S)
    c, s = math.cos(a), math.sin(a)
    P = lambda u, v: (S / 2 + c * u - s * v, S / 2 + s * u + c * v)
    f.limb(P(-12, 0), P(10, 0), 2.3, 2.6, IRON)                     # the shank
    f.limb(P(-7, -7), P(-7, 7), 1.5, 1.5, IRON)                     # the stock
    for v in (-8, 8):
        f.disc(P(-7, v), 2, 2, BRASS)
    pts = [P(9 - math.cos(t) * 11 + 9, math.sin(t) * 13) for t in [i / 10 * 2.5 - 1.25 for i in range(11)]]
    pts = [P(-3 + math.cos(t) * 15, math.sin(t) * 13) for t in [i / 12 * 2.3 - 1.15 for i in range(13)]]
    for i in range(12):
        w = 2 + 1.2 * (1 - abs(i - 5.5) / 6)
        f.limb(pts[i], pts[i + 1], w, w, IRON)
    for end, side in ((pts[0], -1), (pts[-1], 1)):                  # the flukes
        t = side * 1.15
        tip = P(-3 + math.cos(t) * 15 - 6, math.sin(t) * 13 + side * 3)
        f.poly([P(-3 + math.cos(t) * 18, math.sin(t) * 16), tip, P(-3 + math.cos(t * .7) * 11, math.sin(t * .7) * 9)], IRON)
    f.disc(P(-14, 0), 3.4, 3.4, BRASS)
    f.disc(P(-14, 0), 1.4, 1.4, IRON, line=False, flat=0)
    f.disc(P(10, 0), 2.6, 2.6, BRASS)
    return f.outline()

def main():
    os.makedirs(os.path.join(ROOT, 'art/story'), exist_ok=True)
    names = list(POSES)
    sheet = Image.new('RGBA', (W * len(names), H), (0, 0, 0, 0))
    meta = {}
    for i, n in enumerate(names):
        im, hf, hn = enforcer(POSES[n])
        sheet.paste(im, (i * W, 0))
        meta[n] = [i, hf, hn]
    sheet.save(os.path.join(ROOT, 'art/story/enforcer.png'))
    anchors = Image.new('RGBA', (40 * 16, 40), (0, 0, 0, 0))
    for k in range(16):
        anchors.paste(anchor(k / 16 * math.tau), (k * 40, 0))
    anchors.save(os.path.join(ROOT, 'art/story/anchor.png'))
    with open(os.path.join(ROOT, 'enforcer-frames.js'), 'w') as fh:
        fh.write("// Made by tools/make_enforcer.py: where each pose of the Salvage Enforcer is in art/story/enforcer.png, and where his far and near hand are (art pixels from his feet).\n'use strict';\nwindow.ENFORCER_FRAMES = " + json.dumps({'w': W, 'h': H, 'fx': FX, 'fy': FY, 'poses': meta}, separators=(',', ':')) + ';\n')

if __name__ == '__main__':
    main()

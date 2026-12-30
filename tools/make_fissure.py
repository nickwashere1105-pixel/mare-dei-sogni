# python3 tools/make_fissure.py — paints fx/magu-fissure.png, the pictures of the awakened Magu Magu no Mi's Z, Splitting Earth (the look Nick picked). Needs numpy, scipy, pillow.
# Frames of 96 x 128 game pixels, the foot (where it stands on the ground) at (48, 112).
# Rows 0-2: a geyser of lava, small, middling and great: 4 columns bursting up, 6 boiling (a loop), 4 falling back.
# Row 3: four broken slabs of earth. Row 4: eight drawings of a billowing smoke, growing and thinning.
import os, math, random
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
W, H, AX, AY = 96, 128, 48, 112
yy, xx = np.mgrid[0:H, 0:W].astype(float)
B4 = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + .5) / 16
DITH = B4[yy.astype(int) % 4, xx.astype(int) % 4] - .5
OUT = (46, 7, 3); DEEP = (122, 22, 8); CRUST = (179, 42, 10); RED = (232, 72, 12); ORANGE = (255, 132, 22); GOLD = (255, 196, 46); WHITE = (255, 242, 176)
ROCK = [(38, 14, 16), (66, 24, 20), (98, 34, 22), (134, 48, 26)]
PAL = np.array([DEEP, CRUST, RED, ORANGE, GOLD, WHITE])
def tile(seed): return np.random.default_rng(seed).random((32, 32))
def noise(sx, sy, seed, ox=0., oy=0.): return ndimage.map_coordinates(tile(seed), [yy / sy + oy, xx / sx + ox], order=1, mode='grid-wrap')
WX = WY = None
def warp(ph):   # the edges boil; after a whole turn (ph 0..1) they are back where they were
    global WX, WY
    WX = (noise(7, 7, 1, 0, ph * 32) - .5) * 5 + (noise(3, 3, 2, 0, ph * 64) - .5) * 2.4
    WY = (noise(7, 7, 3, 0, ph * 32) - .5) * 5 + (noise(3, 3, 4, 0, ph * 64) - .5) * 2.4
def tongue(pts):   # a tapering curved lick: [(x, y, r)...], counted from the foot
    d = np.full((H, W), 1e9); X, Y = xx + WX - AX, yy + WY - AY
    for (x0, y0, r0), (x1, y1, r1) in zip(pts, pts[1:]):
        vx, vy = x1 - x0, y1 - y0; t = np.clip(((X - x0) * vx + (Y - y0) * vy) / (vx * vx + vy * vy + 1e-6), 0, 1)
        d = np.minimum(d, np.hypot(X - x0 - vx * t, Y - y0 - vy * t) - (r0 + (r1 - r0) * t))
    return d < 0
class Layer:
    def __init__(s): s.c = np.zeros((H, W, 3)); s.a = np.zeros((H, W))
    def paint(s, m, col, a=1.):
        under = s.a[m] * (1 - a); out = a + under
        col = col[m] if isinstance(col, np.ndarray) else np.array(col)
        s.c[m] = (col * a + s.c[m] * under[:, None]) / np.maximum(out, 1e-6)[:, None]; s.a[m] = out
    def image(s):
        o = np.zeros((H, W, 4), np.uint8); o[..., :3] = np.clip(s.c, 0, 255); o[..., 3] = np.clip(np.round(s.a * 255), 0, 255); return Image.fromarray(o, 'RGBA')
def outline(L, m, col=OUT, a=1.): L.paint(ndimage.binary_dilation(m) & ~m, col, a)
def lava(L, m, heat, ph, crust=.3):
    """one body of lava going up: white-hot core, streaks running upward, dark rafts riding on its flanks"""
    d = ndimage.distance_transform_edt(m)
    stream = noise(3.5, 16, 9, 0, ph * 32) * .62 + noise(6, 9, 10, 0, ph * 32) * .38
    hot = np.clip(.16 + stream * .58 + heat * .62 + np.minimum(d, 8) * .012 + DITH * .09, 0, 1.4)
    L.paint(m, PAL[np.clip(np.digitize(hot, [.40, .54, .70, .90, 1.12]), 0, 5)])
    raft = m & (noise(5, 8, 11, 0, ph * 32) * .7 + noise(2.5, 3.5, 12, 0, ph * 64) * .3 + DITH * .05 > 1 - crust) & (heat < .42) & (d > 1.5)
    gy = ndimage.sobel(raft.astype(float), 0)
    L.paint(raft, ROCK[1]); L.paint(raft & (noise(3, 3, 13, 0, ph * 32) > .55), ROCK[2]); L.paint(raft & (gy > 0), (214, 92, 40)); L.paint(raft & (gy < 0), ROCK[0])
    rim = m & ~ndimage.binary_erosion(m, iterations=2)
    L.paint(rim & (WX + WY < .6), ORANGE); L.paint(rim & (WX + WY >= .6), CRUST); L.paint(m & ~ndimage.binary_erosion(m) & (xx < AX) & (WX > .3), GOLD)
    outline(L, m)
def geyser(size, grow, fall, ph, loop):
    """size 0..2 · grow 0..1 bursting up · fall 0..1 sinking back · ph the boil"""
    L = Layer(); warp(ph); h = [50, 74, 100][size]; w = [7, 10, 15][size]; sd = 50 + size
    g = min(1, grow) ** .6 * (1 - fall ** 1.5 * .9); hh = h * g * (1 + .06 * math.sin(ph * 6.283)); ww = w * (.5 + .5 * min(1, grow)) * (1 - fall * .55)
    lean = w * .5 + math.sin(ph * 6.283) * 1.5
    if hh > 6:
        body = tongue([(0, -ww * .45, ww * 1.0), (lean * .15, -hh * .3, ww * .8), (lean * .55, -hh * .64, ww * .64), (lean, -hh, ww * .22), (lean * 1.4, -hh * 1.1, .3)])
        body |= tongue([(-ww * .5, -ww * .5, ww * .6), (-ww * .9 + lean * .3, -hh * .46, ww * .36), (-ww * (1.55 + fall * .5) + lean * .4, -hh * (.68 - fall * .2), .3)])
        body |= tongue([(ww * .5, -ww * .5, ww * .6), (ww * 1.0 + lean * .4, -hh * .38, ww * .34), (ww * (1.7 + fall * .5) + lean * .6, -hh * (.54 - fall * .2), .3)])
        # the crown opens at its head
        body |= tongue([(lean * .7, -hh * .78, ww * .45), (lean * .7 - ww * .9, -hh * .93, ww * .2), (lean * .7 - ww * 1.5, -hh * .86, .3)])
        body |= tongue([(lean * .8, -hh * .84, ww * .42), (lean * .8 + ww * .8, -hh * 1.02, ww * .18), (lean * .8 + ww * 1.4, -hh * .97, .3)])
        # it spreads where it comes out: one piece with the column, rounded underneath
        pool = (((xx + WX - AX) / (ww * 1.9)) ** 2 + ((yy + WY - AY) / (ww * .55)) ** 2 < 1) & (grow > .2)
        core = np.clip(1 - np.abs(xx + WX - AX - lean * np.clip((AY - yy) / max(hh, 1), 0, 1) ** 1.4) / (ww * .95), 0, 1) * np.clip(1.15 - (AY - yy) / max(hh, 1), 0, 1)
        lava(L, body | pool, core * (1 - fall * .7), ph, .3 + fall * .35)
    # lumps thrown from the head of it, up and out and down again
    r = random.Random(sd * 3)
    for i in range(10 + size * 5):
        born = r.random(); u = (ph + born) % 1 if loop else min(1, max(0, grow * .5 + fall * .7 - born * .2))
        a = r.uniform(-1, 1); v = r.uniform(.5, 1)
        x = lean + a * w * (1 + 2.3 * u); y = -hh * (.72 + r.random() * .2) - math.sin(u * 2.6) * v * (14 + size * 7) + u * u * (22 + size * 10)
        s = r.uniform(1.1, 2.3 + size * .5) * (1 - u * .5)
        if y > 2 or (hh < 8 and fall < .5) or (loop is False and fall > .8 and r.random() < .6): continue
        m = tongue([(x, y, s), (x - a * s * 1.4, y + s * (2 - 3.6 * u), .3)])
        outline(L, m); L.paint(m, ORANGE if i % 3 else RED); L.paint(m & ~np.roll(m, 1, 0), GOLD); L.paint(m & (s > 2) & ~np.roll(m, 2, 0), GOLD)
    return L.image()
def poly(pts):
    S = 4; im = Image.new('L', (W * S, H * S), 0); ImageDraw.Draw(im).polygon([((x + AX) * S, (y + AY) * S) for x, y in pts], fill=255)
    return np.array(im.resize((W, H), Image.BOX)) > 110
def slab(n):
    """a plate of earth broken up on end: dirt and torn grass on its back, glowing where it was torn off"""
    L = Layer(); warp(.13 * n); r = random.Random(200 + n)
    w, h, lean = [(13, 29, -7), (17, 39, 6), (12, 23, -4), (19, 31, 8)][n]
    pts = [(-w, 0), (-w * .9 + lean * .4, -h * .45), (-w * .55 + lean, -h * .72), (-w * .6 + lean, -h * .98), (-w * .15 + lean, -h * .8), (w * .2 + lean, -h), (w * .35 + lean * .7, -h * .62),
           (w * .8 + lean * .4, -h * .55), (w * .7, -h * .22), (w, 1), (w * .62, h * .08), (w * .5, h * .3), (w * .18, h * .14), (-w * .05, h * .34), (-w * .35, h * .1), (-w * .7, h * .24)]
    m = ndimage.map_coordinates(poly(pts).astype(float), [yy + WY * .4, xx + WX * .4], order=1) > .5
    X, Y = xx - AX, yy - AY
    L.paint(m, ROCK[1]); L.paint(m & (X + DITH * 3 < lean * .6 - w * .1), ROCK[2]); L.paint(m & (noise(3, 6, 31 + n) > .68), ROCK[0]); L.paint(m & (noise(5, 4, 33 + n) > .7) & (X < 0), ROCK[3])
    top = m & ~np.roll(m, 3, 0); L.paint(top, (74, 104, 52)); L.paint(top & (noise(2, 2, 35) > .5), (122, 156, 70)); L.paint(m & ~np.roll(m, 1, 0), (168, 190, 96))
    side = m & ~np.roll(m, 1, 1) & (Y > -h * .7); L.paint(side, (236, 112, 40))
    cr = tongue([(w * .1 + lean, -h * .8, .6), (-w * .2, -h * .45, .8), (w * .15, -h * .2, .7), (-w * .1, 2, 1)]) & m; L.paint(cr, ORANGE); L.paint(cr & (Y > -h * .3), GOLD)
    ragged = Y + (noise(4, 3, 37 + n) - .5) * 16 + DITH * 3   # torn off unevenly, glowing where it was
    L.paint(m & (ragged > 0), CRUST); L.paint(m & (ragged > 4), ORANGE); L.paint(m & (ragged > 8), GOLD)
    outline(L, m)
    return L.image()
def smoke(n):
    L = Layer(); warp(n / 16); k = n / 7; r = random.Random(77)
    R = 7 + 12 * k ** .6; cy = -20 - 16 * k
    lobes = [(0, cy, R)] + [(math.cos(a) * R * (.75 + .5 * k), cy + math.sin(a) * R * (.6 + .3 * k), R * r.uniform(.45, .68)) for a in np.linspace(0, 6.283, 8)[:-1]]
    thin = max(0, (k - .45) / .55)
    for lx, ly, lr in sorted(lobes, key=lambda q: q[1]):
        dd = np.hypot(xx + WX - AX - lx, yy + WY - AY - ly); m = (dd < lr * (1 - thin * .35)) & (noise(4, 4, 41, 0, n) + DITH * .5 > thin * .8)
        outline(L, m, (24, 12, 16), .85)
        u = (xx - AX - lx) / lr * .4 + (yy - AY - ly) / lr * .9
        L.paint(m, (56, 38, 44)); L.paint(m & (u < -.25 + DITH * .4), (86, 62, 64)); L.paint(m & (u < -.62 + DITH * .3), (122, 90, 82))
        L.paint(m & (u > .5 + DITH * .4 + k * .5), (110, 38, 22)); L.paint(m & (u > .8 + k * .6), (206, 84, 28))
        ang = np.arctan2(yy - AY - ly, xx - AX - lx); L.paint(m & (np.abs(dd - lr * .55) < .7) & (ang < -1.2) & (ang > -2.9), (40, 26, 34))
    return L.image()
if __name__ == '__main__':
    rows = [[geyser(s, (i + 1) / 4, 0, i / 6, False) for i in range(4)] + [geyser(s, 1, 0, i / 6, True) for i in range(6)] + [geyser(s, 1, (i + 1) / 4.6, i / 6, False) for i in range(4)] for s in range(3)]
    rows.append([slab(n) for n in range(4)]); rows.append([smoke(n) for n in range(8)])
    sheet = Image.new('RGBA', (W * 14, H * len(rows)))
    for j, row in enumerate(rows):
        for i, im in enumerate(row): sheet.paste(im, (i * W, j * H))
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fx')
    os.makedirs(out, exist_ok=True); sheet.save(os.path.join(out, 'magu-fissure.png'), optimize=True)

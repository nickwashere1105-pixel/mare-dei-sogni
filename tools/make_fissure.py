# python3 tools/make_fissure.py — paints fx/magu-fissure.png, the pictures of the awakened Magu Magu no Mi's Z, Splitting Earth (the look Nick picked). Needs numpy, scipy, pillow.
# Frames of 96 x 128 game pixels, the foot (where it stands on the ground) at (48, 112).
# Rows 0-2: a fountain of lava, small, middling and great: 4 columns bursting up, 10 pouring (a loop), 4 dying down.
# Row 3: four broken slabs of earth. Row 4: eight drawings of a billowing smoke. Row 5: tumbling lumps of lava, big (0-3) and small (4-7).
import os, math, random
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from scipy.spatial import cKDTree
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
        col = col[m] if isinstance(col, np.ndarray) and col.ndim == 3 else np.array(col)
        s.c[m] = (col * a + s.c[m] * under[:, None]) / np.maximum(out, 1e-6)[:, None]; s.a[m] = out
    def image(s):
        o = np.zeros((H, W, 4), np.uint8); o[..., :3] = np.clip(s.c, 0, 255); o[..., 3] = np.clip(np.round(s.a * 255), 0, 255); return Image.fromarray(o, 'RGBA')
def outline(L, m, col=OUT, a=1.): L.paint(ndimage.binary_dilation(m) & ~m, col, a)
HOT = np.array([(52, 8, 6), (112, 16, 6), (176, 30, 4), (226, 62, 4), (250, 108, 8), (255, 156, 22), (255, 204, 58), (255, 240, 160), (255, 253, 224)])
def cells(n, step, seed, dy=0.):   # plates of crust: how far from the seam between two, and which plate; the pattern repeats every `span` upward so a loop closes
    r = np.random.default_rng(seed); span = 4 * step
    base = [(x + r.uniform(-.4, .4) * step, y + r.uniform(-.4, .4) * step) for y in np.arange(0, span, step) for x in np.arange(-step, W + step, step)]
    pts = [(x, y + k * span) for k in range(-1, int(H / span) + 2) for x, y in base]; ids = [i for k in range(-1, int(H / span) + 2) for i in range(len(base))]
    d, i = cKDTree(pts).query(np.dstack([xx + WX * .7, (yy + WY * .7 + dy * span) % span + span]), k=2)
    return d[..., 1] - d[..., 0], np.array(ids)[i[..., 0]]
def geyser(size, grow, fall, ph):
    """a fountain of lava, thick and heavy: gobbets thrown up that hang together in necks and strands, arc over and drop.
    size 0..2 · grow 0..1 bursting up · fall 0..1 the vent dying · ph 0..1 the loop"""
    L = Layer(); warp(ph); h = [44, 66, 94][size]; w = [6.5, 9, 13.5][size]
    g = min(1, grow) ** .7
    F = np.zeros((H, W)); T = np.zeros((H, W)); X, Y = xx - AX + WX * .55, yy - AY + WY * .55
    def blob(x, y, r, temp, vx=0., vy=1., long=1.):
        nonlocal F, T
        if r < .6: return
        n = math.hypot(vx, vy) or 1; ux, uy = vx / n, vy / n; a = (X - x) * ux + (Y - y) * uy; c = (Y - y) * ux - (X - x) * uy
        f = (r * r / ((a / long) ** 2 + c * c + .3)) ** 4; F += f; T += f * temp
    rr = random.Random(90 + size)
    # the jet: the heart of it, a swaying column of gobbets climbing one behind another
    jet = h * .6 * g * (1 - fall)
    for i in range(16):
        u = ((i + ph * 4) % 16) / 16; y = -u * jet
        if jet > 4: blob(math.sin(u * 7 - ph * 6.283) * w * .22 * u + u * w * .25, y, w * (.82 - .5 * u) * (1 + .22 * math.sin(u * 19 - ph * 12.566)) * (1 - fall * .6), 1.0 - u * .42, 0, 1, 1.5)
    # thrown out of the top: up, over and down, drawn long by their own speed
    n = [22, 32, 46][size]
    for i in range(n):
        born, a, v, s = rr.random(), rr.uniform(-1, 1), rr.uniform(.55, 1), rr.uniform(.5, 1)
        u = (ph + born) % 1
        if grow < 1 and u > grow: continue
        if fall > 0 and u < fall: continue          # nothing new comes out of a dying vent
        x0, y0 = a * w * .3, -jet * (.55 + .35 * rr.random())
        vx = a * w * 4.6 * (.55 + .45 * v); vy = -h * 2.0 * v * g; grav = h * 2.2
        x = x0 + vx * u; y = y0 + vy * u + grav * u * u
        if y > -2: continue
        dy_ = vy + 2 * grav * u
        for k in range(3):   # each gobbet trails a neck of itself
            uu = u - k * .035
            if uu > 0: blob(x0 + vx * uu, y0 + vy * uu + grav * uu * uu, w * (.56 if i % 4 == 0 else .42) * s * (1 - u * .4) * (1 - k * .27), .92 - u * .62, vx, vy + 2 * grav * uu, 1 + min(.9, math.hypot(vx, dy_) / (h * 3)))
    # the mound it wells up through
    for dx, r_ in ((-1.15, .7), (-.45, 1.05), (.35, 1.1), (1.1, .72)):
        blob(dx * w + math.sin(ph * 6.283 + dx * 3) * .8, -w * .25, w * r_ * (.55 + .45 * g) * (1 - fall * .45), .8 - fall * .35, 1, 0, 1.25)
    m = (F > .9) & (Y < w * .35 + (noise(5, 3, 44) - .5) * 4)
    if not m.any(): return L.image()
    temp = T / np.maximum(F, 1e-6)
    deep = np.clip(ndimage.distance_transform_edt(m) / (w * .9), 0, 1)
    flow = noise(3, 9, 9, 0, ph * 32) - .5
    heat = temp * .66 + deep * .38 - .12 + flow * .5 - fall * .28 + DITH * .07
    # round, wet-looking: lit from above and the left
    hg = ndimage.gaussian_filter(np.sqrt(np.minimum(ndimage.distance_transform_edt(m), 9)), 1); gy, gx = np.gradient(hg)
    lit = np.clip((gx + gy) * 1.6, -1, 1)
    L.paint((ndimage.binary_dilation(m, iterations=4) & ~m) & (DITH > .12), (255, 96, 8), .4)   # its light on the air
    L.paint(m, HOT[np.clip(((heat + lit * .09) * 8.4).astype(int), 0, 8)])
    # a skin of black crust on whatever has cooled, broken by glowing seams
    seam, idx = cells(0, 9, 61, ph); pr = np.random.default_rng(62).random(idx.max() + 1)
    skin = m & (seam > 1.15) & (pr[idx] < .84 - temp * .8 + (1 - deep) * .26 + fall * .5) & (deep < .9)
    L.paint(skin, ROCK[0]); L.paint(skin & (lit > .12), ROCK[1]); L.paint(skin & (lit > .45), ROCK[3]); L.paint(skin & (seam < 2), (150, 26, 6))
    L.paint(m & (lit > .75) & (heat > .55) & (noise(2, 2, 47, 0, ph * 64) > .62), HOT[8])   # wet glints
    outline(L, m, (40, 5, 3))
    return L.image()
def poly(pts):
    S = 4; im = Image.new('L', (W * S, H * S), 0); ImageDraw.Draw(im).polygon([((x + AX) * S, (y + AY) * S) for x, y in pts], fill=255)
    return np.array(im.resize((W, H), Image.BOX)) > 110
def slab(n):
    """a plate of earth broken up on end: dirt and torn grass on its back, glowing where it was torn off"""
    L = Layer(); warp(.13 * n); r = random.Random(200 + n)
    w, h, lean = [(14, 17, -4), (17, 22, 3), (13, 14, -2), (19, 18, 5)][n]
    pts = [(-w, 0), (-w * .9 + lean * .4, -h * .45), (-w * .55 + lean, -h * .72), (-w * .6 + lean, -h * .98), (-w * .15 + lean, -h * .8), (w * .2 + lean, -h), (w * .35 + lean * .7, -h * .62),
           (w * .8 + lean * .4, -h * .55), (w * .7, -h * .22), (w, 1), (w * .62, h * .08), (w * .5, h * .3), (w * .18, h * .14), (-w * .05, h * .34), (-w * .35, h * .1), (-w * .7, h * .24)]
    m = ndimage.map_coordinates(poly(pts).astype(float), [yy + WY * .4, xx + WX * .4], order=1) > .5
    X, Y = xx - AX, yy - AY
    L.paint(m, ROCK[1]); L.paint(m & (X + DITH * 3 < lean * .6 - w * .1), ROCK[2]); L.paint(m & (noise(3, 6, 31 + n) > .68), ROCK[0]); L.paint(m & (noise(5, 4, 33 + n) > .7) & (X < 0), ROCK[3])
    top = m & ~np.roll(m, 3, 0); L.paint(top, (58, 40, 34)); L.paint(top & (noise(2, 2, 35) > .62), (92, 104, 56)); L.paint(m & ~np.roll(m, 1, 0), (150, 110, 84))
    side = m & ~np.roll(m, 1, 1) & (Y > -h * .7); L.paint(side, (236, 112, 40))
    cr = tongue([(w * .1 + lean, -h * .8, .6), (-w * .2, -h * .45, .8), (w * .15, -h * .2, .7), (-w * .1, 2, 1)]) & m; L.paint(cr, ORANGE); L.paint(cr & (Y > -h * .3), GOLD)
    ragged = Y + (noise(4, 3, 37 + n) - .5) * 16 + DITH * 3   # torn off unevenly, glowing where it was
    L.paint(m & (ragged > 0), CRUST); L.paint(m & (ragged > 4), ORANGE); L.paint(m & (ragged > 8), GOLD)
    outline(L, m)
    return L.image()
def bomb(n):
    """a lump of lava tumbling: black crust, the fire showing through its cracks"""
    L = Layer(); warp(n / 8); r = random.Random(300 + n % 2); R = 5.2 if n < 4 else 3.4; a0 = (n % 4) * 1.5708
    pts = [(math.cos(a0 + i * .785) * R * r.uniform(.55, 1.55), -20 + math.sin(a0 + i * .785) * R * r.uniform(.5, 1.1)) for i in range(8)]
    m = poly(pts); X, Y = xx - AX, yy - AY + 20
    L.paint(m, ROCK[1]); L.paint(m & (X + Y < -2), ROCK[3]); L.paint(m & (X + Y > 2), ROCK[0])
    c, sn = math.cos(a0), math.sin(a0); u = X * c + Y * sn; v = Y * c - X * sn
    crack = m & ((np.abs(v - np.sin(u * 1.3) * 1.3) < .8) | (np.abs(u - 1 - np.sin(v * 1.6)) < .65))
    L.paint(crack, HOT[5]); L.paint(crack & (np.hypot(X, Y) < R * .5), HOT[7]); L.paint(m & ~np.roll(m, -1, 0), HOT[4])
    outline(L, m, (40, 5, 3))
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
    rows = [[geyser(s, (i + 1) / 4, 0, i / 10) for i in range(4)] + [geyser(s, 1, 0, i / 10) for i in range(10)] + [geyser(s, 1, (i + 1) / 4.5, (i % 10) / 10) for i in range(4)] for s in range(3)]
    rows.append([slab(n) for n in range(4)]); rows.append([smoke(n) for n in range(8)]); rows.append([bomb(n) for n in range(8)])
    sheet = Image.new('RGBA', (W * 18, H * len(rows)))
    for j, row in enumerate(rows):
        for i, im in enumerate(row): sheet.paste(im, (i * W, j * H))
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fx')
    os.makedirs(out, exist_ok=True); sheet.save(os.path.join(out, 'magu-fissure.png'), optimize=True)

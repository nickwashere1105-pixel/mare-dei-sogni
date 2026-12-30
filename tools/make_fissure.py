# python3 tools/make_fissure.py — paints fx/magu-fissure.png, the pictures of the awakened Magu Magu no Mi's Z, Splitting Earth (the look Nick picked). Needs numpy, scipy, pillow.
# Frames of 96 x 128 game pixels, the foot (where it stands on the ground) at (48, 112).
# Rows 0-2: a fountain of lava, small, middling and great: 4 columns bursting up, 10 pouring (a loop), 4 dying down.
# Row 3: four broken slabs of earth. Row 4: eight drawings of a billowing smoke. Row 5: tumbling lumps of lava, big (0-3) and small (4-7).
# Row 6: a volcano: 0-5 rising, 6-11 pouring, 12-13 cooling.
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
def volcano(grow, ph, cold=0., seed=5, big=1.):
    """a cone of black rock seen from above and in front, like the island: ridges with a lit side and a shaded one, a crater full of lava,
    streams of it running down and lying round the foot. A height field, drawn row by row from the back."""
    R, Hh = 37 * (.55 + .45 * grow) * big, 46 * grow * big
    S = 3 if big == 1 else 2; xs = np.arange(-46 * big, 46 * big + .01, 1 / S); zs = np.arange(-46 * big, 46 * big + .01, 1 / S); X, Z = np.meshgrid(xs, zs)
    rng = np.random.default_rng(seed)
    def vn(sc, k): t = np.random.default_rng(seed * 10 + k).random((64, 64)); return ndimage.map_coordinates(t, [Z / (sc * big ** .8) + 32, X / (sc * big ** .8) + 32], order=1, mode='grid-wrap')
    ang = np.arctan2(Z, X); rr = np.hypot(X, Z)
    ribs = sum(a * np.sin(ang * f + p + vn(14, 1) * 2.2) for f, a, p in ((7, .55, 1.0), (12, .3, 4.0), (19, .15, 2.0)))
    edge = R * (1 + .10 * ribs + (vn(7, 2) - .5) * .3)
    k = np.clip(1 - rr / edge, 0, 1); crater = R * .27
    hgt = Hh * k ** 1.25 / (1 - crater / R) ** 1.25
    hgt = np.minimum(hgt, Hh) + (ribs * 2.6 + (vn(5, 3) - .5) * 6 + (vn(2.2, 4) - .5) * 2.4) * np.clip(k * 3, 0, 1) * grow * big ** .85
    inside = rr < crater * (1 + (vn(4, 5) - .5) * .35)
    hgt = np.where(inside, Hh * .86, hgt); hgt = np.where(rr < edge, np.maximum(hgt, .2), 0)
    gz, gx = np.gradient(hgt, 1 / S); nx, ny, nz_ = -gx, 1.0, -gz; L_ = np.sqrt(nx * nx + ny * ny + nz_ * nz_)
    light = np.clip((nx * -.72 + ny * .55 + nz_ * .25) / L_, 0, 1)
    # streams of lava down the gullies
    lav = np.zeros_like(X)
    for i, a0 in enumerate((1.25, 2.35, .35, 3.6, 5.6)):
        a = a0 + np.sin(rr * .23 / big + i * 2) * .17 + (vn(6, 7) - .5) * .35
        dd = np.abs(np.angle(np.exp(1j * (ang - a)))) * rr
        wid = (1.2 + rr / R * 1.9) * big ** .8
        lav = np.maximum(lav, np.clip(1 - dd / wid, 0, 1) * (rr < edge * (1.06 if i < 2 else .9)) * (rr > crater * .7))
    pool = (rr >= edge * .93) & (rr < R * (1.12 + (vn(8, 8) - .5) * .5)) & (np.sin(ang * 2 + 1.3) + vn(9, 9) > .55)
    flow = np.sin(rr * (.7 if big == 1 else .35) - ph * 6.283 + vn(3, 10) * 4) * .5 + .5
    pix = np.zeros((H, W), int) - 1; code = np.zeros((H, W)); lt = np.zeros((H, W)); ht = np.zeros((H, W)); depth = np.zeros((H, W))
    for zi in range(len(zs)):          # back to front: nearer ground is painted over what is behind
        sx = np.round(AX + X[zi]).astype(int); base = AY - 6 + Z[zi, 0] * .48
        top = np.round(base - hgt[zi]).astype(int)
        for xi in np.nonzero((rr[zi] < edge[zi]) | pool[zi])[0]:
            x = sx[xi]
            if not 0 <= x < W: continue
            y0 = max(0, top[xi]); y1 = min(H - 1, int(base))
            if y1 < y0: y1 = y0
            c = 2 if inside[zi, xi] else 1 if lav[zi, xi] > .05 else 3 if pool[zi, xi] else 0
            pix[y0:y1 + 1, x] = 1; code[y0:y1 + 1, x] = c; lt[y0:y1 + 1, x] = light[zi, xi]; depth[y0:y1 + 1, x] = zi
            ht[y0:y1 + 1, x] = (lav[zi, xi] * .55 + flow[zi, xi] * .45) if c in (1, 3) else flow[zi, xi] if c == 2 else 0
    L = Layer(); m = pix > 0
    ROCKS = np.array([(18, 8, 10), (34, 15, 14), (54, 25, 20), (80, 40, 28), (112, 62, 42), (146, 92, 64)])
    grain = noise(1.6, 2.2, 71) - .5
    L.paint(m, ROCKS[np.clip(((lt + grain * .28 + DITH * .1) * 6.2 - .6).astype(int), 0, 5)])
    crack = m & (code == 0) & (np.abs(noise(4, 7, 72) - .5) < .035); L.paint(crack, ROCKS[0]); L.paint(np.roll(crack, 1, 1) & m & (code == 0), ROCKS[4])
    heat = ht - cold * 1.1 + DITH * .08
    for c, lo in ((1, .30), (3, .34), (2, .62)):
        q = m & (code == c)
        L.paint(q, HOT[np.clip(((lo + heat * .55) * 8).astype(int), 0, 8)] if cold < .9 else ROCKS[1])
        if c != 2: L.paint(q & (noise(2.6, 3.2, 73, 0, ph * 32) > .72 - cold * .4), ROCKS[1])
    apron = m & (np.hypot((xx - AX) / R, (yy - (AY - 6)) / (R * .48)) + (noise(3, 2.4, 81) - .5) * .55 + DITH * .25 > .80) & (yy > AY - 14 * big) & (code != 1) & (big == 1)
    SOIL = np.array([(30, 13, 9), (52, 28, 16), (76, 44, 24), (104, 66, 34)])
    L.paint(apron, SOIL[np.clip((noise(2.4, 1.8, 82) * 4 + DITH).astype(int), 0, 3)])
    L.a[m & (np.hypot((xx - AX) / R, (yy - (AY - 6)) / (R * .48)) + (noise(2.6, 2, 83) - .5) * .8 + DITH * .5 > 1.0) & (yy > AY - 10 * big) & (big == 1)] = 0
    L.a[m & (big > 1) & (yy - (AY - 6) + (noise(6, 5, 84) - .5) * 30 + DITH * 8 > R * .48 * .86)] = 0
    lipm = m & (code == 2) & (np.roll(code, 1, 0) != 2); L.paint(lipm, ROCKS[0])
    fr = m & (code == 0) & (np.roll(code, 2, 0) == 2) & (cold < .5); L.paint(fr, (255, 150, 30))
    jump = m & (np.roll(depth, 1, 0) < depth - 7) & np.roll(m, 1, 0); L.paint(jump & (code == 0), ROCKS[5])
    L.paint(ndimage.binary_dilation(m & (yy < AY - 12 * big)) & ~m, (30, 6, 5))
    if cold < .5: L.paint((ndimage.binary_dilation(m, iterations=4) & ~ndimage.binary_dilation(m)) & (DITH > .1) & (yy > AY - 14 * big), (255, 96, 8), .34)
    # rubble at its foot
    r = random.Random(seed * 7)
    for i in range(14):
        a = r.uniform(0, 6.283); d = R * r.uniform(1.0, 1.25); x, y = math.cos(a) * d, -6 + math.sin(a) * d * .48; sz = r.uniform(1.2, 2.8) * grow * big ** .8
        q = poly([(x - sz, y), (x - sz * .4, y - sz * 1.2), (x + sz * .7, y - sz * .8), (x + sz, y + sz * .3)])
        if q.any(): outline(L, q, (30, 6, 5)); L.paint(q, ROCKS[2]); L.paint(q & ~np.roll(q, 1, 0), ROCKS[4])
    return L.image()
def mountain():
    """the one that takes the whole island (C awake): the same cone several times the size. 0-5 rising, 6-11 pouring, 12-13 going cold. Written to fx/magu-mountain.png, 4 across."""
    global W, H, AX, AY, yy, xx, DITH
    keep = (W, H, AX, AY, yy, xx, DITH)
    W, H, AX, AY = 384, 288, 192, 214
    yy, xx = np.mgrid[0:H, 0:W].astype(float); DITH = B4[yy.astype(int) % 4, xx.astype(int) % 4] - .5
    frames = [volcano((i + 1) / 6, i / 6, big=3.5) for i in range(6)] + [volcano(1, i / 6, big=3.5) for i in range(6)] + [volcano(1, 0, .55, big=3.5), volcano(1, 0, 1, big=3.5)]
    sheet = Image.new('RGBA', (W * 4, H * 4), (0, 0, 0, 0))
    for i, f in enumerate(frames): sheet.paste(f, ((i % 4) * W, (i // 4) * H))
    sheet.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fx', 'magu-mountain.png'))
    W, H, AX, AY, yy, xx, DITH = keep
def title():
    """the name of the move in big slanted katakana, as on the cards. Needs a Japanese font (Noto Sans JP 900): TITLE_FONT=/path/to.ttf. Written to fx/magu-daikazan.png"""
    from PIL import ImageFont
    font = os.environ.get('TITLE_FONT')
    if not font: return
    text, size = 'ダイカザン', 66; f = ImageFont.truetype(font, size); l, t, r, b = f.getbbox(text); w, h = r - l + 100, b - t + 76
    im = Image.new('L', (w, h), 0); ImageDraw.Draw(im).text((50 - l, 38 - t), text, font=f, fill=255)
    im = im.transform((w, h), Image.AFFINE, (1, .26, -.26 * h / 2, 0, 1, 0), Image.BILINEAR).rotate(5, Image.BILINEAR)
    m = np.array(im) > 120; y, x = np.mgrid[0:h, 0:w]; d = B4[y % 4, x % 4] - .5
    out = ndimage.binary_dilation(m, iterations=4); ext = np.zeros_like(m)
    for k in range(1, 9): ext |= np.roll(np.roll(out, k, 0), k // 2, 1)
    a = np.zeros((h, w, 4), np.uint8)
    def put(q, c): a[q] = (*c, 255)
    rr = random.Random(5)
    for i in range(44):
        an = rr.uniform(0, 6.283); r0 = rr.uniform(.8, .98); r1 = r0 + rr.uniform(.1, .3); wd = rr.uniform(2, 5)
        ca, sa = math.cos(an), math.sin(an); p0 = (w / 2 + ca * w * .5 * r0, h / 2 + sa * h * .5 * r0); p1 = (w / 2 + ca * w * .5 * r1, h / 2 + sa * h * .5 * r1)
        sp = Image.new('L', (w, h), 0); ImageDraw.Draw(sp).polygon([(p0[0] - sa * wd, p0[1] + ca * wd), p1, (p0[0] + sa * wd, p0[1] - ca * wd)], fill=255); put(np.array(sp) > 120, (255, 196, 46) if i % 3 else (255, 255, 255))
    put(ndimage.binary_dilation(ext, iterations=2), (12, 2, 2)); put(ext, (128, 16, 6)); put(out, (14, 3, 3))
    pal = np.array([(255, 253, 224), (255, 232, 110), (255, 168, 28), (246, 90, 8), (184, 30, 4)])
    band = np.clip((np.clip((y - (h / 2 - size * .55)) / (size * 1.1), 0, 1) * 5 + d * .9).astype(int), 0, 4)
    a[m] = np.concatenate([pal[band], np.full((h, w, 1), 255)], axis=2)[m]
    put(m & ~np.roll(m, 2, 0), (255, 255, 255)); put(m & ~np.roll(m, -2, 0), (120, 14, 4))
    Image.fromarray(a).save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fx', 'magu-daikazan.png'))
if __name__ == '__main__':
    rows = [[geyser(s, (i + 1) / 4, 0, i / 10) for i in range(4)] + [geyser(s, 1, 0, i / 10) for i in range(10)] + [geyser(s, 1, (i + 1) / 4.5, (i % 10) / 10) for i in range(4)] for s in range(3)]
    rows.append([slab(n) for n in range(4)]); rows.append([smoke(n) for n in range(8)]); rows.append([bomb(n) for n in range(8)])
    # row 6: the volcano, 0-5 pushing up out of the ground, 6-11 pouring (a loop), 12-13 going cold
    rows.append([volcano((i + 1) / 6, i / 6) for i in range(6)] + [volcano(1, i / 6) for i in range(6)] + [volcano(1, 0, .55), volcano(1, 0, 1)])
    sheet = Image.new('RGBA', (W * 18, H * len(rows)))
    for j, row in enumerate(rows):
        for i, im in enumerate(row): sheet.paste(im, (i * W, j * H))
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fx')
    os.makedirs(out, exist_ok=True); sheet.save(os.path.join(out, 'magu-fissure.png'), optimize=True)
    mountain(); title()

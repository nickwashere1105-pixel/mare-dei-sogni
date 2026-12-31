#!/usr/bin/env python3
# The Magnet awakening's finisher, Punk Rotten: the spiked skull and its two spiked wheel fists. Modelled in 3D and
# rendered at the game's art size (one pixel here is one art pixel): own drawing, shaped after the picture Nick sent.
# Every part of it is a piece of junk of its own, so the game can fly each one in and let each one fall.
#   python3 tools/make_rotten.py            writes fx/jiki-rotten-parts.png and .json
#   python3 tools/make_rotten.py NAME.ttf   also writes the name, fx/jiki-rotten-name.png (a Japanese font is needed)
import contextlib, json, math, os, random, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

FX = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fx')
EDGE = (18, 12, 34)

def ramp(*hexes):
    return np.array([[int(h[i:i + 2], 16) for i in (0, 2, 4)] for h in hexes], float)

# each metal, darkest to brightest
MATS = [
    ramp('1b1730', '2c2846', '403c60', '57547e', '77759e', '9c9cc4'),   # 0 iron
    ramp('2c2a4a', '474870', '656a96', '8a92ba', 'b4bedc', 'e6ecff'),   # 1 steel
    ramp('4c4878', '7a78a8', 'a8aacf', 'cfd2ee', 'eceefc', 'ffffff'),   # 2 spike
    ramp('5a4a80', '8a7cac', 'b9aed2', 'ded7ec', 'f4f0fb', 'ffffff'),   # 3 bone
    ramp('3c2028', '6a4224', '9a6a28', 'c99a38', 'ecc85a', 'fff0a8'),   # 4 gold
    ramp('2e1430', '5c2430', '8c3c2c', 'bc5e2c', 'e48a3c', 'ffc070'),   # 5 bronze
    ramp('240a26', '460f30', '6e1a3a', '982c40', 'c4484c', 'ee7c70'),   # 6 crimson
    ramp('0c0818', '120c22', '18102c', '1e1436', '241a40', '2c204c'),   # 7 hollow
    ramp('5a28c0', '7c48e8', 'a070ff', 'c4a4ff', 'e6d8ff', 'ffffff'),   # 8 glow
    ramp('1e1022', '341a24', '4e2a28', '6e4030', '8e5a3c', 'b07c50'),   # 9 wood
    ramp('2a2030', '4a3c2c', '6e602c', '968a34', 'c2b648', 'eee480'),   # 10 brass gone green
    ramp('0e0a1a', '161226', '1f1a34', '2b2646', '3b365c', '524c78'),   # 11 black iron
]
IRON, STEEL, SPIKE, BONE, GOLD, BRONZE, CRIMSON, HOLLOW, GLOW, WOOD, OLIVE, BLACK = range(12)
LIGHT = np.array([-.5, .62, .6]); LIGHT /= np.linalg.norm(LIGHT)

def unit(v):
    v = np.array(v, float)
    return v / (np.linalg.norm(v) or 1)

def turn(yaw=0, pitch=0, roll=0):
    cy, sy, cp, sp, cr, sr = math.cos(yaw), math.sin(yaw), math.cos(pitch), math.sin(pitch), math.cos(roll), math.sin(roll)
    Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    X = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]])
    Z = np.array([[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]])
    return X @ Y @ Z

class Scene:
    """orthographic, x right, y up, z towards the eye. Each piece of junk is drawn on its own"""
    def __init__(self, w, h, cx, cy, view):
        self.w, self.h, self.cx, self.cy, self.view = w, h, cx, cy, view
        self.parts = {}   # piece -> its triangles, or its ready-made pixels
        self.count = 0
        self.held = None
        self.tag, self.tags = 0, {}   # how the game moves a piece: 1 the fist's wheel, 2 the ship's wheel, 3 the cog, 4 the hoop, 5 the mane

    def tri(self, P, N, mat, pid):
        V = P @ self.view.T
        Nv = N @ self.view.T
        self.parts.setdefault(pid, []).append((np.stack([V[:, 0] + self.cx, self.cy - V[:, 1], V[:, 2]], 1), Nv, mat))

    def new(self):
        if self.held:
            return self.held
        self.count += 1
        self.tags[self.count] = self.tag
        return self.count

    @contextlib.contextmanager
    def one(self):
        """everything drawn inside is one piece"""
        was = self.held
        self.held = was or self.new()
        try:
            yield self.held
        finally:
            self.held = was

    def face(self, pts, mat, pid, n=None):
        pts = [np.array(p, float) for p in pts]
        if n is None:
            n = unit(np.cross(pts[1] - pts[0], pts[2] - pts[0]))
        for i in range(1, len(pts) - 1):
            self.tri(np.array([pts[0], pts[i], pts[i + 1]]), np.array([n, n, n]), mat, pid)

    # a box with its edges cut off, so every edge catches the light
    def box(self, c, size, mat, R=None, bevel=2.0):
        R = np.eye(3) if R is None else R
        c = np.array(c, float)
        h = np.array(size, float) / 2
        b = min(bevel, h.min() * .6)
        pid = self.new()
        def P(s, inset):
            v = [s[i] * (h[i] - (b if i != inset else 0)) for i in range(3)]
            return c + R @ np.array(v)
        for ax in range(3):
            o = [i for i in range(3) if i != ax]
            for sg in (-1, 1):
                pts = []
                for u, v in [(-1, -1), (1, -1), (1, 1), (-1, 1)]:
                    s = [0, 0, 0]; s[ax] = sg; s[o[0]] = u; s[o[1]] = v
                    pts.append(P(s, ax))
                n = R @ np.eye(3)[ax] * sg
                self.face(pts, mat, pid, n)
        for ax in range(3):   # the cut edges run along ax
            o = [i for i in range(3) if i != ax]
            for u in (-1, 1):
                for v in (-1, 1):
                    s = [0, 0, 0]; s[o[0]] = u; s[o[1]] = v
                    s1, s2 = list(s), list(s); s1[ax] = -1; s2[ax] = 1
                    n = [0, 0, 0]; n[o[0]] = u; n[o[1]] = v
                    self.face([P(s1, o[0]), P(s2, o[0]), P(s2, o[1]), P(s1, o[1])], mat, pid, R @ unit(n))

    def cyl(self, a, b, r0, r1, mat, n=18, caps=True, pid=None):
        a, b = np.array(a, float), np.array(b, float)
        axis = unit(b - a)
        u = unit(np.cross(axis, [0, 0, 1] if abs(axis[2]) < .9 else [0, 1, 0]))
        v = np.cross(axis, u)
        pid = pid or self.new()
        slope = (r0 - r1) / (np.linalg.norm(b - a) or 1)
        ring = lambda i: u * math.cos(i / n * math.tau) + v * math.sin(i / n * math.tau)
        for i in range(n):
            d0, d1 = ring(i), ring(i + 1)
            n0, n1 = unit(d0 + axis * slope), unit(d1 + axis * slope)
            p0, p1, q0, q1 = a + d0 * r0, a + d1 * r0, b + d0 * r1, b + d1 * r1
            self.tri(np.array([p0, p1, q1]), np.array([n0, n1, n1]), mat, pid)
            if r1 > .01:
                self.tri(np.array([p0, q1, q0]), np.array([n0, n1, n0]), mat, pid)
        if caps:
            self.face([a + ring(i) * r0 for i in range(n)], mat, pid, -axis)
            if r1 > .01:
                self.face([b + ring(i) * r1 for i in range(n)], mat, pid, axis)

    def spike(self, a, d, length, r, mat=SPIKE, collar=IRON):
        a, d = np.array(a, float), unit(d)
        self.cyl(a, a + d * length, r, 0, mat, 10, False)
        if collar is not None:
            self.cyl(a - d * 1.5, a + d * 4, r * 1.3, r * 1.15, collar, 12)

    def torus(self, c, R, r, mat, M=None, a0=0, a1=math.tau, nu=56, nv=10, squash=1.0):
        k = 1 if self.held else max(1, round((a1 - a0) * R / 34))
        if k > 1:
            for i in range(k):
                self.torus(c, R, r, mat, M, a0 + (a1 - a0) * i / k, a0 + (a1 - a0) * (i + .93) / k, max(4, nu // k), nv)
            return
        M = np.eye(3) if M is None else M
        c = np.array(c, float)
        pid = self.new()
        def at(u, v):
            d = np.array([math.cos(u), math.sin(u), 0])
            nrm = d * math.cos(v) + np.array([0, 0, 1.0]) * math.sin(v)
            return c + M @ (d * R + nrm * r), M @ nrm
        for i in range(nu):
            u0, u1 = a0 + (a1 - a0) * i / nu, a0 + (a1 - a0) * (i + 1) / nu
            for j in range(nv):
                v0, v1 = j / nv * math.tau, (j + 1) / nv * math.tau
                q = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]
                for k in ((0, 1, 2), (0, 2, 3)):
                    self.tri(np.array([q[i_][0] for i_ in k]), np.array([q[i_][1] for i_ in k]), mat, pid)

    def march_ball(self, c, r, mat):
        c = np.array(c, float)
        pid = self.new()
        n, m = 14, 9
        at = lambda i, j: np.array([math.sin(j / m * math.pi) * math.cos(i / n * math.tau), math.cos(j / m * math.pi), math.sin(j / m * math.pi) * math.sin(i / n * math.tau)])
        for i in range(n):
            for j in range(m):
                q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
                for k in ((0, 1, 2), (0, 2, 3)):
                    self.tri(np.array([c + q[t] * r for t in k]), np.array([q[t] for t in k]), mat, pid)

    def march(self, sdf, centre, reach, paint, plates=1):
        """a smooth solid given by its distance field, cut into plates like a skin of scrap"""
        inv = self.view.T   # orthonormal
        cv = self.view @ np.array(centre, float)
        x0, x1 = max(0, int(self.cx + cv[0] - reach)), min(self.w, int(self.cx + cv[0] + reach))
        y0, y1 = max(0, int(self.cy - cv[1] - reach)), min(self.h, int(self.cy - cv[1] + reach))
        gx, gy = np.meshgrid(np.arange(x0, x1) + .5 - self.cx, self.cy - (np.arange(y0, y1) + .5))
        t = np.full(gx.shape, cv[2] + reach)
        hit = np.zeros(gx.shape, bool)
        for _ in range(130):
            p = np.stack([gx, gy, t], -1) @ self.view
            d = sdf(p)
            hit |= d < .12
            t = np.where(hit | (t < cv[2] - reach), t, t - np.maximum(d * .7, .1))
        p = np.stack([gx, gy, t], -1) @ self.view
        e = .35
        nrm = np.stack([sdf(p + np.eye(3)[i] * e) - sdf(p - np.eye(3)[i] * e) for i in range(3)], -1)
        nrm /= np.maximum(np.linalg.norm(nrm, axis=-1, keepdims=True), 1e-9)
        nv = nrm @ self.view.T
        mats = paint(p)
        ys, xs = np.nonzero(hit)
        if not len(ys):
            return
        r = random.Random(int(len(ys)))
        # seeds spread well apart; square-ish cells make them read as cut sheet metal
        seeds = [(ys[0], xs[0])]
        while len(seeds) < plates:
            far = max(((ys[i], xs[i]) for i in r.sample(range(len(ys)), min(160, len(ys)))), key=lambda q: min(max(abs(q[0] - a), abs(q[1] - b)) for a, b in seeds))
            seeds.append(far)
        cell = np.argmin(np.stack([np.maximum(np.abs(ys - a), np.abs(xs - b)) * .7 + (np.abs(ys - a) + np.abs(xs - b)) * .3 for a, b in seeds]), 0)
        for k in range(len(seeds)):
            sel = cell == k
            if not sel.any():
                continue
            self.parts[self.new()] = [('pixels', ys[sel] + y0, xs[sel] + x0, t[ys[sel], xs[sel]], nv[ys[sel], xs[sel]], mats[ys[sel], xs[sel]])]

    def raster(self, items):
        h, w = self.h, self.w
        z = np.full((h, w), -1e9)
        nm = np.zeros((h, w, 3))
        m = np.full((h, w), -1)
        plate = False
        for item in items:
            if isinstance(item[0], str):
                _, ys, xs, zz, nn, mm = item
                win = zz > z[ys, xs]
                z[ys[win], xs[win]] = zz[win]
                nm[ys[win], xs[win]] = nn[win]
                m[ys[win], xs[win]] = mm[win]
                plate = True
                continue
            V, Nv, mat = item
            X, Y, Z = V[:, 0], V[:, 1], V[:, 2]
            x0, x1 = max(0, int(X.min())), min(w - 1, int(math.ceil(X.max())))
            y0, y1 = max(0, int(Y.min())), min(h - 1, int(math.ceil(Y.max())))
            det = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2])
            if x1 < x0 or y1 < y0 or abs(det) < 1e-6:
                continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
            a = ((Y[1] - Y[2]) * (gx - X[2]) + (X[2] - X[1]) * (gy - Y[2])) / det
            b = ((Y[2] - Y[0]) * (gx - X[2]) + (X[0] - X[2]) * (gy - Y[2])) / det
            c = 1 - a - b
            depth = a * Z[0] + b * Z[1] + c * Z[2]
            S = (slice(y0, y1 + 1), slice(x0, x1 + 1))
            win = (a >= -1e-4) & (b >= -1e-4) & (c >= -1e-4) & (depth > z[S])
            nn = a[..., None] * Nv[0] + b[..., None] * Nv[1] + c[..., None] * Nv[2]
            z[S][win] = depth[win]
            nm[S][win] = nn[win]
            m[S][win] = mat
        return z, nm, m, plate

    def piece(self, items):
        """one piece as flat pixel art: a few clear tones, a lit edge and its own dark line. Returns (depth, x, y, picture)"""
        z, nm, m, plate = self.raster(items)
        on = m >= 0
        if on.sum() < 3:
            return None
        ys, xs = np.nonzero(on)
        y0, y1, x0, x1 = max(0, ys.min() - 1), min(self.h, ys.max() + 2), max(0, xs.min() - 1), min(self.w, xs.max() + 2)
        on, m, nm = on[y0:y1, x0:x1], m[y0:y1, x0:x1], nm[y0:y1, x0:x1]
        n = nm / np.maximum(np.linalg.norm(nm, axis=-1, keepdims=True), 1e-9)
        lam = n @ LIGHT
        tone = np.select([lam < .2, lam < .55, lam < .9], [1, 2, 3], 4)
        inside = lambda dy, dx: np.roll(np.roll(np.pad(on, 1), dy, 0), dx, 1)[1:-1, 1:-1]
        lit = on & ~(inside(1, 0) & inside(0, 1))     # nothing above or to the left of it
        low = on & ~(inside(-1, 0) & inside(0, -1))
        if plate:
            tone = np.where(lit, tone + 1, tone)
            tone = np.where(low & ~lit, tone - 1, tone)
        else:
            tone = np.where(lit & (tone >= 2), tone + 1, tone)
        tone = np.clip(tone, 0, 5)
        rgb = np.zeros(on.shape + (3,))
        for i, mat in enumerate(MATS):
            sel = m == i
            rgb[sel] = mat[tone[sel]]
        if (plate and on.sum() > 60) or on.sum() > 220:   # two rivets
            py, px = np.nonzero(on & inside(2, 0) & inside(-2, 0) & inside(0, 2) & inside(0, -2) & (m != HOLLOW))
            if len(py):
                for k in (np.argmin(py + px), np.argmax(py + px)):
                    rgb[py[k], px[k]] = rgb[py[k], px[k]] * .45
        out = np.zeros(on.shape + (4,), np.uint8)
        out[..., :3] = np.clip(rgb, 0, 255)
        out[on, 3] = 255
        grown = np.array(Image.fromarray((on * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0
        edge = grown & ~on
        if edge.any():
            main = np.bincount(m[on]).argmax()
            out[edge] = tuple((MATS[main][0] * .55).astype(int)) + (255,)
        return (float(np.median(z[y0:y1, x0:x1][on])), int(x0), int(y0), Image.fromarray(out))

    def pieces(self):
        """every piece, the farthest first"""
        out = [(self.piece(v), self.tags.get(k, 0)) for k, v in self.parts.items()]
        return sorted((p + (tag,) for p, tag in out if p), key=lambda p: p[0])

def hub(S, name, c, e1=(1, 0, 0), e2=(0, 1, 0)):
    """the middle of something that turns, and where its two flat directions point on the picture"""
    v, a, b = S.view @ np.array(c, float), S.view @ np.array(e1, float), S.view @ np.array(e2, float)
    HUBS[name] = [round(float(n), 3) for n in (S.cx + v[0], S.cy - v[1], a[0], -a[1], b[0], -b[1])]
HUBS = {}

# ---------- distance fields ----------
def ellip(p, c, r):
    q = (p - c) / r
    k = np.linalg.norm(q, axis=-1)
    return (k - 1) * min(r)

def rbox(p, c, h, rad):
    q = np.abs(p - c) - (np.array(h) - rad)
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - rad

def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)

def seg3(p, a, b):
    a, b = np.array(a, float), np.array(b, float)
    pa, ba = p - a, b - a
    t = np.clip((pa @ ba) / (ba @ ba), 0, 1)
    return np.linalg.norm(pa - ba * t[..., None], axis=-1)

def seg(p, a, b):
    a, b = np.array(a, float), np.array(b, float)
    pa, ba = p[..., :2] - a, b - a
    t = np.clip((pa @ ba) / (ba @ ba), 0, 1)
    return np.linalg.norm(pa - ba * t[..., None], axis=-1)

# ---------- the skull and everything behind it ----------
SKULL = (360, 310, 180, 168)
EYES = []

def band(S, c, R, width, thick, mat, M, n=64, a0=0, a1=math.tau):
    """a flat hoop: wide, thin, made of plates set edge to edge"""
    if not S.held and a1 - a0 > 1:
        k = 14
        for i in range(k):
            band(S, c, R, width, thick, mat, M, 5, a0 + (a1 - a0) * i / k, a0 + (a1 - a0) * (i + .92) / k)
        return
    pid = S.new()
    c = np.array(c, float)
    def at(a, dr, dw):   # round the hoop, out from it, across it
        return c + M @ np.array([math.cos(a) * (R + dr), dw, math.sin(a) * (R + dr)])
    for i in range(n):
        u, v = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n
        for dr, sg in ((thick / 2, 1), (-thick / 2, -1)):
            nu, nv = M @ np.array([math.cos(u), 0, math.sin(u)]) * sg, M @ np.array([math.cos(v), 0, math.sin(v)]) * sg
            q = [at(u, dr, -width / 2), at(v, dr, -width / 2), at(v, dr, width / 2), at(u, dr, width / 2)]
            S.tri(np.array([q[0], q[1], q[2]]), np.array([nu, nv, nv]), mat, pid)
            S.tri(np.array([q[0], q[2], q[3]]), np.array([nu, nv, nu]), mat, pid)
        for dw, sg in ((width / 2, 1), (-width / 2, -1)):
            S.face([at(u, -thick / 2, dw), at(v, -thick / 2, dw), at(v, thick / 2, dw), at(u, thick / 2, dw)], mat, pid, M @ np.array([0, sg, 0]))

def skull():
    S = Scene(*SKULL, turn(pitch=.16))
    r = random.Random(7)
    # a thicket of dark machinery at the very back
    for i in range(150):
        x, y = r.uniform(-84, 84), r.uniform(-40, 74)
        if (x / 90) ** 2 + ((y - 14) / 64) ** 2 > 1:
            continue
        mat = r.choice([BLACK, BLACK, IRON, IRON, STEEL])
        S.box((x, y, -62 + r.uniform(-6, 6)), (r.randint(7, 20), r.randint(5, 16), r.randint(6, 12)), mat, turn(roll=r.choice([0, 0, .5, -.5, math.pi / 2])), 1.5)
        if i % 9 == 0:
            S.spike((x, y, -56), (x, y - 14, 10), 20, 3.5, STEEL, None)
    # junk anyone would know, caught up in it: cogs, anchors, cannon
    for x, y, rad, mat in [(-66, -30, 13, GOLD), (68, -26, 12, STEEL), (-40, 62, 10, BRONZE), (44, 66, 9, IRON), (0, -54, 14, IRON)]:
        with S.one():
            S.cyl((x, y, -54), (x, y, -48), rad, rad, mat, 14)
            for k in range(8):
                a = k / 8 * math.tau
                S.box((x + math.cos(a) * rad, y + math.sin(a) * rad, -51), (6, 5, 6), mat, turn(roll=a), 1)
            S.cyl((x, y, -48), (x, y, -46), rad * .35, rad * .35, BLACK, 10)
    for x, y, lean in [(-84, -38, .7), (86, -34, -.7)]:
        M = turn(roll=lean)
        at = lambda px, py: np.array([x, y, -38.0]) + M @ np.array([px, py, 0])
        with S.one():
            S.cyl(at(0, -20), at(0, 22), 3.6, 3.6, STEEL, 10)
            S.torus(at(0, 27), 6, 2.4, STEEL, M)
            S.cyl(at(-11, 13), at(11, 13), 3, 3, STEEL, 8)
            S.torus(at(0, -5), 18, 3.6, STEEL, M, a0=math.radians(200), a1=math.radians(340), nu=20)
            for e in (-1, 1):
                S.spike(at(e * 17, -12), M @ np.array([e * .5, 1, 0]), 11, 5, STEEL, None)
    for sx in (-1, 1):
        a, d = np.array([sx * 40.0, -34, -46]), unit([sx * 1, -.55, .25])
        with S.one():
            S.cyl(a, a + d * 44, 11, 8.5, BLACK, 16)
            S.cyl(a + d * 40, a + d * 47, 11, 11, IRON, 16)
            S.cyl(a + d * 12, a + d * 16, 12, 12, BRONZE, 16)
            S.cyl(a + d * 47, a + d * 48, 6, 6, HOLLOW, 12)
    S.tag = 2
    hub(S, 'ship', (0, -4, -43))
    # the great ship's wheel of wood, its spokes ending in knobbed handles
    S.torus((0, -4, -44), 92, 8, WOOD, nu=80)
    S.torus((0, -4, -42), 80, 3, WOOD, nu=80)
    for k in range(8):
        a = k / 8 * math.tau + .12 * 0
        if k == 2:
            continue
        d = np.array([math.cos(a), math.sin(a), 0])
        side = np.array([-d[1], d[0], 0])
        o = np.array([0, -4, -44.0])
        S.cyl(o + d * 30, o + d * 122, 6, 5, WOOD, 12)
        S.cyl(o + d * 106, o + d * 111, 8, 8, GOLD, 12)
        S.cyl(o + d * 121 - side * 10, o + d * 121 + side * 10, 5.5, 5.5, WOOD, 12)
        for e in (-1, 1):
            S.march_ball(o + d * 121 + side * e * 11, 7, WOOD)
    S.tag = 0
    # two tall towers of iron standing out of it, one gilded and one red
    for sx, mat, lean in ((-1, GOLD, .24), (1, CRIMSON, -.24)):
        M = turn(roll=lean)
        base = np.array([sx * 58, 30, -46.0])
        for k, (w, h, up) in enumerate([(30, 26, 14), (24, 30, 42), (19, 24, 68), (13, 14, 86)]):
            S.box(base + M @ np.array([0, up, 0]), (w, h, 18), mat, M, 2.5)
            S.box(base + M @ np.array([0, up, 10]), (w * .45, h * .6, 3), BLACK, M, 1)
            S.box(base + M @ np.array([0, up + h / 2, 3]), (w + 6, 4, 20), IRON if k % 2 else mat, M, 1)
        S.spike(base + M @ np.array([0, 92, 0]), M @ np.array([0, 1, 0]), 22, 6, SPIKE, IRON)
        for k in range(3):
            S.spike(base + M @ np.array([sx * 13, 26 + k * 24, 0]), M @ np.array([sx, .35, 0]), 18, 4.5, STEEL, IRON)
    S.tag = 3
    hub(S, 'cog', (0, -10, -13))
    # a silver cog with blades, hugging the lower half of the head
    S.torus((0, -10, -16), 56, 7, STEEL, nu=72)
    S.torus((0, -10, -12), 45, 4, IRON, nu=72)
    for i in range(18):
        a = i / 18 * math.tau + .09
        d = np.array([math.cos(a), math.sin(a), 0])
        S.box(np.array([0, -10, -12.0]) + d * 50, (16, 7, 8), IRON if i % 2 else STEEL, turn(roll=a), 1.5)
        if d[1] < .5:
            S.spike(np.array([0, -10, -16.0]) + d * 61, d, 30 if i % 2 else 20, 6, SPIKE, IRON)
    S.tag = 5
    # the mane: great white blades bursting from the brow, a long row behind and a short one in front
    for deg, ln, wd in [(90, 108, 15), (68, 100, 14), (112, 100, 14), (46, 90, 13), (134, 90, 13), (24, 72, 11.5), (156, 72, 11.5), (3, 52, 9.5), (177, 52, 9.5)]:
        a = math.radians(deg)
        d = (math.cos(a), math.sin(a), .1)
        S.spike((math.cos(a) * 25, math.sin(a) * 22 + 16, -6), d, ln, wd, SPIKE, IRON)
    for deg, ln, wd in [(79, 64, 10), (101, 64, 10), (57, 62, 10), (123, 62, 10), (36, 52, 9), (144, 52, 9)]:
        a = math.radians(deg)
        d = (math.cos(a) * .9, math.sin(a) * .9, .45)
        S.spike((math.cos(a) * 20, math.sin(a) * 18 + 18, 8), d, ln, wd, SPIKE, IRON)
    S.tag = 0
    # the skull: a round dome, pinched in under the cheeks, running down into a long narrow mouth
    K, mid = 1.18, np.array([0, -6, 12.0])
    def bone(P):
        p = (P - mid) / K + mid
        dome = ellip(p, (0, 6, 8), (34, 33, 29))
        cheek = rbox(p, (0, -15, 16), (27, 11, 17), 9)
        muzzle = rbox(p, (0, -31, 20), (15, 17, 14), 5)
        d = smin(smin(dome, cheek, 7), muzzle, 6)
        for sx in (-1, 1):
            d = np.maximum(d, -ellip(p, (sx * 29, -27, 26), (12, 12, 20)))   # hollow cheeks
            eye = np.maximum(ellip(p, (sx * 13.5, -9, 36), (9.5, 11.5, 15)), p[..., 1] - (-2 + sx * p[..., 0] * .42 - 3))
            d = np.maximum(d, -eye)
        return d * K
    def paint(P):
        p = (P - mid) / K + mid
        m = np.full(p.shape[:-1], BONE)
        x, y, z = p[..., 0], p[..., 1], p[..., 2]
        for sx in (-1, 1):
            eye = np.maximum(ellip(p, (sx * 13.5, -9, 36), (10.5, 12.5, 16)), y - (-2 + sx * x * .42 - 2))
            m[(eye < 0) & (z < 38)] = HOLLOW
        # a nose like an upturned heart
        nose = np.minimum(np.hypot(x - 2.6, y + 23), np.hypot(x + 2.6, y + 23)) < 3.4
        nose |= (np.abs(x) < (y + 29) * .0 + (-18 - y) * -0 + 5.6 - np.abs(y + 21.5) * 1.1)
        m[nose & (z > 14)] = HOLLOW
        # the split running down the right of its brow, forking
        lines = [[(10, 36), (7, 26), (16, 20), (10, 11), (19, 5), (15, -1)], [(16, 20), (27, 23), (31, 18)], [(10, 11), (3, 7), (4, 2)], [(19, 5), (27, 3)], [(7, 26), (0, 23)]]
        d = np.minimum.reduce([seg(p, a, b) for l in lines for a, b in zip(l, l[1:])])
        m[(d < 1.9) & (z > 0)] = HOLLOW
        for k in (-7.5, 0, 7.5):   # the gaps between its front teeth
            m[(np.abs(x - k) < .9) & (y < -33) & (z > 16)] = HOLLOW
        return m
    S.march(bone, (0, -8, 12), 68, paint, 19)
    # its long teeth
    for i in range(5):
        x = -12 + i * 6
        ln = [10, 17, 13, 17, 10][i]
        x, ln, z = x * K, ln * K, 30 - abs(x) * .15
        S.box((x, -54 - ln / 2 + 3, z), (5.8, ln, 6), BONE, None, 1.8)
        S.spike((x, -54 - ln + 4, z), (0, -1, 0), 7, 3, BONE, None)
    # the broad flat hoop of gold, slung slantwise across its brow, bristling
    M = turn(roll=.4) @ turn(pitch=.34)
    c = np.array([0, 57, 2.0])
    S.tag = 4
    hub(S, 'hoop', c, M @ np.array([1, 0, 0]), M @ np.array([0, 0, 1]))
    band(S, c, 68, 12, 5, OLIVE, M)
    for dw in (-6.5, 6.5):
        band(S, c + M @ np.array([0, dw, 0]), 68, 2.4, 7, GOLD, M)
    for i in range(16):
        a = i / 16 * math.tau + .2
        d = M @ np.array([math.cos(a), 0, math.sin(a)])
        S.spike(c + d * 70, d, 22, 5.2, GOLD, None)
        a += math.pi / 16
        d = M @ np.array([math.cos(a), 0, math.sin(a)])
        S.march_ball(c + d * 71, 2.6, IRON)
    S.tag = 0
    # pipes and clamps under the mouth, where the jaw has come away
    for sx in (-1, 1):
        S.box((sx * 33, -56, 4), (20, 15, 18), IRON, turn(roll=sx * .45, yaw=sx * .3), 3)
        S.cyl((sx * 16, -58, 10), (sx * 38, -80, 0), 3.5, 3.5, STEEL, 10)
    S.box((0, -78, 0), (30, 10, 16), BLACK, None, 2)
    for sx in (-7, 7):
        S.cyl((sx, -78, 8), (sx, -94, 9), 3.2, 3.2, BLACK, 10)
    # where its eyes are on the picture, for the game to light them
    del EYES[:]
    for sx in (-1, 1):
        v = S.view @ np.array([sx * 15.5, -13, 32.0])
        EYES.append((round(S.cx + v[0]), round(S.cy - v[1])))
    return S.pieces()

def jaw():
    S = Scene(84, 92, 42, 40, turn(pitch=.16))
    for sx in (-1, 1):
        S.cyl((sx * 8, 40, -4), (sx * 8, 14, -2), 3.2, 3.2, BLACK, 10)
    S.box((0, 16, -4), (22, 14, 14), BLACK, None, 3)
    S.box((0, 7, -2), (30, 6, 14), IRON, None, 2)
    def chin(p):
        d = smin(rbox(p, (0, -9, 6), (19, 13, 12), 5), rbox(p, (0, -27, 8), (13, 11, 11), 7), 6)
        return np.maximum(d, p[..., 1] + 1)
    def paint(p):
        m = np.full(p.shape[:-1], BONE)
        x, y, z = p[..., 0], p[..., 1], p[..., 2]
        for k in (-7.5, 0, 7.5):
            m[(np.abs(x - k) < .9) & (y > -14) & (z > 8)] = HOLLOW
        m[(seg(p, (-16, -16), (16, -16)) < 1.1) & (z > 4)] = HOLLOW
        return m
    S.march(chin, (0, -18, 6), 38, paint, 5)
    for i in range(4):
        x = -11.2 + i * 7.5
        S.box((x, 1, 15), (5.6, 8, 5), BONE, None, 2)
    return S.pieces()

# ---------- the fists: a great spiked drum, and a hand of iron blocks clamped on its face ----------
FIST = 290

def fist(side):
    """side -1 is the left one, 1 the right: each is turned in towards the skull"""
    S = Scene(FIST, FIST, FIST / 2, FIST / 2, turn(yaw=-side * -.46, pitch=.14))
    spin = 0
    r = random.Random(3 if side < 0 else 4)
    out = side   # which way is away from the skull
    ang = lambda a, rad, z=0: np.array([math.cos(a) * rad, math.sin(a) * rad, z])
    face = BRONZE if side < 0 else BLACK
    def wedges(z0, z1, r0, r1, mat, n, turn_by=0.0):   # a disc made of thick slices of plate
        for k in range(n):
            a, b = turn_by + k / n * math.tau, turn_by + (k + .95) / n * math.tau
            at = lambda t, rad, z: (math.cos(t) * rad, math.sin(t) * rad, z)
            with S.one() as pid:
                mid = (a + b) / 2
                for p, q in ((a, mid), (mid, b)):
                    S.face([at(p, r0, z1), at(p, r1, z1), at(q, r1, z1), at(q, r0, z1)], mat, pid, np.array([0, 0, 1.0]))
                    S.face([at(p, r1, z0), at(q, r1, z0), at(q, r1, z1), at(p, r1, z1)], mat, pid, unit(at((p + q) / 2, 1, 0)))
    S.tag = 1
    hub(S, 'left' if side < 0 else 'right', (0, 0, -8))
    # the drum, deep as a tyre
    wedges(-44, -2, 40, 76, BRONZE if side < 0 else BLACK, 12)
    wedges(-58, -44, 30, 66, BLACK, 7, .3)
    for z in (-34, -22, -10):
        S.torus((0, 0, z), 76, 2.6, BLACK, nu=72)
    S.torus((0, 0, -44), 76, 4, BRONZE, nu=72)
    # its face: an orange rim cut with slots, black within, then silver rings round the hub
    S.torus((0, 0, 1), 69, 7, BRONZE, nu=80)
    for i in range(24):
        a = spin + i / 24 * math.tau
        if i % 3:
            S.box(ang(a, 61, 3), (5, 11, 4), BRONZE, turn(roll=a - math.pi / 2), 1)
        else:
            S.box(ang(a, 70, 8), (6, 9, 3), BLACK, turn(roll=a - math.pi / 2), 1)
    wedges(-2, 3, 24, 57, BLACK, 9, .2)
    S.torus((0, 0, 4), 47, 4.5, IRON, nu=64)
    S.torus((0, 0, 7), 34, 6, STEEL, nu=56)
    S.cyl((0, 0, 3), (0, 0, 10), 27, 25, BLACK, 32)
    S.torus((0, 0, 11), 18, 4, STEEL)
    S.cyl((0, 0, 8), (0, 0, 17), 11, 8, IRON, 20)
    # long white blades all round, banded at the root, and short gilt ones between
    for i in range(9):
        a = spin + (i + .3) / 9 * math.tau
        d = ang(a, 1, .1)
        base = ang(a, 73, -22)
        S.cyl(base, base + unit(d) * 10, 12.5, 12, IRON, 16)
        S.cyl(base + unit(d) * 9, base + unit(d) * 17, 10.5, 9.5, STEEL, 16)
        S.spike(base + unit(d) * 16, d, 50, 8.8, SPIKE, None)
        a += math.pi / 9
        S.spike(ang(a, 74, -34), ang(a, 1, -.1), 30, 6.5, OLIVE if side < 0 else STEEL, IRON)
    S.tag = 0
    # a curved iron arm sweeping round the face to carry the hand
    a_mid = math.radians(225 if out < 0 else 315)
    S.torus((0, 0, 20), 36, 9, STEEL, a0=a_mid - 1.7, a1=a_mid + 1.3, nu=40)
    S.torus((0, 0, 28), 36, 3.5, IRON, a0=a_mid - 1.6, a1=a_mid + 1.2, nu=40)
    # the hand: great square blocks in an arc round the lower outer side, each panelled, bolted and marked
    def cube(c, size, roll, mark):
        with S.one():
            block(c, size, roll, mark)
    def block(c, size, roll, mark):
        M = turn(roll=roll, yaw=out * .12)
        c = np.array(c, float)
        size = tuple(v * 1.12 for v in size)
        w, h, d = size
        S.box(c, size, STEEL, M, 3)
        at = lambda x, y, z: c + M @ np.array([x, y, z])
        S.box(at(0, 0, d / 2), (w * .7, h * .7, 3), IRON, M, 1.2)
        S.box(at(0, h / 2 + 1, 0), (w * .82, 5, d * .82), SPIKE, M, 1.2)
        for x in (-1, 1):
            for y in (-1, 1):
                S.box(at(x * w * .41, y * h * .41, d / 2 + .5), (3, 3, 2), BLACK, M, .5)
        z = d / 2 + 2.5
        if mark == 'x':
            for t in (-1, 1):
                S.box(at(0, 0, z), (w * .5, 3.6, 2), SPIKE, M @ turn(roll=t * math.pi / 4), .6)
        elif mark == 'h':
            for x in (-1, 1):
                S.box(at(x * w * .13, 0, z), (3.6, h * .4, 2), SPIKE, M, .6)
            S.box(at(0, 0, z), (w * .26, 3.6, 2), SPIKE, M, .6)
        elif mark == 'o':
            S.torus(at(0, 0, z), min(w, h) * .2, 2.2, SPIKE, M)
        else:
            for y in (-1, 0, 1):
                S.box(at(0, y * h * .16, z), (w * .46, 2.6, 2), BLACK, M, .5)
    mx = lambda x: x * -out   # written for the left hand, mirrored for the right
    cube((mx(-50), 12, 34), (34, 36, 28), mx(-.22), 'o')
    cube((mx(-52), -28, 40), (38, 36, 32), mx(.2), 'h' if out < 0 else 'x')
    cube((mx(-26), -58, 42), (36, 38, 32), mx(.62), 'v')
    cube((mx(14), -66, 40), (32, 34, 30), mx(1.2), 'x' if out < 0 else 'h')
    cube((mx(-14), -20, 34), (30, 26, 22), mx(.5), 'v')
    # finger ends under the blocks, and pistons feeding them
    for x, y, a in ((-72, -34, .2), (-52, -68, .7), (-16, -88, 1.25), (20, -90, 1.6)):
        S.box((mx(x), y, 36), (20, 16, 24), IRON, turn(roll=mx(a)), 3)
        S.box((mx(x * 1.1), y * 1.08, 40), (12, 9, 14), BLACK, turn(roll=mx(a)), 2)
    for p0, p1 in (((0, 0, 20), (-46, 8, 30)), ((0, -6, 22), (-44, -30, 30)), ((6, -10, 20), (-18, -54, 32))):
        S.cyl((mx(p0[0]), p0[1], p0[2]), (mx(p1[0]), p1[1], p1[2]), 6, 6, IRON, 12)
        mid = [(p0[i] + p1[i]) / 2 for i in range(3)]
        S.march_ball((mx(mid[0]), mid[1], mid[2] + 4), 5.5, GOLD)
    return S.pieces()

# ---------- its name ----------
def name(font_path):
    text = 'パンクロットン!!'
    font = ImageFont.truetype(font_path, 62)
    pad = 26
    box = font.getbbox(text)
    w, h = box[2] - box[0] + pad * 2, box[3] - box[1] + pad * 2
    flat = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(flat)
    d.fontmode = '1'
    d.text((pad - box[0], pad - box[1]), text, font=font, fill=255)
    slant = .24
    flat = flat.transform((w + int(h * slant), h), Image.AFFINE, (1, slant, -h * slant, 0, 1, 0), Image.NEAREST)
    img = Image.new('RGBA', (flat.width + 16, h + 16), (0, 0, 0, 0))
    m = Image.new('L', img.size, 0)
    m.paste(flat, (4, 4))
    fat = m.filter(ImageFilter.MaxFilter(9))
    for k in range(9, 0, -1):   # a violet block standing out behind the letters
        img.paste((74, 32, 150, 255) if k < 8 else EDGE + (255,), (0, 0), ImageChops.offset(fat, k, k))
    img.paste(EDGE + (255,), (0, 0), m.filter(ImageFilter.MaxFilter(13)))
    img.paste((176, 130, 255, 255), (0, 0), fat)
    img.paste(EDGE + (255,), (0, 0), m.filter(ImageFilter.MaxFilter(5)))
    face = Image.new('RGBA', img.size, (0, 0, 0, 0))
    fd = ImageDraw.Draw(face)
    for y in range(img.height):
        t = y / img.height
        fd.line([(0, y), (img.width, y)], fill=(255, 255, 255, 255) if t < .48 else (236, 226, 255, 255) if t < .52 else (255, 214, 92, 255) if t < .68 else (240, 150, 50, 255))
    img.paste(face, (0, 0), m)
    return img

def atlas(groups):
    """every piece of every group packed on one sheet, and where each one goes"""
    every = [(k, i, p) for k, ps in groups.items() for i, p in enumerate(ps)]
    W, x, y, row, spots = 512, 0, 0, 0, {}
    for k, i, p in sorted(every, key=lambda e: -e[2][3].height):
        w, h = p[3].size
        if x + w > W:
            x, y, row = 0, y + row + 1, 0
        spots[k, i] = (x, y)
        x, row = x + w + 1, max(row, h)
    sheet = Image.new('RGBA', (W, y + row), (0, 0, 0, 0))
    data = {}
    for k, ps in groups.items():
        data[k] = []
        for i, (_, dx, dy, im, tag) in enumerate(ps):
            sheet.paste(im, spots[k, i])
            data[k].append([spots[k, i][0], spots[k, i][1], im.width, im.height, dx, dy, tag])
    data['hubs'] = HUBS
    sheet.save(os.path.join(FX, 'jiki-rotten-parts.png'))
    with open(os.path.join(FX, 'jiki-rotten-parts.json'), 'w') as f:
        json.dump(data, f, separators=(',', ':'))
    print({k: len(v) for k, v in data.items()}, sheet.size)

if __name__ == '__main__':
    groups = {'skull': skull(), 'jaw': jaw(), 'left': fist(-1), 'right': fist(1)}
    print('eyes', EYES)
    atlas(groups)
    if len(sys.argv) > 1:
        name(sys.argv[1]).save(os.path.join(FX, 'jiki-rotten-name.png'))

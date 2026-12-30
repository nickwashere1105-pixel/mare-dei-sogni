#!/usr/bin/env python3
# The Magnet awakening's finisher, Punk Rotten: the spiked skull and its two spiked wheel fists. Modelled in 3D and
# rendered at the game's art size (one pixel here is one art pixel): own drawing, shaped after the picture Nick sent.
#   python3 tools/make_rotten.py            writes fx/jiki-rotten-*.png
#   python3 tools/make_rotten.py NAME.ttf   also writes the name, fx/jiki-rotten-name.png (a Japanese font is needed)
import math, os, random, sys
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
]
IRON, STEEL, SPIKE, BONE, GOLD, BRONZE, CRIMSON, HOLLOW, GLOW = range(9)
RIM = np.array([172, 130, 255], float)
LIGHT = np.array([-.5, .62, .6]); LIGHT /= np.linalg.norm(LIGHT)
BAYER = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + .5) / 16 - .5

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
    """orthographic, x right, y up, z towards the eye, with a depth for every pixel"""
    def __init__(self, w, h, cx, cy, view):
        self.w, self.h, self.cx, self.cy, self.view = w, h, cx, cy, view
        self.z = np.full((h, w), -1e9)
        self.n = np.zeros((h, w, 3))
        self.m = np.full((h, w), -1)
        self.id = np.full((h, w), -1)
        self.count = 0

    def tri(self, P, N, mat, pid):
        V = P @ self.view.T
        Nv = N @ self.view.T
        X, Y, Z = V[:, 0] + self.cx, self.cy - V[:, 1], V[:, 2]
        x0, x1 = max(0, int(X.min())), min(self.w - 1, int(math.ceil(X.max())))
        y0, y1 = max(0, int(Y.min())), min(self.h - 1, int(math.ceil(Y.max())))
        if x1 < x0 or y1 < y0:
            return
        det = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2])
        if abs(det) < 1e-6:
            return
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        a = ((Y[1] - Y[2]) * (gx - X[2]) + (X[2] - X[1]) * (gy - Y[2])) / det
        b = ((Y[2] - Y[0]) * (gx - X[2]) + (X[0] - X[2]) * (gy - Y[2])) / det
        c = 1 - a - b
        inside = (a >= -1e-4) & (b >= -1e-4) & (c >= -1e-4)
        depth = a * Z[0] + b * Z[1] + c * Z[2]
        S = (slice(y0, y1 + 1), slice(x0, x1 + 1))
        win = inside & (depth > self.z[S])
        if not win.any():
            return
        nn = a[..., None] * Nv[0] + b[..., None] * Nv[1] + c[..., None] * Nv[2]
        self.z[S][win] = depth[win]
        self.n[S][win] = nn[win]
        self.m[S][win] = mat
        self.id[S][win] = pid

    def new(self):
        self.count += 1
        return self.count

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

    def march(self, sdf, centre, reach, paint):
        """a smooth solid given by its distance field, in the model's own space"""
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
        S = (slice(y0, y1), slice(x0, x1))
        win = hit & (t > self.z[S])
        self.z[S][win] = t[win]
        self.n[S][win] = nv[win]
        self.m[S][win] = paint(p)[win]
        self.id[S][win] = self.new()

    def image(self):
        h, w = self.h, self.w
        on = self.m >= 0
        n = self.n / np.maximum(np.linalg.norm(self.n, axis=-1, keepdims=True), 1e-9)
        lam = np.clip(n @ LIGHT, 0, 1)
        spec = np.clip(n @ unit(LIGHT + [0, 0, 1]), 0, 1) ** 24
        # corners and hollows are darker: how much nearer is the neighbourhood
        occ = np.zeros((h, w))
        z = np.where(on, self.z, -1e9)
        for r in (3, 7):
            for k in range(8):
                dx, dy = round(math.cos(k * math.pi / 4) * r), round(math.sin(k * math.pi / 4) * r)
                near = np.roll(np.roll(z, dy, 0), dx, 1)
                occ += np.clip((near - z - 2) / 14, 0, 1) / 16
        tone = .5 + lam * 3.6 + spec * 2.2 - occ * 3.2
        tone += np.tile(BAYER, (h // 4 + 1, w // 4 + 1))[:h, :w] * .32
        tone = np.clip(np.floor(tone + .25), 0, 5).astype(int)
        rgb = np.zeros((h, w, 3))
        for i, mat in enumerate(MATS):
            sel = self.m == i
            rgb[sel] = mat[tone[sel]]
        rim = on & (n[..., 0] * .75 - n[..., 1] * .66 > .62) & (n[..., 2] < .6) & (self.m != HOLLOW)
        rgb[rim] = rgb[rim] * .25 + RIM * .75
        rgb[self.m == GLOW] = MATS[GLOW][np.clip(tone[self.m == GLOW] + 2, 0, 5)]
        # lines where one part passes in front of another, and round the outside
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            oz = np.roll(np.roll(z, dy, 0), dx, 1)
            oid = np.roll(np.roll(self.id, dy, 0), dx, 1)
            line = on & (oid != self.id) & (oz - self.z > 2.2)
            rgb[line] = EDGE
            crease = on & (oid != self.id) & (oid >= 0) & (np.abs(oz - self.z) <= 2.2) & (self.id < oid)
            rgb[crease] = rgb[crease] * .55
        out = np.zeros((h, w, 4), np.uint8)
        out[..., :3] = np.clip(rgb, 0, 255)
        out[on, 3] = 255
        grown = np.array(Image.fromarray((on * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0
        out[grown & ~on] = EDGE + (255,)
        return Image.fromarray(out)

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

# ---------- the skull and the iron behind it ----------
SKULL = (300, 260, 150, 122)
EYES = []

def skull():
    S = Scene(*SKULL, turn(yaw=0, pitch=.2))
    r = random.Random(7)
    # the dark engine behind: a drum studded with plates, rings and vents
    S.cyl((0, 0, -52), (0, 0, -30), 66, 66, IRON, 36)
    for i in range(90):
        a, d = r.uniform(0, math.tau), r.uniform(30, 66)
        mat = r.choice([IRON, IRON, IRON, STEEL])
        S.box((math.cos(a) * d, math.sin(a) * d * .9, -28 + r.uniform(-4, 4)), (r.randint(7, 18), r.randint(5, 13), r.randint(6, 12)), mat, turn(roll=a + r.choice([0, math.pi / 2])), 1.5)
    S.torus((0, 0, -30), 70, 6, IRON)
    for i in range(20):
        a = i / 20 * math.tau + .1
        d = (math.cos(a), math.sin(a), 0)
        S.spike((d[0] * 72, d[1] * 72, -30), d, 17, 4.5, STEEL, None)
    # a crimson wheel high on the right and a golden one high on the left
    for sx, mat in ((1, CRIMSON), (-1, GOLD)):
        c = (sx * 74, 44, -30)
        M = turn(yaw=sx * .5, pitch=-.25)
        S.torus(c, 26, 7, mat, M)
        S.torus(c, 15, 4, IRON, M)
        S.cyl((c[0], c[1], c[2] - 6), (c[0] + sx * 3, c[1] + 2, c[2] + 8), 9, 7, STEEL)
        for k in range(6):
            a = k / 6 * math.tau
            d = M @ np.array([math.cos(a), math.sin(a), 0])
            S.box(np.array(c) + d * 16, (20, 4, 4), IRON, M @ turn(roll=a), 1)
            S.spike(np.array(c) + d * 31, d, 14, 4, SPIKE, None)
    # arms out to the sides, the right one crossed like an anchor
    for sx in (-1, 1):
        S.cyl((sx * 50, -16, -26), (sx * 112, -20, -16), 8, 6, IRON)
        for k in (66, 82, 98):
            S.cyl((sx * k, -17 - (k - 66) * .06, -23 + (k - 66) * .16), (sx * (k + 6), -17.4 - (k - 66) * .06, -22 + (k - 66) * .16), 10, 10, GOLD if k == 82 else STEEL)
        S.box((sx * 120, -20, -14), (20, 24, 18), STEEL, turn(roll=sx * .25, yaw=-sx * .3), 4)
        S.box((sx * 133, -20, -12), (10, 34, 10), IRON if sx < 0 else GOLD, turn(roll=sx * .12), 3)
        S.spike((sx * 120, -9, -10), (sx * .4, 1, 0), 18, 5)
        S.spike((sx * 120, -31, -10), (sx * .4, -1, 0), 14, 5)
    # the crown: great white blades fanning up from behind the brow
    for deg, ln, wd, z in [(157, 50, 8.5, -16), (23, 50, 8.5, -16), (137, 66, 10.5, -10), (43, 66, 10.5, -10), (115, 74, 11.5, -5), (65, 74, 11.5, -5), (90, 80, 13, 0)]:
        a = math.radians(deg)
        d = (math.cos(a), math.sin(a), .16)
        base = (math.cos(a) * 36, math.sin(a) * 34 + 4, z)
        S.spike(base, d, ln, wd, SPIKE, IRON)
    S.torus((0, 4, -2), 40, 6, STEEL, a0=math.radians(5), a1=math.radians(175))
    # the skull itself
    K, mid = 1.2, np.array([0, -6, 10.0])
    def bone(P):
        p = (P - mid) / K + mid
        head = ellip(p, (0, 8, 6), (36, 36, 32))
        cheek = rbox(p, (0, -18, 16), (31, 14, 18), 9)
        muzzle = rbox(p, (0, -32, 18), (21, 14, 17), 6)
        d = smin(smin(head, cheek, 8), muzzle, 7)
        for sx in (-1, 1):
            d = np.maximum(d, -ellip(p, (sx * 15, -3, 38), (12.5, 10, 17)))
            d = np.maximum(d, -ellip(p, (sx * 37, -15, 22), (8, 10, 15)))
        nose = np.maximum(np.maximum(np.abs(p[..., 0]) - (-12 - p[..., 1]) * .55, p[..., 1] + 12), -p[..., 1] - 25)
        d = np.maximum(d, -np.maximum(nose, 26 - p[..., 2]))
        for sx in (-1, 1):   # heavy brows that make it scowl
            brow = seg3(p, (sx * 2, 1, 36), (sx * 29, 13, 28)) - 4.6
            d = smin(d, brow, 3)
        return d * K
    def paint(P):
        p = (P - mid) / K + mid
        m = np.full(p.shape[:-1], BONE)
        x, y, z = p[..., 0], p[..., 1], p[..., 2]
        for sx in (-1, 1):
            m[(ellip(p, (sx * 15, -3, 38), (13.5, 11, 18)) < 0) & (z < 36)] = HOLLOW
            # a heavy slanting brow over each socket
        m[(y > 2.5 - np.abs(x) * .0) & (y < -100)] = BONE
        m[(np.abs(x) < (-12 - y) * .55 + .6) & (y < -12) & (y > -25) & (z > 20)] = HOLLOW
        crack = [(9, 46), (3, 33), (15, 25), (8, 17), (20, 10), (17, 1)]
        line = np.minimum.reduce([seg(p, a, b) for a, b in zip(crack, crack[1:])] + [seg(p, (15, 25), (29, 28)), seg(p, (8, 17), (-2, 10))])
        m[(line < 1.5) & (z > 0)] = HOLLOW
        return m
    S.march(bone, (0, -6, 10), 74, paint)
    for i in range(7):   # the upper teeth
        x = -21.6 + i * 7.2
        S.box((x, -54, 39 - abs(x) * .12), (6.4, 12, 7), BONE, None, 1.6)
        if i in (1, 5):
            S.spike((x, -59, 39 - abs(x) * .12), (0, -1, 0), 12, 3.4, BONE, None)
    # the iron under its chin
    S.box((0, -74, 0), (78, 13, 22), IRON, None, 3)
    for sx in (-1, 1):
        S.box((sx * 46, -72, 4), (22, 24, 22), IRON, turn(yaw=sx * .4, roll=sx * .15), 4)
        S.box((sx * 46, -72, 17), (10, 10, 4), STEEL, turn(roll=sx * .15), 1.5)
        S.cyl((sx * 24, -78, 6), (sx * 22, -98, 8), 4, 4, STEEL, 10)
        S.cyl((sx * 24, -92, 7), (sx * 23, -98, 8), 6, 6, IRON, 10)
    # the golden halo, hung at a slant round the whole head
    M = turn(roll=.22) @ turn(pitch=math.pi / 2 - .36)
    c = (0, -52, 8)
    S.torus(c, 78, 6.5, GOLD, M, nu=80)
    S.torus(c, 70, 2, IRON, M, nu=80)
    for i in range(22):
        a = i / 22 * math.tau + .12
        d = M @ np.array([math.cos(a), math.sin(a), 0])
        S.spike(np.array(c) + d * 82, d, 17, 4.6, GOLD, None)
        a += math.pi / 22
        d = M @ np.array([math.cos(a), math.sin(a), 0])
        S.box(np.array(c) + d * 78, (6, 6, 14), BRONZE if i % 3 else STEEL, M @ turn(roll=a), 1.5)
    # where its eyes are on the picture, for the game to light them
    del EYES[:]
    for sx in (-1, 1):
        v = S.view @ np.array([sx * 18, -2.4, 30.0])
        EYES.append((round(S.cx + v[0]), round(S.cy - v[1])))
    return S.image()

def jaw():
    S = Scene(84, 82, 42, 34, turn(pitch=.2))
    for sx in (-1, 1):
        S.cyl((sx * 14, 32, -4), (sx * 9, 14, -2), 4.5, 4.5, STEEL, 10)
        S.cyl((sx * 12, 26, -3), (sx * 11, 20, -3), 6, 6, IRON, 10)
    S.box((0, 12, -4), (34, 12, 16), IRON, None, 3)
    def chin(p):
        d = smin(rbox(p, (0, -11, 6), (26, 14, 13), 8), rbox(p, (0, -26, 8), (16, 12, 12), 8), 9)
        return np.maximum(d, p[..., 1] + 3)
    def paint(p):
        m = np.full(p.shape[:-1], BONE)
        line = np.minimum(seg(p, (0, -3), (-4, -14)), seg(p, (-4, -14), (2, -21)))
        m[line < 1.3] = HOLLOW
        m[(seg(p, (-13, -20), (13, -20)) < 1) & (p[..., 2] > 10)] = HOLLOW
        return m
    S.march(chin, (0, -16, 6), 40, paint)
    for i in range(7):
        x = -18 + i * 6
        h = 12 if i in (1, 5) else 8
        S.spike((x, -4, 17 - abs(x) * .15), (0, 1, 0), h + 3, 3.2, BONE, None)
    return S.image()

# ---------- the fists: a thick spiked wheel, and a great hand of machinery punching out of it ----------
FIST = 224

def fist(rimmat, side, frame, frames):
    """side -1 is the left hand, 1 the right: each is turned in towards the skull"""
    S = Scene(FIST, FIST, FIST / 2, FIST / 2 - 6, turn(yaw=side * .5, pitch=.22))
    spin = frame / frames * (math.tau / 10) * side
    r = random.Random(3 if side < 0 else 4)
    ang = lambda a, rad, z=0: np.array([math.cos(a) * rad, math.sin(a) * rad, z])
    # the wheel
    S.cyl((0, 0, -24), (0, 0, 2), 60, 60, rimmat, 44)
    S.cyl((0, 0, -34), (0, 0, -24), 44, 56, IRON, 36)
    S.torus((0, 0, 3), 53, 7.5, rimmat, nu=64)
    S.torus((0, 0, -13), 61, 3.5, IRON, nu=64)
    S.cyl((0, 0, 2), (0, 0, 4), 45, 45, IRON, 40)
    S.torus((0, 0, 5), 40, 4, STEEL)
    S.torus((0, 0, 6), 27, 5, IRON)
    S.cyl((0, 0, 4), (0, 0, 9), 22, 20, STEEL, 28)
    for i in range(20):
        a = spin + i / 20 * math.tau
        S.box(ang(a, 53, 10), (9, 6, 5), rimmat if i % 2 else IRON, turn(roll=a + math.pi / 2), 1.5)
    for i in range(12):
        a = spin + i / 12 * math.tau
        S.box(ang(a, 33, 7), (13, 4, 4), STEEL, turn(roll=a), 1)
    # long white blades all round it, short golden ones between
    for i in range(10):
        a = spin + (i + .25) / 10 * math.tau
        S.spike(ang(a, 58, -8), ang(a, 1, .24), 44, 9.5, SPIKE, IRON)
        a += math.pi / 10
        S.spike(ang(a, 59, -12), ang(a, 1, .12), 22, 5.5, GOLD, None)
    # the forearm, out of the hub and down
    s = -side   # the thumb is on the inner side
    wheel_view, S.view = S.view, S.view * 1.16
    S.cyl((0, 2, 4), (s * 3, -8, 36), 25, 23, IRON, 28)
    S.cyl((0, 0, 12), (s * .5, -2, 18), 29, 29, rimmat, 30)
    S.cyl((s * 2, -5, 26), (s * 2.5, -6.5, 31), 27, 27, STEEL, 30)
    # armour over the back of the hand
    tilt = turn(pitch=-.22)
    S.box((s * 3, -12, 46), (62, 36, 24), STEEL, tilt, 7)
    S.box((s * 3, -2, 57), (36, 17, 8), IRON, tilt, 3)
    S.box((s * 3, -2, 62), (26, 9, 3), STEEL, tilt, 1.5)
    S.cyl((s * 3, -1, 60), (s * 3, -1, 66), 5.5, 4.5, GOLD, 12)
    for sx in (-1, 1):
        S.box((s * 3 + sx * 26, -6, 56), (8, 22, 8), rimmat, tilt, 2)
        S.cyl((sx * 24, 14, 10), (s * 3 + sx * 24, -4, 46), 4, 4, GOLD, 10)
        S.cyl((sx * 27, 3, 14), (s * 3 + sx * 30, -16, 40), 3, 3, STEEL, 8)
    # four great fingers curled shut under it, each three square plates with a gap between them
    S.box((s * 3, -30, 50), (72, 10, 18), IRON, None, 2)
    for i in range(4):
        x = s * 3 + (i - 1.5) * 19
        drop = abs(i - 1.5) * 3
        S.box((x, -40 + drop, 60), (15, 17, 16), STEEL, turn(pitch=-.15), 2)
        S.box((x, -40 + drop, 69), (9, 9, 3), IRON, turn(pitch=-.15), 1)
        S.box((x, -58 + drop, 57), (15, 15, 15), STEEL, turn(pitch=.15), 2)
        S.box((x, -58 + drop, 65.5), (9, 4, 2), IRON, turn(pitch=.15), .8)
        S.box((x, -72 + drop, 48), (13, 11, 14), IRON, turn(pitch=.7), 1.5)
        S.spike((x, -36 + drop, 69), (0, .3, 1), 12, 4.2, SPIKE, IRON)
    # the thumb folded across them
    S.cyl((s * 30, -12, 36), (s * 42, -26, 48), 10, 10, IRON, 14)
    S.box((s * 41, -34, 54), (16, 25, 17), STEEL, turn(roll=s * .5), 2.5)
    S.box((s * 32, -52, 66), (12, 20, 13), STEEL, turn(roll=s * 1.1), 2)
    S.view = wheel_view
    # loose machinery bolted to the outer side
    S.box((-s * 41, -20, 26), (24, 34, 26), STEEL, turn(roll=-s * .3, yaw=-s * .2), 5)
    S.box((-s * 44, -18, 41), (12, 18, 5), IRON, turn(roll=-s * .3), 1.5)
    S.box((-s * 48, -43, 26), (18, 16, 20), IRON, turn(roll=-s * .6), 4)
    for k in range(9):
        S.box((-s * r.uniform(22, 40), r.uniform(8, 30), r.uniform(12, 22)), (r.randint(7, 14), r.randint(6, 12), 8), r.choice([IRON, STEEL, rimmat]), turn(roll=r.uniform(-.6, .6)), 1.5)
    return S.image()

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

if __name__ == '__main__':
    skull().save(os.path.join(FX, 'jiki-rotten-skull.png'))
    print('eyes', EYES)
    jaw().save(os.path.join(FX, 'jiki-rotten-jaw.png'))
    for who, mat, side in (('left', BRONZE, -1), ('right', CRIMSON, 1)):
        strip = Image.new('RGBA', (FIST * 3, FIST), (0, 0, 0, 0))
        for i in range(3):
            strip.paste(fist(mat, side, i, 3), (FIST * i, 0))
        strip.save(os.path.join(FX, f'jiki-rotten-{who}.png'))
    if len(sys.argv) > 1:
        name(sys.argv[1]).save(os.path.join(FX, 'jiki-rotten-name.png'))

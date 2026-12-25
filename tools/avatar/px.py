# tiny pixel-art kit: every layer is a grid of (material, tone); no anti-aliasing, no gradients
import re
import numpy as np
from PIL import Image, ImageDraw

W, H = 200, 300
LINE, DEEP, SHADE, BASE, LIGHT = 0, 1, 2, 3, 4
RAMP = {}   # material -> [5 rgb]
MATS = []

def material(name, *cols):
    RAMP[name] = [tuple(int(c[i:i+2], 16) for i in (1, 3, 5)) for c in cols]
    MATS.append(name)

def _pts(d, n=24):
    tok = re.findall(r'[MLCQZ]|-?\d+(?:\.\d+)?', d)
    out, i, cur, cmd = [], 0, (0, 0), 'M'
    def num():
        nonlocal i
        v = float(tok[i]); i += 1; return v
    def pt():
        return (num(), num())
    while i < len(tok):
        if tok[i].isalpha():
            cmd = tok[i]; i += 1
            if cmd == 'Z': continue
        if cmd in 'ML':
            cur = pt(); out.append(cur)
        elif cmd == 'Q':
            a, b = pt(), pt()
            for k in range(1, n + 1):
                t = k / n
                out.append(tuple((1-t)**2*cur[j] + 2*(1-t)*t*a[j] + t*t*b[j] for j in (0, 1)))
            cur = b
        elif cmd == 'C':
            a, b, c = pt(), pt(), pt()
            for k in range(1, n + 1):
                t = k / n
                out.append(tuple((1-t)**3*cur[j] + 3*(1-t)**2*t*a[j] + 3*(1-t)*t*t*b[j] + t**3*c[j] for j in (0, 1)))
            cur = c
    return out

def mask(d, S=6):
    im = Image.new('L', (W*S, H*S), 0)
    ImageDraw.Draw(im).polygon([(x*S, y*S) for x, y in _pts(d)], fill=255)
    a = np.asarray(im.resize((W, H), Image.BOX))
    return a >= 128

def stroke(d, w0, w1=None, mid=None, S=6):
    """a tapered brush line along the path: width w0 at the start, mid in the middle, w1 at the end"""
    p = _pts(d, 60)
    w1 = w0 if w1 is None else w1
    mid = (w0 + w1) / 2 if mid is None else mid
    seg = [((p[i+1][0]-p[i][0])**2 + (p[i+1][1]-p[i][1])**2) ** .5 for i in range(len(p)-1)]
    tot = sum(seg) or 1
    im = Image.new('L', (W*S, H*S), 0); g = ImageDraw.Draw(im); acc = 0
    for i in range(len(p)-1):
        for k in range(6):
            u = k / 6; t = (acc + seg[i]*u) / tot
            w = w0 + (mid-w0)*t*2 if t < .5 else mid + (w1-mid)*(t-.5)*2
            x = p[i][0] + (p[i+1][0]-p[i][0])*u; y = p[i][1] + (p[i+1][1]-p[i][1])*u
            r = max(w, .9) / 2
            g.ellipse([(x-r)*S, (y-r)*S, (x+r)*S, (y+r)*S], fill=255)
        acc += seg[i]
    a = np.asarray(im.resize((W, H), Image.BOX))
    return a >= 110

class Layer:
    def __init__(self, name):
        self.name = name
        self.m = np.full((H, W), -1, np.int16)
        self.t = np.zeros((H, W), np.int8)

    def put(self, msk, mat, tone=BASE):
        self.m[msk] = MATS.index(mat); self.t[msk] = tone

    def on(self, msk, tone, mat=None, only=None):
        """paint a tone on what is already there (optionally only over one material)"""
        s = msk & (self.m >= 0)
        if only: s &= np.isin(self.m, [MATS.index(o) for o in ([only] if isinstance(only, str) else only)])
        if mat: self.m[s] = MATS.index(mat)
        self.t[s] = tone

    def shape(self, d, mat, tone=BASE, line=True):
        """a closed form with its own contour: soft on the lit side, dark on the other"""
        s = mask(d)
        self.put(s, mat, tone)
        if line: self.contour(s)
        return s

    def contour(self, s):
        up = np.zeros_like(s); lf = np.zeros_like(s); dn = np.zeros_like(s); rt = np.zeros_like(s)
        up[1:] = s[1:] & ~s[:-1]; up[0] = s[0]
        dn[:-1] = s[:-1] & ~s[1:]
        lf[:, 1:] = s[:, 1:] & ~s[:, :-1]; rt[:, :-1] = s[:, :-1] & ~s[:, 1:]
        self.t[(up | lf) & s] = DEEP
        self.t[(dn | rt) & s] = LINE

    def grid(self, x, y, rows, key, flip=False):
        """hand placed pixels: rows of letters, key = letter -> (material, tone)"""
        for j, r in enumerate(rows):
            if flip: r = r[::-1]
            for i, ch in enumerate(r):
                if ch in '. ': continue
                mat, tone = key[ch]
                if 0 <= y+j < H and 0 <= x+i < W:
                    self.m[y+j, x+i] = MATS.index(mat); self.t[y+j, x+i] = tone

    def clean(self):
        """remove single stray pixels of a shade (no noise)"""
        for tone in (SHADE, LIGHT):
            for y in range(1, H-1):
                for x in range(1, W-1):
                    if self.m[y, x] >= 0 and self.t[y, x] == tone:
                        nb = [(self.m[y+a, x+b], self.t[y+a, x+b]) for a, b in ((1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1))]
                        if all(n != (self.m[y, x], tone) for n in nb):
                            self.t[y, x] = BASE

    def image(self):
        a = np.zeros((H, W, 4), np.uint8)
        for i, name in enumerate(MATS):
            for t in range(5):
                s = (self.m == i) & (self.t == t)
                a[s] = RAMP[name][t] + (255,)
        return Image.fromarray(a, 'RGBA')

def compose(layers):
    """stack the layers; the outside silhouette gets the darkest line"""
    out = Layer('all')
    for l in layers:
        s = l.m >= 0
        out.m[s] = l.m[s]; out.t[s] = l.t[s]
    s = out.m >= 0
    edge = np.zeros_like(s)
    for ax, sh in ((0, 1), (0, -1), (1, 1), (1, -1)):
        nb = np.roll(s, sh, ax)
        if ax == 0: nb[0 if sh == 1 else -1] = True
        edge |= s & ~nb
    out.t[edge] = LINE
    return out

# python3 tools/make_glacier.py — paints fx/glacier.png, the mountain of the Ice Awakening's Frozen World, and prints its pieces (GLACIER in fruit-hie.js). Needs numpy, scipy, pillow.
import os
import numpy as np, random, math
from PIL import Image
from scipy import ndimage
W, H = 800, 450
BAYER = (np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])+.5)/16
yy, xx = np.mgrid[0:H, 0:W]; DITH = BAYER[yy%4, xx%4]-.5
def pal(*h): return np.array([[int(c[i:i+2],16) for i in (1,3,5)] for c in h], np.uint8)
LIGHT = np.array([-.55,.6,.58]); LIGHT /= np.linalg.norm(LIGHT)
def noise(sc, seed):
    r = np.random.default_rng(seed); n = r.random((int(H/sc[1])+3, int(W/sc[0])+3))
    return ndimage.map_coordinates(n, [yy/sc[1], xx/sc[0]], order=1)
class Scene:
    def __init__(s): s.z = np.full((H,W), -1e9); s.n = np.zeros((H,W,3)); s.h = np.zeros((H,W)); s.id = np.full((H,W), -1); s.obj = np.full((H,W), -1); s.k = 0
    def tri(s, P, obj, hts):
        # P: three (x, height, depth) points; the screen row is ground(depth) - height
        sc = [(p[0], 300 + p[2]*.55 - p[1]) for p in P]
        a, b, c = [np.array(p, float) for p in P]
        n = np.cross(b-a, c-a); L = np.linalg.norm(n)
        if L < 1e-6: return
        n /= L
        if n[2] < 0: n = -n
        x0 = max(0, int(min(p[0] for p in sc))); x1 = min(W, int(max(p[0] for p in sc))+2)
        y0 = max(0, int(min(p[1] for p in sc))); y1 = min(H, int(max(p[1] for p in sc))+2)
        if x0 >= x1 or y0 >= y1: return
        (ax,ay),(bx,by),(cx,cy) = sc; d = (by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
        if abs(d) < 1e-6: return
        px = xx[y0:y1,x0:x1]+.5; py = yy[y0:y1,x0:x1]+.5
        u = ((by-cy)*(px-cx)+(cx-bx)*(py-cy))/d; v = ((cy-ay)*(px-cx)+(ax-cx)*(py-cy))/d; w = 1-u-v
        ins = (u>=-1e-6)&(v>=-1e-6)&(w>=-1e-6)
        dep = u*a[2]+v*b[2]+w*c[2]; vis = ins & (dep > s.z[y0:y1,x0:x1])
        s.z[y0:y1,x0:x1][vis] = dep[vis]; s.n[y0:y1,x0:x1][vis] = n
        s.h[y0:y1,x0:x1][vis] = (u*hts[0]+v*hts[1]+w*hts[2])[vis]; s.id[y0:y1,x0:x1][vis] = s.k; s.obj[y0:y1,x0:x1][vis] = obj; s.k += 1
    def crystal(s, obj, x, z, r, high, lean=0, sides=6, seed=0, tip=.28, bend=0, taper=.82, rings=1):
        rnd = random.Random(seed); a0 = rnd.uniform(0, 6.28)
        ang = [a0 + i*6.283/sides + rnd.uniform(-.25,.25) for i in range(sides)]
        rad = [r*rnd.uniform(.75,1.2) for _ in range(sides)]
        def ring(f, scale, jag):
            off = lean*high*f + bend*high*f*f
            return [(x+off+math.cos(a)*q*scale, high*f + (rnd.uniform(-jag,jag) if f > 0 else 0), z+math.sin(a)*q*scale*.8) for a,q in zip(ang,rad)]
        levels = [ring(0,1,0)]
        for k in range(1, rings+1):
            f = (1-tip)*k/rings; levels.append(ring(f, 1-(1-taper)*k/rings, high*.035))
        apex = (x+lean*high+bend*high+rnd.uniform(-.25,.25)*r, high, z+rnd.uniform(-.2,.2)*r)
        for A,B in zip(levels, levels[1:]):
            for i in range(sides):
                j = (i+1)%sides
                s.tri([A[i],A[j],B[j]], obj, [A[i][1]/high, A[j][1]/high, B[j][1]/high])
                s.tri([A[i],B[j],B[i]], obj, [A[i][1]/high, B[j][1]/high, B[i][1]/high])
        T = levels[-1]
        for i in range(sides):
            j = (i+1)%sides; s.tri([T[i],T[j],apex], obj, [T[i][1]/high, T[j][1]/high, 1])
def edges(S):
    m = S.id >= 0
    def diff(a, dy, dx): return a != np.roll(np.roll(a, dy, 0), dx, 1)
    face = (diff(S.id,1,0)|diff(S.id,0,1)) & m
    nd = (np.abs(S.n-np.roll(S.n,1,0)).sum(2) > .25) | (np.abs(S.n-np.roll(S.n,1,1)).sum(2) > .25)
    obj = (diff(S.obj,1,0)|diff(S.obj,0,1)|diff(S.obj,-1,0)|diff(S.obj,0,-1)) & m
    return m, face & nd, obj
def shade(S):
    lit = np.clip((S.n*LIGHT).sum(2), 0, 1)
    spec = np.clip((S.n * (LIGHT+[0,0,1])/np.linalg.norm(LIGHT+[0,0,1])).sum(2), 0, 1)**30
    return lit, spec
def glacier():
    S = Scene()
    nx, nz = 120, 56
    r = np.random.default_rng(11)
    def vn(u, v, sc, seed):
        g = np.random.default_rng(seed).random((64,64))
        return ndimage.map_coordinates(g, [v*sc, u*sc], order=1, mode='wrap')
    u = np.linspace(-230, 230, nx); w = np.linspace(-100, 100, nz); U, Wz = np.meshgrid(u, w)
    U = U + r.uniform(-1.8,1.8, U.shape); Wz = Wz + r.uniform(-1.8,1.8, U.shape)
    hgt = np.zeros_like(U)
    for px,pz,ph,pr in [(0,-10,262,120),(-78,5,200,75),(84,-15,210,80),(-150,20,128,66),(152,15,140,64),(-35,40,150,48),(46,45,128,46),(-108,45,92,42),(112,48,88,40),(8,62,80,36)]:
        dist = np.sqrt(((U-px)*1.0)**2 + ((Wz-pz)*1.35)**2)
        ang = np.arctan2(Wz-pz, U-px)
        flute = 1 + .28*np.abs(np.sin(ang*4 + px)) - .14
        hgt = np.maximum(hgt, ph*np.clip(1 - dist/(pr*flute), 0, 1)**.85)
    ridged = 1 - np.abs(vn(U/230+3, Wz/230+3, 9, 1)*2-1)
    hgt *= .72 + .42*ridged
    hgt += (vn(U/230+5, Wz/230+5, 30, 2)-.5)*26*(hgt>3)
    step = 24
    hgt = np.where(hgt>0, (np.floor(hgt/step) + np.clip((hgt/step % 1)*2.4, 0, 1))*step*.45 + hgt*.55, 0)
    for j in range(nz-1):
        for i in range(nx-1):
            q = [(U[a,b], hgt[a,b], Wz[a,b]) for a,b in ((j,i),(j,i+1),(j+1,i+1),(j+1,i))]
            for t in ((0,1,2),(0,2,3)):
                if max(q[k][1] for k in t) < 2: continue
                S.tri([(q[k][0]+400, q[k][1], q[k][2]) for k in t], 0, [q[k][1]/270 for k in t])
    m, face, obj = edges(S); lit, spec = shade(S)
    P = pal('#08123f','#0d2a75','#134b9e','#1d74c2','#3aa6dc','#78d0ee','#b9ecfa','#eafcff','#ffffff')
    flute = noise((3,34), 8); fine = noise((2,9), 9); lay = np.sin(yy/4.2 + noise((40,10),10)*7)
    v = .4 + lit*6 + (flute-.5)*2.6 + (fine-.5)*1.2 + (S.h-.3)*1.4 + DITH*.7 + spec*2
    v += np.where(lay > .9, .9, 0) - np.where(lay < -.93, 1, 0)
    col = P[np.clip(np.round(v),0,7).astype(int)]
    ny = S.n[...,1]
    snow = m & (ny > .62) & (noise((6,4),12) + S.h*.5 > .55)
    col[snow] = P[7]; col[snow & (lit > .7)] = P[8]; col[snow & (lit < .45)] = P[6]; col[snow & (lit < .25)] = P[5]
    col[snow & ~np.roll(snow,-2,0) & m] = P[4]
    hbox = ndimage.uniform_filter(np.where(m, S.z, 0), 13)/np.maximum(ndimage.uniform_filter(m.astype(float),13), .01)
    cleft = m & (S.z < hbox - 5) & (noise((3,14),13) > .42)
    col[cleft] = P[1]; col[cleft & (DITH > .2)] = P[2]
    col[face & (lit > .6) & (noise((5,5),14) > .5)] = P[8]
    jump = m & (np.abs(S.z - np.roll(S.z,2,1)) > 7); col[jump] = P[0]

    # great icicles hanging from the ledges
    rnd = random.Random(4); led = [tuple(p) for p in np.argwhere(snow & ~np.roll(snow,-1,0))]; rnd.shuffle(led); used = []
    for y,x in led:
        if len(used) > 46: break
        if y > 320 or any(abs(x-b) < 7 and abs(y-c) < 20 for b,c in used): continue
        used.append((x,y)); L = rnd.randint(8, 24)
        for k in range(L):
            h = max(0, int(round(2.6*(1-k/L))))
            for dx in range(-h-1, h+2):
                if 0 <= y+k < H and 0 <= x+dx < W: col[y+k, x+dx] = P[0] if abs(dx) == h+1 else P[8] if dx < 0 else P[6] if dx == 0 else P[4]; m[y+k, x+dx] = True
    ring = ndimage.binary_dilation(m) & ~m; col[ring] = P[0]; m = m | ring
    # frost mist round its foot
    low = np.where(m.any(0), H-1-np.argmax(m[::-1], 0), 0)
    d = yy - low[None,:]; puff = noise((9,6),5)*.7 + noise((3,3),6)*.3
    mist = (d > -12) & (d < 7) & m.any(0)[None,:] & (puff + DITH*.15 > .42 + np.abs(d)/26)
    mist = ndimage.binary_opening(mist)
    col[mist] = (205,241,252); col[mist & (puff>.66)] = (255,255,255); col[mist & ~ndimage.binary_erosion(mist)] = (134,211,243); m = m | mist
    return col, m

col, m = glacier()
# cut into upright pieces with broken edges, so that it can rise, hide and fall apart piece by piece
CUTS = [268, 312, 352, 384, 430, 466, 504, 540]
WHEN = [.1, .3, .46, .64, .88, .72, .54, .36, .16]
wob = (noise((50,9), 31) - .5)*20 + (noise((50,3), 32) - .5)*5
label = np.zeros((H,W), int)
for c in CUTS: label += (xx + wob) >= c
parts, table, atx = [], [], 0
for i in range(len(CUTS)+1):
    pm = m & (label == i); ys, xs = np.nonzero(pm); x0, x1, y0, y1 = xs.min(), xs.max()+1, ys.min(), ys.max()+1
    rgba = np.zeros((y1-y0, x1-x0, 4), np.uint8); sel = pm[y0:y1, x0:x1]
    rgba[..., :3][sel] = col[y0:y1, x0:x1][sel]; rgba[..., 3][sel] = 255
    parts.append(Image.fromarray(rgba, 'RGBA'))
    table.append([atx, int(x1-x0), int(y1-y0), int((x0+x1)//2 - 400)*2, int(y1 - 225)*2, WHEN[i]]); atx += int(x1-x0) + 1
strip = Image.new('RGBA', (atx, max(p.height for p in parts)))
for p, t in zip(parts, table): strip.paste(p, (t[0], 0))
strip.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fx', 'glacier.png'), optimize=True)
print(table)

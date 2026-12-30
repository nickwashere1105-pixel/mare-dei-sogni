# python3 tools/make_glacier.py — paints fx/glacier.png, the mountain of the Ice Awakening's Frozen World, and prints its pieces (GLACIER in fruit-hie.js). Needs numpy, scipy, pillow.
import os
import numpy as np, random, math
from PIL import Image, ImageDraw
from scipy import ndimage
W, H = 800, 450
BAYER = (np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])+.5)/16
yy, xx = np.mgrid[0:H, 0:W]; DITH = BAYER[yy%4, xx%4]-.5
def pal(*h): return np.array([[int(c[i:i+2],16) for i in (1,3,5)] for c in h], np.uint8)
LIGHT = np.array([-.55,.6,.58]); LIGHT /= np.linalg.norm(LIGHT)
def noise(sc, seed):
    r = np.random.default_rng(seed); n = r.random((int(H/sc[1])+3, int(W/sc[0])+3))
    return ndimage.map_coordinates(n, [yy/sc[1], xx/sc[0]], order=1)
BASE, TILT = 256, .72   # the ground's middle row on screen, and how much depth counts: the island is seen from above, so the mountain is too
class Scene:
    def __init__(s): s.z = np.full((H,W), -1e9); s.n = np.zeros((H,W,3)); s.h = np.zeros((H,W)); s.id = np.full((H,W), -1); s.obj = np.full((H,W), -1); s.k = 0; s.faces = []
    def tri(s, P, obj, hts):
        # P: three (x, height, depth) points; the screen row is ground(depth) - height
        sc = [(p[0], BASE + p[2]*TILT - p[1]) for p in P]
        s.faces.append([(p[0], p[1], p[2]) for p in P])
        a, b, c = [np.array(p, float) for p in P]
        n = np.cross(b-a, c-a); L = np.linalg.norm(n)
        if L < 1e-6: return
        n /= L
        if (n[1] if obj == 0 else n[2]) < 0: n = -n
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
    nx, nz = 120, 84
    r = np.random.default_rng(11)
    def vn(u, v, sc, seed):
        g = np.random.default_rng(seed).random((64,64))
        return ndimage.map_coordinates(g, [v*sc, u*sc], order=1, mode='wrap')
    u = np.linspace(-250, 250, nx); w = np.linspace(-190, 190, nz); U, Wz = np.meshgrid(u, w)
    U = U + r.uniform(-1.8,1.8, U.shape); Wz = Wz + r.uniform(-1.8,1.8, U.shape)
    hgt = np.zeros_like(U)
    # summits at different depths: the great ones at the back, lower shoulders coming forward round them: (x, depth, height, radius)
    for px,pz,ph,pr in [(0,-35,222,128),(-80,-55,168,88),(88,-60,176,92),(-148,-10,112,82),(150,-20,120,82),(-46,32,118,66),(52,42,100,62),(-112,58,70,52),(108,62,74,50),(4,82,56,48),(-182,26,58,50),(184,30,54,48),(10,-100,130,66)]:
        px, pz, ph, pr = px*.84, pz*.84, ph*.9, pr*.82
        dist = np.sqrt((U-px)**2 + ((Wz-pz)*1.12)**2)
        ang = np.arctan2(Wz-pz, U-px)
        flute = 1 + .3*np.abs(np.sin(ang*4 + px)) - .15
        hgt = np.maximum(hgt, ph*np.clip(1 - dist/(pr*flute), 0, 1)**.9)
    ridged = 1 - np.abs(vn(U/230+3, Wz/230+3, 9, 1)*2-1)
    hgt *= .72 + .42*ridged
    hgt += (vn(U/230+5, Wz/230+5, 30, 2)-.5)*22*(hgt>3)
    step = 24
    hgt = np.where(hgt>0, (np.floor(hgt/step) + np.clip((hgt/step % 1)*2.4, 0, 1))*step*.45 + hgt*.55, 0)
    hgt = np.maximum(hgt, 0)
    for j in range(nz-1):
        for i in range(nx-1):
            q = [(U[a,b], hgt[a,b], Wz[a,b]) for a,b in ((j,i),(j,i+1),(j+1,i+1),(j+1,i))]
            for t in ((0,1,2),(0,2,3)):
                if max(q[k][1] for k in t) < 2: continue
                S.tri([(q[k][0]+400, q[k][1], q[k][2]) for k in t], 0, [q[k][1]/240 for k in t])
    # blocks of ice broken off and thrown round the foot
    rnd = random.Random(21)
    edge = np.argwhere((hgt < 2) & (ndimage.maximum_filter(hgt, 5) > 6))
    picks = list(map(tuple, edge)); rnd.shuffle(picks); used = []
    for j,i in picks:
        x, z = U[j,i], Wz[j,i]
        if z < -20 or any(abs(x-a) < 17 and abs(z-b) < 17 for a,b in used): continue
        used.append((x,z))
        out = rnd.uniform(4, 26); ang = math.atan2(z+20, x); big = rnd.random()
        S.crystal(1+len(used), 400 + x + math.cos(ang)*out, z + math.sin(ang)*out, 5 + big*9, 8 + big*24, rnd.uniform(-.8,.8), 5, seed=80+len(used), tip=.35)
        if len(used) > 30: break
    m, face, obj = edges(S); lit, spec = shade(S)
    P = pal('#08123f','#0d2a75','#134b9e','#1d74c2','#3aa6dc','#78d0ee','#b9ecfa','#eafcff','#ffffff')
    flute = noise((3,34), 8); fine = noise((2,9), 9); lay = np.sin(yy/4.2 + noise((40,10),10)*7)
    side = np.array([-.82,.42,.38]); side /= np.linalg.norm(side)
    sun = np.clip((S.n*side).sum(2), 0, 1)
    far = np.clip((-S.z - 20)/90, 0, 1)   # what stands further back is deeper blue
    v = .7 + sun*6.4 + (flute-.5)*1.5 + (fine-.5)*.8 + (S.h-.25)*1.7 + DITH*.6 + spec*1.5 - far*1.1 - np.clip((xx-392)/120, -.35, 1)*1.7   # and the whole side away from the sun is in shadow
    v += np.where(lay > .9, .9, 0) - np.where(lay < -.93, 1, 0)
    col = P[np.clip(np.round(v),0,7).astype(int)]
    ny = S.n[...,1]
    snow = m & (ny > .62) & (noise((6,4),12) + S.h*.5 > .55)
    col[snow] = P[6]; col[snow & (sun > .45)] = P[7]; col[snow & (sun > .7)] = P[8]; col[snow & (sun < .3)] = P[5]; col[snow & (sun < .12)] = P[3]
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
    ring = ndimage.binary_dilation(m) & ~m & ~np.roll(m, 1, 0); col[ring] = P[0]; m = m | ring
    # the foot fades into frost: the lowest faces take the colour of the ground they stand in
    foot = m & (S.h < .11) & (S.obj == 0) & (noise((5,4),5) + DITH*.5 + (.11-S.h)*5 > 1.05)
    col[foot] = (178,222,236); col[foot & (noise((3,3),6) > .55)] = (218,244,250)
    return col, m, S

col, m, S = glacier()

# ---------- what lies flat on the ground under it: the shadow it throws, the frost heaped round it and the earth it has split ----------
def flat(tris, to):
    im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
    for P in tris: d.polygon([to(*p) for p in P], fill=255)
    return np.array(im) > 0
print_ = flat(S.faces, lambda x, h, z: (x, BASE + z*TILT))
shadow = flat(S.faces, lambda x, h, z: (x + h*1.55, BASE + (z + h*.42)*TILT)) | print_
G = np.zeros((H,W,4), np.uint8)
def lay(mask, c, a=255): G[mask] = (*c, a)
# split ground: jagged cracks running out from under it
rnd = random.Random(8); im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
def crack(x, z, a, n, width):
    for i in range(n):
        a2 = a + rnd.uniform(-.55,.55); L = rnd.uniform(11,20); nx, nz = x + math.cos(a2)*L, z + math.sin(a2)*L
        d.line([(x, BASE+z*TILT), (nx, BASE+nz*TILT)], fill=255, width=max(1, round(width*(1-i/n))))
        if rnd.random() < .25 and width > 1: crack(nx, nz, a + rnd.choice((-1,1))*.9, max(2, n-i-2), width-1)
        x, z = nx, nz
for i in range(17):
    a = i/17*6.283 + rnd.uniform(-.15,.15)
    crack(400 + math.cos(a)*150, -8 + math.sin(a)*78, a, rnd.randint(4,7), 3)
cr = np.array(im) > 0
apron = ndimage.binary_dilation(print_, iterations=10)
dist = ndimage.distance_transform_edt(~print_)
lumps = noise((9,6), 41)*.65 + noise((3,3), 42)*.35
heap = apron & ~ndimage.binary_erosion(print_, iterations=9) & (lumps + DITH*.25 - dist/19 > .2)
lay(cr, (16,57,127)); lay(np.roll(cr, 1, 0) & ~cr, (240,252,255))
lay(heap, (176,220,234)); lay(heap & (lumps > .52), (214,243,250)); lay(heap & ~np.roll(heap, 1, 0), (255,255,255)); lay(heap & ~np.roll(heap, -2, 0), (92,160,205))
lay(shadow & ~print_ & ~heap & (G[...,3] == 0), (8,22,70), 150); G[shadow & (G[...,3] == 255), :3] = (G[shadow & (G[...,3] == 255), :3]*.66 + np.array([10,28,90])*.34).astype(np.uint8)
lay(ndimage.binary_dilation(print_, iterations=3) & ~print_ & (yy > BASE-30), (46,104,164))
gy, gx = np.nonzero(G[...,3]); gbox = (gx.min(), gy.min(), gx.max()+1, gy.max()+1)
Image.fromarray(G, 'RGBA').crop(gbox).save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fx', 'glacier-ground.png'), optimize=True)
print('ground', int(gbox[0]-400)*2, int(gbox[1]-225)*2, int(gbox[2]-gbox[0]), int(gbox[3]-gbox[1]))
# cut into upright pieces with broken edges, so that it can rise, hide and fall apart piece by piece
CUTS = [232, 286, 330, 374, 428, 470, 516, 568]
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

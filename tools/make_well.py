# python3 tools/make_well.py  (needs numpy, pillow, scipy) — paints fx/zushi-well.png, the pictures of Gravity's awakened Z, the caving ground
# One art pixel = 2 x 2 on the screen. 32 frames of 232 x 180: 0-5 it opens, 6-17 it turns (a loop), 18-25 the slam, 26-31 it closes
# row 0 goes under the bodies (the pit, the rock, the smoke), row 1 over them (the pillars of weight, what flies). The ground itself is bent in the game
import numpy as np, math, random
from pathlib import Path
from PIL import Image, ImageDraw
from scipy import ndimage
FW, FH, CX, CY = 232, 180, 116, 92
yy, xx = np.mgrid[0:FH, 0:FW].astype(float)
B4 = (np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])+.5)/16
DITH = B4[np.mgrid[0:FH,0:FW][0]%4, np.mgrid[0:FH,0:FW][1]%4]-.5
SQ = .54  # the island is seen from above: a circle on the ground is this much lower than wide

def paint(img, m, c, a=1.0):  # over, with its own see-through
    if not m.any(): return
    da = img[m, 3]; oa = a + da*(1-a)
    img[m, :3] = (np.array(c, float)*a + img[m, :3]*(da*(1-a))[:, None]) / np.maximum(oa, 1e-6)[:, None]; img[m, 3] = oa
def noise(sx, sy, seed, x=None, y=None):
    n = np.random.default_rng(seed).random((64, 64))
    return ndimage.map_coordinates(n, [(yy if y is None else y)/sy, (xx if x is None else x)/sx], order=1, mode='wrap')
def poly(pts):
    S = 4; im = Image.new('L', (FW*S, FH*S), 0); ImageDraw.Draw(im).polygon([(x*S, y*S) for x, y in pts], fill=255)
    return np.array(im.resize((FW, FH), Image.BOX)) >= 128
def line(pts, w=1.1):
    S = 4; im = Image.new('L', (FW*S, FH*S), 0); ImageDraw.Draw(im).line([(x*S, y*S) for x, y in pts], fill=255, width=int(w*S), joint='curve')
    return np.array(im.resize((FW, FH), Image.BOX)) >= 110

def wisp(img, P, w, c, al=1.0, seed=1, thread=True):  # torn smoke of gravity: pointed at both ends, lit on one side, never a flat band
    N = len(P); P = np.array(P, float); L = []; R = []; nz = np.random.default_rng(seed).random(N)
    for i, p in enumerate(P):
        t = i/(N-1); v = P[min(i+1, N-1)]-P[max(i-1, 0)]; n = np.array((-v[1], v[0]))/(np.hypot(*v)+1e-6)
        h = w*max(math.sin(math.pi*(t*.98+.01)), 0)**1.1*(.8+.45*nz[i//3*3])
        L.append(tuple(p+n*h)); R.append(tuple(p-n*h*.6))
    m = poly(L+R[::-1]); c = np.array(c, float); tex = noise(3, 3, seed)+DITH*.5
    paint(img, ndimage.binary_dilation(m, iterations=2) & ~m & (DITH > .05), c*.6, .55*al)
    paint(img, m, c*.72, al*.9); paint(img, m & (tex > .45), c, al); paint(img, m & (tex > .72), np.minimum(c*1.28+20, 255), al)
    paint(img, m & ~np.roll(m, 1, 0), np.minimum(c*1.5+50, 255), al); paint(img, m & ~np.roll(m, -1, 0), c*.45, al)
    if thread: paint(img, line([tuple(p) for p in P[int(N*.28):int(N*.86)]]) & m & (noise(4, 4, seed+1) > .3), (240, 232, 255), al)

def spiral(img, cx, cy, a0, r0, r1, turn, w, c, al, seed, thread=True):
    P = [(cx+math.cos(a0+turn*t)*(r0+(r1-r0)*t), cy+math.sin(a0+turn*t)*(r0+(r1-r0)*t)*SQ) for t in np.linspace(0, 1, 56)]
    wisp(img, P, w, c, al, seed, thread)

def rock(img, x, y, s, seed, al=1.0):  # a broken stone with faces: lit on top, dark below, the weight's light on its underside
    r = random.Random(seed); n = r.choice([5, 6]); s = max(s, 2.6)
    pts = [(x+math.cos(i/n*6.283+r.uniform(-.4, .4))*s*r.uniform(.6, 1.45), y+math.sin(i/n*6.283+r.uniform(-.4, .4))*s*r.uniform(.55, 1.2)) for i in range(n)]
    m = poly(pts); paint(img, ndimage.binary_dilation(m) & ~m, (40, 22, 44), al); paint(img, m, (104, 80, 70), al)
    for i in range(n):
        a, b = pts[i], pts[(i+1) % n]; f = poly([a, b, (x, y-s*.1)]) & m
        L = -(((a[1]+b[1])/2-y)*.85+((a[0]+b[0])/2-x)*.5)/s
        paint(img, f, (184, 154, 118) if L > .45 else (140, 108, 86) if L > 0 else (92, 66, 66) if L > -.5 else (58, 40, 54), al)
    paint(img, m & ~np.roll(m, -1, 0), (176, 126, 250), al)

def facets(img, m, n, seed):
    r = np.random.default_rng(seed); ys, xs = np.nonzero(m)
    if not len(ys): return
    i = r.choice(len(ys), min(n, len(ys)), replace=False); P = list(zip(xs[i], ys[i]))
    d = np.stack([np.hypot(xx-px, (yy-py)*1.6) for px, py in P]); cell = np.argmin(d, 0); srt = np.sort(d, 0)
    pal = [(52, 34, 52), (80, 56, 62), (112, 84, 70), (146, 114, 86), (180, 148, 112)]
    for k, (px, py) in enumerate(P):
        c = m & (cell == k); t = int(r.integers(0, 4)); paint(img, c, pal[t]); paint(img, c & ((yy-py)+(xx-px)*.5 < -2), pal[t+1])
    if len(P) > 1: paint(img, m & ((srt[1]-srt[0]) < 1.0), (30, 18, 34))

# the pit, k = how far it has opened (0-1), turn = the phase of the loop (0-1), one sixth of a turn
def pit(under, over, k, turn, al=1.0):
    cx, cy = CX, CY; R = 78*k; ry = R*SQ
    if R < 6: R, ry = 6, 3
    spin = turn*math.tau/6
    ang = np.arctan2((yy-cy)/SQ, xx-cx)
    def ragged(yo, seed, lim):  # a broken rim
        a = np.arctan2((yy-cy-yo)/SQ, xx-cx)
        j = noise(1, 1, seed, x=(a+math.pi)*7.0, y=np.zeros_like(a))-.5
        return np.hypot(xx-cx, (yy-cy-yo)/SQ) / R + j*.13 < lim
    top = ragged(0, 11, 1.0)
    # the torn lip: pale earth, then cracks running out into the island
    paint(under, ndimage.binary_dilation(top, iterations=2) & ~top, (186, 156, 112), al)
    paint(under, ndimage.binary_dilation(top, iterations=1) & ~top, (92, 66, 66), al)
    r = random.Random(7)
    for i in range(15):
        a = i/15*math.tau+r.uniform(-.2, .2); x, y = cx+math.cos(a)*R, cy+math.sin(a)*ry; pts = [(x, y)]
        for _ in range(r.randint(3, 6)):
            a2 = a+r.uniform(-.8, .8); x, y = x+math.cos(a2)*7*k, y+math.sin(a2)*7*SQ*k; pts.append((x, y))
        m = line(pts, 1.1) & ~top; paint(under, m, (36, 16, 60), al); paint(under, np.roll(m, 1, 0) & ~m & ~top, (178, 140, 240), .7*al)
    # the steps down: each ring lower and darker, seen over the island that still shows through, rock on the far wall
    depth = 7*k
    for i, (lim, dark) in enumerate([(1.0, .34), (.76, .52), (.54, .7), (.34, .86)]):
        yo = i*depth; m = ragged(yo, 11+i, lim) & top
        paint(under, m, (34, 14, 66), (dark-(0 if i == 0 else .16))*al)
        face = m & ~ragged(yo+depth+3, 11+i, lim) & (yy < cy+yo)
        facets(under, face, int(44*lim), 50+i)
        paint(under, face & ~np.roll(face, 1, 0), (196, 166, 255), al)
    # the heart
    hy = cy+3*depth
    q = np.hypot((xx-cx)/(20*k+2), (yy-hy)/(10*k+1)) + (noise(3, 3, 9)-.5)*.3
    for lim, c, a_ in [(1.55, (96, 54, 180), .8), (1.18, (176, 132, 255), 1), (.84, (248, 242, 255), 1), (.48, (20, 6, 40), 1)]: paint(under, q < lim, c, a_*al)
    # smoke spiralling down into it: six arms, all alike, so that a sixth of a turn brings the picture back
    for i in range(6):
        a = i*math.tau/6+spin
        spiral(under, cx, hy-4*k, a, R*1.3, 8, 2.9, 5.2*k+1, (128, 92, 230), .95*al, 21)
        spiral(under, cx, hy-4*k, a+.42, R*1.02, 10, 2.6, 2.0*k+.5, (214, 196, 255), .9*al, 33, thread=False)
    # pillars of weight coming down into the hole: over the bodies, thin, never hiding them
    for i, (dx, w, ph) in enumerate([(-22, 2.2, .0), (-10, 3.4, .35), (1, 4.6, .7), (13, 3.0, .15), (23, 2.0, .55)]):
        x1 = cx+dx*k; top_y = max(2, hy-88*k); P = [(x1+dx*.35*(1-t), top_y+(hy-4-top_y)*t) for t in np.linspace(0, 1, 40)]
        wisp(over, P, w*k*.8, (150, 112, 240), .62*al, 60+i, thread=False)
        for j in range(3):  # beads of light run down it
            u = (turn*2+ph+j/3) % 1; y = top_y+(hy-6-top_y)*u*u
            paint(over, line([(x1+dx*.35*(1-u*u), y-9*u), (x1+dx*.35*(1-u*u), y)], 1.1), (240, 232, 255), .9*al*k)
    # stones and dust sliding in from all round, faster as they near the middle
    for j in range(16):
        u = (turn+j*.381) % 1; a = j*2.4+u*u*2.2; rr = R*1.42*(1-u*u*.86); x, y = cx+math.cos(a)*rr, cy+math.sin(a)*rr*SQ+u*u*3*depth
        lift = math.sin(u*math.pi)*(5+(j % 4)*5)
        trail = [(cx+math.cos(a-t*.3)*(rr+t*13), cy+math.sin(a-t*.3)*(rr+t*13)*SQ+u*u*3*depth-lift*(1-t)) for t in np.linspace(0, 1, 8)]
        paint(over if j % 2 else under, line(trail) & (DITH > -.2), (196, 170, 255), .75*al*min(1, u*4)*(1-u**6))
        rock(over if j % 2 else under, x, y-lift, (2.6+(j % 3)*1.3)*(1-u*.55)*k, 100+j, al*min(1, u*5)*(1-u**8))

def slam(under, over, u):  # the whole weight comes down: white heart, a ragged ring thrown out, stone thrown up, then it settles
    cx, cy = CX, CY+21
    d = np.hypot(xx-cx, (yy-cy)/SQ); a = np.arctan2((yy-cy)/SQ, xx-cx); jag = noise(1, 1, 5, x=(a+math.pi)*13, y=np.full_like(a, u*6))-.5
    for late, width, c in [(0, 13, (255, 252, 255)), (.14, 8, (178, 132, 255))]:
        v = (u-late)/(1-late)
        if v <= 0: continue
        R = 14+98*(1-(1-v)**3); wd = width*(1-v)+1.5; m = np.abs(d+jag*16-R) < wd
        paint(under, m & (DITH+(1-v) > .25), c); paint(under, (np.abs(d+jag*16-R-wd-1) < 1.2), (60, 30, 130), 1-v*.6)
    if u < .55:
        v = u/.55
        for i in range(22):  # long splinters of light, all from the heart
            an = i/22*math.tau+(i % 3)*.11; r0 = 6+70*v; r1 = r0+(46+(i*37 % 30))*(1-v)
            p0 = (cx+math.cos(an)*r0, cy+math.sin(an)*r0*SQ-4); p1 = (cx+math.cos(an)*r1, cy+math.sin(an)*r1*SQ-4); n = (-math.sin(an)*2.4*(1-v), math.cos(an)*2.4*(1-v)*SQ)
            m = poly([(p0[0]+n[0], p0[1]+n[1]), p1, (p0[0]-n[0], p0[1]-n[1])]); paint(over, ndimage.binary_dilation(m) & ~m, (120, 80, 220)); paint(over, m, (248, 242, 255))
        rr = 30*(1-v)+3; paint(over, d+jag*9 < rr, (206, 182, 255), .9*(1-v)); paint(over, d+jag*9 < rr*.55, (255, 255, 255), 1-v*.7)
    for j in range(26):
        an = j*2.4; far = 20+((j*53) % 74); h = math.sin(min(1, u*1.1)*math.pi)*(14+(j*31 % 40))
        x, y = cx+math.cos(an)*far*(.25+.75*(1-(1-u)**2)), cy+math.sin(an)*far*SQ*(.25+.75*(1-(1-u)**2))
        rock(over, x, y-h, 2.6+(j % 4)*1.1, 200+j, 1-max(0, u-.8)*5)
    # a column of broken air straight up
    if u < .7:
        for i, (dx, w) in enumerate([(-9, 4), (0, 8), (10, 3.5)]):
            P = [(cx+dx*(1+t*1.4)+math.sin(t*7+i+u*9)*2, cy-t*(76-20*abs(i-1))*min(1, u*4)) for t in np.linspace(0, 1, 36)]
            wisp(over, P, w*(1-u), (170, 130, 250), .9, 80+i)

def frame(n):
    under, over = np.zeros((FH, FW, 4)), np.zeros((FH, FW, 4))
    if n < 6: pit(under, over, 1-(1-(n+1)/6.5)**2, (n/12) % 1)
    elif n < 18: pit(under, over, 1.0, (n-6)/12)
    elif n < 26:
        u = (n-18)/8; pit(under, over if u > .5 else np.zeros((FH, FW, 4)), 1.0-.12*u, ((n-6)/12) % 1); slam(under, over, u+.02)
    else:
        u = (n-26)/6; pit(under, over, .88*(1-u*.55), ((n-6)/12) % 1, al=1-u)
    return under, over

sheet = np.zeros((FH*2, FW*32, 4), np.uint8)
for n in range(32):
    for row, img in enumerate(frame(n)):
        a = np.clip(img[..., 3], 0, 1); a = np.where(a > .98, 1, np.round(a*6)/6)  # few steps of see-through, like the rest of the island
        sheet[row*FH:(row+1)*FH, n*FW:(n+1)*FW] = np.dstack([np.clip(img[..., :3]/6, 0, 42).round()*6, a*255]).astype(np.uint8)
out = Path(__file__).resolve().parent.parent/'fx'/'zushi-well.png'
Image.fromarray(sheet).save(out, optimize=True); print(out, out.stat().st_size)

# ---------- the awakened X, the falling sky ----------
def save(rows, name):  # rows of RGBA cells, in the same few steps of colour and see-through as the pit
    sheet = np.concatenate([np.concatenate(r, 1) for r in rows], 0)
    a = np.clip(sheet[..., 3], 0, 1); a = np.where(a > .98, 1, np.round(a*6)/6)
    out = Path(__file__).resolve().parent.parent/'fx'/name
    Image.fromarray(np.dstack([np.clip(sheet[..., :3]/6, 0, 42).round()*6, a*255]).astype(np.uint8)).save(out, optimize=True); print(out, out.stat().st_size)

# 1) five blocks of the island: the hole it leaves, the root of rock under it, the shape of its top (the game fills it with the very ground that was there), and its lip
BLOCKS = [(38, 17), (28, 12), (27, 12), (22, 10), (25, 11)]  # half width, half height of each top, in art pixels
def blocks():
    global FW, FH, yy, xx, DITH
    keep = FW, FH, yy, xx, DITH
    FW, FH = 112, 104; yy, xx = np.mgrid[0:FH, 0:FW].astype(float); DITH = B4[np.mgrid[0:FH,0:FW][0] % 4, np.mgrid[0:FH,0:FW][1] % 4]-.5
    cx, cy = 56, 40; rows = [[], [], [], []]
    for v, (rx, ry) in enumerate(BLOCKS):
        r = random.Random(20+v); n = 11
        P = [(cx+math.cos(i/n*math.tau)*rx*r.uniform(.8, 1.15), cy+math.sin(i/n*math.tau)*ry*r.uniform(.8, 1.15)) for i in range(n)]
        top = poly(P)
        hole, root, mask, lip = (np.zeros((FH, FW, 4)) for _ in range(4))
        paint(hole, ndimage.binary_dilation(top, iterations=2) & ~top, (186, 156, 112)); paint(hole, ndimage.binary_dilation(top) & ~top, (92, 66, 66))
        paint(hole, top, (30, 12, 52)); facets(hole, top & (yy < cy-ry*.2), int(rx), 60+v)
        paint(hole, top & (np.hypot((xx-cx)/(rx*.75), (yy-cy-ry*.45)/(ry*.55))+(noise(5, 4, v)-.5)*.6 < 1), (110, 66, 200), .85)
        paint(hole, top & (np.hypot((xx-cx)/(rx*.4), (yy-cy-ry*.6)/(ry*.3))+(noise(3, 3, v+1)-.5)*.6 < 1), (196, 160, 252))
        # the root: jagged, hanging from the front half of the top
        front = sorted([p for p in P if p[1] >= cy-ry*.35], key=lambda p: p[0]); deep = rx*.8; k = len(front); low = []
        for i in range(2*k-1):
            u = i/(2*k-2); x = front[-1][0]+(front[0][0]-front[-1][0])*u; y0 = front[0][1]+(front[-1][1]-front[0][1])*(1-u)
            low.append((x, y0+math.sin(math.pi*(.1+.8*u))*deep*(1.0 if i % 2 else .55)*r.uniform(.8, 1.2)))
        U = poly(front+low) | np.roll(top, 6, 0); whole = U | top
        d = ndimage.distance_transform_edt(~whole); g = (d > 0) & (d < 8)
        for lv in (1, 2, 3): paint(root, g & (np.clip(1-d/8, 0, 1)+DITH*.3 > lv/4), (130, 80, 230), .28)
        paint(root, ndimage.binary_dilation(whole) & ~whole, (34, 14, 56)); paint(root, U, (104, 76, 70)); facets(root, U, int(rx*1.2), 70+v)
        paint(root, U & ~np.roll(U, -1, 0), (178, 128, 252))
        paint(mask, top, (255, 255, 255))
        paint(lip, top & ~np.roll(top, -1, 0), (70, 104, 52)); paint(lip, top & ~np.roll(top, 1, 0), (196, 224, 140)); paint(lip, top & ~np.roll(top, 1, 1), (140, 190, 100))
        for row, img in zip(rows, (hole, root, mask, lip)): row.append(img)
    FW, FH, yy, xx, DITH = keep
    save(rows, 'zushi-sky.png')

# 2) everything round them, big: 6 frames as the island tears loose, 12 while it all hangs (a loop), 16 of the crash. A row behind the blocks and a row in front
AW, AH, AX, AY, COLS = 300, 250, 150, 148, 9
def bolt(img, p0, p1, seed, al=1.0, fork=True):  # broken, forked lightning: white at the core, violet round it
    r = random.Random(seed); P = [p0, p1]
    for k in range(5):
        Q = [P[0]]
        for a, b in zip(P, P[1:]):
            d = math.hypot(b[0]-a[0], b[1]-a[1]); n = (-(b[1]-a[1])/(d+1e-6), (b[0]-a[0])/(d+1e-6)); j = r.uniform(-.22, .22)*d
            Q += [((a[0]+b[0])/2+n[0]*j, (a[1]+b[1])/2+n[1]*j), b]
        P = Q
    m = line(P, 1.2); paint(img, ndimage.binary_dilation(m, iterations=2) & (DITH > -.1), (120, 70, 230), .55*al); paint(img, ndimage.binary_dilation(m), (186, 150, 255), al); paint(img, m, (255, 252, 255), al)
    if fork:
        for i in (len(P)//3, len(P)*2//3):
            a = P[i]; bolt(img, a, (a[0]+r.uniform(-30, 30), a[1]+r.uniform(-20, 26)), seed*7+i, al*.85, False)
def cloud(img, x, y, rx, ry, seed, al=1.0):  # billowing dust: a heap of ragged puffs, lit from above, with a dark rim
    r = random.Random(seed); wx = xx+(noise(5, 5, seed)-.5)*7; wy = yy+(noise(5, 5, seed+1)-.5)*7
    puffs = [(x+r.uniform(-rx, rx)*.75, y+r.uniform(-ry, ry)*.55, r.uniform(.3, .55)) for _ in range(9)]
    m = np.zeros(yy.shape, bool); lit = np.zeros_like(m); deep = np.zeros_like(m)
    for px, py, k in puffs:
        q = np.hypot((wx-px)/(rx*k+1), (wy-py)/(ry*k*1.4+1)); one = q < 1; m |= one
        up = np.hypot((wx-px+rx*k*.22)/(rx*k*.72+1), (wy-py+ry*k*.45)/(ry*k+1)) < 1; lit = (lit & ~one) | (up & one); deep = (deep & ~one) | (one & (wy > py+ry*k*.45))
    paint(img, ndimage.binary_dilation(m) & ~m, (96, 72, 100), al*.85); paint(img, m, (178, 156, 146), al); paint(img, deep, (132, 108, 126), al); paint(img, lit, (214, 198, 176), al)
    paint(img, lit & (noise(3, 3, seed+2)+DITH*.3 > .66), (244, 234, 214), al)
def starburst(img, x, y, rx, ry, n, seed, c, edge=None, al=1.0, inner=.45):
    r = random.Random(seed); P = []
    for i in range(2*n):
        a = i/(2*n)*math.tau; k = r.uniform(.75, 1.35) if i % 2 == 0 else inner*r.uniform(.8, 1.1); P.append((x+math.cos(a)*rx*k, y+math.sin(a)*ry*k))
    m = poly(P)
    if edge: paint(img, ndimage.binary_dilation(m, iterations=2) & ~m, edge, al)
    paint(img, m, c, al)
def ring(img, x, y, R, wd, seed, al=1.0):  # a ragged wave of force along the ground
    a = np.arctan2((yy-y)/SQ, xx-x); d = np.hypot(xx-x, (yy-y)/SQ)+(noise(1, 1, seed, x=(a+math.pi)*13, y=np.zeros_like(a))-.5)*14
    paint(img, (np.abs(d-R) < wd+2.5) & (DITH > -.2), (96, 54, 190), al*.8); paint(img, np.abs(d-R) < wd, (186, 150, 255), al); paint(img, np.abs(d-R) < wd*.45, (255, 252, 255), al)
def torrent(img, x, y, h, w, seed, turn, al=1.0):  # the holes pour upward
    P = [(x+math.sin(t*6+seed+turn*math.tau)*4*t, y-h*t) for t in np.linspace(0, 1, 44)]
    wisp(img, P, w, (128, 88, 230), .9*al, seed, thread=False)
    for j in range(3):
        u = (turn+j/3+seed*.13) % 1; i0 = int(u*34); paint(img, line(P[i0:i0+8], 1.2), (244, 236, 255), al*(1-u*.6))
HOLES = [(31, -23), (-39, -20), (-3, 3), (41, 18), (-35, 23)]  # the five blocks, in art pixels from the middle
def sky_frame(n):
    back, front = np.zeros((AH, AW, 4)), np.zeros((AH, AW, 4)); cx, cy = AX, AY; r = random.Random(3)
    def rising(turn, al):
        for i, (dx, dy) in enumerate(HOLES):
            torrent(back, cx+dx, cy+dy+6, 96+(i % 3)*18, 9.5 if i == 2 else 7, 40+i, turn, al)
        rr = random.Random(5)
        for i in range(52):
            u = (turn+rr.random()) % 1; x = cx+rr.uniform(-112, 112); base = cy+rr.uniform(-26, 52); y = base-u*u*118; L = 8+30*u; f = min(1, u*5)*(1-u**5)*al
            layer = front if i % 3 == 0 else back
            paint(layer, line([(x, min(AH-2, y+L)), (x, y)]), (160, 116, 240), .85*f); paint(layer, line([(x, y+L*.3), (x, y)]), (246, 240, 255), f)
            if i % 2 == 0: rock(layer, x, y-3, 2.4+(i % 4)*1.3, 400+i, f)
    def vortex(turn, k, al=1.0):  # where down has gone: a mouth open in the sky above them
        vx, vy = cx, cy-72
        for i in range(6):
            a = i*math.tau/6+turn*math.tau/6
            spiral(back, vx, vy, a, 92*k, 6, 2.8, 6*k, (108, 72, 214), .92*al, 21)
            spiral(back, vx, vy, a+.45, 62*k, 8, 2.5, 2.2*k, (222, 206, 255), .9*al, 33, thread=False)
        q = np.hypot((xx-vx)/(19*k+1), (yy-vy)/(10*k+1))+(noise(3, 3, 9)-.5)*.35
        for lim, c in [(1.6, (96, 54, 180)), (1.2, (180, 138, 255)), (.86, (250, 246, 255)), (.56, (16, 4, 34))]: paint(back, q < lim, c, al)
    def arcs(seed, al=1.0):
        rr = random.Random(seed)
        for k in range(3):
            a = rr.choice(HOLES); b = (rr.uniform(-50, 50), -70) if k == 0 else rr.choice([h for h in HOLES if h != a])
            bolt(front if k else back, (cx+a[0]+rr.uniform(-14, 14), cy+a[1]-36+rr.uniform(-10, 10)), (cx+b[0], cy+b[1]-(0 if k == 0 else 36)), seed*11+k, al)
    if n < 6:  # it tears loose
        u = n/6; rising(u*.5, u); vortex(u*.3, .25+.75*u, u)
        for i, (dx, dy) in enumerate(HOLES):
            starburst(back, cx+dx, cy+dy, 46*(1-u*.4), 24*(1-u*.4), 9, 70+i, (184, 146, 255), (80, 42, 170), 1-u*.8)
            for j in (-1, 1): cloud(front if dy > 0 else back, cx+dx+j*(20+26*u), cy+dy+8, 16+8*u, 9+4*u, 80+i*3+j, 1-u*.6)
        ring(back, cx, cy+4, 20+120*u, 6*(1-u)+1.5, 5, 1-u*.5)
        if n < 3:
            for i in range(18):
                a = i/18*math.tau; bolt(front, (cx+math.cos(a)*16, cy+math.sin(a)*9), (cx+math.cos(a)*(70+i % 3*22), cy+math.sin(a)*(38+i % 3*12)-10), 90+i+n*31, 1-u, False) if i % 3 == 0 else None
    elif n < 18:  # it all hangs there
        t = (n-6)/12; rising(t, 1); vortex(t, 1.0); arcs(200+(n-6)//2)
    else:  # down is down again
        u = (n-18)/16
        if u < .12: starburst(back, cx, cy+4, 148, 78, 22, 7, (255, 252, 255), (150, 100, 245), 1, .34)
        for late, wd in [(0, 10), (.18, 7), (.4, 4)]:
            v = (u-late)/(1-late)
            if 0 < v: ring(back, cx, cy+6, 18+128*(1-(1-v)**3), wd*(1-v)+1, 11, 1-v*v)
        if u < .5:
            v = u/.5
            starburst(back, cx, cy+4, 108*(.6+.6*v), 56*(.6+.6*v), 19, 1+n % 2, (132, 88, 232), (60, 30, 140), 1-v*v)
            starburst(front, cx, cy+4, 62*(1-v*.5), 30*(1-v*.5), 15, 3+n % 2, (206, 184, 255), None, 1-v)
            starburst(front, cx, cy+4, 30*(1-v), 16*(1-v), 11, 5+n % 2, (255, 255, 255), None, 1-v*v, .55)
            for i in range(3): bolt(front, (cx, cy), (cx+math.cos(i*2.1+n*1.7)*130, cy+math.sin(i*2.1+n*1.7)*64-12), 300+i+n*13, 1-v)
        if u < .7:
            for i, (dx, w) in enumerate([(-18, 7), (0, 15), (20, 6)]):
                P = [(cx+dx*(1+t*1.7)+math.sin(t*7+i+u*9)*3, cy+4-t*(140-40*abs(i-1))*min(1, .4+u*3)) for t in np.linspace(0, 1, 40)]
                wisp(front, P, w*(1-u/.7), (170, 128, 250), .92, 80+i)
        grow = 1-(1-u)**2; fade = 1-max(0, u-.55)/.45
        for i in range(17):  # the dust rolls out from all round, thinning as it goes
            a = i/17*math.tau+.2; d = 28+74*grow+(i % 3)*9
            cloud(front if math.sin(a) > -.1 else back, cx+math.cos(a)*d, cy+2+math.sin(a)*d*SQ-6*grow, 8+9*grow-(i % 2)*2, 5+6*grow, 500+i, fade*min(1, .35+u*4)*(1-.35*u))
        for j in range(44):
            a = j*2.4; far = 24+(j*53 % 110); h = math.sin(min(1, u*1.15)*math.pi)*(16+(j*31 % 76))
            x, y = cx+math.cos(a)*far*(.2+.8*grow), cy+math.sin(a)*far*SQ*(.2+.8*grow)
            rock(front if j % 2 else back, x, y-h, 2.6+(j % 5)*1.3, 700+j, fade)
    return back, front
def sky_air():
    global FW, FH, yy, xx, DITH
    keep = FW, FH, yy, xx, DITH
    FW, FH = AW, AH; yy, xx = np.mgrid[0:FH, 0:FW].astype(float); DITH = B4[np.mgrid[0:FH,0:FW][0] % 4, np.mgrid[0:FH,0:FW][1] % 4]-.5
    frames = [sky_frame(n) for n in range(34)]; blank = np.zeros((AH, AW, 4)); rows = []
    for layer in (0, 1):
        for y in range(4): rows.append([frames[y*COLS+x][layer] if y*COLS+x < 34 else blank for x in range(COLS)])
    FW, FH, yy, xx, DITH = keep
    save(rows, 'zushi-sky-air.png')
blocks()
sky_air()

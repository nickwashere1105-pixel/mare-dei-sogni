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

# 2) the air round them: 12 frames of everything falling upward (a loop), then 8 of the crash when down is down again
def air(n):
    img = np.zeros((FH, FW, 4)); cx, cy = CX, CY+14
    if n < 12:
        t = n/12; r = random.Random(3)
        for i in range(34):
            u = (t+r.random()) % 1; x = cx+r.uniform(-98, 98); base = cy+r.uniform(-30, 46)+abs(x-cx)*.0; y = base-u*u*92
            L = 7+26*u; fade = min(1, u*5)*(1-u**5)
            paint(img, line([(x, min(FH-2, y+L)), (x, y)]), (150, 110, 232), .8*fade); paint(img, line([(x, y+L*.3), (x, y)]), (240, 232, 255), fade)
            if i % 2 == 0: rock(img, x, y-3, 2.4+(i % 3)*1.1, 400+i, fade)
    else:
        u = (n-12)/8+.02; under, over = np.zeros((FH, FW, 4)), np.zeros((FH, FW, 4)); slam(under, over, u)
        for layer in (under, over):
            a = layer[..., 3]; oa = a+img[..., 3]*(1-a)
            img[..., :3] = (layer[..., :3]*a[..., None]+img[..., :3]*(img[..., 3]*(1-a))[..., None])/np.maximum(oa, 1e-6)[..., None]; img[..., 3] = oa
    return img
blocks()
save([[air(n) for n in range(20)]], 'zushi-sky-air.png')

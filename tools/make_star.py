#!/usr/bin/env python3
# Paints the pictures of the Gravity awakening's C, Hoshi Otoshi (a star pulled down on the island):
# fx/zushi-star.png (the burning rock, 6 frames), fx/zushi-impact.png (the ground: cracks, 4 rings of weight, 10 frames of the
# blast under the bodies and 10 over them), fx/zushi-rocks.png (6 stones) and fx/zushi-name.png (spikes x2, then the name).
# Run: python3 tools/make_star.py. Needs numpy, pillow, scipy (and the network once, for the font). The helpers come from make_well.py.
import math, random, re, urllib.parse, urllib.request
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

HERE = Path(__file__).resolve().parent
src = (HERE/'make_well.py').read_text()
exec(src[src.index('FW, FH, CX, CY'):src.index('def pit(')])
exec(src[src.index('AW, AH, AX, AY, COLS'):src.index('def torrent(')])

def size(w, h):  # the helpers paint on whatever these say
    global FW, FH, yy, xx, DITH
    FW, FH = w, h; yy, xx = np.mgrid[0:FH, 0:FW].astype(float); DITH = B4[np.mgrid[0:FH, 0:FW][0] % 4, np.mgrid[0:FH, 0:FW][1] % 4]-.5

def write(frames, cols, name):
    h, w = frames[0].shape[:2]; sheet = np.zeros((h*((len(frames)+cols-1)//cols), w*cols, 4))
    for i, f in enumerate(frames): sheet[i//cols*h:(i//cols+1)*h, i % cols*w:(i % cols+1)*w] = f
    a = np.clip(sheet[..., 3], 0, 1); a = np.where(a > .98, 1, np.round(a*6)/6)
    rgb = np.clip(sheet[..., :3]/6, 0, 42).round()*6; rgb[a == 0] = 0
    out = HERE.parent/'fx'/name; Image.fromarray(np.dstack([rgb, a*255]).astype(np.uint8)).save(out, optimize=True); print(out, out.stat().st_size)

# ---------- the star: a ball of broken faces, white hot underneath, trailing one great flame up and to the right ----------
SW, SH, SX, SY, R = 464, 448, 144, 304, 112  # the frame, the rock's middle in it, its radius
def star():
    size(SW, SH); mx, my = SX, SY
    u = (xx-mx)/R; v = (yy-my)/R; a = np.arctan2(v, u)
    rim = np.hypot(u, v)+(noise(1, 1, 17, x=(a+math.pi)*9, y=np.zeros_like(a))-.5)*.16+(noise(1, 1, 18, x=(a+math.pi)*28, y=np.zeros_like(a))-.5)*.07
    m = rim < 1
    rg = np.random.default_rng(3); ys, xs = np.nonzero(m); idx = rg.choice(len(ys), 120, replace=False)
    z = np.sqrt(np.clip(1-(u*u+v*v), .02, 1)); wx = u/(.55+.45*z)*R+(noise(9, 9, 5)-.5)*16; wy = v/(.55+.45*z)*R+(noise(9, 9, 6)-.5)*16
    d1 = np.full((FH, FW), 1e9); d2 = np.full((FH, FW), 1e9); cell = np.zeros((FH, FW), int); P = []
    for k, i in enumerate(idx):
        px, py = wx[ys[i], xs[i]], wy[ys[i], xs[i]]; P.append((px, py))
        q = np.hypot(wx-px, wy-py); near = q < d1; d2 = np.where(near, d1, np.minimum(d2, q)); cell = np.where(near, k, cell); d1 = np.where(near, q, d1)
    light = np.clip(-u*.55+v*.75, -1, 1)
    pal = [(34, 20, 42), (52, 32, 54), (76, 48, 66), (104, 68, 74), (140, 92, 82), (184, 124, 92), (226, 168, 112)]
    tone = rg.integers(-1, 2, len(P)); body = np.zeros((FH, FW, 4))
    for k, (px, py) in enumerate(P):
        c = m & (cell == k)
        if not c.any(): continue
        t = int(np.clip((light[c].mean()+1)*2.6+tone[k]*.7, 0, 6)); paint(body, c, pal[t])
        paint(body, c & ((wx-px)*.55-(wy-py)*.75 < -6), pal[min(t+1, 6)]); paint(body, c & ((wx-px)*.55-(wy-py)*.75 > 8), pal[max(t-1, 0)])
    edge = m & ((d2-d1) < 2.4); paint(body, edge, (24, 10, 32))
    frames = []
    for n in range(6):
        img = np.zeros((FH, FW, 4)); rr = random.Random(4+n*7)
        d = np.array((.62, -.78)); side = np.array((.78, .62))
        for k, c, al in [(1.0, (96, 40, 160), .85), (.82, (232, 70, 110), .95), (.62, (255, 142, 60), 1), (.4, (255, 216, 100), 1), (.18, (255, 250, 230), 1)]:
            L, Rr = [], []
            for i, t in enumerate(np.linspace(0, 1, 30)):
                p = np.array((mx, my))+d*t*330*(.55+.45*k); w = R*1.14*k*(1-t)**.7
                j = (1 if (i+n) % 2 else .72)+rr.uniform(-.08, .16)
                L.append(tuple(p+side*w*j+d*rr.uniform(0, 16))); Rr.append(tuple(p-side*w*j+d*rr.uniform(0, 16)))
            paint(img, poly(L+Rr[::-1]), c, al)
        heat = np.clip(-(u*.62-v*.78), 0, 1); beat = 1+.25*math.sin(n/6*math.tau)
        for k, c, al in [(1.2, (120, 40, 170), .5), (1.12, (236, 80, 96), .75), (1.06, (255, 168, 70), .95), (1.025, (255, 236, 170), 1)]:
            paint(img, (rim < 1+(k-1)*(.4+1.5*heat)*beat) & ~m, c, al)
        paint(img, m, (74, 48, 70)); paint(img, body[..., 3] > 0, (0, 0, 0)); img[m, :3] = body[m, :3]
        glow = np.clip(light*1.2+.1, 0, 1)+(noise(20, 20, 8)-.5)+.08*math.sin(n/6*math.tau)
        paint(img, edge & (glow > .18), (226, 66, 110)); paint(img, edge & (glow > .48), (255, 150, 60)); paint(img, edge & (glow > .76), (255, 234, 150))
        paint(img, m & (rim > .93) & (light > .25), (255, 190, 90)); paint(img, m & (rim > .97) & (light > .3), (255, 246, 210))
        for i in range(30):  # sparks and splinters torn off it, running back up the flame
            t = (n/6+i*.137) % 1; off = math.sin(i*5.3)*R*(1.1-t*.6)
            p = np.array((mx, my))+d*(R*.7+t*300)+side*off
            if 8 < p[0] < FW-8 and 8 < p[1] < FH-8: rock(img, p[0], p[1], 2+(i % 4)*1.4, 900+i, 1-t*.6)
        frames.append(img)
    write(frames, 3, 'zushi-star.png')

# ---------- the ground under it ----------
GW, GH, GX, GY = 640, 400, 320, 208
def cracks():
    img = np.zeros((FH, FW, 4)); r = random.Random(9); M = np.zeros((FH, FW), bool)
    def walk(x, y, a, n, w):
        pts = [(x, y)]
        for i in range(n):
            a2 = a+r.uniform(-.7, .7); x, y = x+math.cos(a2)*17, y+math.sin(a2)*17*SQ; pts.append((x, y))
            if i % 4 == 2 and w > 1.6: walk(x, y, a+r.choice([-1, 1])*r.uniform(.7, 1.3), r.randint(2, 5), w*.55)
        for i in range(len(pts)-1): M[...] |= line(pts[i:i+2], max(1.2, w*(1-i/len(pts))))
    for i in range(17): walk(GX, GY, i/17*math.tau+r.uniform(-.1, .1), r.randint(9, 15), 5.5)
    paint(img, ndimage.binary_dilation(M, iterations=2) & ~M, (120, 70, 220), .75); paint(img, ndimage.binary_dilation(M) & ~M, (210, 180, 255)); paint(img, M, (26, 6, 46))
    return img
def rings(n):  # the weight closing round: rings that draw in, crackling
    img = np.zeros((FH, FW, 4))
    for k, (rad, wd) in enumerate([(262, 4.5), (190, 3.5), (118, 2.6)]):
        ring(img, GX, GY, rad-n*18, wd*(.8+.2*(n % 2)), 30+k*7+n, .95)
    for i in range(9):
        a = i/9*math.tau+n*.31; bolt(img, (GX+math.cos(a)*250, GY+math.sin(a)*250*SQ), (GX+math.cos(a+.2)*(120+n*13), GY+math.sin(a+.2)*(120+n*13)*SQ-18), 50+i+n*17, .95)
    return img
def boom(n):
    u = n/9; under, over = np.zeros((FH, FW, 4)), np.zeros((FH, FW, 4)); grow = 1-(1-u)**2; fade = 1-max(0, u-.6)/.4*.6
    q = np.hypot(xx-GX, (yy-GY)/SQ)+(noise(5, 5, 41)-.5)*30  # the crater
    k = min(1, .5+u*2)
    paint(under, (q < 112*k) & (q >= 88*k), (190, 160, 116)); paint(under, q < 92*k, (48, 24, 54)); paint(under, q < 70*k, (108, 40, 104))
    paint(under, q < 46*k*(1-.4*u), (232, 90, 70)); paint(under, q < 30*k*(1-.6*u), (255, 176, 80)); paint(under, q < 14*(1-u), (255, 244, 200))
    for late, wd in [(0, 14), (.16, 10), (.36, 6)]:
        v = (u-late)/(1-late)
        if 0 < v: ring(under, GX, GY, 60+250*(1-(1-v)**3), wd*(1-v)+1.5, 11+int(late*10), 1-v*v*.9)
    if u < .65:
        v = u/.65
        starburst(under, GX, GY, 300*(.55+.45*v), 165*(.55+.45*v), 27, 1+n % 2, (132, 88, 232), (60, 30, 140), 1-v*v)
        starburst(over, GX, GY-14, 180*(1-v*.45), 96*(1-v*.45), 21, 3+n % 2, (214, 190, 255), None, 1-v*v)
        starburst(over, GX, GY-14, 96*(1-v*.6), 58*(1-v*.6), 15, 5+n % 2, (255, 255, 255), None, 1-v*v, .55)
        for i, (dx, w) in enumerate([(-46, 16), (0, 34), (50, 14), (-92, 8), (96, 9)]):  # the column of fire that stands up out of it
            P = [(GX+dx*(1+t*1.5)+math.sin(t*7+i+u*9)*5, GY-8-t*(196-abs(dx))*min(1, .45+u*3)) for t in np.linspace(0, 1, 44)]
            for s, c in [(1, (150, 60, 190)), (.72, (255, 110, 80)), (.46, (255, 190, 90)), (.2, (255, 248, 220))]:
                wisp(over, P, w*s*(1-v*v), c, .95, 80+i, thread=False)
        for i in range(8): bolt(over, (GX, GY-20), (GX+math.cos(i*.785+n*1.7)*(200+n*9), GY+math.sin(i*.785+n*1.7)*(100+n*5)-24), 300+i+n*13, 1-v)
    for i in range(26):  # the dust rolls out from all round, thinning as it goes
        a = i/26*math.tau+.2; d = 40+190*grow+(i % 3)*14
        cloud(over if math.sin(a) > -.15 else under, GX+math.cos(a)*d, GY+math.sin(a)*d*SQ-10*grow, 14+18*grow-(i % 2)*4, 9+11*grow, 500+i, fade*min(1, .4+u*4))
    for j in range(70):
        a = j*2.4; far = 30+(j*53 % 230); h = math.sin(min(1, u*.9+.08)*math.pi)*(24+(j*31 % 130))
        x, y = GX+math.cos(a)*far*(.2+.8*grow), GY+math.sin(a)*far*SQ*(.2+.8*grow)
        rock(over if j % 2 else under, x, y-h, 3+(j % 5)*2, 700+j, 1)
    return under, over
def ground():
    size(GW, GH); booms = [boom(n) for n in range(10)]
    write([cracks()]+[rings(n) for n in range(4)]+[b[0] for b in booms]+[b[1] for b in booms], 5, 'zushi-impact.png')

def stones():
    size(32, 32); fr = []
    for i in range(6):
        img = np.zeros((FH, FW, 4)); rock(img, 16, 16, 4+i*1.7, 40+i*3); fr.append(img)
    write(fr, 6, 'zushi-rocks.png')

# ---------- the name, like the big lettering on a Mega card ----------
NAME, NW, NH = 'ホシオトシ', 800, 200
def font():
    f = HERE/'.jp-name.ttf'
    if not f.exists():
        css = urllib.request.urlopen('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@900&text='+urllib.parse.quote(NAME)).read().decode()
        f.write_bytes(urllib.request.urlopen(re.search(r'https://fonts\.gstatic[^)]*', css).group(0)).read())
    return ImageFont.truetype(str(f), 84)
def name():
    size(NW, NH); F = font(); cx, cy = NW/2, NH/2; frames = []
    for turn in (0, .5):
        img = np.zeros((FH, FW, 4)); r = random.Random(3)
        for i in range(44):
            a = (i+turn)/44*math.tau+r.uniform(-.04, .04); L = r.uniform(.75, 1.2); w = r.uniform(.022, .05)
            paint(img, poly([(cx, cy), (cx+math.cos(a-w)*330*L, cy+math.sin(a-w)*88*L), (cx+math.cos(a+w)*330*L, cy+math.sin(a+w)*88*L)]), (206, 182, 255) if i % 2 else (120, 70, 220), .75)
        paint(img, np.hypot((xx-cx)/200, (yy-cy)/46) < 1, (90, 40, 180), .5)
        frames.append(img)
    m = Image.new('L', (NW, NH), 0); d = ImageDraw.Draw(m); w = d.textlength(NAME, font=F)
    d.text(((NW-w)/2, cy-56), NAME, font=F, fill=255)
    H = np.array(m.transform((NW, NH), Image.AFFINE, (1, .26, -.26*cy, 0, 1, 0), resample=Image.BILINEAR)) > 120
    img = np.zeros((FH, FW, 4)); dil = lambda k: ndimage.binary_dilation(H, iterations=k)
    for k in range(11, 0, -1): paint(img, np.roll(np.roll(dil(6), k, 0), k, 1), (72, 26, 140))
    for k, c in [(8, (24, 6, 48)), (6, (255, 255, 255)), (4, (170, 110, 250)), (2, (30, 8, 60))]: paint(img, dil(k), c)
    ys = np.nonzero(H)[0]; t = (yy-ys.min())/(ys.max()-ys.min())
    for lo, hi, c in [(-1, .3, (255, 255, 255)), (.3, .52, (255, 240, 170)), (.52, .72, (255, 178, 60)), (.72, 2, (232, 74, 100))]: paint(img, H & (t >= lo) & (t < hi), c)
    paint(img, H & ~np.roll(H, 2, 0), (255, 255, 255))
    frames.append(img); write(frames, 1, 'zushi-name.png')

star(); ground(); stones(); name()

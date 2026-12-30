#!/usr/bin/env python3
# Paints the pictures of the Gravity awakening's C, Hoshi Otoshi (a star pulled down on the island):
# fx/zushi-star.png (the burning rock, 6 frames), fx/zushi-impact.png (the ground: cracks, 4 rings of weight, 10 frames of the
# blast on the land, 16 of the fireball over everything), fx/zushi-rocks.png (6 stones) and fx/zushi-name.png (spikes x2, then the name).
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
SW, SH, SX, SY, R = 620, 600, 196, 404, 148  # the frame, the rock's middle in it, its radius
def star():
    size(SW, SH); mx, my = SX, SY
    u = (xx-mx)/R; v = (yy-my)/R; a = np.arctan2(v, u)
    rim = np.hypot(u, v)+(noise(1, 1, 17, x=(a+math.pi)*9, y=np.zeros_like(a))-.5)*.16+(noise(1, 1, 18, x=(a+math.pi)*28, y=np.zeros_like(a))-.5)*.07
    m = rim < 1
    rg = np.random.default_rng(3); ys, xs = np.nonzero(m); idx = rg.choice(len(ys), 180, replace=False)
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
                p = np.array((mx, my))+d*t*450*(.55+.45*k); w = R*1.14*k*(1-t)**.7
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
            p = np.array((mx, my))+d*(R*.7+t*400)+side*off
            if 8 < p[0] < FW-8 and 8 < p[1] < FH-8: rock(img, p[0], p[1], 2+(i % 4)*1.4, 900+i, 1-t*.6)
        frames.append(img)
    write(frames, 3, 'zushi-star.png')

# ---------- the ground under it ----------
GW, GH, GX, GY = 640, 460, 320, 268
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
# the palette of the blast, from the outside in: smoke purple, crimson, orange, gold, white
HOT = [(52, 22, 70), (96, 40, 128), (176, 52, 110), (236, 84, 72), (255, 142, 56), (255, 204, 92), (255, 250, 228)]
def churn(img, cx, cy, rx, ry, heat, seed, al=1.0, flat=None):  # a boiling ball: puffs inside puffs, hot in its hollows, lit from below
    r = random.Random(seed); n = int(10+rx*ry/240)
    puffs = [(r.uniform(-1, 1), r.uniform(-1, 1)) for _ in range(n*2)]; puffs = [(x, y) for x, y in puffs if x*x+y*y < 1][:n]
    puffs += [(math.cos(a)*d, math.sin(a)*d) for a, d in ((i/17*math.tau+r.uniform(-.2, .2), r.uniform(.78, 1.02)) for i in range(17))]
    jag = (noise(3, 3, seed)-.5)*.55
    wx = xx+(noise(17, 17, seed+1)-.5)*30+(noise(6, 6, seed+2)-.5)*12; wy = yy+(noise(17, 17, seed+3)-.5)*30+(noise(6, 6, seed+4)-.5)*12  # torn, never round
    for px, py in sorted(puffs, key=lambda p: p[1]):
        x, y = cx+px*rx*.86, cy+py*ry*.86
        if flat is not None and y > flat: continue
        pr = max(5, min(rx, ry)*r.uniform(.17, .42)); sq = r.uniform(.7, 1.25); h = heat*(1.12-math.hypot(px*.7, py*.7-.35))+r.uniform(-.09, .09)
        q = np.hypot((wx-x)/sq, (wy-y)*sq)/pr+jag
        t = max(0, min(6, int(h*7)))
        paint(img, q < 1.16, HOT[max(0, t-2)], al)
        paint(img, q < 1, HOT[t], al)
        paint(img, np.hypot((wx-x-pr*.12*math.sin(x))*sq, (wy-y-pr*.34)/sq*1.5)/(pr*.7)+jag*1.3 < 1, HOT[min(6, t+1)], al)
def dome(n):  # 0..15: the fireball swallows the island, lifts off it and stands up as a great mushroom of fire
    img = np.zeros((FH, FW, 4)); rr = random.Random(61)
    if n < 7:
        u = (n+1)/7; e = 1-(1-u)**2.2; rx, ry = 70+195*e, 50+100*e
        q = np.hypot((xx-GX)/rx, (yy-GY)/np.where(yy < GY, ry, rx*SQ))
        jag = (noise(5, 5, 71+n)-.5)*.16
        for lim, c, al in [(1.16, (150, 90, 240), .55), (1.08, (206, 172, 255), .9), (1.02, (255, 252, 255), 1)]: paint(img, (q+jag < lim) & (q+jag >= .97), c, al)
        churn(img, GX, GY-ry*.12, rx*.98, ry*.95, 1.16-.34*u, 200+n)
        if n < 3:
            starburst(img, GX, GY, rx*.8, ry*.7, 19, 4+n, (255, 214, 120), None, .95, .4); starburst(img, GX, GY, rx*.55, ry*.5, 13, 9+n, (255, 252, 240), None, 1, .5)
        for i in range(14):  # pieces of the star itself bursting out through it
            a = -math.pi*rr.uniform(.04, .96); d = rx*(.55+.75*e)*rr.uniform(.8, 1.15); x, y = GX+math.cos(a)*d, GY+math.sin(a)*d*.82
            for j in range(10, 0, -1): paint(img, np.hypot(xx-(x-math.cos(a)*j*7), yy-(y-math.sin(a)*j*6)) < 11-j, HOT[6-min(4, j//2)])
            rock(img, x, y, 7+(i % 4)*2.5, 600+i)
        for i in range(7): bolt(img, (GX+math.cos(i*.9+n)*rx*.5, GY-ry*.5), (GX+math.cos(i*.9+n*1.4)*rx*1.25, GY-ry*.55+math.sin(i*.9+n*1.4)*ry*.8), 800+i+n*9, .95)
    else:
        u = (n-7)/8; e = 1-(1-u)**2; gone = max(0, u-.55)/.45; fade = 1-.3*gone; top = GY-92-78*e
        for i in range(36):  # the skirt of dust left running along the ground
            a = i/36*math.tau+.2; d = 140+140*e+(i % 3)*14
            cloud(img, GX+math.cos(a)*d, GY+math.sin(a)*d*SQ, 22-(i % 2)*5+8*u, 14+5*u, 500+i, fade*(1-.35*u))
        back = img; img = np.zeros((FH, FW, 4))
        for k in range(9):  # the stem: narrow at the waist, spreading at the foot
            v = k/8; y = GY+6-(GY+6-top)*v; w = 30+40*max(0, 1-v*3.2)+14*max(0, v-.75)*4
            churn(img, GX+math.sin(k*2.1+n)*4, y, w, 22, 1.02-.3*u-.2*v, 300+k+n*11)
        cw, ch = 108+56*e, 50+18*e
        for i in range(9):  # the rim of the cap curling under
            a = math.pi*(i/8); churn(img, GX+math.cos(a)*cw*.84, top+math.sin(a)*ch*.5, 28+8*u, 22+6*u, .66-.3*u, 450+i+n*7)
        churn(img, GX, top-ch*.12, cw, ch*.82, .86-.36*u, 400+n)
        churn(img, GX, top-ch*.66, cw*.6, ch*.55, .7-.3*u, 470+n)
        churn(img, GX, top+ch*.42, cw*.42, ch*.34, 1.16-.3*u, 480+n)  # the fire under the cap
        m = img[..., 3] > .5
        paint(back, ndimage.binary_dilation(m, iterations=3) & ~m, (26, 8, 40))
        back[m] = img[m]
        back[..., 3] *= (noise(11, 11, 77) > gone*.8) | (gone == 0)  # it comes apart in ragged holes
        img = back
    return img
def ground_blast(n):  # 0..9: what it does to the land: a crater of molten rock, and fire running out along the cracks to the shore
    u = n/9; img = np.zeros((FH, FW, 4)); run = min(1, .25+n/4); cool = max(0, u-.45)/.55
    r = random.Random(9); M = np.zeros((FH, FW), bool)
    for i in range(15):
        a = i/15*math.tau+r.uniform(-.14, .14); x, y = GX, GY; pts = [(x, y)]
        for k in range(int(5+r.randint(9, 13)*run)):
            a2 = a+r.uniform(-.75, .75); x, y = x+math.cos(a2)*19, y+math.sin(a2)*19*SQ; pts.append((x, y))
        for k in range(len(pts)-1): M |= line(pts[k:k+2], max(2, 13*(1-k/len(pts))*(1-.3*cool)))
    glow = [(232, 70, 70), (255, 150, 56), (255, 232, 150)]
    paint(img, ndimage.binary_dilation(M, iterations=3) & ~M, (40, 14, 44), .9)
    paint(img, M, (28, 8, 40))
    hot = M & (np.hypot(xx-GX, (yy-GY)/SQ) < 330*run)
    paint(img, hot, glow[0], 1-.7*cool); paint(img, hot & ndimage.binary_erosion(M), glow[1], 1-cool); paint(img, hot & ndimage.binary_erosion(M, iterations=3), glow[2], 1-cool)
    q = np.hypot(xx-GX, (yy-GY)/SQ)+(noise(7, 7, 41)-.5)*46
    paint(img, (q < 176) & (q >= 138), (150, 118, 96)); paint(img, (q < 176) & (q >= 160) & (yy < GY), (196, 162, 124))
    paint(img, q < 142, (44, 22, 46)); paint(img, (q < 138) & (q >= 124) & (yy > GY), (96, 66, 78))
    for lim, c in [(108, (116, 30, 62)), (84, (200, 52, 56)), (60, (246, 118, 50)), (36, (255, 190, 84)), (15, (255, 248, 214))]:
        paint(img, q+(noise(9, 9, 50+lim+n % 4)-.5)*30 < lim*(1-.45*cool), c)
    for i in range(30):  # slabs of rock thrown up round the lip
        a = i/30*math.tau; x, y = GX+math.cos(a)*(158+(i % 3)*9), GY+math.sin(a)*(158+(i % 3)*9)*SQ
        rock(img, x, y-4, 9+(i % 4)*3.5, 640+i)
    for late, wd in [(0, 13), (.14, 9), (.3, 5)]:
        v = (u*1.5-late)/(1-late)
        if 0 < v < 1: ring(img, GX, GY, 130+220*(1-(1-v)**3), wd*(1-v)+1.5, 11+int(late*10), 1-v*v*.8)
    return img
def ground():
    size(GW, GH)
    write([cracks()]+[rings(n) for n in range(4)]+[ground_blast(n) for n in range(10)]+[dome(n) for n in range(16)], 5, 'zushi-impact.png')

# slabs of the island thrown into the air: turf on top, a root of broken rock under it
def slabs():
    size(64, 56); fr = []
    for i in range(6):
        img = np.zeros((FH, FW, 4)); r = random.Random(80+i); rx, ry = 13+i*2.6, 6+i*1.1; cx, cy = 32, 18
        top = [(cx+math.cos(k/11*math.tau)*rx*r.uniform(.8, 1.12), cy+math.sin(k/11*math.tau)*ry*r.uniform(.8, 1.12)) for k in range(11)]
        low = [(cx+rx*.9, cy+2)]+[(cx+rx*(.9-k*.36)+r.uniform(-2, 2), cy+ry+(10+i*2.2)*r.uniform(.45, 1.15)*(1-abs(k-2.5)/5)) for k in range(6)]+[(cx-rx*.9, cy+2)]
        U = poly(low) | np.roll(poly(top), 5, 0); T = poly(top)
        paint(img, ndimage.binary_dilation(U | T), (30, 12, 40)); paint(img, U, (104, 74, 70))
        for k in range(14):
            x, y = cx+r.uniform(-rx, rx), cy+r.uniform(4, 22); c = r.choice([(70, 46, 56), (140, 104, 82), (52, 32, 48)]); paint(img, (np.abs(xx-x)+np.abs(yy-y)*1.3 < r.uniform(3, 7)) & U, c)
        paint(img, U & ~np.roll(U, -2, 0), (196, 150, 255))
        paint(img, T, (96, 150, 70)); paint(img, T & ~np.roll(T, 2, 0), (150, 196, 90)); paint(img, T & ~np.roll(T, -2, 0), (66, 104, 56)); paint(img, T & (noise(2, 2, 90+i) > .64), (78, 128, 62))
        fr.append(img)
    write(fr, 6, 'zushi-slabs.png')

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

star(); ground(); stones(); slabs(); name()

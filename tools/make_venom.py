# python3 tools/make_venom.py — paints the awakened venom meteor (fruit-doku.js): fx/doku-ball.png, doku-splash-back.png, doku-splash-front.png, doku-pool.png
# Venom is painted as thick liquid: every shape is a mask, rounded into a height field, lit from the upper left and glossy. One painted pixel = 2x2 on the canvas. Needs numpy, pillow, scipy
import numpy as np, math, random, os
from PIL import Image
from scipy import ndimage

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fx')
B4 = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]])+.5)/16
def size(w, h):
    global FW, FH, xx, yy, DITH
    FW, FH = w, h; yy, xx = np.mgrid[0:FH, 0:FW].astype(float); DITH = B4[yy.astype(int) % 4, xx.astype(int) % 4]-.5
def blank(): return np.zeros((FH, FW, 4))
def paint(img, m, c, a=1.0):  # laid over what is there, see-through by a
    if not m.any(): return
    old = img[m]; oa = old[:, 3:4]/255; na = a+oa*(1-a)
    img[m] = np.concatenate([(np.array(c, float)*a+old[:, :3]*oa*(1-a))/np.maximum(na, 1e-6), na*255], 1)
def noise(sx, sy, s):
    r = np.random.default_rng(s).random((FH//sy+3, FW//sx+3)); return ndimage.map_coordinates(r, [yy/sy, xx/sx], order=1)
def fbm(s, seed): return noise(s, s, seed)*.6+noise(max(1, s//2), max(1, s//2), seed+1)*.3+noise(max(1, s//4), max(1, s//4), seed+2)*.1
def disc(x, y, r): return (xx-x)**2+(yy-y)**2 <= r*r
def dil(m, k=1): return ndimage.binary_dilation(m, iterations=k)
LINE = (12, 0, 30)
RAMP = np.array([(14, 0, 34), (30, 2, 66), (48, 6, 104), (68, 12, 142), (92, 22, 176), (118, 34, 204), (146, 52, 222), (176, 82, 236), (206, 124, 246), (232, 176, 252), (255, 240, 255)], float)
def shade(img, m, R, ripple=1.0, seed=1, flow=None, tone=0.0, line=True, al=1.0):
    if not m.any(): return
    d = ndimage.distance_transform_edt(m); r = np.minimum(d, R); h = np.sqrt(np.clip(R*R-(R-r)**2, 0, None))
    h += (fbm(12, seed)-.5)*5*ripple*np.clip(d/3, 0, 1)
    if flow is not None: h += flow*np.clip(d/3, 0, 1)
    h = ndimage.gaussian_filter(h, .8)
    gy, gx = np.gradient(h); n = np.dstack([-gx, -gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2)[..., None]
    Lv = np.array((-.55, -.72, .42)); Lv /= np.linalg.norm(Lv); dif = np.clip(n @ Lv, 0, 1)
    H = Lv+np.array((0, 0, 1)); H /= np.linalg.norm(H); spec = np.clip(n @ H, 0, 1)
    back = np.clip(n @ np.array((.55, .72, .42)), 0, 1)
    thin = np.clip(1-d/(R*.6), 0, 1)
    v = 1.1+dif*5.6+back**3*3.4+thin*1.1+(fbm(16, seed+5)-.5)*2.2+tone
    v += np.where(spec > .965, 4.5, 0)+np.where(spec > .9, 1.2, 0)
    v = np.clip(v+DITH*.85, 0, 10); col = RAMP[np.round(v).astype(int)]
    if line: paint(img, dil(m) & ~m, LINE, al)
    img[m, :3] = col[m]; img[m, 3] = 255*al
def line_mask(pts, w0, w1):
    m = np.zeros((FH, FW), bool); P = np.array(pts, float)
    for i in range(len(P)-1):
        L = max(1, int(np.hypot(*(P[i+1]-P[i]))*1.5))
        for k in range(L):
            t = (i+k/L)/(len(P)-1); x, y = P[i]+(P[i+1]-P[i])*k/L; r = max(.6, w0+(w1-w0)*t); x0, x1, y0, y1 = int(x-r-1), int(x+r+2), int(y-r-1), int(y+r+2)
            x0, y0 = max(0, x0), max(0, y0)
            if x1 > x0 and y1 > y0: m[y0:y1, x0:x1] |= (xx[y0:y1, x0:x1]-x)**2+(yy[y0:y1, x0:x1]-y)**2 <= r*r
    return m
def drop(img, x, y, s, vx, vy, green=False):
    n = math.hypot(vx, vy) or 1; ux, uy = vx/n, vy/n; m = disc(x, y, s)
    for k in range(1, 8):
        t = k/7; m |= disc(x-ux*s*3.4*t, y-uy*s*3.4*t, max(.55, s*(1-t)))
    paint(img, dil(m) & ~m, LINE); paint(img, m, (150, 200, 60) if green else RAMP[5]); paint(img, m & ~np.roll(np.roll(m, 1, 0), 1, 1), (214, 255, 120) if green else RAMP[8])
    if s >= 1.6: paint(img, disc(x-s*.35, y-s*.35, .8), RAMP[10])
def bubble(img, x, y, r):
    m = disc(x, y, r); shade(img, m, r, 0, int(x*7+y) % 997, tone=1.0); paint(img, disc(x-r*.35, y-r*.4, max(.7, r*.22)), RAMP[10])
def melt(img, k, seed):  # the thing comes apart in holes, k = 0 whole .. 1 gone
    if k <= 0: return
    n = fbm(10, seed); img[n < np.quantile(n, min(1, k)), 3] = 0
def sheet(frames, cols, name):
    h, w = frames[0].shape[:2]; rows = (len(frames)+cols-1)//cols; S = np.zeros((h*rows, w*cols, 4), np.uint8)
    for i, f in enumerate(frames): S[(i//cols)*h:(i//cols+1)*h, (i % cols)*w:(i % cols+1)*w] = np.clip(f, 0, 255).astype(np.uint8)
    Image.fromarray(S, 'RGBA').save(os.path.join(OUT, name), optimize=True); print(name, w, h, len(frames))

# ---------- the ball: 8 frames of it swelling, 8 of it hanging, 4 of it falling ----------
def ball():
    size(128, 188); cx, cy = 64, 120; frames = []
    def body(img, R, ph, tail=0.0, wob=1.0, drip=True):
        a = np.arctan2(yy-cy, xx-cx); q = np.hypot(xx-cx, (yy-cy)*1.05)+(np.sin(a*5+ph*math.tau)*1.8+np.sin(a*3-ph*math.tau*2)*1.4)*wob*min(1, R/24)+(fbm(8, 5)-.5)*5
        m = q < R; t = np.zeros((FH, FW), bool)
        if tail:
            for j, (dx, l, w) in enumerate([(-30, 40, 8), (-13, 78, 12), (8, 96, 14), (27, 64, 10), (38, 34, 6)]):
                s = math.sin(ph*math.tau+j*2.1)
                pts = [(cx+dx*(1-u*.45)+math.sin(u*7+ph*math.tau*2+j)*4*u, cy-R*.6-l*tail*u) for u in np.linspace(0, 1, 20)]
                t |= line_mask(pts, w, .8)
                ex, ey = pts[-1]; drop(img, ex+s*3, ey-7-s*3, 1.8, 0, 1); drop(img, ex-s*2, ey-17, 1.1, 0, 1)
        if drip and not tail:
            for j, (dx, l) in enumerate([(-22, 16), (-4, 24), (17, 20), (29, 11)]):
                u = (ph+j*.29) % 1; k = R/40; x = cx+dx*k; y = cy+math.sqrt(max(0, R*R-(dx*k)**2))*.92
                len_ = l*k*(.45+.55*u); m |= line_mask([(x, y-3), (x, y+len_)], 3.6*k, 1.1) | disc(x, y+len_, 2.6*k*(.6+u*.6))
                if u > .55: drop(img, x, y+len_+6+(u-.55)*44, 1.7*k, 0, 1, j == 2)
        swirl = np.sin(np.hypot(xx-cx+12, yy-cy+8)*.36+a*3+fbm(16, 8)*5-ph*math.tau)*1.9
        shade(img, m | t, max(8, R*.66), 1.7, 61, flow=swirl)
        r = random.Random(4)
        for j in range(8):
            an = r.uniform(0, 6.28)+ph*math.tau*.12; d = math.sqrt(r.random())*.72; br = r.uniform(.07, .2)*R*(.8+.3*math.sin(ph*math.tau+j*1.7))
            if br >= 1.6: bubble(img, cx+math.cos(an)*R*d, cy+math.sin(an)*R*d*.9, br)
    for i in range(8):  # swelling: threads of venom wind into it
        u = (i+1)/8; R = 7+31*u**.8; img = blank(); r = random.Random(30+i)
        for j in range(7):
            a0 = j/7*6.283+u*3.4
            pts = [(cx+math.cos(a0+s*1.7)*(R*.5+s*(54-R*.5)), cy+math.sin(a0+s*1.7)*(R*.5+s*(54-R*.5))*.82) for s in np.linspace(0, 1-u*.35, 16)]
            shade(img, line_mask(pts, 2.6+2*u, .6), 3, .2, 70+j, tone=1.0)
            ex, ey = pts[-1]; drop(img, ex+r.uniform(-4, 4), ey+r.uniform(-4, 4), r.uniform(1, 2.2), cx-ex, cy-ey, j == 3)
        body(img, R, i/8, wob=1.8, drip=False); frames.append(img)
    for i in range(8):
        img = blank(); body(img, 39+math.sin(i/8*math.tau)*1.5, i/8); frames.append(img)
    for i in range(4):
        img = blank(); body(img, 39, i/4, tail=1.0, wob=.8); frames.append(img)
    sheet(frames, 4, 'doku-ball.png')

# ---------- what it does on the ground: a crown of venom thrown up and out, a jet in the middle. Behind the bodies and in front of them ----------
def splash():
    size(320, 224); cx, cy = 160, 160; N = 18; back, front = [], []
    ease = lambda t: 1-(1-t)**2.4
    for i in range(N):
        t = i/(N-1); r = random.Random(22); G = []
        rad = 30+100*ease(t); rise = math.sin(math.pi*min(1, t*1.02+.1))**.8 if t < .88 else 0
        for isf in (False, True):
            img = blank(); r = random.Random(22); m = np.zeros((FH, FW), bool); late = max(0, (t-.5)/.5)
            for j in range(24):
                a = j/24*6.283+r.uniform(-.1, .1); h = r.uniform(46, 98)*rise; w = r.uniform(9, 16)*(1-.6*t); hh = r.uniform(.5, 1)
                if (math.sin(a) > 0) != isf: continue
                h *= .62 if isf else 1  # the near side stays low, so it never walls off what is inside
                bx, by = cx+math.cos(a)*rad, cy+math.sin(a)*rad*.42; ox, oy = math.cos(a)*h*.62, math.sin(a)*h*.22
                pts = [(bx+ox*u*u, by+oy*u-h*math.sin(u*2.0)) for u in np.linspace(0, 1, 14)]
                if h > 3:
                    m |= line_mask(pts, w, 1.0); ex, ey = pts[-1]; m |= disc(ex, ey, 1.6+1.6*(1-late))
                    drop(img, ex+ox*.3, ey+3-late*8, 2.3*(1-late*.5), ox, -h*.3 if t < .4 else h*.6)
                    if j % 3 == 0: drop(img, ex+ox*.6, ey+12-late*14, 1.4, ox, h*.4)
            # the sheet of venom that joins the tongues: thick at first, torn open later
            ang = np.arctan2((yy-cy)/.42, xx-cx); wall = np.zeros((FH, FW), bool)
            for u in np.linspace(0, 1, 11):
                lift = h_wall = 46*rise*u; rr = rad+22*rise*u*u
                e = np.abs(np.hypot((xx-cx)/rr, (yy+lift-cy)/(rr*.42))-1) < .09*(1-t*.5)
                keep = fbm(9, 61)*.9+.1 > u*(.55+t*.75)
                wall |= e & keep & ((yy+lift > cy) if isf else (yy+lift <= cy))
            if isf: wall &= yy > cy+rad*.42-34*rise-6
            m |= wall
            ringm = (np.abs(np.hypot((xx-cx)/rad, (yy-cy)/(rad*.42))-1) < .3*(1-t*.65)+(noise(7, 7, 5)-.5)*.13) & ((yy > cy) if isf else (yy <= cy))
            if t < .92: shade(img, m | ringm, 7, .9, 52 if isf else 51)
            G.append(img)
        bk, fr = G
        if t < .2:  # the ball itself goes flat
            k = t/.2; q = np.hypot((xx-cx)/(40+52*k), (yy-(cy-30+28*k))/(38-27*k))+(fbm(9, 3)-.5)*.3
            swirl = np.sin(np.hypot(xx-cx, (yy-cy)*2)*.3+fbm(14, 8)*5)*2
            shade(fr, q < 1, 22, 1.7, 61, flow=swirl)
        jt = (t-.12)/.62
        if 0 < jt < 1:  # the jet that leaps up out of the middle
            H = 134*math.sin(math.pi*min(1, jt*.9+.05)); w = 34*(1-jt*.72); top = cy-H
            sp = [(cx+math.sin(u*5+i*.7)*3*u, cy-H*u) for u in np.linspace(0, 1, 22)]
            m = line_mask(sp, w*1.25, w*.45) | disc(sp[-1][0], sp[-1][1], w*.95)
            for k in range(8):
                a = math.pi*k/7; m |= line_mask([(cx+math.cos(a)*w*1.6, cy+math.sin(a)*w*.4), (cx+math.cos(a)*w*2.6, cy-w*(.8+(k % 3)*.5))], w*.4, .8)
            if jt > .55:  # its head breaks off and flies on
                m &= ~((np.abs(yy-(top+w*2.2)) < (jt-.55)*22) & (noise(3, 3, 9) > .2))
            st = np.sin((xx-cx)*.9+fbm(10, 7)*6+yy*.12)*1.3
            dome = (np.hypot((xx-cx)/(w*2.9), (yy-cy)/(w*1.7))+(fbm(8, 12)-.5)*.5 < 1) & (yy < cy+w*.6)
            shade(bk, m | dome, max(3, w*1.1), 1.4, 17, flow=st)
            for j in range(7):
                if w > 9: bubble(bk, cx+math.cos(j*2.4)*w*(1+j % 3*.5), cy-w*.5-abs(math.sin(j*1.7))*w, w*.16+j % 3)
            for k in range(6): drop(bk, sp[-1][0]+math.cos(k*1.05)*w*(1.4+jt*2.4), top-w*.6+math.sin(k*1.05)*w*(1+jt*2)+jt*jt*30, 1.2+w*.1, math.cos(k*1.05), -1+jt*2)
        r = random.Random(13)
        for j in range(90):  # drops flung far, falling back
            a = r.uniform(0, 6.283); v = r.uniform(70, 165); up = r.uniform(40, 130); s = r.uniform(.8, 2.8); g = r.random() < .12; born = r.uniform(0, .12)
            u = t-born
            if u <= 0: continue
            x = cx+math.cos(a)*(20+v*u); y0 = cy+math.sin(a)*(9+v*u*.42); z = up*u*2.6-u*u*up*2.7; y = y0-z
            if z >= -2 and 4 < x < FW-4 and 4 < y < FH-4: drop(fr if math.sin(a) > 0 else bk, x, y, s*(1-u*.35), math.cos(a)*v, math.sin(a)*v*.42-(up*2.6-u*up*5.4), g)
        for j in range(5):  # poison fumes off the crown
            a = j*1.9+.6; x = cx+math.cos(a)*rad*.8; y = cy+math.sin(a)*rad*.34-t*40
            if t > .25: paint(fr, disc(x, y-20, 6+t*9) & (fbm(5, 40+j)+DITH*.4 > .56), (196, 140, 235), .3*(1-t)+.08)
        if t > .76: melt(bk, (t-.76)/.27, 3); melt(fr, (t-.76)/.27, 4)
        back.append(bk); front.append(fr)
    sheet(back, 3, 'doku-splash-back.png'); sheet(front, 3, 'doku-splash-front.png')

# ---------- what is left: a lake of venom eating into the ground: 6 frames spreading, 8 rippling ----------
def pool():
    size(288, 144); cx, cy = 144, 72; frames = []
    for i in range(14):
        k = min(1, (i+1)/6); ph = max(0, i-6)/8; img = blank(); rx, ry = 124*(.35+.65*k), 56*(.35+.65*k)
        a = np.arctan2((yy-cy)/ry, (xx-cx)/rx); q = np.hypot((xx-cx)/rx, (yy-cy)/ry)+(fbm(20, 3)-.5)*.5
        r = random.Random(4); cr = np.zeros((FH, FW), bool)
        for j in range(19):  # the ground splits round it
            an = j/19*6.283+r.uniform(-.1, .1); x, y = cx+math.cos(an)*rx*.95, cy+math.sin(an)*ry*.95; pts = [(x, y)]
            for n in range(4):
                a2 = an+r.uniform(-.8, .8); x, y = x+math.cos(a2)*7*k, y+math.sin(a2)*3.8*k; pts.append((x, y))
            cr |= line_mask(pts, 1.4, .5)
        paint(img, dil(cr) & ~cr, (150, 90, 230), .7); paint(img, cr, (14, 0, 30), .95)
        burnt = (q < 1.14) & (q >= 1); paint(img, burnt & (noise(3, 3, 6)+DITH*.6 > .35), (24, 12, 20), .85); paint(img, burnt & (noise(2, 2, 7) > .76), (150, 200, 60), .75)
        wave = np.sin(q*30-ph*math.tau+fbm(14, 5)*9)*1.0*(q < .9)
        shade(img, q < 1, 7, .9, 3, flow=wave, tone=-.7)
        r = random.Random(9)
        for j in range(52):
            t = r.uniform(0, 6.28); d = math.sqrt(r.random())*.82; life = (ph+r.random()) % 1; br = r.uniform(1.6, 5.2)*(.35+.65*life)
            x, y = cx+math.cos(t)*rx*d, cy+math.sin(t)*ry*d
            if j % 3: continue
            if life < .86: bubble(img, x, y-br*.4, br*k)
            else:  # it pops
                for n in range(5): drop(img, x+math.cos(n*1.26)*br*1.3, y-br*.6+math.sin(n*1.26)*br*.8, 1.0, math.cos(n*1.26), math.sin(n*1.26))
        frames.append(img)
    sheet(frames, 2, 'doku-pool.png')

# ---------- the tidal wave (move 2): side on (it runs to the right; mirrored for the left), coming at you, and going away ----------
def poly(p):
    from PIL import ImageDraw
    S = 4; im = Image.new('L', (FW*S, FH*S), 0); ImageDraw.Draw(im).polygon([(x*S, y*S) for x, y in p], fill=255); return np.array(im.resize((FW, FH), Image.BOX)) >= 120
def smooth(P, n=12):
    out = []
    for i in range(len(P)):
        p0, p1, p2, p3 = [np.array(P[(i+k-1) % len(P)], float) for k in range(4)]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(tuple(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3)))
    return out
# rise, roll, crash: how high it stands, how far the lip has curled, how much is gone, the clock of its ripples
STAGES = [(.25, .1, 0, 0), (.5, .3, 0, .1), (.75, .6, 0, .2), (.94, .85, 0, .3)] + [(1+.04*math.sin(i/8*math.tau), 1, 0, i/8) for i in range(8)] + [(.86, 1.25, 0, .15), (.64, 1.45, 0, .3), (.45, 1.5, .1, .45), (.3, 1.5, .35, .6), (.18, 1.5, .62, .75), (.1, 1.5, .85, .9)]
def side():
    size(272, 208); gx, gy = 128, 164; frames = []
    for i, (hk, curl, gone, ph) in enumerate(STAGES):
        img = blank(); r = random.Random(8); hk *= .82
        shadow = np.hypot((xx-gx-6)/100, (yy-gy-2)/34) < 1; paint(img, shadow, (10, 0, 24), .4*(1-gone))
        def profile(ox, oy, k, tone, seed):  # one slice of the wall, seen side on: the back slope, the crest, the lip that hangs over
            X = lambda u: gx+ox+u*k; Y = lambda v: gy+oy-v*hk*k
            c = min(1, curl); f = max(0, curl-1)*44
            pts = [(-70, 2), (-54, 14), (-40, 34), (-26, 68), (2, 96), (38, 106), (70, 96), (88+f, 74), (86+f, 52-f*.5), (74+f, 40-f*.6), (70+f*.6, 54-f*.5), (58, 68), (40, 72), (24, 62), (18, 46), (26, 28), (46, 12), (84+f, 4), (96+f, -4), (20, -10), (-60, -6)]
            if c < 1:  # before the lip has come over it is only a swelling back
                flat = [(-70, 2), (-54, 12), (-40, 26), (-20, 52), (6, 78), (30, 96), (46, 100), (54, 94), (58, 84), (56, 76), (52, 74), (48, 72), (40, 68), (34, 60), (34, 46), (42, 28), (60, 12), (84, 4), (96, -4), (20, -10), (-60, -6)]
                pts = [(a[0]*(1-c)+b[0]*c, a[1]*(1-c)+b[1]*c) for a, b in zip(flat, pts)]
            wob = lambda u, v, j: (u+math.sin(ph*math.tau+j*1.7)*2, v+math.sin(ph*math.tau*2+j*2.3)*3*(v > 8))
            P = smooth([(X(u), Y(v)) for u, v in (wob(u, v, j) for j, (u, v) in enumerate(pts))], 10)
            m = poly(P)
            rad = np.hypot(xx-X(40), yy-Y(44)); ang = np.arctan2(yy-Y(44), xx-X(40))
            flow = np.sin(rad*.6+fbm(16, 4)*7+ang*1.2-ph*math.tau*2)*1.5+np.sin(rad*.23-ang*5+fbm(9, 8)*5+ph*math.tau)*1.1
            shade(img, m, 17*k, 1.6, seed, flow=flow, tone=tone)
            if c > .5 and hk > .5:  # the hollow under the lip
                deep = poly(smooth([(X(u), Y(v)) for u, v in [(22, 30), (20, 50), (30, 66), (46, 72), (64, 64), (56, 62), (42, 60), (32, 50), (34, 36), (52, 18), (34, 12)]], 8)) & m
                paint(img, deep, (16, 0, 44), .55)
            return P, X, Y
        profile(-24, -36, .74, -2.2, 21)  # the far end of the wall, then the middle of it, then the near end
        profile(-13, -17, .88, -1.1, 16)
        P, X, Y = profile(0, 6, 1.0, 0, 11)
        for j, (u, v) in enumerate([(30, 104), (48, 106), (66, 100), (80, 88), (90, 70), (88, 54)]):  # heavy tongues off the lip
            if curl < .5: break
            f = max(0, curl-1)*44; px, py = X(u+f*(u > 70)), Y(v-f*.4*(u > 70)); l = (10+(j*7) % 13)*(.6+.4*((ph*2+j*.37) % 1))
            t = line_mask([(px, py), (px+4, py+l*.5), (px+5, py+l)], 4.4, 1.2) | disc(px+5, py+l, 2.6); shade(img, t, 4, .3, 30+j, tone=1.2)
            drop(img, px+6, py+l+9+((ph*3+j*.3) % 1)*16, 1.6, .1, 1, j == 3)
        for j in range(0, len(P)//2+10, 3):  # foam of bubbles along its back and crest
            x, y = P[j]; br = r.uniform(1.4, 4.6)*(1+.3*math.sin(ph*math.tau+j))
            if r.random() < .55 and y < gy-14: bubble(img, x+r.uniform(-4, 3), y+r.uniform(-4, 3), br)
        churn = np.zeros((FH, FW), bool)  # where it meets the ground it boils
        for j in range(30):
            x = gx+r.uniform(-70, 104+max(0, curl-1)*40); y = gy+r.uniform(-8, 14); br = r.uniform(3, 8); churn |= disc(x+math.sin(ph*math.tau+j)*3, y, br)
            if j % 2 == 0: churn |= line_mask([(x, y), (x+r.uniform(-2, 10), y-r.uniform(8, 24)*(.4+((ph+j*.13) % 1)))], 3, .7)
        shade(img, churn, 7, 1.4, 14, tone=.5)
        for j in range(46):  # spray off the crest
            u = (ph+r.random()) % 1; x0, y0 = X(r.uniform(-6, 84)), Y(r.uniform(84, 106)); vx, vy = r.uniform(-34, 52), r.uniform(-42, -6)
            x, y = x0+vx*u, y0+vy*u+52*u*u
            if 6 < x < FW-6 and 6 < y < FH-6 and curl > .4: drop(img, x, y, r.uniform(.7, 2.4)*(1-u*.4), vx, vy+104*u, r.random() < .1)
        melt(img, gone, 3); frames.append(img)
    sheet(frames, 4, 'doku-wave-side.png')

def face(front):  # the wall seen head on: coming at you (the lip hangs toward you) or going away (its smooth back)
    size(304, 184); gx, gy = 152, 142; frames = []
    for i, (hk, curl, gone, ph) in enumerate(STAGES):
        img = blank(); r = random.Random(18)
        paint(img, np.hypot((xx-gx)/136, (yy-gy-6)/30) < 1, (10, 0, 24), .4*(1-gone))
        H = 92*hk
        top = []
        for k in range(17):
            u = k/16*2-1; h = H*(1-u**4*.72)*(1+.05*math.sin(u*6+ph*math.tau)+.025*math.sin(u*13-ph*math.tau*2))
            top.append((gx+u*130, gy-h+u*u*18))
        base = [(gx+u*136, gy+(1-u*u)*(16 if front else 10)) for u in np.linspace(1, -1, 9)]
        m = poly(smooth(top+base, 8))
        flow = np.sin((xx-gx)*.36*(1-.18*np.clip((yy-gy+H)/max(1, H), 0, 1))+fbm(14, 4)*6)*2.0+np.sin((yy-gy)*.34+fbm(9, 8)*5+(-ph if front else ph)*math.tau*2)*.9
        shade(img, m, 22, 1.7, 41 if front else 43, flow=flow, tone=0 if front else -.4)
        lip = np.zeros((FH, FW), bool)
        for k in range(len(top)-1): lip |= line_mask([top[k], top[k+1]], 7*min(1, hk+.2), 7*min(1, hk+.2))
        if front and hk > .4:
            hollow = m & poly([(x, y+9) for x, y in top]+[(x, y+9+30*hk*curl*(1-((x-gx)/150)**2)) for x, y in reversed(top)])
            paint(img, hollow, (16, 0, 44), .5)
        if hk > .3:  # the crest rolls over: one thick tube along the top, ribbed as it turns
            for k in range(len(top)-1): lip |= line_mask([(top[k][0], top[k][1]+4), (top[k+1][0], top[k+1][1]+4)], 11*hk*min(1.2, curl+.3), 11*hk*min(1.2, curl+.3))
        ribs = np.sin((xx+(yy-gy)*1.6*np.sign(xx-gx))*.55-ph*math.tau*2)*1.3
        shade(img, lip, 12, .8, 47, flow=ribs, tone=.9 if front else .1)
        for k in range(1, 16):  # tongues off the lip: long toward you, short seen from behind
            x, y = top[k]; l = ((20+(k*11) % 34) if front else (4+(k*5) % 9))*min(1.3, curl)*hk*(.7+.3*((ph*2+k*.37) % 1))
            if l < 3: continue
            t = line_mask([(x, y+2), (x+1, y+l)], 4.6, 1.2) | disc(x+1, y+l, 2.8); shade(img, t, 4, .3, 60+k, tone=1.1)
            if k % 2: drop(img, x+1, y+l+8+((ph*3+k*.3) % 1)*18, 1.6, 0, 1, k == 7)
        for k in range(46):
            x, y = top[r.randrange(17)]; br = r.uniform(1.4, 4.8)*(1+.3*math.sin(ph*math.tau+k))
            if hk > .35: bubble(img, x+r.uniform(-8, 8), y+r.uniform(-5, 9), br)
        churn = np.zeros((FH, FW), bool)
        for j in range(38):
            u = r.uniform(-1, 1); x = gx+u*134; y = gy+(1-u*u)*(14 if front else 9)+r.uniform(-5, 6); br = r.uniform(3, 8); churn |= disc(x, y+math.sin(ph*math.tau+j)*2, br)
            if j % 2 == 0: churn |= line_mask([(x, y), (x+u*9, y-r.uniform(7, 22)*(.4+((ph+j*.13) % 1)))], 3, .7)
        shade(img, churn, 7, 1.4, 14, tone=.5)
        for j in range(56):
            u = (ph+r.random()) % 1; k = r.randrange(17); x0, y0 = top[k]; vx, vy = r.uniform(-30, 30)+(x0-gx)*.25, r.uniform(-48, -8)
            x, y = x0+vx*u, y0+vy*u+58*u*u
            if 6 < x < FW-6 and 6 < y < FH-6 and curl > .4: drop(img, x, y, r.uniform(.7, 2.4)*(1-u*.4), vx, vy+116*u, r.random() < .1)
        melt(img, gone, 3); frames.append(img)
    sheet(frames, 4, 'doku-wave-front.png' if front else 'doku-wave-back.png')

def puddles():  # what the wave leaves along its way: 6 shapes of puddle
    size(112, 64); frames = []
    for i in range(6):
        img = blank(); r = random.Random(100+i); cx, cy = 56, 32
        q = np.hypot((xx-cx)/44, (yy-cy)/22)+(fbm(12, 100+i*3)-.5)*.75
        burnt = (q < 1.16) & (q >= 1); paint(img, burnt & (noise(3, 3, 6+i)+DITH*.6 > .35), (24, 12, 20), .85); paint(img, burnt & (noise(2, 2, 7+i) > .77), (150, 200, 60), .75)
        shade(img, q < 1, 5, .9, 3+i, flow=np.sin(q*19+fbm(9, 5+i)*9)*(q < .85), tone=-.7)
        for j in range(5):
            t = r.uniform(0, 6.28); d = math.sqrt(r.random())*.7; bubble(img, cx+math.cos(t)*40*d, cy+math.sin(t)*19*d, r.uniform(1.6, 4))
        frames.append(img)
    sheet(frames, 2, 'doku-puddle.png')

# ---------- move 3, the giant: Nick's own demon (doku-demon.png, the picture of the normal third move), as big as the island ----------
V = [(58, 0, 52), (82, 0, 74), (140, 0, 82), (198, 49, 74), (255, 154, 168)]  # the demon's own colours
EDGE = (24, 0, 22)
FRAMES = [(0, 0, 61, 118, 32), (62, 0, 62, 120, 29), (125, 0, 64, 120, 30), (190, 0, 70, 95, 34), (261, 0, 77, 85, 33), (339, 0, 87, 90, 36), (427, 0, 109, 106, 55), (537, 0, 120, 110, 55), (658, 0, 158, 140, 56), (817, 0, 158, 139, 56), (0, 141, 157, 139, 58), (158, 141, 156, 140, 55), (315, 141, 150, 140, 57), (466, 141, 137, 139, 57), (604, 141, 137, 148, 57), (742, 141, 170, 141, 60), (913, 141, 170, 139, 58), (0, 290, 170, 139, 57)]  # x, y, width, height, the middle of its foot (as in fruit-doku.js)
PAL = np.array([(58, 0, 52), (82, 0, 74), (132, 0, 33), (140, 0, 82), (198, 49, 74), (255, 154, 168)], float)
def monster(src, n, s):
    """frame n of the picture, s times as big and redrawn: each of its colours keeps its own clean shape, then it is lit so it looks wet"""
    x, y, w, h, ax = FRAMES[n]; f = src[y:y+h, x:x+w]
    on = f[..., 3] > 127
    idx = np.argmin(((f[..., None, :3]-PAL[None, None])**2).sum(3), 2); idx[~on] = len(PAL)
    f2 = np.pad(idx, 2, constant_values=len(PAL)); W, H = int((w+4)*s), int((h+4)*s)
    score = [ndimage.gaussian_filter(np.array(Image.fromarray(((f2 == c)*255).astype(np.uint8)).resize((W, H), Image.BICUBIC), float), s*.28) for c in range(len(PAL)+1)]
    pick = np.argmax(score, 0); m = pick < len(PAL)
    col = np.zeros((H, W, 4)); col[m, :3] = PAL[pick[m]]; col[m, 3] = 255
    d = ndimage.distance_transform_edt(m); R = 9*s/2; r = np.minimum(d, R); hgt = np.sqrt(np.clip(R*R-(R-r)**2, 0, None))
    lum = PAL.sum(1)[np.clip(pick, 0, len(PAL)-1)]; hgt += ndimage.gaussian_filter(np.where(m, lum, 0), s*.9)*.045
    hgt = ndimage.gaussian_filter(hgt, 1.2); gy, gx = np.gradient(hgt); N = np.dstack([-gx, -gy, np.ones_like(hgt)]); N /= np.linalg.norm(N, axis=2)[..., None]
    L = np.array((-.55, -.72, .42)); L /= np.linalg.norm(L); Hh = L+np.array((0, 0, 1)); Hh /= np.linalg.norm(Hh); spec = np.clip(N @ Hh, 0, 1); dif = np.clip(N @ L, 0, 1)
    col[m & (spec > .93), :3] = (236, 92, 108); col[m & (spec > .975), :3] = (255, 196, 204)
    col[m & (dif < .18), :3] *= .66
    col[m & (np.clip(N @ np.array((.6, .7, .38)), 0, 1) > .86), :3] = (176, 36, 120)
    lit = ndimage.binary_dilation(m, iterations=2) & ~m; col[lit] = EDGE+(255,)
    rim = ndimage.binary_dilation(lit, iterations=2) & ~m & ~lit; col[rim] = (255, 120, 130, 255)  # a line of light round it, so it stands out of its own flood
    return col
def giant(s, name):
    src = np.array(Image.open(os.path.join(OUT, '..', 'doku-demon.png')).convert('RGBA')).astype(float)
    cw, ch = int(174*s)+6, int(152*s)+6; frames = []
    for n, (x, y, w, h, ax) in enumerate(FRAMES):
        col = monster(src, n, s); cell = np.zeros((ch, cw, 4))
        hh, ww = col.shape[:2]; x0 = cw//2-int((ax+2)*s); y0 = ch-4-int((h+2)*s)  # every frame stands on the same foot
        sx0, sy0 = max(0, -x0), max(0, -y0); sx1, sy1 = min(ww, cw-x0), min(hh, ch-y0)
        cell[y0+sy0:y0+sy1, x0+sx0:x0+sx1] = col[sy0:sy1, sx0:sx1]; frames.append(cell)
    sheet(frames, 3, name)

def wet(img, m, R=8, seed=1, tone=0.0, flow=None, dark=False):  # liquid in the demon's colours
    if not m.any(): return
    tmp = blank(); shade(tmp, m, R, 1.0, seed, tone=tone, flow=flow); lum = tmp[..., :3].sum(2)
    bands = [(0, 230, (30, 0, 30)), (230, 360, (52, 0, 46)), (360, 520, (84, 0, 56)), (520, 640, (132, 0, 60)), (640, 999, (198, 49, 74))] if dark else [(0, 170, V[0]), (170, 280, V[1]), (280, 420, V[2]), (420, 580, V[3]), (580, 999, V[4])]
    for lo, hi, c in bands: paint(img, m & (lum >= lo) & (lum < hi), c)
    paint(img, dil(m) & ~m, EDGE)

def sea():  # its flood over the whole island: 3 frames of it rippling
    size(600, 400); cx, cy = 300, 200; frames = []
    for i in range(3):
        ph = i/3; img = blank()
        q = np.hypot((xx-cx)/270, (yy-cy)/172)+(fbm(30, 9)-.5)*.36
        burnt = (q < 1.09) & (q >= 1); paint(img, burnt & (noise(3, 3, 12)+DITH*.6 > .35), (20, 0, 16), .85); paint(img, burnt & (noise(2, 2, 13) > .76), V[2], .8)
        wet(img, q < 1, 8, 9, tone=-1.0, flow=np.sin(q*46-ph*math.tau+fbm(16, 10)*10)*1.1, dark=True)
        r = random.Random(14)
        for j in range(60):
            a = r.uniform(0, 6.28); d = math.sqrt(r.random())*.94; life = (ph+r.random()) % 1
            br = r.uniform(2, 6)*(.4+.6*life); wet(img, disc(cx+math.cos(a)*270*d, cy+math.sin(a)*172*d, br), br, j, tone=.4)
        frames.append(img)
    sheet(frames, 1, 'doku-sea.png')

def slam():  # the ring of venom its blow throws out over the island: 10 frames
    size(640, 400); cx, cy = 320, 220; frames = []
    for i in range(10):
        t = i/9; img = blank(); r = random.Random(22); rad = 90+215*(1-(1-t)**2.2); rise = math.sin(math.pi*min(1, t*.92+.08))**.7
        m = np.zeros((FH, FW), bool)
        for j in range(54):
            a = j/54*6.283+r.uniform(-.05, .05); h = r.uniform(34, 96)*rise*(.55 if math.sin(a) > 0 else 1); w = r.uniform(7, 14)*(1-.55*t)
            bx, by = cx+math.cos(a)*rad, cy+math.sin(a)*rad*.55; ox, oy = math.cos(a)*h*.6, math.sin(a)*h*.25
            pts = [(bx+ox*u*u, by+oy*u-h*math.sin(u*2.0)) for u in np.linspace(0, 1, 12)]
            if h > 4: m |= line_mask(pts, w, 1.0) | disc(pts[-1][0], pts[-1][1], 3.5*(1-t*.5))
        ringm = np.abs(np.hypot((xx-cx)/rad, (yy-cy)/(rad*.55))-1) < .11*(1-t*.6)+(noise(8, 8, 5)-.5)*.07
        wet(img, m | ringm, 8, 51, tone=.3)
        for j in range(120):
            a = r.uniform(0, 6.283); v = r.uniform(.8, 1.18); x = cx+math.cos(a)*rad*v; y = cy+math.sin(a)*rad*.55*v-math.sin(math.pi*t)*r.uniform(20, 110); br = r.uniform(1.4, 4)*(1-t*.5)
            if 6 < x < FW-6 and 6 < y < FH-6: blot = disc(x, y, br) | line_mask([(x, y), (x-math.cos(a)*br*3, y+br*3*(.5-t))], br*.7, .6); paint(img, dil(blot) & ~blot, EDGE); paint(img, blot, V[3]); paint(img, disc(x-br*.3, y-br*.3, max(.8, br*.35)), V[4])
        if t > .7: melt(img, (t-.7)/.34, 3)
        frames.append(img)
    sheet(frames, 2, 'doku-slam.png')

NAME = 'ドクキョジン'
def name():  # the move's name, huge, slanted, the way a card shows it: two burst frames, then the letters alone
    from PIL import ImageDraw, ImageFont
    import urllib.request, urllib.parse, re, pathlib
    f = pathlib.Path(os.path.dirname(os.path.abspath(__file__)))/'.jp-doku.ttf'
    if not f.exists():
        css = urllib.request.urlopen('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@900&text='+urllib.parse.quote(NAME)).read().decode()
        f.write_bytes(urllib.request.urlopen(re.search(r'https://fonts\.gstatic[^)]*', css).group(0)).read())
    F = ImageFont.truetype(str(f), 74); size(800, 200); cx, cy = 400, 100; frames = []
    for turn in (0, .5):
        img = blank(); r = random.Random(3)
        for i in range(40):
            a = i/40*math.tau+turn/40*math.tau+r.uniform(-.05, .05); L = r.uniform(.8, 1.25); w = r.uniform(.02, .05)
            paint(img, poly([(cx, cy), (cx+math.cos(a-w)*330*L, cy+math.sin(a-w)*84*L), (cx+math.cos(a+w)*330*L, cy+math.sin(a+w)*84*L)]), (255, 154, 168) if i % 2 else (140, 0, 82), .8)
        frames.append(img)
    m = Image.new('L', (800, 200), 0); d = ImageDraw.Draw(m); w = d.textlength(NAME, font=F); d.text(((800-w)/2, 50), NAME, font=F, fill=255)
    m = m.transform((800, 200), Image.AFFINE, (1, .26, -.26*100, 0, 1, 0), resample=Image.BILINEAR); H = np.array(m) > 120
    img = blank(); ys, xs = np.nonzero(H)
    for k in range(10, 0, -1): paint(img, np.roll(np.roll(dil(H, 5), k, 0), k, 1), (82, 0, 74))
    paint(img, dil(H, 7), (14, 0, 34)); paint(img, dil(H, 5), (255, 255, 255)); paint(img, dil(H, 3), (198, 49, 74)); paint(img, dil(H, 2), (40, 0, 30))
    t = (yy-ys.min())/(ys.max()-ys.min())
    for lo, hi, c in [(-1, .3, (255, 244, 244)), (.3, .52, (255, 196, 204)), (.52, .74, (236, 92, 108)), (.74, 2, (170, 20, 70))]: paint(img, H & (t >= lo) & (t < hi), c)
    paint(img, H & ~np.roll(H, 2, 0), (255, 255, 255)); frames.append(img)
    sheet(frames, 1, 'doku-name.png')

ball(); splash(); pool(); side(); face(True); face(False); puddles(); giant(2.55, 'doku-giant.png'); giant(1.3, 'doku-giant-small.png'); sea(); slam(); name()

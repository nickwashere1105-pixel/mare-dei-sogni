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

ball(); splash(); pool()

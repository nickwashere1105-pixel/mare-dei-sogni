# python3 tools/make_tide.py — paints fx/abyss-tide.png, the wave of the awakened Yami Yami no Mi (the look Nick picked: "Grasping wave"). Needs numpy, scipy, pillow.
# Frames of 200 x 170 game pixels, facing right: columns = 5 rising, 16 rolling (a loop), 7 breaking; rows = the body behind whoever is caught, then the claws in front of them.
# The foot of the wave (where it stands on the ground) is at (96, 134) of every frame.
import os, math, random
import numpy as np
from PIL import Image
from scipy import ndimage
W, H, AX, AY = 200, 170, 96, 134
yy, xx = np.mgrid[0:H, 0:W].astype(float)
B = (np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])+.5)/16
DITH = B[yy.astype(int) % 4, xx.astype(int) % 4] - .5
def tile(seed): return np.random.default_rng(seed).random((32, 32))
def noise(sx, sy, seed, ox=0., oy=0.): return ndimage.map_coordinates(tile(seed), [yy/sy + oy, xx/sx + ox], order=1, mode='grid-wrap')
wx = wy = None
def warp(ph):   # the edge of the dark swells softly; after a whole turn (ph 0..1) it is back where it was
    global wx, wy
    wx = xx + (noise(11, 11, 1, ph*32) - .5)*3.2 + (noise(5, 5, 2, 0, ph*32) - .5)*1.2
    wy = yy + (noise(11, 11, 3, 0, ph*32) - .5)*3.2 + (noise(5, 5, 4, ph*32) - .5)*1.2
def capsule(a, b, ra, rb):
    ax, ay = a; bx, by = b; vx, vy = bx-ax, by-ay; t = np.clip(((wx-ax)*vx + (wy-ay)*vy)/(vx*vx + vy*vy + 1e-6), 0, 1)
    return np.hypot(wx-ax-vx*t, wy-ay-vy*t) - (ra + (rb-ra)*t)
def chain(pts):
    d = np.full((H, W), 1e9)
    for (x0,y0,r0), (x1,y1,r1) in zip(pts, pts[1:]): d = np.minimum(d, capsule((x0,y0), (x1,y1), r0, r1))
    return d
def smin(a, b, k):
    h = np.clip(.5 + .5*(b-a)/k, 0, 1); return b*(1-h) + a*h - k*h*(1-h)
def union(ds, k=3.):
    d = ds[0]
    for e in ds[1:]: d = smin(d, e, k)
    return d
class Layer:
    def __init__(s): s.c = np.zeros((H, W, 3)); s.a = np.zeros((H, W))
    def paint(s, m, col, a=1.):
        under = s.a[m]*(1-a); out = a + under
        s.c[m] = (np.array(col)*a + s.c[m]*under[:, None])/np.maximum(out, 1e-6)[:, None]; s.a[m] = out
    def image(s):
        o = np.zeros((H, W, 4), np.uint8); o[..., :3] = np.clip(s.c, 0, 255); o[..., 3] = np.clip(np.round(s.a*255), 0, 255); return Image.fromarray(o, 'RGBA')
def matter(L, d, ph, glow=True):   # black living matter: a purple shine on its edge, slow swirls inside
    m = d < 0
    gy, gx = np.gradient(ndimage.gaussian_filter(d, 1.2)); n = np.hypot(gx, gy) + 1e-6; lit = gx/n*.6 - gy/n*.8   # the light on the front of the wave
    if glow:
        for lo, hi, a in ((0, 2.5, .62), (2.5, 5, .4), (5, 8.5, .2)): L.paint((d >= lo) & (d < hi + DITH*3) & (L.a < 1), (118, 40, 210), a)
    L.paint(m, (6, 2, 14))
    swirl = noise(12, 5, 7, ph*32)*.6 + noise(5, 3, 8, 0, ph*32)*.4
    L.paint(m & (d < -3) & (swirl + DITH*.12 > .66), (30, 10, 62)); L.paint(m & (d < -5) & (swirl + DITH*.1 > .77), (62, 22, 118))
    L.paint(m & (d > -2.6) & (lit + DITH*.5 > .15), (92, 34, 170))
    L.paint(m & (d > -1.4) & (lit > .2), (176, 96, 255)); L.paint(m & (d > -1.0) & (lit > .75), (236, 208, 255))
    L.paint(m & (d > -1.2) & (lit <= .2), (62, 22, 118))
    L.paint((d >= 0) & (d < 1.1), (34, 8, 72))
def pool(L, rx, ry, ph, a=1.):
    u = (wx-AX)/rx; v = (wy-AY)/ry; r = np.hypot(u, v); t = np.arctan2(v, u)
    keep = (DITH + a > .5)
    L.paint((r < 1.2) & (r >= 1) & (DITH + (1.2-r)*3 > .25) & keep, (48, 18, 92), .8)
    L.paint((r < 1) & keep, (5, 2, 12), .94); L.paint((r < 1) & (r > .93) & keep, (152, 72, 240)); L.paint((r < .93) & (r > .86) & keep, (74, 26, 140))
    s = np.sin(t*4 + r*13 - ph*6.283*2 + noise(8, 8, 9)*2.5)
    L.paint((r < .86) & (r > .25) & (s > .86) & keep, (46, 16, 92)); L.paint((r < .86) & (r > .4) & (s > .965) & keep, (128, 60, 214))
def smooth(pts, n=8):   # a flowing line through the points (x, y, r): Catmull-Rom
    P = [pts[0], *pts, pts[-1]]; out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = map(np.array, (P[i-1], P[i], P[i+1], P[i+2]))
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(tuple(.5*(2*b + (c - a)*t + (2*a - 5*b + 4*c - d)*t*t + (3*b - a - 3*c + d)*t*t*t)))
    out.append(pts[-1]); return [(x, y, max(.4, r)) for x, y, r in out]
def along(pts):   # for every pixel: how far along the line its nearest point is (0..1), and how far from it
    d = np.full((H, W), 1e9); s = np.zeros((H, W)); n = len(pts) - 1
    for i, ((x0, y0, _), (x1, y1, _)) in enumerate(zip(pts, pts[1:])):
        vx, vy = x1 - x0, y1 - y0; t = np.clip(((wx - x0)*vx + (wy - y0)*vy)/(vx*vx + vy*vy + 1e-6), 0, 1)
        e = np.hypot(wx - x0 - vx*t, wy - y0 - vy*t); near = e < d; d[near] = e[near]; s[near] = (i + t[near])/n
    return s, d
# the wave: one line from its back foot, up over the crest and curling down again (x forward from the foot, y up is negative)
SPINE = [(-56,-2,19), (-50,-30,23), (-34,-58,21), (-8,-76,17), (22,-78,13), (44,-66,9.5), (52,-48,6.5), (43,-36,4), (32,-40,2), (31,-48,.6)]
def wave(ph, grow, fall):
    """ph 0..1 one surge · grow 0..1 rising out of the ground · fall 0..1 crashing down"""
    warp(ph); th = ph*6.2832; back, front = Layer(), Layer()
    def at(x, y, r=0, fat=1.):   # rising, falling and the surge that runs through the whole body
        h = max(0., -y)/80
        x2 = x + fall*(18 + h*52) + math.sin(th - h*3.4)*(1.5 + h*h*9)
        y2 = y*grow*(1 - .86*fall*min(1, .4 + h)) + math.cos(th - h*3.4 + .6)*(h*h*7)
        return (AX + x2, AY + y2, max(.5, r*fat*(.45 + .55*grow)*(1 - .32*fall)))
    breathe = 1 + .09*math.sin(th*2)
    spine = smooth([at(x, y, r, breathe) for x, y, r in SPINE])
    pool(back, (64 + 18*fall)*(.35 + .65*grow), (18 + 5*fall)*(.35 + .65*grow), ph, 1 - max(0, fall - .55)*2)
    parts = [chain(spine)]
    # its foot: one broad tongue that runs out under the curl, rippling
    parts.append(chain(smooth([at(-60, 5, 17), at(-30, 2 - 3*math.sin(th), 15), at(2, 2 + 2*math.sin(th - 1.3), 9), at(30, 1 - 3*math.sin(th - 2.6), 5.5), at(60 + 6*math.sin(th - 3), 1, .6)])))
    # the belly between foot and crest
    parts.append(chain(smooth([at(-50, -10, 22), at(-38, -30, 18), at(-28, -48, 13), at(-10, -66, 8)])))
    tips = []; arms = []
    def arm(root, elbow, wrist, size, off, fingers=4):
        e = .5 + .5*math.sin(th + off)   # out and back
        rx, ry = root; ex, ey = elbow; px, py = wrist
        ex2 = ex + e*9 - 4; ey2 = ey + math.sin(th + off - .9)*9; px2 = px + e*24 - 10; py2 = py + math.sin(th + off - 1.8)*13
        ds = [chain(smooth([at(rx, ry, 12*size), at(ex2, ey2, 6*size), at(px2, py2, 3.8*size)]))]
        bx, by, _ = at(px2, py2); ax_, ay_, _ = at(ex2, ey2); ang = math.atan2(by - ay_, bx - ax_)
        for k in range(fingers):
            o = (k - (fingers - 1)/2)*(.55 + .34*e)   # opening as it reaches, closing as it draws back
            a1 = ang + o; a2 = a1 - o*.6 + (1 - e)*(1.1 if o < 0 else -1.1) + .25*math.sin(th*2 + off + k)
            mx, my = bx + math.cos(a1)*11*size*grow, by + math.sin(a1)*11*size*grow
            tx, ty = mx + math.cos(a2)*10*size*grow, my + math.sin(a2)*10*size*grow
            ds.append(chain(smooth([(bx, by, 2.8*size), (mx, my, 1.7*size), (tx, ty, .4)], 4)))
        hand = union(ds, 2.); r0x, r0y, _ = at(rx, ry); arms.append((hand, r0x, r0y)); tips.append(np.hypot(wx - bx, wy - by) - 17*size)
    if grow > .35 and fall < .8:
        arm((-38, -40), (-6, -50), (26, -34), 1.25, 0)
        arm((-44, -18), (-10, -12), (24, -12), 1.15, 2.3)
        arm((-4, -66), (30, -70), (50, -56), 1.0, 4.3)
    # the crest tears into long claws that whip after it
    if fall < .65:
        for k, (x, y, dx, dy, r) in enumerate([(-22,-72,-16,-24,6.5), (0,-84,18,-20,5.5), (26,-86,26,-6,5), (46,-72,24,6,4.2), (55,-54,12,18,3.2)]):
            sw = math.sin(th - k*1.1)*9; sw2 = math.sin(th - k*1.1 - 1.4)*13
            parts.append(chain(smooth([at(x, y, r*1.3), at(x + dx*.55 + sw*.3, y + dy*.55 + sw*.6, r*.6), at(x + dx + sw*.5 + 3, y + dy + sw2, .4)])))
    body = union(parts, 8)
    for hand, _, _ in arms: body = smin(body, hand, 3.5)
    if fall > .6: body = body + np.where(DITH + (1 - fall)*2.2 > .7, 0, 1e3)
    if fall < .99:
        matter(back, body, ph)
        # streams running through it, along the way it is going
        s, d = along(spine); inside = body < -2.5
        for off, width, col, speed in ((3.5, 1.1, (62, 22, 118), 1), (9.5, 1.4, (46, 16, 92), 2), (15, 1.2, (92, 34, 170), 1)):
            u = (s*3.2 - ph*speed + off*.13) % 1; line = inside & (np.abs(d - off - np.sin(s*14 - th + off)*1.8) < width)
            back.paint(line & (u < .62), col); back.paint(line & (u > .44) & (u < .62), (150, 80, 235))
        for hand, rx, ry in arms:   # each arm lit along its edge, coming up out of the dark without a seam
            out = np.hypot(wx - rx, wy - ry) + DITH*14 > 26
            gy, gx = np.gradient(ndimage.gaussian_filter(hand, .8)); n = np.hypot(gx, gy) + 1e-6; lit = gx/n*.5 - gy/n*.85
            back.paint(out & (hand >= 0) & (hand < 1.3) & (body < 0), (20, 4, 46))
            back.paint(out & (hand < 0), (14, 5, 32)); back.paint(out & (hand < 0) & (hand > -3) & (lit + DITH*.5 > -.1), (108, 44, 196))
            back.paint(out & (hand < 0) & (hand > -1.7) & (lit > .1), (190, 120, 255)); back.paint(out & (hand < 0) & (hand > -1.1) & (lit > .7), (240, 216, 255))
        if tips:   # the hands pass in front of whoever they have caught: the very same pixels, so there is no seam
            near = (np.minimum.reduce(tips) < 0) & (back.a > 0) & (body < 1.1) & (wx > AX - 22)
            front.c[near] = back.c[near]; front.a[near] = back.a[near]
    r = random.Random(29)
    for i in range(52):   # drops flung off the lip
        u = (r.random() + ph*(1 + r.randint(0, 1))) % 1; x0, y0 = r.uniform(-20, 60), r.uniform(-96, -46); L = front if i % 3 == 0 else back
        x = x0 + u*26 - u*u*44 + fall*(x0 + 20)*.9; y = y0*grow - math.sin(u*3.1416)*14 + u*u*44 + fall*(-y0)*.75
        for k in range(r.randint(2, 5)):
            px, py = int(AX + x + k*1.4*(1 - fall*2)), int(AY + y - k*.8)
            if 0 <= px < W and 0 <= py < H and grow > .3 and fall < .8: L.paint((yy == py) & (xx == px), (232,200,255) if k == 0 else (150,76,236) if k < 3 else (70,24,134))
    if fall > 0:   # what it splashes into
        for i in range(34):
            a = r.uniform(3.4, 6.0); v = r.uniform(30, 75); x = 26 + math.cos(a)*v*fall*1.3; y = math.sin(a)*v*math.sin(min(1, fall*1.1)*3.1416)*1.15 + fall*4
            s_ = r.uniform(1.4, 4.6)*(1 - fall*.75)
            if s_ > .7: matter(front, chain([(AX + x, AY + y, s_), (AX + x - math.cos(a)*s_*3, AY + y - math.sin(a)*s_*2 + 2, .4)]), ph, glow=False)
    return back.image(), front.image()
if __name__ == '__main__':
    frames = [(i/16, (i + 1)/5.3, 0) for i in range(5)] + [(((i + 5) % 16)/16, 1, 0) for i in range(16)] + [(i/16, 1, (i + 1)/7.4) for i in range(7)]
    sheet = Image.new('RGBA', (W*len(frames), H*2))
    for n, (ph, g, f) in enumerate(frames):
        a, b = wave(ph, g, f); sheet.paste(a, (n*W, 0)); sheet.paste(b, (n*W, H))
    sheet.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fx', 'abyss-tide.png'), optimize=True)

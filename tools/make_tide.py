# python3 tools/make_tide.py — paints fx/abyss-tide.png, the wave of the awakened Yami Yami no Mi (the look Nick picked: "Grasping wave"). Needs numpy, scipy, pillow.
# Frames of 190 x 148 game pixels, facing right: columns = 4 rising, 8 rolling (a loop), 6 breaking; rows = the body behind whoever is caught, then the claws in front of them.
# The foot of the wave (where it stands on the ground) is at (95, 112) of every frame.
import os, math, random
import numpy as np
from PIL import Image
from scipy import ndimage
W, H, AX, AY = 190, 148, 95, 112
yy, xx = np.mgrid[0:H, 0:W].astype(float)
B = (np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])+.5)/16
DITH = B[yy.astype(int) % 4, xx.astype(int) % 4] - .5
def tile(seed): return np.random.default_rng(seed).random((32, 32))
def noise(sx, sy, seed, ox=0., oy=0.): return ndimage.map_coordinates(tile(seed), [yy/sy + oy, xx/sx + ox], order=1, mode='grid-wrap')
wx = wy = None
def warp(ph):   # the edge of the dark boils; after a whole turn (ph 0..1) it is back where it was
    global wx, wy
    wx = xx + (noise(6, 6, 1, ph*32) - .5)*4.5 + (noise(3, 3, 2, 0, ph*32) - .5)*2
    wy = yy + (noise(6, 6, 3, 0, ph*32) - .5)*4.5 + (noise(3, 3, 4, ph*32) - .5)*2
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
def P(x, y, r): return (AX + x, AY + y, r)   # x forward from the foot, y up is negative
CREST = [(-64,2,20), (-56,-34,21), (-36,-62,19), (-10,-77,14), (18,-79,10), (38,-70,7), (47,-55,4.6), (41,-43,2.8), (31,-44,.6)]
def wave(ph, grow, fall):
    """ph 0..1 the roll · grow 0..1 rising out of the ground · fall 0..1 crashing down"""
    warp(ph); back, front = Layer(), Layer(); w = lambda i, a: math.sin(ph*6.283 - i*.75)*a
    def bend(x, y, r, i, amp=1.):
        y2 = y*grow*(1 - .88*fall*(1 if i > 1 else .5)); x2 = x + fall*(14 + i*6.5) + w(i, 1.2 + i*.35)*amp
        return (AX + x2, AY + y2 + w(i + 2, 1 + i*.3)*amp, max(.5, r*(.45 + .55*grow)*(1 - .35*fall)))
    pool(back, (62 + 18*fall)*(.35 + .65*grow), (19 + 5*fall)*(.35 + .65*grow), ph, 1 - max(0, fall - .55)*2)
    crest = chain([bend(x, y, r, i) for i, (x, y, r) in enumerate(CREST)])
    foot = chain([bend(-64,6,19,0), bend(-24,3,12,0), bend(20,2,6,0), bend(58,1,1,0)])
    mid = chain([bend(-46,-10,23,1), bend(-30,-36,15,2), bend(-22,-52,9,3)])
    spine = chain([bend(-60,-36,8,2), bend(-74,-58,4,3), bend(-66,-76,.6,4)])
    horn = chain([bend(-32,-66,8,3), bend(-40,-88,3.6,5), bend(-26,-100,.6,6)])
    body = union([crest, foot, mid, spine, horn], 7)
    if fall < .99:
        matter(back, body + np.where(DITH + (1 - fall)*2.2 > .7, 0, 1e3) if fall > .6 else body, ph)
    for k, pts in enumerate([[(-10,-84,3.6),(8,-98,2.4),(20,-93,.4)], [(18,-85,3.6),(36,-92,2.2),(48,-82,.4)], [(40,-72,3.4),(58,-70,2),(62,-58,.4)], [(46,-56,2.8),(58,-46,1.6),(54,-34,.4)]]):
        if fall < .6: matter(back, chain([bend(x, y, r, 4 + k) for x, y, r in pts]), ph, glow=False)
    # hands reaching forward out of it, opening and closing
    def hand(bx, by, px, py, s, off):
        reach = math.sin(ph*6.283 + off)*6 + fall*16
        px2, py2 = AX + px + reach, AY + (py*grow*(1 - .8*fall)) + math.cos(ph*6.283 + off)*2.5; bx2, by2 = AX + bx + fall*10, AY + by*grow*(1 - .7*fall)
        ds = [chain([(bx2, by2, 7*s), ((bx2+px2)/2, (by2+py2)/2 - 5*grow, 4*s), (px2, py2, 3.6*s)])]
        ang = math.atan2(py2-by2, px2-bx2); curl = .7 + math.sin(ph*6.283 + off + 1.2)*.45
        for o in (-1.0, -.35, .3, .95):
            a = ang + o; mx, my = px2 + math.cos(a)*8*s, py2 + math.sin(a)*8*s; a2 = a + (curl if o < 0 else -curl)
            ds.append(chain([(px2, py2, 2.2*s), (mx, my, 1.6*s), (mx + math.cos(a2)*6*s, my + math.sin(a2)*6*s, .3)]))
        matter(front, union(ds, 2), ph, glow=False)
    if grow > .45 and fall < .75:
        g = min(1, (grow - .45)*1.8)
        hand(-34, -38, 4, -42, 1.05*g, 0); hand(-42, -4, -2, -6, .95*g, 2.1); hand(-18, -64, 16, -62, .85*g, 4.2)
    # drops torn off it, and purple streaks
    r = random.Random(29)
    for i in range(46):
        u = (r.random() + ph*(1 + r.randint(0, 1))) % 1; x0, y0 = r.uniform(-30, 55), r.uniform(-95, -30); L = front if i % 3 == 0 else back
        x = x0 - u*46 + fall*(x0 + 20)*.9; y = y0*grow + u*u*34 + fall*(-y0)*.75
        for k in range(r.randint(2, 6)):
            px, py = int(AX + x + k*1.6*(1 - fall*2)), int(AY + y - k*.5)
            if 0 <= px < W and 0 <= py < H and grow > .3 and fall < .8: L.paint((yy == py) & (xx == px), (232,200,255) if k == 0 else (150,76,236) if k < 3 else (70,24,134))
    if fall > 0:   # what it splashes into
        for i in range(34):
            a = r.uniform(3.4, 6.0); v = r.uniform(30, 75); x = 26 + math.cos(a)*v*fall*1.3; y = math.sin(a)*v*math.sin(min(1, fall*1.1)*3.1416)*1.15 + fall*4
            s = r.uniform(1.4, 4.6)*(1 - fall*.75)
            if s > .7: matter(front, chain([(AX + x, AY + y, s), (AX + x - math.cos(a)*s*3, AY + y - math.sin(a)*s*2 + 2, .4)]), ph, glow=False)
    return back.image(), front.image()
if __name__ == '__main__':
    frames = [(i/8, (i + 1)/4.3, 0) for i in range(4)] + [(i/8, 1, 0) for i in range(8)] + [(i/8, 1, (i + 1)/6.4) for i in range(6)]
    sheet = Image.new('RGBA', (W*len(frames), H*2))
    for n, (ph, g, f) in enumerate(frames):
        a, b = wave(ph, g, f); sheet.paste(a, (n*W, 0)); sheet.paste(b, (n*W, H))
    sheet.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fx', 'abyss-tide.png'), optimize=True)

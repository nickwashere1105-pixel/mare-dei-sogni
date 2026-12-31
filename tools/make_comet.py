# python3 tools/make_comet.py — paints fx/tori-comet.png and fx/tori-burst.png, the Flame Comet of the awakened Phoenix (the look Nick picked). Needs numpy, scipy, pillow.
# The hybrid form's own blues and golds, a little see-through (Nick). Sheet pixels: one = 2 x 2 on screen.
# Comet: rows = falling straight, 30 and 55 degrees from upright (forward = right), columns = 8 frames of a loop; frames of 240 x 240, the head at (150, 190).
# Burst: 12 frames of 260 x 200, the middle of the ring at (130, 140); row 0 behind whoever is there, row 1 in front of them.
import os, math, random
import numpy as np
from PIL import Image
from scipy import ndimage
import make_tide as T
INK, BLUE, CYAN, LIGHT = (27,70,116), (47,110,166), (77,154,194), (140,192,212)
GD, GOLD, GL = (168,124,52), (201,164,78), (220,198,130)
A = .86
K = .66   # size of it all
def size(w, h):
    yy, xx = np.mgrid[0:h, 0:w].astype(float); T.W, T.H, T.yy, T.xx = w, h, yy, xx
    T.DITH = T.B[yy.astype(int) % 4, xx.astype(int) % 4] - .5
def chain(pts): return T.chain(T.smooth(pts))
def fire(L, d, ph, heart=1.0, glow=True):
    if glow:
        for lo, hi, a in ((0, 2.5, .45), (2.5, 5, .26), (5, 8, .12)): L.paint((d >= lo) & (d < hi + T.DITH*3) & (L.a < .3), (70, 170, 220), a)
    m = d < 0; n = T.noise(3, 7, 7, 0, ph*32)*.6 + T.noise(8, 3, 8, 0, ph*32)*.4; depth = -d + (n - .5)*3.4
    L.paint(m, BLUE, A); L.paint(m & (depth > 1.8), CYAN, A); L.paint(m & (depth > 3.6), LIGHT, A)
    L.paint(m & (depth > 5.2/heart), GD, A); L.paint(m & (depth > 6.6/heart), GOLD, A); L.paint(m & (depth > 8.6/heart), GL, A)
    L.paint((d >= 0) & (d < 1.1), INK, .95)
def comet(deg, ph):
    size(240, 240); T.warp(ph); L = T.Layer(); th = ph*6.2832
    hx, hy = 150, 190; a = math.radians(deg); ux, uy = -math.sin(a), -math.cos(a); px, py = -uy, ux   # u = back up the way it came
    at = lambda d, o, r: (hx + (ux*d + px*o)*K, hy + (uy*d + py*o)*K, r*K)
    d = [chain([at(0, 0, 17), at(30, math.sin(th)*2, 16), at(70, math.sin(th - 1.4)*5, 9), at(120, math.sin(th - 2.8)*8, 4), at(165, math.sin(th - 4)*11, .4)])]
    for k in range(3):   # three strands of fire twisting round the body
        o = k*2.094; pts = [at(q, math.sin(th - q*.055 + o)*(9 + q*.2), max(.4, r)) for q, r in ((6, 9), (28, 7), (54, 5.6), (82, 4.2), (112, 3), (142, .4))]
        d.append(chain(pts))
    body = T.union(d, 4); fire(L, body, ph, 1.25)
    r = random.Random(5)
    for i in range(30):   # tongues torn off behind
        u = (r.random() + ph) % 1; s = r.choice((-1, 1)); o = s*(10 + 22*u + r.random()*6); q = 14 + u*130 + r.random()*20
        t = chain([at(q, o*.7, 2.6*(1 - u) + .6), at(q + 10, o, 1.4), at(q + 22*(1 - u*.5), o*1.15, .3)]); fire(L, t, ph, 1, False)
    fire(L, np.hypot(T.wx - hx, T.wy - hy) - (13 + math.sin(th*2))*K, ph, 2.6, False)
    return L.image()
def burst(i):
    """frame i of 12: the ring flung outward, a tall gush of fire in the middle, feathers"""
    size(260, 200); ph = (i/12) % 1; T.warp(ph); k = (i + 1)/12; e = 1 - (1 - k)**3; back, front = T.Layer(), T.Layer()
    cx, cy = 130, 140; rx, ry = (18 + 92*e)*K, (9 + 42*e)*K; thick = 10*(1 - k)**.7 + 1.5
    small = lambda pts: chain([(cx + (x - cx)*K, cy + (y - cy)*K, q*K) for x, y, q in pts])
    ring = (np.abs(np.hypot((T.wx - cx)/rx, (T.wy - cy)/ry) - 1))*ry*1.3 - thick*.6
    r = random.Random(11); tg = []
    for j in range(34):   # flames standing up off the ring
        a = j/34*6.2832 + r.random()*.1; x, y = cx + math.cos(a)*rx/K, cy + math.sin(a)*ry/K; h = (16 + 22*r.random())*(1 - k)**.6 + 2
        tg.append((math.sin(a), small([(x, y, thick*.55), (x + math.cos(a)*5 + r.uniform(-3, 3), y - h*.55, thick*.34), (x + math.cos(a)*11, y - h, .3)])))
    far = T.union([np.where(T.wy < cy, ring, 1e3)] + [t for s, t in tg if s < 0], 2.5)
    near = T.union([np.where(T.wy >= cy - 1, ring, 1e3)] + [t for s, t in tg if s >= 0], 2.5)
    if k < .92: fire(back, far, ph, 1.5)
    if k < .7:
        g = 1 - k/.7; gush = T.union([small([(cx, cy, 24*g + 2), (cx - 3, cy - 45*e - 20, 17*g + 1), (cx + 4, cy - 90*e - 30, 8*g), (cx - 2, cy - 125*e - 40, .4)]),
                                      small([(cx - 8, cy, 12*g), (cx - 32*e - 8, cy - 40, 7*g), (cx - 44*e - 12, cy - 78*e - 16, .4)]),
                                      small([(cx + 8, cy, 12*g), (cx + 32*e + 8, cy - 46, 7*g), (cx + 46*e + 12, cy - 70*e - 20, .4)])], 6)
        fire(back, gush, ph, 2.0)
    if k < .92: fire(front, near, ph, 1.5)
    for j in range(22):   # feathers of fire thrown up and drifting down
        a = r.uniform(0, 6.2832); q = r.uniform(30, 105)*e; x = cx + math.cos(a)*q; y = cy + math.sin(a)*q*.45 - math.sin(min(1, k*1.1)*3.1416)*r.uniform(20, 70); t = a + r.uniform(-.6, .6) + k*3
        if k > .12 and (k < .85 or j % 2): fire(front if j % 3 else back, small([(x - math.cos(t)*7, y - math.sin(t)*4, .4), (x, y, 2.8*(1 - k*.5)), (x + math.cos(t)*7, y + math.sin(t)*4, .4)]), ph, 3, False)
    return back.image(), front.image()
if __name__ == '__main__':
    here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fx')
    sheet = Image.new('RGBA', (240*8, 240*3))
    for row, deg in enumerate((0, 30, 55)):
        for n in range(8): sheet.paste(comet(deg, n/8), (n*240, row*240))
    sheet.save(os.path.join(here, 'tori-comet.png'), optimize=True)
    sheet = Image.new('RGBA', (260*12, 200*2))
    for n in range(12):
        a, b = burst(n); sheet.paste(a, (n*260, 0)); sheet.paste(b, (n*260, 200))
    sheet.save(os.path.join(here, 'tori-burst.png'), optimize=True)

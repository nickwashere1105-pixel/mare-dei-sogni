# python3 tools/make_crown.py — paints fx/abyss-crown.png, the fang crown of the awakened Yami Yami no Mi (the look Nick picked). Needs numpy, scipy, pillow.
# Frames of 200 x 170 sheet pixels (one = 2 x 2 on screen): columns = 8 rising, 16 standing (a loop), 6 closing, 7 sinking back; rows = the hole and fangs behind whoever is caught, then the fangs in front of them.
# The middle of the hole, on the ground, is at (100, 122) of every frame.
import os, math, random
import numpy as np
from PIL import Image
from scipy import ndimage
import make_tide as T
W, H, AX, AY = 200, 170, 100, 122
RX, RY = 68, 33
yy, xx = np.mgrid[0:H, 0:W].astype(float)
T.W, T.H, T.AX, T.AY, T.yy, T.xx = W, H, AX, AY, yy, xx
T.DITH = T.B[yy.astype(int) % 4, xx.astype(int) % 4] - .5
# angle round the hole (screen: y down, so the upper half is the far side), height, thickness
BACK = [(3.22, 68, 8.5), (3.82, 66, 7.5), (4.42, 54, 6.5), (5.0, 58, 6.8), (5.6, 68, 8), (6.2, 72, 9)]
FRONT = [(.42, 46, 6.5), (2.72, 48, 7), (1.22, 24, 4.6), (1.96, 27, 4.8)]
def fang(a, h, w, grow, shut, ph, k):
    """one fang: from the rim, bulging out, curling in over the hole. shut 0..1 brings every tip to one point above the middle"""
    wave = math.sin(ph*6.2832 + k*1.3); wave2 = math.sin(ph*6.2832 + k*1.3 - 1.4)
    c, s = math.cos(a), math.sin(a); bx, by = AX + c*(RX - 6), AY + s*(RY - 3)
    open_tip = (AX + c*RX*(.36 - .1*wave2), by - h*(1.02 if s < 0 else .62) + wave2*6)
    met = (AX + c*3, AY - 34 + s*5)   # where the jaws meet
    tx, ty = [o*(1 - shut) + m*shut for o, m in zip(open_tip, met)]
    mx = AX + c*(RX + 3 + wave*9)*(1 - .42*shut); my = by - h*(.74 - .1*shut) - wave*4
    grow = max(.02, grow); P = lambda x, y: (bx + (x - bx)*grow, by + (y - by)*grow)
    pts = [(bx, by, w*1.1), (*P((bx + mx)/2 + c*6, (by + my)/2), w*.92), (*P(mx, my), w*.64), (*P((mx + tx)/2 + c*4, (my + ty)/2 - 8*(1 - shut*.4)), w*.38), (*P(tx, ty), .4)]
    d = T.chain(T.smooth([(x, y, r*(.5 + .5*grow)) for x, y, r in pts]))
    # a barb on its back
    ex, ey = P(mx + c*(11 + wave2*4), my - 9); d = T.union([d, T.chain([(*P(mx, my), w*.4*(.4 + .6*grow)), (ex, ey, .3)])], 3)
    return d
def crown(ph, open_, grow, shut, fade):
    """open_ 0..1 the hole spreading · grow 0..1 the fangs coming up · shut 0..1 the bite · fade 0..1 sinking back"""
    T.warp(ph); wx, wy = T.wx, T.wy; back, front = T.Layer(), T.Layer()
    o = max(.08, open_*(1 - .9*fade)); rx, ry = RX*o, RY*o
    floor = (np.hypot((wx - AX)/rx, (wy - AY)/ry) - 1)*ry
    parts = [floor]; fore = []
    g = grow*(1 - fade)
    if g > .03:
        for k, (a, h, w) in enumerate(BACK): parts.append(fang(a, h, w, g, shut, ph, k))
        for k, (a, h, w) in enumerate(FRONT): fore.append(fang(a, h*(1 + .2*shut), w, g, shut, ph, k + 6))
    body = T.union(parts + fore, 5)
    holes, n = ndimage.label(ndimage.binary_fill_holes(body < 0) & (body >= 0))
    for i in range(1, n + 1):
        if (holes == i).sum() < 90: body[holes == i] = -3.   # no little windows: inside it is solid black
    if fade > .6: body = body + np.where(T.DITH + (1 - fade)*2.2 > .7, 0, 1e3)
    T.matter(back, body, ph)
    if g > .03 and fore:
        lifted = (yy < AY - 3) & (floor > -9)   # what stands up off the ground
        m = (np.minimum.reduce(fore) < 0) & (lifted | (np.minimum.reduce(fore) < -1.5))
        if shut > .3: m |= (yy < AY - 14) & (floor > -9)   # as the jaws meet, all that stands closes over whoever is inside
        m &= (body < 1.1) & (back.a > 0); front.c[m] = back.c[m]; front.a[m] = back.a[m]
    r = random.Random(31)
    for i in range(60):   # drops thrown off, only out in the open air above it
        u = (r.random() + ph*(1 + r.randint(0, 1))) % 1; a = r.uniform(3.14, 6.28); R = r.uniform(1.02, 1.3)
        x = AX + math.cos(a)*RX*R*(1 - u*.2); y = AY + math.sin(a)*RY - 20 - u*70*g + fade*30
        for k in range(r.randint(2, 4)):
            px, py = int(x), int(y + k*1.3)
            if 0 <= px < W and 0 <= py < H and g > .3 and body[py, px] > 2 and not (body[:py, px] < 0).any(): back.paint((yy == py) & (xx == px), (232,200,255) if k == 0 else (150,76,236) if k < 3 else (70,24,134))
    return back.image(), front.image()
if __name__ == '__main__':
    ease = lambda v: v*v*(3 - 2*v)
    frames = [(i/16, min(1, (i + 1)/4), ease(max(0, (i - 1)/6)), 0, 0) for i in range(8)]
    frames += [(((i + 8) % 16)/16, 1, 1, 0, 0) for i in range(16)]
    frames += [(((i + 8) % 16)/16, 1, 1, min(1, ((i + 1)/4)**2), 0) for i in range(6)]
    frames += [(i/16, 1, 1, 1, (i + 1)/7.4) for i in range(7)]
    sheet = Image.new('RGBA', (W*len(frames), H*2))
    for n, f in enumerate(frames):
        a, b = crown(*f); sheet.paste(a, (n*W, 0)); sheet.paste(b, (n*W, H))
    sheet.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fx', 'abyss-crown.png'), optimize=True)

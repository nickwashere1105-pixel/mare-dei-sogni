# python3 tools/make_pillar.py — paints fx/tori-pillar.png, the Fire Pillar of the awakened Phoenix's X (the look Nick picked). Needs numpy, scipy, pillow.
# Frames of 190 x 160 game pixels, the middle of the ground it stands on at (95, 124): columns = 6 rising, 8 standing (a loop), 6 lifting away;
# row 0 = behind whoever stands in it, row 1 = in front of them.
import os, math, random
import numpy as np
from PIL import Image
import make_tide as T
import make_comet as C
W, H, CX, CY = 190, 160, 95, 124
def pillar(ph, grow, gone):
    """ph 0..1 one turn of the loop · grow 0..1 rising · gone 0..1 lifting off the ground and thinning"""
    C.size(W, H); T.warp(ph); back, front = T.Layer(), T.Layer(); th = ph*6.2832
    thin = (1 - gone)**.8; lift = gone*56
    # the ground: a ring of standing flames, its far half behind, its near half in front
    rx, ry = 74*(.25 + .75*grow)*(1 - .1*gone), 27*(.25 + .75*grow)*(1 - .1*gone); r = random.Random(21); far, near = [], []
    if gone < .85:
        ring = (np.abs(np.hypot((T.wx - CX)/rx, (T.wy - CY)/ry) - 1))*ry*1.3 - 2.6*thin - .4
        far.append(np.where(T.wy < CY, ring, 1e3)); near.append(np.where(T.wy >= CY - 1, ring, 1e3))
        for j in range(36):
            u = j/36; a = u*6.2832 + r.random()*.1; x, y = CX + math.cos(a)*rx, CY + math.sin(a)*ry
            h = (7 + 13*r.random())*(.7 + .45*math.sin(th + j*2.4))*thin*(.4 + .6*grow) + 2
            d = C.chain([(x, y, 3.4*thin + .6), (x + math.sin(th + j)*3, y - h*.55, 2.2*thin + .3), (x + math.sin(th + j*1.7)*5, y - h, .3)])
            (near if math.sin(a) >= 0 else far).append(d)
    # the column, one body: a thick heart and three strands of fire that wind up round it and melt into it
    top = 104*grow
    at = lambda x, y, rr: (x, y - lift, max(.3, rr*thin))
    parts = [C.chain([at(CX + math.sin(th - u*7)*4*u, CY - u*top, rr) for u, rr in ((0, 20), (.18, 15), (.36, 12), (.54, 9), (.7, 10), (.85, 6), (1, 3))])]
    for k in range(3):
        pts = []
        for i in range(12):
            u = i/11; a = u*7.5 - th/3 + k*2.0944; rad = (32*(1 - u*.55) + u*u*26)*(.5 + .5*grow)
            pts.append(at(CX + math.cos(a)*rad, CY - u*top + math.sin(a)*rad*.3, 9.5*(1 - u*.6) + 1.4))
        parts.append(C.chain(T.smooth(pts, 3)))
    if far: C.fire(back, T.union(far, 2.5), ph, 1.5)
    if gone < .93:
        flare = random.Random(9)
        for i in range(13):   # flames standing off its sides, streaming upward, part of the same body
            u = (flare.random() + ph) % 1; sd = (-1, 1)[i % 2]; y = CY - u*top - lift - 4; x = CX + sd*(30*(1 - u*.55) + u*u*24)*(.5 + .5*grow)*(.85 + .2*flare.random())
            parts.append(C.chain([(x - sd*9, y + 8, 5*thin*(1 - u*.4) + .4), (x + sd*2, y - 4, 3.2*thin), (x + sd*5 + math.sin(th + i)*3, y - 22*(1 - u*.3), .3)]))
        body = T.union(parts, 4); C.fire(back, body, ph, 1.05)
        # the turn of it: the near side of each strand runs across the column as a bright stripe
        near_side = []
        for k in range(3):
            for i in range(30):
                u0, u1 = i/30, (i + 1)/30; a0, a1 = [u*7.5 - th/3 + k*2.0944 for u in (u0, u1)]
                if math.sin((a0 + a1)/2) < .15: continue
                pt = lambda u, a: (CX + math.cos(a)*(30*(1 - u*.55) + u*u*24)*(.5 + .5*grow), CY - u*top + math.sin(a)*9 - lift, (3.6*(1 - u*.55)*math.sin(a) + .6)*thin)
                near_side.append(C.chain([pt(u0, a0), pt(u1, a1)]))
        d = np.minimum.reduce(near_side); m = body < -2.5
        back.paint(m & (d >= 0) & (d < 1.6), (47, 110, 166), .8); back.paint(m & (d < 0), (140, 192, 212), .95); back.paint(m & (d < -1.3), (220, 198, 130), .95)
    if near: C.fire(front, T.union(near, 2.5), ph, 1.5)
    # tongues torn off the column, climbing
    r = random.Random(5)
    for i in range(30):
        u = (r.random() + ph) % 1; s = r.choice((-1, 1)); y = CY - 8 - u*(top + 12) - lift; x = CX + s*(18 + 14*r.random() + 10*u)*(1 - u*.2)
        if gone < .8 and y > 6: C.fire(back if i % 4 else front, C.chain([(x, y, 2.8*thin*(1 - u*.6) + .4), (x + s*3, y - 7, 1.6*thin), (x + s*4 + math.sin(th + i)*3, y - 15*(1 - u*.4), .3)]), ph, 1, False)
    return back.image(), front.image()
if __name__ == '__main__':
    here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fx')
    frames = [(i/8, 1 - (1 - (i + 1)/7)**2.2, 0) for i in range(6)] + [(i/8, 1, 0) for i in range(8)] + [(i/8, 1, (i + 1)/7) for i in range(6)]
    sheet = Image.new('RGBA', (W*len(frames), H*2))
    for n, f in enumerate(frames):
        a, b = pillar(*f); sheet.paste(a, (n*W, 0)); sheet.paste(b, (n*W, H))
    sheet.save(os.path.join(here, 'tori-pillar.png'), optimize=True)

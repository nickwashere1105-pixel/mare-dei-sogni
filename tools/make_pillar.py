# python3 tools/make_pillar.py — paints fx/tori-pillar.png, the Fire Pillar of the awakened Phoenix's X (the look Nick picked). Needs numpy, scipy, pillow.
# One connected flame (Nick): arms of fire wind across the ground, run into the foot of the column and go up it as its twist.
# Frames of 190 x 160 game pixels, the middle of the ground it stands on at (95, 124): columns = 8 gathering, 5 shooting up, 8 standing (a loop), 6 lifting away;
# row 0 = behind whoever stands in it, row 1 = in front of them. The two rows are one drawing cut in two.
import os, math, random
import numpy as np
from PIL import Image
from scipy import ndimage
import make_tide as T
import make_comet as C
W, H, CX, CY = 190, 160, 95, 124
def flame(ph, spread, tall, gone):
    """ph 0..1 one turn of the loop · spread 0..1 the fire on the ground · tall 0..1 the column · gone 0..1 lifting away"""
    C.size(W, H); T.warp(ph); th = ph*6.2832; thin = (1 - gone)**.7; lift = gone*60
    parts, arms = [], []
    rx, ry = 76*(.3 + .7*spread), 28*(.3 + .7*spread)
    # the ground: six arms of fire winding out from the foot of the column, each ending in a flame that stands up and curls over
    if spread > 0 and gone < .9:
        for k in range(6):
            a0 = k*1.0472 + th/6; pts = []
            for i in range(9):
                u = i/8; a = a0 + u*2.1; q = .08 + .92*u
                pts.append((CX + math.cos(a)*rx*q, CY + math.sin(a)*ry*q, (6.5*(1 - u)**.7 + 2.6)*thin*(.5 + .5*spread)))
            x, y, r = pts[-1]; h = (30 + 10*math.sin(th + k*2.2))*(.35 + .65*spread)*thin; a = a0 + 2.1
            tx, ty = -math.sin(a)*rx/76, math.cos(a)*ry/76
            pts += [(x + tx*9, y + ty*9 - h*.45, r*.95), (x + tx*9, y + ty*9 - h*.85, r*.6), (x + tx*1, y + ty*1 - h*1.15, .4)]
            arms.append(C.chain(T.smooth(pts, 5)))
        parts += arms
        rim = (np.abs(np.hypot((T.wx - CX)/rx, (T.wy - CY)/ry) - .93))*ry - 2.2*thin*spread   # a low lip of fire that ties the tips together
        parts.append(rim)
    top = 96*tall
    half = lambda u: (27*(1 - min(1, u/.34))**2 + 15 + 7*math.sin(min(1, u)*3.14) - 9*max(0, u - .7)/.3)*thin
    mid = lambda u: CX + math.sin(th - u*6.5)*5.5*u
    if tall > 0 and gone < .95:
        parts.append(C.chain(T.smooth([(mid(u), CY - u*top - lift, half(u)*(.55 + .45*tall)) for u in (0, .08, .18, .3, .45, .6, .75, .88, 1)], 5)))
        # great curling flames that grow out of the column, climb round it and die at the top
        for i in range(9):
            u = (i/9 + ph) % 1; s = math.sin(i*2.6 + th); side = -1 if (i % 2) else 1
            size = math.sin(math.pi*min(1, u*1.08))**.7*thin*tall
            if size < .12: continue
            x, y = mid(u) + side*half(u)*.6, CY - u*top*.9 - lift
            out = 1.25 - .45*u
            parts.append(C.chain(T.smooth([(x - side*9, y + 12, 7.5*size), (x + side*13*size*out, y + 3, 7*size), (x + side*27*size*out, y - 11*size, 4.6*size), (x + side*29*size*out + s*3, y - 28*size, 2.6*size), (x + side*19*size*out + s*4, y - 40*size, 1.1*size), (x + side*12*size*out + s*4, y - 36*size, .3)], 6)))
        # the crown: three tongues that lick up out of the top
        for k, (dx, h) in enumerate(((-11, 22), (2, 36), (12, 18))):
            x, y = mid(1) + dx*.6, CY - top - lift + 5; h *= tall*thin*(1 + .25*math.sin(th*2 + k*2))
            parts.append(C.chain(T.smooth([(x - dx*.3, y + 10, 8*thin), (x + dx*.5, y - h*.35, 6*thin), (x + dx + math.sin(th + k)*5, y - h*.75, 3*thin), (x + dx*.4 + math.sin(th + k*3)*8, y - h*1.15, .3)], 5)))
    back, front = T.Layer(), T.Layer()
    if not parts: return back.image(), front.image()
    body = T.union(parts, 3.5); C.fire(back, body, ph, .95)
    # the twist inside it, part of the same fire: tones that wind up the column, and run out along the arms
    wob = (T.noise(9, 9, 41, 0, ph*32) - .5)*2.4
    m = body < -2.2
    if tall > 0 and gone < .95:
        u = np.clip((CY - lift - T.wy)/max(1., top), 0, 1.15)
        c = CX + np.sin(th - u*6.5)*5.5*u
        hw = np.maximum(6, (27*(1 - np.minimum(1, u/.34))**2 + 15 + 7*np.sin(np.minimum(1, u)*3.14))*thin)
        t = np.clip((T.wx - c)/(hw*1.25), -1, 1)
        band = np.sin(np.arcsin(t)*2.2 + u*17 - th*2 + wob)
        col = m & (T.wy < CY - lift - 3) & (np.abs(T.wx - c) < hw*1.15)
        back.paint(col & (band > .35), (140, 192, 212), .9); back.paint(col & (band > .72) & (body < -3.5), (220, 198, 130), .95); back.paint(col & (band > .93) & (body < -6), (244, 238, 196), .95)
        back.paint(col & (band < -.5), (47, 110, 166), .9); back.paint(col & (band < -.86), (27, 70, 116), .8)
    if arms:
        d = np.minimum.reduce(arms); q = np.hypot((T.wx - CX)/rx, (T.wy - CY)/ry)
        flow = np.sin(q*15 - th*2 + np.arctan2((T.wy - CY)/ry, (T.wx - CX)/rx)*2 + wob)
        g = (d < -1.6) & (T.wy > CY - ry - 2) & (q < 1.1)
        back.paint(g & (flow > .6), (220, 198, 130), .9); back.paint(g & (flow < -.25), (77, 154, 194), .9); back.paint(g & (flow < -.7), (47, 110, 166), .9)
    img = back.image(); a = np.array(img)
    # cut in two: what lies on the ground before their feet goes over whoever stands there
    before = (T.yy > CY + 5)
    f = a.copy(); f[~before] = 0; a[before] = 0
    return Image.fromarray(a, 'RGBA'), Image.fromarray(f, 'RGBA')
def frames():
    out = [(i/8, (i + 1)/8, 0, 0) for i in range(8)]
    out += [(i/8, 1, 1 - (1 - (i + 1)/5.5)**2.4, 0) for i in range(5)]
    out += [(i/8, 1, 1, 0) for i in range(8)]
    out += [(i/8, 1, 1, (i + 1)/7) for i in range(6)]
    return out
if __name__ == '__main__':
    here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fx')
    F = frames(); sheet = Image.new('RGBA', (W*len(F), H*2))
    for n, f in enumerate(F):
        a, b = flame(*f); sheet.paste(a, (n*W, 0)); sheet.paste(b, (n*W, H))
    sheet.save(os.path.join(here, 'tori-pillar.png'), optimize=True)

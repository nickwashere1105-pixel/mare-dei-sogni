# python3 tools/make_sun.py — paints fx/abyss-sun.png, the black sun of the awakened Yami Yami no Mi (the look Nick picked). Needs numpy, scipy, pillow.
# Frames of 300 x 300 sheet pixels (one = 2 x 2 on screen), the sun's middle at (150, 150): 10 growing, 16 turning (a loop: eight arms, one arm's step), 6 falling in on itself.
# Solid black inside, purple only on its outer edge (Nick).
import os, math
import numpy as np
from PIL import Image
from scipy import ndimage
import make_tide as T
W = H = 300; C = 150; R = 108
yy, xx = np.mgrid[0:H, 0:W].astype(float)
T.W, T.H, T.yy, T.xx = W, H, yy, xx
T.DITH = T.B[yy.astype(int) % 4, xx.astype(int) % 4] - .5
def sun(r, turn, ph, arm=1.):
    T.warp(ph); L = T.Layer()
    k = r/R; parts = [np.hypot(T.wx - C, T.wy - C) - r]
    for i in range(8):
        a = turn + i*math.pi/4
        P = lambda da, d, w: (C + math.cos(a + da)*d*k, C + math.sin(a + da)*d*k, max(.4, w*k))
        parts.append(T.chain(T.smooth([P(0, R - 12, 16), P(.22, R + 12*arm, 9), P(.46, R + 22*arm, 4.5), P(.7, R + 30*arm, .5)])))
    d = T.union(parts, max(1.5, 9*k))
    T.matter(L, d, ph)
    for lo, hi, al in ((8.5, 13, .12),):
        L.paint((d >= lo) & (d < hi + T.DITH*4) & (L.a < .1), (118, 40, 210), al)
    return L.image()
if __name__ == '__main__':
    step = (math.pi/4)/16
    frames = [sun(6 + (R - 6)*((i + 1)/10)**1.6, -step*(10 - i)*3, i/16) for i in range(10)]
    frames += [sun(R + math.sin(i/16*6.2832)*3, step*i, ((i + 10) % 16)/16, 1 + .25*math.sin(i/16*12.566)) for i in range(16)]
    frames += [sun(R*(1 - ((i + 1)/6.4)**2), step*i*6, i/16, 1 - i*.12) for i in range(6)]
    sheet = Image.new('RGBA', (W*len(frames), H))
    for n, f in enumerate(frames): sheet.paste(f, (n*W, 0))
    sheet.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fx', 'abyss-sun.png'), optimize=True)

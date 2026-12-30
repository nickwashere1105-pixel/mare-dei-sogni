#!/usr/bin/env python3
"""The name of the Flower fruit's island move in big slanted katakana, written to fx/hana-bloom.png
Needs numpy, scipy, Pillow and a Japanese font (Noto Sans JP 900): TITLE_FONT=/path/to.ttf python3 tools/make_bloom.py"""
import os, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

B4 = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + .5) / 16
text, size = 'ハナ・マンカイ', 60
f = ImageFont.truetype(os.environ['TITLE_FONT'], size); l, t, r, b = f.getbbox(text); w, h = r - l + 110, b - t + 96
im = Image.new('L', (w, h), 0); ImageDraw.Draw(im).text((55 - l, 48 - t), text, font=f, fill=255)
im = im.transform((w, h), Image.AFFINE, (1, .26, -.26 * h / 2, 0, 1, 0), Image.BILINEAR).rotate(4, Image.BILINEAR)
m = np.array(im) > 120; y, x = np.mgrid[0:h, 0:w]; d = B4[y % 4, x % 4] - .5
out = ndimage.binary_dilation(m, iterations=4); ext = np.zeros_like(m)
for k in range(1, 9): ext |= np.roll(np.roll(out, k, 0), k // 2, 1)
a = np.zeros((h, w, 4), np.uint8)
def put(q, c): a[q] = (*c, 255)
rr = random.Random(9)
for i in range(52):
    an = rr.uniform(0, 6.283); r0 = rr.uniform(.82, .98); r1 = r0 + rr.uniform(.06, .2); wd = rr.uniform(2, 5)
    ca, sa = math.cos(an), math.sin(an); p0 = (w / 2 + ca * w * .48 * r0, h / 2 + sa * h * .46 * r0); p1 = (w / 2 + ca * w * .48 * r1, h / 2 + sa * h * .46 * r1)
    sp = Image.new('L', (w, h), 0); ImageDraw.Draw(sp).polygon([(p0[0] - sa * wd, p0[1] + ca * wd), p1, (p0[0] + sa * wd, p0[1] - ca * wd)], fill=255); put(np.array(sp) > 120, (247, 168, 204) if i % 3 else (255, 250, 253))
put(ndimage.binary_dilation(ext, iterations=2), (96, 32, 78)); put(ext, (150, 50, 116)); put(out, (56, 14, 46))
pal = np.array([(255, 250, 253), (255, 232, 243), (255, 218, 238), (247, 168, 204), (196, 86, 150)])
band = np.clip((np.clip((y - (h / 2 - size * .55)) / (size * 1.1), 0, 1) * 5 + d * .9).astype(int), 0, 4)
a[m] = np.concatenate([pal[band], np.full((h, w, 1), 255)], axis=2)[m]
put(m & ~np.roll(m, 2, 0), (255, 255, 255)); put(m & ~np.roll(m, -2, 0), (150, 50, 116))
Image.fromarray(a).save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fx', 'hana-bloom.png'))

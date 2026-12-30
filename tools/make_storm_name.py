# FONTS=/dir/with/the/noto-sans-jp/files python3 tools/make_storm_name.py — paints fx/tori-storm-name.png, the name of the awakened Phoenix C in big Japanese lettering ("faia sutomu", Fire Storm), one 132 x 150 cell a letter.
# The font is Noto Sans JP 900 (@fontsource/noto-sans-jp, OFL). Needs numpy, scipy, pillow, fonttools, brotli.
import glob, sys, math, random, os, tempfile
import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage
TEXT = 'ファイアストーム'
HERE = os.path.dirname(os.path.abspath(__file__)); TMP = tempfile.mkdtemp()
paths = {}
for p in glob.glob(os.path.join(os.environ.get('FONTS', '.'), '*japanese-900-normal.woff2')):
    f = TTFont(p); cm = f.getBestCmap()
    for ch in TEXT:
        if ord(ch) in cm and ch not in paths:
            out = os.path.join(TMP, f'g{ord(ch)}.ttf'); f.flavor = None; f.save(out); paths[ch] = out
assert len(set(paths)) == len(set(TEXT)), paths
CW, CH = 132, 150   # one cell per letter, in game pixels
rgb = lambda h: tuple(int(h[i:i+2], 16) for i in (1, 3, 5))
NAVY, EDGE, WHITE = rgb('#06182e'), rgb('#1b4674'), rgb('#ffffff')
FILL = [rgb(c) for c in ['#ffffff', '#fff2c0', '#ffd86a', '#f0a838', '#4d9ac2', '#2f6ea6', '#1b4674', '#0d2038']]
BAYER = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + .5) / 16
def disc(r):
    y, x = np.mgrid[-r:r+1, -r:r+1]; return x*x + y*y <= r*r + r*.6
def letter(i, ch):
    rnd = random.Random(31 + i)
    size = 106
    font = ImageFont.truetype(paths[ch], size)
    im = Image.new('L', (CW*4, CH*4), 0); d = ImageDraw.Draw(im)
    big = ImageFont.truetype(paths[ch], size*4)
    d.text((CW*2, CH*2 - 24), ch, font=big, fill=255, anchor='mm')
    # lean it forward like the lettering on the cards
    im = im.transform(im.size, Image.AFFINE, (1, .2, -.2*CH*2, 0, 1, 0), resample=Image.BICUBIC)
    m = np.array(im.resize((CW, CH), Image.LANCZOS)) > 112
    ys, xs = np.nonzero(m); top, bot = ys.min(), ys.max()
    # tongues of flame lick up off the strokes
    ice = m.copy()
    under = [(x, y + 1) for y, x in zip(*np.nonzero(m[1:] & ~m[:-1]))]   # the tops of the strokes
    rnd.shuffle(under); used = []
    for x, y in under:
        if all(abs(x-u) > 11 for u in used) and len(used) < 4 and 4 < x < CW-5:
            used.append(x); L = rnd.randint(7, 17); bend = rnd.choice((-1, 1))
            for k in range(L):
                half = max(0, round(3.2*(1-k/L))); cx = x + round(bend*(k/L)**2*5)
                if 0 <= y-k < CH: ice[y-k, max(0, cx-half):cx+half+1] = True
    out = np.zeros((CH, CW, 4), np.uint8)
    def paint(mask, col): out[mask] = (*col, 255)
    white = ndimage.binary_dilation(ice, disc(4)); navy = ndimage.binary_dilation(white, disc(2))
    deep = np.zeros_like(navy)
    for k in range(1, 9): deep[k:, k:] |= navy[:-k, :-k]
    paint(deep, rgb('#2f6ea6')); paint(ndimage.binary_dilation(deep, disc(1)) & ~deep, NAVY)
    paint(navy, NAVY); paint(white, WHITE)
    # the white border turns to pale ice towards the foot
    yy, xx = np.mgrid[0:CH, 0:CW]
    paint(white & (yy > top + (bot-top)*.62) , rgb('#bfe4f4'))
    paint(ndimage.binary_dilation(ice, disc(2)) & ~ice, EDGE)
    # the fill: pale head, deep foot, cut into crystal faces
    t = np.clip((yy - top) / max(1, bot - top), 0, 1.15)
    facet = np.zeros((CH, CW))
    seeds = [(rnd.uniform(0, CW), rnd.uniform(top, bot), rnd.uniform(-1.1, 1.1)) for _ in range(16)]
    dist = np.stack([np.abs(xx-sx) + np.abs(yy-sy)*.7 + (xx-sx)*.35 for sx, sy, _ in seeds])
    near = dist.argmin(0); facet = np.array([s[2] for s in seeds])[near]
    v = 1 + t*4.6 + facet + (BAYER[yy % 4, xx % 4]-.5)*.7
    idx = np.clip(np.round(v), 1, 7).astype(int)
    for k in range(1, 8): paint(ice & (idx == k), FILL[k])
    edge = (near != np.roll(near, 1, 1)) | (near != np.roll(near, 1, 0))
    paint(ice & edge & (t < .8), FILL[1]); paint(ice & edge & (t >= .8), FILL[4])
    # light on the upper left edges, shade on the lower right
    lit = ice & ~np.roll(np.roll(ice, 2, 0), 2, 1); dark = ice & ~np.roll(np.roll(ice, -2, 0), -2, 1)
    paint(dark, FILL[6]); paint(lit, WHITE)
    # two bands of shine across the letter
    band = (xx + yy*1.1) % 74
    paint(ice & (band < 6) & (t < .75), FILL[1]); paint(ice & (band >= 9) & (band < 11) & (t < .75), WHITE)
    return Image.fromarray(out, 'RGBA')
strip = Image.new('RGBA', (CW*len(TEXT), CH))
for i, ch in enumerate(TEXT): strip.paste(letter(i, ch), (i*CW, 0))
strip.save(os.path.join(HERE, '..', 'fx', 'tori-storm-name.png'), optimize=True)

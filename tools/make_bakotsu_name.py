# python3 tools/make_bakotsu_name.py — fx/bako-name.png: the name of the Horse's awakened island move, three frames (two bursts, then the letters). Needs numpy, pillow, scipy; downloads the letters' font once
import math, os, pathlib, random, re, urllib.parse, urllib.request
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

NAME = 'センボンギリ'
HERE = pathlib.Path(os.path.dirname(os.path.abspath(__file__)))
W, H = 800, 200
def dil(m, k): return ndimage.binary_dilation(m, iterations=k)
def paint(img, m, c, a=1.0):
    old = img[m]; oa = old[:, 3:4]/255; na = a+oa*(1-a)
    img[m] = np.concatenate([(np.array(c, float)*a+old[:, :3]*oa*(1-a))/np.maximum(na, 1e-6), na*255], 1)

f = HERE/'.jp-bako.ttf'
if not f.exists():
    css = urllib.request.urlopen('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@900&text='+urllib.parse.quote(NAME)).read().decode()
    f.write_bytes(urllib.request.urlopen(re.search(r'https://fonts\.gstatic[^)]*', css).group(0)).read())
F = ImageFont.truetype(str(f), 80)
yy = np.mgrid[0:H, 0:W][0].astype(float)
frames = []
for turn in (0, .5):
    img = np.zeros((H, W, 4)); r = random.Random(3)
    for i in range(40):
        a = i/40*math.tau+turn/40*math.tau+r.uniform(-.05, .05); L = r.uniform(.8, 1.25); w = r.uniform(.02, .05)
        p = Image.new('1', (W, H)); ImageDraw.Draw(p).polygon([(400, 100), (400+math.cos(a-w)*330*L, 100+math.sin(a-w)*84*L), (400+math.cos(a+w)*330*L, 100+math.sin(a+w)*84*L)], fill=1)
        paint(img, np.array(p, bool), (230, 255, 240) if i % 2 else (42, 122, 120), .85)
    frames.append(img)
m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m); w = d.textlength(NAME, font=F); d.text(((W-w)/2, 46), NAME, font=F, fill=255)
m = m.transform((W, H), Image.AFFINE, (1, .26, -.26*100, 0, 1, 0), resample=Image.BILINEAR); M = np.array(m) > 120
img = np.zeros((H, W, 4)); ys = np.nonzero(M)[0]
for k in range(10, 0, -1): paint(img, np.roll(np.roll(dil(M, 5), k, 0), k, 1), (20, 70, 74))
paint(img, dil(M, 7), (10, 14, 24)); paint(img, dil(M, 5), (255, 255, 255)); paint(img, dil(M, 3), (85, 194, 164)); paint(img, dil(M, 2), (16, 30, 38))
t = (yy-ys.min())/(ys.max()-ys.min())
for lo, hi, c in [(-1, .3, (255, 255, 255)), (.3, .52, (230, 255, 240)), (.52, .74, (164, 240, 204)), (.74, 2, (85, 194, 164))]: paint(img, M & (t >= lo) & (t < hi), c)
frames.append(img)
Image.fromarray(np.clip(np.concatenate(frames), 0, 255).astype(np.uint8), 'RGBA').save(HERE/'..'/'fx'/'bako-name.png', optimize=True)

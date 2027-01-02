# python3 tools/make_forge_art.py <folder with the six katana pictures> — cuts Nick's sword art into the parts of the forge.
# Each part is saved as art/forge/<part>.png: grey with a clear ground, its light spread from 0 to 255, so the game can paint it any colour (forge-data.js, FORGE_ART).
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC, OUT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art', 'forge')
NAMES = ['white-gold', 'black-copper', 'red-gold', 'navy-silver', 'green-iron', 'yellow-brass']
IMG = [np.array(Image.open(os.path.join(SRC, n + '.png')).convert('RGBA')) for n in NAMES]
os.makedirs(OUT, exist_ok=True)

def poly(pts):
    m = Image.new('1', (1024, 1024), 0)
    ImageDraw.Draw(m).polygon(pts, fill=1)
    return np.array(m)

# the guards, one for each picture, in the grid of the closeups: 800 px of screen = 200 px of the picture, from (270, 580)
def cell(pts): return poly([(270 + x / 3.333, 580 + y / 3.333) for x, y in pts])
GUARDS = [
    cell([(135,110),(160,88),(205,90),(300,175),(370,120),(492,235),(455,290),(497,375),(482,495),(455,515),(415,512),(335,434),(178,277),(148,266),(128,225)]),
    cell([(122,190),(138,103),(165,95),(265,119),(318,165),(372,119),(492,240),(445,295),(504,410),(485,505),(462,511),(356,481),(332,434),(183,279),(162,263)]),
    cell([(104,135),(138,96),(180,93),(217,115),(262,117),(332,165),(371,117),(490,235),(452,290),(475,330),(510,375),(513,465),(462,509),(420,504),(340,465),(330,432),(178,277),(148,276),(106,190)]),
    cell([(122,200),(137,95),(168,80),(212,87),(306,174),(371,119),(492,240),(452,290),(501,388),(473,503),(440,519),(404,508),(332,432),(178,277),(148,257)]),
    cell([(122,225),(126,180),(132,88),(160,70),(202,72),(306,174),(373,119),(492,240),(457,290),(514,385),(493,512),(466,531),(424,523),(330,442),(178,277),(138,257)]),
    cell([(82,100),(118,79),(300,164),(375,117),(492,240),(452,295),(534,495),(506,524),(330,440),(178,277),(163,270)]),
]
BLADE = poly([(381,617),(417,651),(760,350),(940,100),(930,15),(890,20),(500,480)])
HANDLE = poly([(322,660),(372,711),(100,990),(40,1000),(10,945),(40,905)])
POMMEL = poly([(10,945),(55,908),(108,962),(72,1000),(35,998)])
CORD = poly([(845,330),(922,372),(862,466),(786,422)]) | poly([(850,455),(905,455),(905,645),(795,645),(795,540)])

def hsv(a):
    h = np.array(Image.fromarray(a[..., :3]).convert('HSV')).astype(float)
    return h[..., 0] * 360 / 255, h[..., 1] / 255, h[..., 2] / 255

def largest(mask, keep=200):
    # drops the crumbs a polygon cuts off a neighbour: only pieces of some size stay
    seen, out = np.zeros_like(mask), np.zeros_like(mask)
    for y, x in zip(*np.nonzero(mask)):
        if seen[y, x]: continue
        stack, piece = [(y, x)], []
        seen[y, x] = True
        while stack:
            cy, cx = stack.pop(); piece.append((cy, cx))
            for ny, nx in ((cy+1,cx),(cy-1,cx),(cy,cx+1),(cy,cx-1),(cy+1,cx+1),(cy-1,cx-1),(cy+1,cx-1),(cy-1,cx+1)):
                if 0 <= ny < 1024 and 0 <= nx < 1024 and mask[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True; stack.append((ny, nx))
        if len(piece) >= keep:
            for p in piece: out[p] = True
    return out

def save(name, a, mask, fixed=False):
    mask = mask & (a[..., 3] > 0)
    out = a.copy()
    if not fixed:
        L = a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11
        solid = L[mask & (a[..., 3] > 200) & (L > 30)]
        lo, hi = np.percentile(solid, 1), np.percentile(solid, 99)
        g = np.clip((L - lo * .5) / max(1, hi - lo * .5), 0, 1) * 255
        for k in range(3): out[..., k] = g.astype(np.uint8)
    out[..., 3] = np.where(mask, a[..., 3], 0)
    out[~mask] = 0
    Image.fromarray(out).resize((512, 512), Image.LANCZOS).save(os.path.join(OUT, name + '.png'), optimize=True)

# blade (from the white one) and its handle (from the red one, whose wrap is easy to tell from the ray skin)
save('blade', IMG[0], BLADE & ~GUARDS[0])
red = IMG[2]; h, s, v = hsv(red)
handle = HANDLE & ~GUARDS[2] & ~POMMEL
warm = ((h < 16) | (h > 320)) & (s > .35)
dark = v < .22
save('wrap', red, handle & (warm | dark))
save('skin', red, handle & ~(warm | dark), fixed=True)
save('pommel', red, POMMEL)
for i, g in enumerate(GUARDS):
    save('guard%d' % i, IMG[i], g)
# three scabbards: plain, ringed, iron-banded. Lacquer, fittings and cord apart
for n, i in enumerate([0, 2, 4]):
    a = IMG[i]; h, s, v = hsv(a)
    whole = largest((a[..., 3] > 0) & ~BLADE & ~GUARDS[i] & ~HANDLE & (np.arange(1024)[None, :] >= 335), 1500)
    cord = whole & CORD
    rest = whole & ~CORD
    if i == 0: metal = rest & (s > .3)
    elif i == 2: metal = rest & (h > 22) & (h < 65) & (s > .25)
    else: metal = rest & (s < .3) & (v > .12)
    # one clean mask: specks of one inside the other follow their neighbours
    metal = np.array(Image.fromarray((metal * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(11))) > 127   # thin gloss lines on the lacquer are not fittings
    metal = largest(metal & rest, 900)
    save('sheath%d' % n, a, rest & ~metal)
    save('fit%d' % n, a, metal)
    save('cord%d' % n, a, cord)

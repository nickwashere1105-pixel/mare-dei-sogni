#!/usr/bin/env python3
"""Nick's sprite sheets for the fodder pirates and the Marines, cut into game frames.

    python3 tools/make_mobs.py

Reads art/mobs/source/*.png (the sheets as they were sent), finds the size of their pixels, takes one pixel for each
(nothing is redrawn), drops the backdrop and packs the frames into art/mobs/mobs.png with mobs-frames.js."""
import json, os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art/mobs/source/')

# name: (file, size of one of its pixels, offset of the grid)
SHEETS = {'cutlass': ('pirates-cutlass.png', 3.32, (1.5, 1.85)), 'marine': ('marines.png', 3.24, (2.4, 2.2)), 'knife': ('fodder-pirates.png', 2.0, (0.0, 0.0))}

# the frames, as boxes (x, y, w, h) on the sheet
CUT = {0: (13, 14, 122, 148), 1: (153, 17, 122, 145), 2: (293, 24, 121, 138), 3: (585, 14, 122, 148), 4: (725, 14, 122, 148), 5: (881, 14, 122, 148), 6: (1223, 47, 149, 139), 8: (1054, 133, 151, 53),
       9: (13, 206, 119, 152), 10: (150, 210, 118, 148), 11: (286, 206, 119, 152), 12: (422, 210, 119, 148), 13: (558, 213, 119, 145), 14: (695, 206, 118, 152), 16: (1037, 206, 125, 152), 17: (1180, 203, 122, 155),
       18: (1074, 402, 151, 155), 19: (13, 409, 122, 148), 20: (153, 425, 125, 132), 21: (296, 432, 128, 125), 22: (442, 412, 194, 145), 23: (655, 419, 191, 138), 24: (864, 422, 192, 135), 25: (1243, 405, 119, 152)}
MAR = {0: (73, 53, 128, 161), 1: (212, 43, 122, 171), 4: (74, 263, 137, 161), 5: (235, 270, 144, 154), 6: (381, 270, 170, 154), 7: (591, 270, 142, 154), 16: (86, 454, 141, 138), 17: (248, 448, 148, 144), 20: (416, 538, 168, 58),
       24: (24, 723, 122, 151), 25: (183, 716, 119, 158), 26: (342, 720, 122, 161), 27: (510, 710, 132, 164), 28: (659, 710, 129, 164), 29: (828, 723, 119, 161)}
KNI = {0: (6, 3, 58, 96), 1: (69, 6, 63, 93), 2: (136, 18, 92, 81), 3: (239, 18, 65, 81), 4: (312, 18, 65, 81), 6: (47, 142, 79, 84), 7: (134, 142, 79, 84), 8: (227, 142, 79, 84), 9: (312, 142, 82, 84),
       12: (325, 269, 85, 25), 13: (57, 269, 79, 79), 16: (6, 408, 60, 83), 17: (80, 395, 61, 96), 18: (148, 399, 63, 92), 19: (215, 410, 93, 81), 20: (314, 410, 65, 81), 21: (385, 410, 62, 81),
       22: (111, 538, 50, 86), 23: (167, 536, 50, 88), 24: (225, 534, 48, 90), 25: (281, 538, 52, 86), 27: (36, 673, 78, 79), 30: (324, 673, 84, 25)}

def load(name):
    f, p, (ox, oy) = SHEETS[name]
    im = Image.open(SRC + f).convert('RGB')
    a = np.array(im, int)
    bg = a[2, 8]
    q = np.array(im.quantize(48, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB'), int)
    return a, q, bg, p, ox % p, oy % p

def cut(S, box):
    a, q, bg, p, ox, oy = S
    x, y, w, h = box
    i0, j0 = int(np.floor((x - ox) / p)), int(np.floor((y - oy) / p))
    i1, j1 = int(np.ceil((x + w - ox) / p)), int(np.ceil((y + h - oy) / p))
    out = np.zeros((j1 - j0, i1 - i0, 4), np.uint8)
    for j in range(j0, j1):
        for i in range(i0, i1):
            cx, cy = int(ox + (i + .5) * p), int(oy + (j + .5) * p)
            if not (x - 1 <= cx <= x + w and y - 1 <= cy <= y + h) or not (0 <= cx < a.shape[1] and 0 <= cy < a.shape[0]):
                continue
            if np.abs(a[cy, cx] - bg).sum() < 90:
                continue
            out[j - j0, i - i0] = (*q[cy, cx], 255)
    # the soft rim the backdrop left round him: edge pixels that are still mostly its colour
    for _ in range(2):
        solid = out[..., 3] > 0
        pad = np.pad(solid, 1)
        edge = solid & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
        c = out[..., :3].astype(int)
        tint = (c[..., 1] - c[..., 0] > 22) & (c[..., 2] - c[..., 0] > 12) & (c[..., 1] >= c[..., 2] - 8)
        out[edge & tint] = 0
    im = Image.fromarray(out, 'RGBA')
    return im.crop(im.getbbox())

def anchor(im):
    """where he stands: under the middle of his feet, or of the whole of him when he lies"""
    a = np.array(im)[..., 3] > 0
    if im.width > im.height * 1.6:
        return im.width // 2
    xs = np.nonzero(a[-5:])[1]
    return int(round((xs.min() + xs.max() + 1) / 2))

def recolour(base, other):
    """the colour each colour of `base` becomes, from the same figure drawn in other colours"""
    votes = {}
    w, h = min(base.width, other.width), min(base.height, other.height)
    A, B = base.load(), other.load()
    for x in range(w):
        for y in range(h):
            if A[x, y][3] and B[x, y][3]:
                votes.setdefault(A[x, y], {}).setdefault(B[x, y], 0)
                votes[A[x, y]][B[x, y]] += 1
    return {k: max(v, key=v.get) for k, v in votes.items()}

def apply(im, m):
    keys = list(m)
    out = im.copy()
    px = out.load()
    for x in range(out.width):
        for y in range(out.height):
            c = px[x, y]
            if not c[3]:
                continue
            k = c if c in m else min(keys, key=lambda q: sum((q[i] - c[i]) ** 2 for i in range(3)))
            px[x, y] = m[k] if sum((k[i] - c[i]) ** 2 for i in range(3)) < 2500 else c
    return out

def main():
    S = {n: load(n) for n in SHEETS}
    cutl = {k: cut(S['cutlass'], b) for k, b in CUT.items()}
    mar = {k: cut(S['marine'], b) for k, b in MAR.items()}
    kni = {k: cut(S['knife'], b) for k, b in KNI.items()}
    sets = {}
    # which drawings make which movement. These face right
    C = {'idle': [0, 1, 2, 1], 'walk': [9, 10, 11, 12, 13, 14], 'wind': [19, 20, 21], 'act': [22, 23, 24], 'rec': [24, 18, 25], 'hurt': [6], 'down': [8]}
    sets['cutlass'] = (cutl, C, 0)
    for name, k in (('cutlass-yellow', 3), ('cutlass-pink', 4), ('cutlass-black', 5)):
        m = recolour(cutl[0], cutl[k])
        sets[name] = ({i: apply(v, m) for i, v in cutl.items()}, C, 0)
    # these face left
    sets['knife'] = (kni, {'idle': [16], 'walk': [22, 23, 24, 25], 'wind': [16, 17, 18], 'act': [19], 'rec': [20, 21], 'hurt': [27], 'down': [30]}, 1)
    sets['knife-blue'] = (kni, {'idle': [6, 7, 8, 9], 'walk': [6, 7, 8, 9], 'wind': [0, 1], 'act': [2], 'rec': [3, 4], 'hurt': [13], 'down': [12]}, 1)
    sets['marine'] = (mar, {'idle': [0], 'walk': [24, 25, 26, 27, 28, 29], 'wind': [1, 0], 'act': [4], 'rec': [4, 0], 'hurt': [16], 'down': [20]}, 1)
    sets['marine-gun'] = (mar, {'idle': [1], 'walk': [24, 25, 26, 27, 28, 29], 'wind': [5], 'act': [6], 'rec': [7, 5], 'hurt': [16], 'down': [20]}, 1)
    frames, placed, meta = [], {}, {}
    for name, (pics, moves, left) in sets.items():
        meta[name] = {'left': left, 'h': pics[moves['idle'][0]].height}
        for move, L in moves.items():
            ids = []
            for i in L:
                key = (name if name.startswith('cutlass') else name.split('-')[0], i)
                if key not in placed:
                    placed[key] = len(frames)
                    frames.append(pics[i])
                ids.append(placed[key])
            meta[name][move] = ids
    W, x, y, row, rects = 512, 0, 0, 0, []
    for im in frames:
        if x + im.width + 1 > W:
            x, y, row = 0, y + row + 1, 0
        rects.append([x, y, im.width, im.height, anchor(im)])
        x += im.width + 1
        row = max(row, im.height)
    atlas = Image.new('RGBA', (W, y + row), (0, 0, 0, 0))
    for im, r in zip(frames, rects):
        atlas.paste(im, (r[0], r[1]))
    atlas.save(os.path.join(ROOT, 'art/mobs/mobs.png'))
    with open(os.path.join(ROOT, 'mobs-frames.js'), 'w') as fh:
        fh.write("// Made by tools/make_mobs.py from Nick's sheets (art/mobs/source): each frame of art/mobs/mobs.png as [x, y, width, height, where the feet are], and the frames of each movement.\n'use strict';\nwindow.MOB_FRAMES = " + json.dumps({'rects': rects, 'sets': meta}, separators=(',', ':')) + ';\n')

if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""Nick's sheets for the boss under the ship, cut into game frames. The sheets are true pixel art (one pixel = one pixel), so
every frame is copied exactly: no resizing, nothing redrawn.

    python3 tools/make_enforcer.py

Reads art/story/boss-source (the three sheets and the box of every figure on them), writes art/story/enforcer.png and
enforcer-frames.js. He faces right on the sheets."""
import json, os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art/story/boss-source/')

def L(sheet, *ids):
    return [(sheet, i) for i in ids]

# movement: its drawings, in order
ANIMS = {
    'idle': L(1, 0, 1, 2, 3), 'walk': L(1, 8, 9, 10, 11, 12, 13, 14, 15), 'ready': L(1, 31), 'stance': L(2, 99, 100, 101, 100),
    'raise': L(1, 16, 17, 18), 'chop': L(1, 19, 20, 21, 22), 'rise': L(1, 24, 25, 26, 27, 28, 29, 30), 'swing': L(1, 56, 57, 58, 59, 60, 61, 62),
    'leap': L(1, 32, 33, 34, 35), 'dive': L(1, 36, 37, 38, 39, 40), 'low': L(1, 46, 47, 48, 49, 50), 'reap': L(1, 51, 52, 53, 54),
    'cross': L(2, 0, 1, 2), 'arms': L(2, 3, 4, 5, 6, 7, 8), 'knife': L(2, 18, 19, 20), 'flick': L(2, 21, 22, 23),
    'heave': L(2, 26, 27, 28), 'hurl': L(2, 29, 30, 31, 32, 33, 34), 'kick': L(2, 45, 46, 47, 48, 49, 50, 51, 52, 53), 'kick2': L(2, 54, 55, 56, 57, 58),
    'dash': L(2, 68, 69), 'jump': L(2, 77, 78, 79, 80, 81, 82, 83, 84), 'flip': L(2, 85, 86, 87, 88, 89, 90, 91, 92, 93), 'whirl': L(2, 102, 103),
    'crossed': L(2, 104, 105), 'fly': L(3, 14, 15, 16, 17, 18, 19, 20, 21), 'spinair': L(3, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9),
    'gather': L(3, 22, 23, 24, 25), 'lift': L(3, 26, 27), 'smite': L(3, 28, 29, 33, 30, 31, 32),
    'hurt': L(2, 72, 75), 'bent': L(3, 43, 44), 'down': L(1, 39),
}
# drawings that fly on their own: the spinning axe, the two axes, the thrown knife, and the knives of the fan
THINGS = {'spin': L(2, 35), 'axe': L(2, 37, 38), 'blade': L(2, 25), 'knives': L(2, 10, 11, 12, 13, 14)}

def main():
    sheets, boxes = {}, {}
    for s in (1, 2, 3):
        a = np.array(Image.open(SRC + 'boss-%d.png' % s).convert('RGB'), int)
        keep = np.abs(a - a[2, 2]).sum(2) > 12
        rgba = np.dstack([a, np.where(keep, 255, 0)]).astype(np.uint8)
        rgba[~keep] = 0
        # the sheets have a soft edge where the outline was blended into the purple paper. On the dark deck that haze reads as blur:
        # any edge pixel that is mostly paper showing through is taken off
        bg = a[2, 2].astype(float)
        for _ in range(2):
            solid = rgba[..., 3] > 0
            p = np.pad(solid, 1)
            edge = solid & ~(p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:])
            c = rgba[..., :3].astype(float)
            t = (c @ bg) / (bg @ bg)
            off = np.sqrt(((c - t[..., None] * bg) ** 2).sum(2))
            haze = edge & (off < 24) & (t > .38) & (t < 1.25)
            rgba[haze] = 0
        # then one clean dark line round him, as every character in the game has (not round the white of a slash)
        solid = rgba[..., 3] > 0
        white = solid & (rgba[..., 0] > 170) & (rgba[..., 1] > 170) & (rgba[..., 2] > 190)
        p = np.pad(solid & ~white, 1)
        rim = ~solid & (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:])
        rgba[rim] = (20, 12, 20, 255)
        sheets[s] = rgba
        boxes[s] = json.load(open(SRC + 'boss%d.json' % s))

    def cut(s, i):
        x0, y0, x1, y1 = boxes[s][i]
        return np.pad(sheets[s], ((1, 1), (1, 1), (0, 0)))[y0:y1 + 2, x0:x1 + 2]  # one more all round, for the line

    def anchor(px, steady):
        r, g, b, al = (px[..., k].astype(int) for k in range(4))
        # the white and grey of a slash is not him
        body = (al > 0) & ~((r > 170) & (g > 170) & (b > 190))
        ys, xs = np.nonzero(body)
        foot = ys.max()
        if steady:  # standing and walking: hang him on his hat, or the stride makes him shiver
            hy, hx = np.nonzero((al > 0) & (r > 235) & (g > 235) & (b < 60))
            if len(hx):
                return int(round(np.median(hx))) - 7, int(foot) + 1
        low = xs[ys >= foot - 5]
        return int(round((low.min() + low.max() + 1) / 2)), int(foot) + 1

    frames, index = [], {}
    def add(key, steady=False):
        if key not in index:
            px = cut(*key)
            index[key] = len(frames)
            frames.append((Image.fromarray(px, 'RGBA'), anchor(px, steady)))
        return index[key]
    anims = {n: [add(k, n in ('idle', 'walk')) for k in v] for n, v in ANIMS.items()}
    for n, v in THINGS.items():
        anims[n] = []
        for k in v:
            i = add(k)
            im = frames[i][0]
            frames[i] = (im, (im.width // 2, im.height // 2))
            anims[n].append(i)
    W, x, y, row, rects = 1024, 0, 0, 0, []
    for im, (ax, ay) in frames:
        if x + im.width + 1 > W:
            x, y, row = 0, y + row + 1, 0
        rects.append([x, y, im.width, im.height, ax, ay])
        x += im.width + 1
        row = max(row, im.height)
    atlas = Image.new('RGBA', (W, y + row), (0, 0, 0, 0))
    for (im, _), r in zip(frames, rects):
        atlas.paste(im, (r[0], r[1]))
    atlas.save(os.path.join(ROOT, 'art/story/enforcer.png'))
    with open(os.path.join(ROOT, 'enforcer-frames.js'), 'w') as fh:
        fh.write("// Made by tools/make_enforcer.py from Nick's sheets: each frame of art/story/enforcer.png as [x, y, width, height, where he stands in it (x, y)], and the frames of each movement. He faces right.\n'use strict';\nwindow.ENFORCER_FRAMES = " + json.dumps({'rects': rects, 'anims': anims}, separators=(',', ':')) + ';\n')

if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""Nick's sprites for the two dockworkers (each: arms crossed, and shouting), cut from the pictures and given new clothes colours.

    python3 tools/make_dockers.py

Reads art/story/dockers-source.png and dockers-source2.png (two drawings side by side on flat blue, enlarged and softened),
writes art/story/dockers.png: A shut, A talking, B shut, B talking, all in cells of one size, feet on the bottom. They face left."""
import os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def ramp(q, where, light, steps):
    """the pixels `where` take a colour of `steps` (dark, mid, light) by how light they were"""
    lo, hi = np.percentile(light[where], (35, 75))
    for k, sel in enumerate((light <= lo, (light > lo) & (light <= hi), light > hi)):
        q[where & sel] = steps[k]

def first(q):   # blue shirt and breeches become rust red
    r, g, b = q[..., 0].copy(), q[..., 1].copy(), q[..., 2].copy()
    ramp(q, (b > r + 18) & (g > r + 6), g, ((76, 24, 24), (132, 44, 36), (178, 74, 48)))

def second(q):  # purple shirt becomes green, the red neckerchief mustard
    r, g, b = q[..., 0].copy(), q[..., 1].copy(), q[..., 2].copy()
    purple = (b > r + 25) & (b > g + 30)
    scarf = (r > 100) & (r > g + 45) & (b > g - 6)
    ramp(q, purple, r + g + b, ((26, 52, 36), (40, 82, 54), (70, 120, 76)))
    ramp(q, scarf, r + g + b, ((150, 96, 24), (206, 146, 36), (240, 190, 70)))

# picture, its two figures (left, right: the drops of spit are left out), top, bottom, height in the game, clothes
MEN = [('dockers-source.png', [(38, 93), (131, 187)], 23, 123, 50, first),
       ('dockers-source2.png', [(12, 80), (94, 162)], 11, 140, 56, second)]

def filled(m):
    """what the paper cannot reach from outside belongs to the figure (a pale apron is close in colour to the paper's edge)"""
    out = np.zeros(m.shape, bool); todo = [(y, x) for y in range(m.shape[0]) for x in range(m.shape[1]) if (y in (0, m.shape[0] - 1) or x in (0, m.shape[1] - 1)) and not m[y, x]]
    while todo:
        y, x = todo.pop()
        if out[y, x]:
            continue
        out[y, x] = True
        todo += [(j, i) for j, i in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)) if 0 <= j < m.shape[0] and 0 <= i < m.shape[1] and not m[j, i] and not out[j, i]]
    return ~out

def cut(a, mask, x0, x1, top, bottom, height, clothes):
    width = round((x1 - x0) * height / (bottom - top))
    shrink = lambda v: np.array(Image.fromarray(v.astype(np.float32), 'F').resize((width, height), Image.Resampling.BOX))
    m = mask[top:bottom, x0:x1]
    cover = shrink(m)
    col = np.dstack([shrink(a[top:bottom, x0:x1, c] * m) for c in range(3)]) / np.maximum(cover, 1e-6)[..., None]
    q = np.clip(np.rint(col), 0, 255).astype(int)
    clothes(q)
    solid = cover >= .5
    cell = np.zeros((height + 2, width + 2, 4), np.uint8)
    cell[1:-1, 1:-1][solid] = np.dstack([q, np.full(solid.shape, 255)])[solid]
    # the edge of the drawing is its black line, softened into the blue paper: made clean again
    sol = cell[..., 3] > 0
    p = np.pad(sol, 1)
    cell[sol & ~(p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:])] = (20, 12, 20, 255)
    return cell

def main():
    cells, big = [], []
    for name, figures, top, bottom, height, clothes in MEN:
        a = np.array(Image.open(os.path.join(ROOT, 'art/story', name)).convert('RGB'), float)
        paper = a[2, 2]
        mask = filled(np.abs(a - paper).sum(2) > 170).astype(float)
        for x0, x1 in figures:
            cells.append(cut(a, mask, x0, x1, top, bottom, height, clothes))
            if (x0, x1) == figures[0]:
                big.append(cut(a, mask, x0, x1, top, bottom, bottom - top, clothes))
    w, h = max(c.shape[1] for c in cells), max(c.shape[0] for c in cells)
    w += w % 2; h += h % 2
    out = np.zeros((h, w * 4, 4), np.uint8)
    for i, c in enumerate(cells):
        x = i * w + (w - c.shape[1]) // 2
        out[h - c.shape[0]:, x:x + c.shape[1]] = c
    Image.fromarray(out).save(os.path.join(ROOT, 'art/story/dockers.png'))
    # the pictures in the talk window, like Den's: each man whole, at the full size of his drawing (mouth shut)
    for who, c in zip('ab', big):
        Image.fromarray(c).resize((c.shape[1] * 3, c.shape[0] * 3), Image.Resampling.NEAREST).save(os.path.join(ROOT, 'art/story/dockers-%s.png' % who))
    print('cell', w, h)

if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""Nick's sheets for Quest 02, cut into game frames.

    python3 tools/make_quest2.py            writes art/quest2/quest2.png, the talk pictures and quest2-frames.js
    python3 tools/make_quest2.py boxes DIR  also writes numbered contact pictures, to choose frames from

The sheets came as screenshots: some are enlarged (SHEETS says by how much), so each is first brought back to one pixel per pixel.
Cavendish's sheet is at full size and far bigger than the game's people, so it is reduced, then given a clean dark line."""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art/quest2/source/')
# sheet: (source pixels per game pixel, rows of the sheet that are used)
SHEETS = {
    'hakuba': (2.45, None),
    'people': (2.515, None),
    'swordmaster': (3.165, None),
    'swordmaster-sword': (3.165, None),
    'operator-near': (3.04, None),
    'operator-far': (3.43, None),
}

def load(name):
    scale, rows = SHEETS[name]
    a = np.array(Image.open(SRC + name + '.png').convert('RGB'))
    if rows:
        a = a[rows[0]:rows[1]]
    bg = a[-6, -6].astype(int)  # the paper, away from any frame round the edge
    fg = (np.abs(a.astype(int) - bg).sum(2) > 34)
    h, w = fg.shape
    nw, nh = int(round(w / scale)), int(round(h / scale))
    # premultiplied, so that the paper of the sheet does not bleed into the figure
    rgb = np.where(fg[..., None], a, 0).astype(np.float32)
    small = np.dstack([np.array(Image.fromarray(rgb[..., k], 'F').resize((nw, nh), Image.BOX)) for k in range(3)])
    cover = np.array(Image.fromarray(fg.astype(np.float32), 'F').resize((nw, nh), Image.BOX))
    solid = cover > (.34 if name == 'hakuba' else .46)  # thin blades must not break up
    out = np.zeros((nh, nw, 4), np.uint8)
    out[solid, :3] = np.clip(small[solid] / cover[solid][:, None], 0, 255)
    out[solid, 3] = 255
    # the soft edge of a screenshot takes the paper's colour: an edge pixel that is mostly paper goes
    pb = np.pad(solid, 1)
    edge = solid & ~(pb[:-2, 1:-1] & pb[2:, 1:-1] & pb[1:-1, :-2] & pb[1:-1, 2:])
    haze = edge & (np.abs(out[..., :3].astype(int) - bg).sum(2) < 110)
    out[haze] = 0
    solid = out[..., 3] > 0
    if name == 'people':  # the little patches of ground under their feet go: the game draws its own shadow, and they join one figure to the next
        r, g, b = (out[..., k].astype(int) for k in range(3))
        out[solid & (g > r + 6) & (g >= b - 4) & (g < 130) & (r < 90)] = 0
        solid = out[..., 3] > 0
    if name == 'hakuba':  # reduced from a much bigger drawing: fewer colours, flat like the other people of the game
        pal = Image.fromarray(out[solid][None, :, :3], 'RGB').quantize(64, method=Image.MEDIANCUT, dither=Image.NONE)
        out[solid, :3] = np.array(pal.convert('RGB'))[0]
    return out

def boxes(px, join=True):
    solid = px[..., 3] > 0
    lab, n = ndimage.label(ndimage.binary_dilation(solid, np.ones((3, 3))) if join else solid, np.ones((3, 3)))
    out = []
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        m = (lab[sl] == i) & solid[sl]
        if m.sum() >= 40:
            y, x = sl
            out.append((x.start, y.start, x.stop, y.stop, i))
    out.sort(key=lambda b: (b[3] // 24, b[0]))
    # rows: figures whose feet are close belong to one row
    rows = []
    for b in sorted(out, key=lambda b: (b[1] + b[3]) / 2):
        c = (b[1] + b[3]) / 2
        if rows and c - rows[-1][0] < 18:
            rows[-1][1].append(b)
        else:
            rows.append([c, [b]])
    return lab, [b for _, r in rows for b in sorted(r, key=lambda b: b[0])]

# who = sheet, {movement: the numbers of the figures, as the contact pictures show them}
SETS = {
    'cav': ('hakuba', {'idle': [2, 3]}),
    'hakuba': ('hakuba', {'idle': [2, 3], 'walk': [11, 4, 5, 6, 7, 8, 9, 10], 'ready': [14, 15], 'dashwind': [28, 29], 'dash': [30, 31, 32, 33, 34, 35],
        'lunge': [43, 44], 'cross': [129, 126, 128], 'step': [36, 37], 'slash': [102, 103, 104, 121, 122, 125], 'call': [54, 92], 'spin': [74, 75, 76],
        'raise': [150, 149, 148], 'smite': [139, 140, 142], 'kneel': [12, 13], 'hurt': [53], 'down': [13]}),
    'civ1': ('people', {'idle': [6, 7, 8, 7]}),
    'civ2': ('people', {'idle': [12, 13, 14]}),
    'fountain': ('people', {'idle': [1]}),
    'roof': ('people', {'idle': [22]}),
    'diner': ('people', {'idle': [3, 4, 5, 4]}),  # the chef of rows 2 holds a great pillar over his head: the man in the brown hat serves instead
    'near': ('operator-near', {'idle': [6, 7], 'walk': [36, 37, 38, 39, 40, 41], 'act': [20, 21, 22]}),
    'far': ('operator-far', {'idle': [0], 'walk': [32, 33, 34, 35], 'act': [9, 10], 'ring': [7], 'fly': [24]}),
    'swordmaster': ('swordmaster-sword', {'idle': [0, 1], 'walk': [2], 'act': [3, 4, 5, 6, 7], 'hurt': [8, 9], 'down': [10]}),
}

def pack():
    cut, rects, frames, sets = {}, [], [], {}
    for name, (sheet, anims) in SETS.items():
        if sheet not in cut:
            px = load(sheet)
            lab, B = boxes(px, sheet == 'hakuba')
            cut[sheet] = (px, lab, B, {})
        px, lab, B, done = cut[sheet]
        sets[name] = {}
        for move, ids in anims.items():
            for i in ids:
                if i in done:
                    continue
                x0, y0, x1, y1, n = B[i]
                im = px[y0:y1, x0:x1].copy()
                im[lab[y0:y1, x0:x1] != n] = 0
                # where he stands: the middle of what is near the ground, the white of a slash left out
                r, g, b, al = (im[..., k].astype(int) for k in range(4))
                body = (al > 0) & ~((r > 200) & (g > 225) & (b > 225))
                ys, xs = np.nonzero(body if body.any() else al > 0)
                low = xs[ys >= ys.max() - 6]
                done[i] = len(frames)
                frames.append((Image.fromarray(im, 'RGBA'), int(round((low.min() + low.max() + 1) / 2))))
            sets[name][move] = [done[i] for i in ids]
    W, x, y, row = 512, 0, 0, 0
    for im, ax in frames:
        if x + im.width + 1 > W:
            x, y, row = 0, y + row + 1, 0
        rects.append([x, y, im.width, im.height, ax])
        x += im.width + 1
        row = max(row, im.height)
    atlas = Image.new('RGBA', (W, y + row), (0, 0, 0, 0))
    for (im, _), r in zip(frames, rects):
        atlas.paste(im, (r[0], r[1]))
    atlas.save(os.path.join(ROOT, 'art/quest2/quest2.png'))
    with open(os.path.join(ROOT, 'quest2-frames.js'), 'w') as fh:
        fh.write("// Made by tools/make_quest2.py from Nick's sheets: each frame of art/quest2/quest2.png as [x, y, width, height, where it stands (x)], and the frames of each movement.\n'use strict';\nwindow.QUEST2_FRAMES = " + json.dumps({'rects': rects, 'sets': sets}, separators=(',', ':')) + ';\n')
    # Cavendish as Nick drew him for the talk window, at half size
    p = Image.open(SRC + 'cavendish-portrait.png').convert('RGBA')
    p = p.crop(p.getbbox())
    p.resize((p.width // 2, p.height // 2), Image.NEAREST).save(os.path.join(ROOT, 'art/quest2/cavendish.png'))
    print('packed', len(frames), 'frames,', atlas.size)

def main():
    show = sys.argv[2] if len(sys.argv) > 2 and sys.argv[1] == 'boxes' else None
    if not show:
        return pack()
    for name in SHEETS:
        px = load(name)
        _, B = boxes(px, name == 'hakuba')
        if show:
            im = Image.new('RGBA', (px.shape[1], px.shape[0]), (60, 90, 80, 255))
            im.alpha_composite(Image.fromarray(px))
            im = im.resize((im.width * 3, im.height * 3), Image.NEAREST)
            d = ImageDraw.Draw(im)
            for i, b in enumerate(B):
                d.text((b[0] * 3, b[1] * 3), str(i), fill=(255, 255, 0))
            if im.height > 2500:
                for k in range(0, im.height, 2200):
                    im.crop((0, k, im.width, min(im.height, k + 2200))).save(os.path.join(show, '%s-%d.png' % (name, k // 2200)))
            else:
                im.save(os.path.join(show, name + '.png'))
        print(name, px.shape[1], 'x', px.shape[0], len(B), 'figures')

if __name__ == '__main__':
    main()

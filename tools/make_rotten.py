#!/usr/bin/env python3
# The Magnet awakening's finisher, Punk Rotten: the spiked skull and its two spiked wheel fists, painted at the game's
# art size (one pixel here is one art pixel). Own drawing, shaped after the picture Nick sent.
#   python3 tools/make_rotten.py            writes fx/jiki-rotten-*.png
#   python3 tools/make_rotten.py NAME.ttf   also writes the name, fx/jiki-rotten-name.png (a Japanese font is needed)
import math, os, random, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

FX = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fx')
EDGE = (20, 14, 38, 255)
# metals, dark to light
STEEL = [(44, 42, 74), (82, 84, 124), (132, 140, 180), (206, 212, 240)]
IRON = [(30, 26, 48), (56, 52, 82), (86, 86, 122), (138, 140, 180)]
SPIKE = [(96, 94, 140), (156, 160, 198), (218, 222, 246), (255, 255, 255)]
BONE = [(112, 100, 148), (178, 170, 212), (232, 228, 246), (255, 255, 255)]
GOLD = [(74, 46, 30), (140, 98, 36), (208, 160, 60), (252, 224, 130)]
BRONZE = [(70, 30, 36), (134, 62, 36), (196, 104, 46), (246, 162, 84)]
CRIMSON = [(46, 12, 34), (96, 22, 48), (150, 40, 58), (214, 84, 86)]
RIM = (168, 128, 255, 255)   # the sky's violet, caught on the lower right of everything

def blank(w, h):
    return Image.new('RGBA', (w, h), (0, 0, 0, 0))

def mask_of(size, fn):
    m = Image.new('L', size, 0)
    fn(ImageDraw.Draw(m))
    return m

def shape(img, fn, mat, shade=5, lite=2, rim=True, edge=True):
    """one part: its own dark outline, a lit upper left, a shaded lower right and a violet rim"""
    m = mask_of(img.size, fn)
    if not m.getbbox():
        return m
    if edge:
        grown = m.filter(ImageFilter.MaxFilter(3))
        img.paste(EDGE, (0, 0), ImageChops.subtract(grown, m))
    img.paste(mat[2] + (255,), (0, 0), m)
    low = ImageChops.subtract(m, ImageChops.offset(m, -shade, -shade))
    img.paste(mat[1] + (255,), (0, 0), low)
    deep = ImageChops.subtract(m, ImageChops.offset(m, -max(1, shade // 2 - 0), -max(1, shade // 2)))
    img.paste(mat[0] + (255,), (0, 0), deep)
    high = ImageChops.subtract(m, ImageChops.offset(m, lite, lite))
    img.paste(mat[3] + (255,), (0, 0), high)
    if rim:
        img.paste(RIM, (0, 0), ImageChops.subtract(m, ImageChops.offset(m, -1, -1)))
    return m

def poly(img, pts, mat, **kw):
    return shape(img, lambda d: d.polygon(pts, fill=255), mat, **kw)

def oval(img, box, mat, **kw):
    return shape(img, lambda d: d.ellipse(box, fill=255), mat, **kw)

def block(img, x, y, w, h, mat, turn=0.0, bevel=3, bolts=True):
    """a chunk of machinery: bevelled corners, a face plate and bolts"""
    c, s = math.cos(turn), math.sin(turn)
    at = lambda px, py: (x + px * c - py * s, y + px * s + py * c)
    hw, hh, b = w / 2, h / 2, bevel
    out = [at(*p) for p in [(-hw + b, -hh), (hw - b, -hh), (hw, -hh + b), (hw, hh - b), (hw - b, hh), (-hw + b, hh), (-hw, hh - b), (-hw, -hh + b)]]
    poly(img, out, mat, shade=max(3, int(min(w, h) * .28)))
    if min(w, h) >= 12:
        face = [at(*p) for p in [(-hw + 4, -hh + 4), (hw - 5, -hh + 4), (hw - 5, hh - 6), (-hw + 4, hh - 6)]]
        d = ImageDraw.Draw(img)
        d.line(face + [face[0]], fill=mat[1] + (255,))
        d.line([face[3], face[0], face[1]], fill=mat[0] + (255,))
        d.line([face[1], face[2], face[3]], fill=mat[3] + (255,))
        if bolts:
            for p in [at(-hw + 3, -hh + 3), at(hw - 4, hh - 4), at(hw - 4, -hh + 3), at(-hw + 3, hh - 4)]:
                d.rectangle([p[0], p[1], p[0] + 1, p[1] + 1], fill=EDGE)

def spike(img, base, ang, length, width, mat=SPIKE, collar=None):
    """a cone: its lit half and its shaded half"""
    bx, by = base
    dx, dy = math.cos(ang), math.sin(ang)
    px, py = -dy, dx
    tip = (bx + dx * length, by + dy * length)
    a = (bx + px * width / 2, by + py * width / 2)
    b = (bx - px * width / 2, by - py * width / 2)
    m = mask_of(img.size, lambda d: d.polygon([a, tip, b], fill=255))
    img.paste(EDGE, (0, 0), ImageChops.subtract(m.filter(ImageFilter.MaxFilter(3)), m))
    lit_a = (-px - py) * 1 > 0   # which side faces the upper left
    d = ImageDraw.Draw(img)
    d.polygon([a, tip, (bx, by)], fill=(mat[2] if lit_a else mat[1]) + (255,))
    d.polygon([b, tip, (bx, by)], fill=(mat[1] if lit_a else mat[2]) + (255,))
    d.line([(bx, by), (bx + dx * length * .85, by + dy * length * .85)], fill=mat[3] + (255,))
    if collar:
        c0 = (bx + dx * 2, by + dy * 2)
        d.line([(c0[0] + px * width * .62, c0[1] + py * width * .62), (c0[0] - px * width * .62, c0[1] - py * width * .62)], fill=EDGE, width=7)
        d.line([(c0[0] + px * width * .55, c0[1] + py * width * .55), (c0[0] - px * width * .55, c0[1] - py * width * .55)], fill=collar[2] + (255,), width=5)
        d.line([(c0[0] + px * width * .5 - dx * 2, c0[1] + py * width * .5 - dy * 2), (c0[0] - px * width * .5 - dx * 2, c0[1] - py * width * .5 - dy * 2)], fill=collar[3] + (255,))

def gear(img, x, y, r, mat, teeth=12, turn=0.0):
    pts = []
    for i in range(teeth * 4):
        a = turn + i / (teeth * 4) * math.tau
        rr = r * (1.22 if i % 4 < 2 else 1.0)
        pts.append((x + math.cos(a) * rr, y + math.sin(a) * rr))
    poly(img, pts, mat, shade=max(3, int(r * .3)))
    oval(img, [x - r * .55, y - r * .55, x + r * .55, y + r * .55], IRON, shade=3)
    oval(img, [x - r * .22, y - r * .22, x + r * .22, y + r * .22], mat, shade=2)

def pipe(img, pts, w, mat):
    def run(width, col, off=0):
        d = ImageDraw.Draw(img)
        d.line([(p[0] - off, p[1] - off) for p in pts], fill=col, width=width, joint='curve')
    run(w + 2, EDGE); run(w, mat[1] + (255,)); run(max(1, w - 3), mat[2] + (255,), 1); run(1, mat[3] + (255,), w // 4)

def ring(img, cx, cy, rx, ry, thick, mat, tilt, a0, a1, studs=0, stud_len=18, stud_mat=GOLD):
    """part of a tilted band, from angle a0 to a1, with spikes standing off it"""
    c, s = math.cos(tilt), math.sin(tilt)
    at = lambda a, k=0.0: (cx + (rx + k) * math.cos(a) * c - (ry + k) * math.sin(a) * s, cy + (rx + k) * math.cos(a) * s + (ry + k) * math.sin(a) * c)
    n = 60
    angs = [a0 + (a1 - a0) * i / n for i in range(n + 1)]
    for i in range(studs):
        a = a0 + (a1 - a0) * (i + .5) / studs
        p, q = at(a, thick * .3), at(a, thick)
        spike(img, p, math.atan2(q[1] - p[1], q[0] - p[0]), stud_len, stud_len * .5, stud_mat)
    poly(img, [at(a, thick / 2) for a in angs] + [at(a, -thick / 2) for a in reversed(angs)], mat, shade=max(3, int(thick * .4)))
    d = ImageDraw.Draw(img)
    d.line([at(a, -thick * .12) for a in angs], fill=mat[1] + (255,))
    for i in range(3, n, 6):
        p = at(angs[i], thick * .18)
        d.rectangle([p[0] - 1, p[1] - 1, p[0], p[1]], fill=mat[3] + (255,))

# ---------- the skull and the iron behind it ----------
def skull():
    W, H, cx = 260, 236, 130
    img = blank(W, H)
    r = random.Random(7)
    # the dark engine behind: a drum of plates, gears and two capped barrels
    oval(img, [cx - 80, 42, cx + 80, 168], IRON, shade=16)
    for i in range(34):
        a = i / 34 * math.tau
        x, y = cx + math.cos(a) * r.uniform(46, 72), 104 + math.sin(a) * r.uniform(36, 56)
        block(img, x, y, r.randint(14, 28), r.randint(10, 20), r.choice([IRON, IRON, IRON, STEEL]), a + r.uniform(-.3, .3))
    for sx in (-1, 1):
        x = cx + sx * 66
        pipe(img, [(x - sx * 30, 92), (x, 62), (x + sx * 4, 44)], 24, CRIMSON if sx > 0 else IRON)
        oval(img, [x + sx * 4 - 17, 26, x + sx * 4 + 17, 58], CRIMSON if sx > 0 else GOLD, shade=9)
        oval(img, [x + sx * 4 - 8, 33, x + sx * 4 + 8, 49], IRON, shade=4)
        gear(img, cx + sx * 74, 128, 20, GOLD, 10, .2 * sx)
        pipe(img, [(cx + sx * 40, 150), (cx + sx * 84, 150), (cx + sx * 104, 140)], 9, GOLD)
        block(img, cx + sx * 110, 138, 24, 20, GOLD, sx * .4)
    ring(img, cx, 112, 90, 56, 9, IRON, -.12, math.pi * .85, math.pi * 2.15, studs=13, stud_len=17, stud_mat=SPIKE)
    # the gold halo, its far half behind the head
    ring(img, cx, 118, 84, 30, 13, GOLD, -.24, math.pi, math.tau, studs=9, stud_len=20)
    # the crown: great white spikes fanning up from the brow
    for i, (x, y, deg, ln, wd) in enumerate([(-44, 74, -150, 50, 20), (44, 74, -30, 50, 20), (-34, 62, -128, 56, 23), (34, 62, -52, 56, 23), (-18, 56, -108, 54, 24), (18, 56, -72, 54, 24), (0, 54, -90, 52, 28)]):
        spike(img, (cx + x, y), math.radians(deg), ln, wd, SPIKE, collar=IRON)
    # the skull
    head = [(cx - 40, 76), (cx - 26, 58), (cx, 52), (cx + 26, 58), (cx + 40, 76), (cx + 43, 100), (cx + 36, 118), (cx + 24, 126), (cx + 22, 146), (cx - 22, 146), (cx - 24, 126), (cx - 36, 118), (cx - 43, 100)]
    poly(img, head, BONE, shade=14, lite=3)
    d = ImageDraw.Draw(img)
    for sx in (-1, 1):
        eye = [(cx + sx * 33, 86), (cx + sx * 8, 98), (cx + sx * 7, 108), (cx + sx * 20, 113), (cx + sx * 33, 104)]
        d.polygon(eye, fill=EDGE)
        d.line([eye[0], eye[1]], fill=BONE[0] + (255,), width=2)
        d.line([eye[4], eye[3], eye[2]], fill=BONE[3] + (255,))
        d.polygon([(cx + sx * 34, 118), (cx + sx * 22, 122), (cx + sx * 30, 112)], fill=BONE[1] + (255,))
    d.polygon([(cx, 108), (cx - 7, 123), (cx - 2, 121), (cx, 124), (cx + 2, 121), (cx + 7, 123)], fill=EDGE)
    # the split down its brow, over the left eye
    crack = [(cx + 8, 53), (cx + 3, 64), (cx + 14, 70), (cx + 7, 78), (cx + 19, 86), (cx + 17, 94)]
    d.line(crack, fill=EDGE, width=3)
    for a, b in [((cx + 14, 70), (cx + 28, 68)), ((cx + 7, 78), (cx - 2, 86))]:
        d.line([a, b], fill=EDGE, width=2)
    d.line([(p[0] + 2, p[1]) for p in crack], fill=BONE[1] + (255,))
    # the upper teeth
    for i in range(6):
        x = cx - 21 + i * 7
        poly(img, [(x, 132), (x + 6, 132), (x + 6, 147), (x + 3, 151 + (i in (0, 5)) * 6), (x, 147)], BONE, shade=2, lite=1, rim=False)
    # the halo's near half, across the jaw
    ring(img, cx, 118, 84, 30, 13, GOLD, -.24, 0, math.pi, studs=8, stud_len=20)
    # a bar of iron under it
    block(img, cx, 166, 74, 14, IRON, 0)
    for sx in (-1, 1):
        block(img, cx + sx * 46, 164, 22, 22, IRON, sx * .2)
        pipe(img, [(cx + sx * 22, 172), (cx + sx * 22, 194)], 7, IRON)
    return img

def jaw():
    W, H, cx = 76, 72, 38
    img = blank(W, H)
    pipe(img, [(cx - 12, 0), (cx - 8, 16)], 8, IRON)
    pipe(img, [(cx + 12, 0), (cx + 8, 16)], 8, IRON)
    block(img, cx, 14, 30, 14, IRON)
    d_pts = [(cx - 24, 30), (cx + 24, 30), (cx + 20, 50), (cx + 11, 64), (cx - 11, 64), (cx - 20, 50)]
    poly(img, d_pts, BONE, shade=9, lite=2)
    for i in range(6):
        x = cx - 21 + i * 7
        poly(img, [(x, 32), (x, 24), (x + 3, 19 - (i in (0, 5)) * 5), (x + 6, 24), (x + 6, 32)], BONE, shade=2, lite=1, rim=False)
    d = ImageDraw.Draw(img)
    d.line([(cx - 14, 47), (cx - 8, 58), (cx + 8, 58), (cx + 14, 47)], fill=BONE[0] + (255,))
    d.line([(cx, 33), (cx - 3, 42), (cx + 2, 48)], fill=EDGE, width=2)
    return img

# ---------- the fists: a great spiked wheel with a fist of machinery through it ----------
FIST = 188

def wheel(rimmat, turn):
    img = blank(FIST, FIST)
    c = FIST / 2
    for i in range(11):
        a = turn + i / 11 * math.tau
        spike(img, (c + math.cos(a) * 54, c + math.sin(a) * 54), a, 38, 17, SPIKE, collar=IRON)
    for i in range(11):
        a = turn + (i + .5) / 11 * math.tau
        spike(img, (c + math.cos(a) * 58, c + math.sin(a) * 58), a, 19, 9, GOLD)
    oval(img, [c - 64, c - 64, c + 64, c + 64], rimmat, shade=14, lite=3)
    d = ImageDraw.Draw(img)
    for i in range(22):
        a = turn + i / 22 * math.tau
        x, y = c + math.cos(a) * 56, c + math.sin(a) * 56
        if i % 2:
            block(img, x, y, 12, 8, rimmat, a + math.pi / 2, 2, False)
        else:
            d.rectangle([x - 2, y - 2, x + 1, y + 1], fill=rimmat[3] + (255,), outline=EDGE)
    oval(img, [c - 47, c - 47, c + 47, c + 47], IRON, shade=11)
    oval(img, [c - 38, c - 38, c + 38, c + 38], STEEL, shade=9)
    oval(img, [c - 31, c - 31, c + 31, c + 31], IRON, shade=7)
    return img

def knuckles(img, side):
    """the fist: a forearm coming out of the hub and four jointed fingers curled shut below it"""
    c = FIST / 2
    s = side
    pipe(img, [(c - s * 4, c - 4), (c + s * 10, c + 18)], 34, IRON)
    block(img, c - s * 2, c - 8, 46, 40, STEEL, s * -.3, 6)
    oval(img, [c - s * 2 - 12, c - 20, c - s * 2 + 12, c + 4], IRON, shade=6)
    oval(img, [c - s * 2 - 5, c - 13, c - s * 2 + 5, c - 3], GOLD, shade=3)
    block(img, c + s * 8, c + 22, 62, 30, STEEL, s * .12, 6)
    for i in range(4):
        x = c + s * 8 + (i - 1.5) * 19
        y = c + 40 + abs(i - 1.5) * -2 + (i % 2) * 2
        block(img, x, y, 18, 20, STEEL, s * .1, 4)
        block(img, x + s * 1, y + 18, 17, 17, STEEL if i % 3 else IRON, s * .1, 4)
        block(img, x + s * 2, y + 31, 13, 10, IRON, s * .1, 3, False)
    block(img, c - s * 34, c + 26, 20, 34, STEEL, s * .7, 5)
    block(img, c - s * 30, c + 48, 15, 18, IRON, s * .2, 4)
    for a, b in [((c + s * 30, c - 6), (c + s * 36, c + 20)), ((c - s * 26, c + 6), (c - s * 40, c + 16))]:
        pipe(img, [a, b], 7, GOLD)

def fist(rimmat, side, frame, frames):
    img = wheel(rimmat, frame / frames * (math.tau / 11) * side)
    knuckles(img, side)
    return img

# ---------- its name ----------
def name(font_path):
    text = 'パンクロットン!!'
    font = ImageFont.truetype(font_path, 62)
    pad = 26
    box = font.getbbox(text)
    w, h = box[2] - box[0] + pad * 2, box[3] - box[1] + pad * 2
    flat = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(flat)
    d.fontmode = '1'
    d.text((pad - box[0], pad - box[1]), text, font=font, fill=255)
    slant = .24
    flat = flat.transform((w + int(h * slant), h), Image.AFFINE, (1, slant, -h * slant, 0, 1, 0), Image.NEAREST)
    img = blank(flat.width + 16, h + 16)
    m = blank(1, 1).split()[3].resize(img.size)
    m.paste(flat, (4, 4))
    fat = m.filter(ImageFilter.MaxFilter(9))
    for k in range(9, 0, -1):   # a violet block standing out behind the letters
        img.paste((74, 32, 150, 255) if k < 8 else EDGE, (0, 0), ImageChops.offset(fat, k, k))
    img.paste(EDGE, (0, 0), m.filter(ImageFilter.MaxFilter(13)))
    img.paste((176, 130, 255, 255), (0, 0), fat)
    img.paste(EDGE, (0, 0), m.filter(ImageFilter.MaxFilter(5)))
    face = blank(*img.size)
    fd = ImageDraw.Draw(face)
    for y in range(img.height):
        t = y / img.height
        fd.line([(0, y), (img.width, y)], fill=(255, 255, 255, 255) if t < .48 else (236, 226, 255, 255) if t < .52 else (255, 214, 92, 255) if t < .68 else (240, 150, 50, 255))
    img.paste(face, (0, 0), m)
    return img

if __name__ == '__main__':
    skull().save(os.path.join(FX, 'jiki-rotten-skull.png'))
    jaw().save(os.path.join(FX, 'jiki-rotten-jaw.png'))
    for who, mat, side in (('left', BRONZE, -1), ('right', CRIMSON, 1)):
        strip = blank(FIST * 3, FIST)
        for i in range(3):
            strip.paste(fist(mat, side, i, 3), (FIST * i, 0))
        strip.save(os.path.join(FX, f'jiki-rotten-{who}.png'))
    if len(sys.argv) > 1:
        name(sys.argv[1]).save(os.path.join(FX, 'jiki-rotten-name.png'))

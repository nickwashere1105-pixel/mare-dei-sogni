"""Close-up portrait in chunky flat colour: 160x160, every shape placed point by point, no smoothing."""
from PIL import Image, ImageDraw
W = H = 160

def hx(c): return tuple(int(c[i:i+2], 16) for i in (1, 3, 5)) + (255,)
INK, INK2 = hx('#3a1230'), hx('#8c3446')
SKIN, SKIN_L, SKIN_HI, SKIN_S, SKIN_D, FLUSH = map(hx, ('#f6ab8e', '#ffd2bc', '#ffece0', '#d97e68', '#b4564e', '#f07a70'))
HAIR_HI, HAIR_L, HAIR, HAIR_S, HAIR_D = map(hx, ('#ff9a78', '#f4565a', '#d22c4a', '#961c48', '#5c1240'))
WHITE, LID, LID2 = map(hx, ('#eef0ff', '#a9a6dc', '#7a70b4'))
IR_D, IR, IR_L, IR_H = map(hx, ('#0d4a48', '#16a06a', '#66e488', '#d6ffb0'))
RED, TEETH_S = hx('#c2323a'), hx('#c4c4ec')
COAT, COAT_L, COAT_D = map(hx, ('#2c2a52', '#47477c', '#1a1636'))
GOLD, GOLD_L, GOLD_D = map(hx, ('#f0a828', '#ffe080', '#a45c14'))

def bez(a, b, c, n=20):
    return [tuple((1-t)**2*a[j] + 2*(1-t)*t*b[j] + t*t*c[j] for j in (0, 1)) for t in [i/n for i in range(n+1)]]
def path(spec):
    out = [spec[0]]
    for p in spec[1:]:
        if isinstance(p[0], tuple): out += bez(out[-1], p[0], p[1])[1:]
        else: out.append(p)
    return [(int(round(x)), int(round(y))) for x, y in out]

AXIS = 159   # one centre line: x' = AXIS - x
def mir(spec):
    f = lambda p: (AXIS - p[0], p[1])
    return [(f(p[0]), f(p[1])) if isinstance(p[0], tuple) else f(p) for p in spec]
def both(spec):
    return spec, [(AXIS - x, y) for x, y in path(spec)]

im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
def fill(spec, c): d.polygon(path(spec), fill=c)
def line(spec, c, w=1):
    p = path(spec)
    for dx, dy in [(0, 0), (1, 0), (0, 1), (1, 1)][:1 if w == 1 else (2 if w == 2 else 4)]:
        d.line([(x+dx, y+dy) for x, y in p], fill=c)
def shape(spec, c, ink=INK, w=1):
    fill(spec, c); line(spec + [spec[0]], ink, w)
def clip(spec, c, only):
    """paint a cel tone only over the given colours"""
    m = Image.new('1', (W, H), 0); ImageDraw.Draw(m).polygon(path(spec), fill=1); m = m.load(); p = im.load()
    for y in range(H):
        for x in range(W):
            if m[x, y] and p[x, y] in only: p[x, y] = c

# ---------- hair behind ----------
shape([(80, 8), ((30, 10), (24, 62)), ((20, 100), (6, 130)), (18, 126), ((14, 146), (2, 159)), (48, 159), (46, 110), (118, 100), (116, 159), (158, 159), ((146, 140), (146, 122)), (156, 132), ((140, 90), (142, 60)), ((136, 10), (80, 8))], HAIR_S, HAIR_D, 2)
clip([(24, 92), (44, 80), (50, 159), (20, 159), (30, 130)], HAIR_D, [HAIR_S])
clip([(116, 90), (132, 84), (128, 130), (136, 159), (116, 159)], HAIR_D, [HAIR_S])

# ---------- neck and coat, on the centre line ----------
shape([(68, 112), (68, 146), (79, 156), (80, 156), (91, 146), (91, 112)], SKIN_S, INK, 2)
clip([(68, 136), (79, 142), (80, 142), (91, 136), (91, 146), (80, 156), (79, 156), (68, 146)], SKIN, [SKIN_S])
clip([(66, 112), (93, 112), (93, 130), (84, 140), (75, 140), (66, 130)], SKIN_D, [SKIN_S, SKIN])
side = [(67, 138), ((46, 146), (28, 159))]
shape(side + mir(side[::1])[1:][::-1] if False else [(67, 138), ((46, 146), (28, 159)), (131, 159), ((113, 146), (92, 138)), (80, 159), (79, 159)], COAT, INK, 2)
collar = [(68, 134), (54, 150), (66, 150), (79, 159), (76, 148)]
shape(collar, COAT_L, INK, 2); shape(mir(collar), COAT_L, INK, 2)
trim = [(56, 150), (66, 149), (78, 158)]
line(trim, GOLD, 2); line([(AXIS - x - 1, y) for x, y in trim], GOLD, 2)

# ---------- face: straight on, full cheeks, a small pointed chin ----------
half = [(47, 40), (47, 72), ((46, 92), (52, 105)), ((59, 118), (71, 123)), (77, 127), (79, 128)]
face = half + [(80, 128), (82, 127), (88, 123), ((100, 118), (107, 105)), ((113, 92), (112, 72)), (112, 40)]
shape(face, SKIN, INK, 2)
clip([(40, 30), (120, 30), (120, 60), (96, 58), (80, 60), (63, 58), (40, 60)], SKIN_S, [SKIN])
jaw = [(47, 76), (51, 76), (52, 92), (57, 105), (66, 116), (78, 124), (79, 129), (70, 126), (57, 114), (49, 102), (46, 88)]
clip(jaw, SKIN_S, [SKIN]); clip(mir(jaw), SKIN_S, [SKIN])
cheek = [(52, 94), (68, 92), (58, 103)]
clip(cheek, SKIN_L, [SKIN]); clip(mir(cheek), SKIN_L, [SKIN])
clip([(75, 120), (84, 120), (80, 123), (79, 123)], SKIN_L, [SKIN])
for x in (55, 60, 65):
    line([(x+3, 93), (x, 98)], FLUSH); line([(AXIS-x-3, 93), (AXIS-x, 98)], FLUSH)

# ---------- eyes ----------
def eye(white, lid_shadow, iris, pupil, glint, upper, lower, red):
    fill(white, WHITE)
    clip(lid_shadow, LID, [WHITE])
    m = Image.new('1', (W, H), 0); ImageDraw.Draw(m).polygon(path(white), fill=1); m = m.load()
    cx, cy, rx, ry = iris; p = im.load()
    for y in range(H):
        for x in range(W):
            u, v = (x-cx)/rx, (y-cy)/ry
            if u*u + v*v <= 1 and m[x, y]:
                c = IR
                if v < -.25: c = IR_D
                if v > .35 and u*u + v*v < .9: c = IR_L
                if u*u + v*v > .72: c = IR_D
                if v > .62 and abs(u) < .45: c = IR_H
                p[x, y] = c
    fill(pupil, INK)
    for g, c in glint: fill(g, c)
    fill(red, RED)
    fill(upper, INK)
    line(lower, INK, 2)

white = [(83, 74), (89, 69), (101, 66), (111, 68), (112, 76), (105, 83), (93, 84), (86, 80)]
shadow = [(79, 60), (117, 60), (117, 73), (101, 71), (89, 74), (81, 78)]
upper = [(79, 75), (85, 68), (95, 63), (107, 62), (115, 65), (120, 62), (117, 68), (121, 68), (114, 72), (111, 68), (101, 67), (90, 70), (83, 77)]
lower = [(112, 76), (105, 83), (94, 85), (88, 83)]
red = [(88, 85), (105, 85), (112, 79), (110, 84), (104, 88), (93, 88)]
fold = [(86, 63), ((95, 57), (109, 58))]
def fit(q):   # the eye, a little smaller and set further from the nose
    f = lambda p: (97.5 + (p[0] - 99) * .74, 75 + (p[1] - 74) * .86)
    return [(f(p[0]), f(p[1])) if isinstance(p[0], tuple) else f(p) for p in q]
white, shadow, upper, lower, red, fold = map(fit, (white, shadow, upper, lower, red, fold))
for m in (lambda q: q, mir):
    cx = 96 if m is not mir else AXIS - 96
    eye(white=m(white), lid_shadow=m(shadow), iris=(cx, 75, 6.6, 8.6),
        pupil=[(cx-1, 72), (cx+2, 72), (cx+3, 74), (cx+2, 78), (cx-1, 78), (cx-2, 75)],
        glint=[([(cx-5, 71), (cx-2, 71), (cx-2, 74), (cx-5, 74)], WHITE), ([(cx+2, 79), (cx+4, 79), (cx+4, 80), (cx+2, 80)], WHITE)],
        upper=m(upper), lower=m(lower), red=m(red))
    line(m(fold), INK2)

# ---------- nose ----------
line([(81, 92), (83, 97), (81, 99)], SKIN_D)
line([(77, 100), (78, 100)], INK2)
clip([(78, 88), (80, 88), (80, 96), (78, 97)], SKIN_HI, [SKIN, SKIN_L])

# ---------- mouth: an even grin with the teeth showing ----------
grin = [(67, 106), (73, 109), (79, 110), (80, 110), (86, 109), (92, 106), (87, 113), (82, 116), (77, 116), (72, 113)]
shape(grin, WHITE, INK)
clip([(66, 106), (79, 112), (80, 112), (93, 106), (88, 109), (80, 113), (79, 113), (71, 109)], TEETH_S, [WHITE])
top = [(64, 104), (68, 107), (73, 109), (79, 110)]
line(top, INK, 1); line([(AXIS - x, y) for x, y in top], INK, 1)
fill([(74, 116), (85, 116), (82, 119), (77, 119)], RED)

# ---------- brows, level ----------
brow = [(87, 59), (95, 55), (104, 54), (111, 57), (104, 57), (96, 58), (88, 61)]
shape(brow, HAIR_D, HAIR_D); shape(mir(brow), HAIR_D, HAIR_D)

# ---------- hair in front: big flat pointed locks ----------
def lock(spec): shape(spec, HAIR, HAIR_D, 1)
side = [(82, 8), ((36, 8), (28, 56)), (26, 96), ((24, 126), (10, 148)), (28, 138), (26, 159), ((44, 140), (46, 116)), ((38, 96), (41, 72)), (44, 56), (52, 34), (82, 16)]
lock(side); lock(mir(side))
# the fringe, parted evenly around a middle lock
outer = [(80, 10), ((50, 14), (42, 46)), (41, 66), (40, 80), (49, 62), (59, 46), (70, 30)]
inner = [(78, 14), (60, 30), (55, 50), (56, 63), (64, 50), (69, 59), (71, 42), (80, 22)]
for q in (outer, inner): lock(q); lock(mir(q))
lock([(70, 14), (73, 38), (76, 56), (79, 72), (80, 72), (83, 56), (86, 38), (89, 14)])
cap = [(48, 44), (58, 22), (80, 11), (80, 30), (68, 34), (58, 46), (48, 56)]
fill(cap, HAIR); fill(mir(cap), HAIR)

# ahoge
shape([(80, 11), ((78, -2), (60, 3)), ((72, 5), (72, 12))], HAIR, HAIR_D)

# two flat bands: lit above, deeper below
p = im.load()
for y in range(H):
    for x in range(W):
        m = min(x, AXIS - x); edge = 34 + (6 if 30 < m < 56 else 0) + (abs(m-79)//6) + (3 if (m//7) % 2 else 0)
        if p[x, y] == HAIR and y < edge: p[x, y] = HAIR_L
        elif p[x, y] == HAIR and y > 104 - (x % 11): p[x, y] = HAIR_S
gleam = [(48, 30), (58, 20), (72, 14), (64, 22), (68, 24), (56, 32), (58, 27)]
clip(gleam, HAIR_HI, [HAIR_L]); clip(mir(gleam), HAIR_HI, [HAIR_L])
for q in [[(70, 30), (60, 46), (53, 60), (58, 46)], [(34, 56), (32, 90), (27, 114), (30, 84)]]:
    clip(q, HAIR_S, [HAIR, HAIR_L]); clip(mir(q), HAIR_S, [HAIR, HAIR_L])


# earrings
ear = [(40, 98), (45, 103), (40, 112), (35, 103)]
for e in (ear, mir(ear)):
    shape(e, GOLD, INK)
    x = path(e)[0][0]
    clip([(x, 100), (x+3, 103), (x, 109)], GOLD_D, [GOLD]); fill([(x-2, 102), (x, 100), (x-1, 104)], GOLD_L)

# ---------- backdrop and the bright rim round her ----------
def backdrop(flip=False):
    bg = Image.new('RGBA', (W, H), hx('#17324a')); g = ImageDraw.Draw(bg)
    g.ellipse((14, 4, 145, 190), fill=hx('#1f4a62'))
    a = im.split()[3].point(lambda v: 255 if v else 0)
    from PIL import ImageFilter
    bg.paste(hx('#ffd9c8'), (0, 0), a.filter(ImageFilter.MaxFilter(5)))
    bg.alpha_composite(im)
    return bg

im.save('woman.png')
big = backdrop().resize((W*5, H*5), Image.NEAREST); big.save('woman_x5.png')
big.transpose(Image.FLIP_LEFT_RIGHT).save('mirror.png')

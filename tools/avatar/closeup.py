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

# ---------- neck and coat ----------
shape([(68, 116), (68, 146), (86, 156), (106, 146), ((102, 128), (108, 108))], SKIN_S, INK, 2)
clip([(68, 134), (82, 140), (100, 132), (104, 146), (86, 156), (68, 146)], SKIN, [SKIN_S])
clip([(66, 116), (80, 132), (90, 132), (112, 112), (108, 126), (94, 138), (80, 140), (66, 126)], SKIN_D, [SKIN_S, SKIN])
shape([(66, 138), ((46, 146), (28, 159)), (148, 159), ((132, 144), (108, 136)), (87, 159), (84, 159)], COAT, INK, 2)
clip([(100, 140), (128, 148), (140, 159), (104, 159)], COAT_D, [COAT])
shape([(68, 134), (54, 150), (66, 150), (84, 159), (80, 148)], COAT_L, INK, 2)
shape([(106, 132), (122, 150), (108, 150), (89, 159), (94, 146)], COAT, INK, 2)
line([(56, 150), (66, 149), (82, 158)], GOLD, 2); line([(120, 149), (108, 149), (91, 158)], GOLD, 2)

# ---------- face: turned a little to the left, eyes level ----------
face = [(50, 40), ((45, 56), (47, 70)), ((48, 76), (45, 82)), ((40, 92), (43, 100)), ((48, 112), (58, 122)), ((64, 129), (70, 130)), ((78, 130), (92, 122)), ((112, 110), (120, 94)), (124, 78), (124, 40)]
shape(face, SKIN, INK, 2)
# light from the left front: the near side turns into shade
clip([(112, 54), (126, 50), (124, 90), (112, 110), (94, 122), (78, 129), (96, 114), (108, 100), (114, 84)], SKIN_S, [SKIN])
clip([(46, 68), (56, 60), (80, 56), (100, 58), (124, 56), (124, 30), (46, 30)], SKIN_S, [SKIN])
clip([(46, 92), (52, 90), (62, 94), (66, 100), (58, 104), (50, 103), (45, 99)], SKIN_L, [SKIN])          # far cheek
clip([(52, 92), (62, 95), (58, 97), (50, 95)], SKIN_HI, [SKIN_L])
clip([(92, 94), (114, 90), (104, 103)], SKIN_L, [SKIN])                                                     # hard triangle of light on the near cheek
clip([(64, 122), (72, 121), (76, 123), (70, 126)], SKIN_L, [SKIN])
# blush strokes
for x in (100, 105, 110): line([(x+3, 92), (x, 97)], FLUSH)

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

# near eye, the bigger one
eye(white=[(90, 74), (96, 69), (108, 66), (118, 68), (119, 76), (112, 83), (100, 84), (93, 80)],
    lid_shadow=[(86, 60), (124, 60), (124, 73), (108, 71), (96, 74), (88, 78)],
    iris=(103, 74, 8.5, 10), pupil=[(101, 70), (105, 70), (107, 73), (105, 78), (101, 78), (99, 74)],
    glint=[([(97, 70), (100, 70), (100, 73), (97, 73)], WHITE), ([(106, 79), (108, 79), (108, 80), (106, 80)], WHITE)],
    upper=[(86, 75), (92, 68), (102, 63), (114, 62), (122, 65), (127, 62), (124, 68), (128, 68), (121, 72), (118, 68), (108, 67), (97, 70), (90, 77)],
    lower=[(119, 76), (112, 83), (101, 85), (95, 83)], red=[(95, 85), (112, 85), (119, 79), (117, 84), (111, 88), (100, 88)])
# far eye, narrower with the turn
eye(white=[(48, 72), (54, 69), (64, 69), (71, 74), (69, 80), (61, 84), (52, 82)],
    lid_shadow=[(40, 60), (76, 60), (76, 76), (64, 72), (52, 73), (46, 76)],
    iris=(60, 75, 6.5, 10), pupil=[(58, 71), (61, 71), (63, 74), (61, 78), (58, 78), (56, 74)],
    glint=[([(55, 71), (57, 71), (57, 73), (55, 73)], WHITE)],
    upper=[(45, 74), (50, 68), (58, 65), (68, 67), (76, 74), (72, 74), (65, 70), (55, 70), (49, 73), (46, 78), (44, 76)],
    lower=[(69, 79), (62, 84), (53, 83)], red=[(52, 85), (63, 85), (70, 80), (67, 85), (60, 88), (55, 87)])
line([(93, 63), ((102, 57), (116, 58))], INK2); line([(52, 65), ((58, 61), (68, 63))], INK2)    # lid folds

# ---------- nose ----------
line([(79, 82), (81, 86), (78, 89), (72, 95), (68, 98)], SKIN_D)
clip([(78, 83), (80, 86), (70, 96), (66, 97), (71, 90)], SKIN_HI, [SKIN, SKIN_L])
line([(68, 98), (71, 100)], INK2); line([(76, 99), (79, 99)], SKIN_D)

# ---------- mouth: a cocky grin with the teeth showing ----------
shape([(61, 108), (72, 110), (84, 108), (93, 103), (88, 112), (80, 117), (70, 116)], WHITE, INK)
clip([(61, 108), (72, 111), (84, 109), (92, 104), (90, 108), (80, 111), (70, 112)], TEETH_S, [WHITE])
line([(58, 106), (62, 108), (72, 110), (84, 108), (94, 102)], INK, 2)
line([(64, 112), (70, 116), (80, 117), (88, 112)], INK)
fill([(70, 117), (80, 118), (86, 115), (81, 120), (73, 120)], RED)
line([(75, 119), (78, 119)], FLUSH)
line([(95, 101), (97, 104)], SKIN_D)

# ---------- brows: one low, one raised ----------
shape([(88, 61), (100, 52), (114, 50), (123, 54), (113, 54), (101, 56), (90, 63)], HAIR_D, HAIR_D)
shape([(48, 62), (56, 60), (66, 63), (74, 68), (64, 66), (55, 63)], HAIR_D, HAIR_D)

# ---------- hair in front: big flat pointed locks ----------
def lock(spec): shape(spec, HAIR, HAIR_D, 1)
lock([(84, 8), ((36, 8), (28, 56)), (26, 96), ((24, 126), (10, 148)), (28, 138), (26, 159), ((44, 140), (46, 116)), ((38, 96), (41, 72)), (44, 56), (52, 34), (84, 16)])          # far side
lock([(92, 10), ((140, 12), (142, 66)), (144, 100), ((148, 128), (158, 144)), (142, 138), (148, 159), ((124, 146), (122, 122)), ((132, 98), (124, 78)), (121, 52), (112, 30), (92, 18)])  # near side
lock([(120, 46), (128, 74), (124, 108), (112, 134), (118, 108), (116, 82), (108, 52)])
# the fringe
lock([(84, 10), ((52, 14), (43, 46)), (42, 66), (41, 80), (50, 62), (60, 46), (70, 30)])
lock([(78, 14), (58, 34), (54, 52), (55, 64), (63, 52), (68, 60), (70, 44), (84, 22)])
lock([(80, 16), (76, 40), (78, 58), (83, 76), (86, 56), (94, 64), (93, 44), (96, 24)])
lock([(88, 16), (98, 32), (101, 48), (106, 58), (108, 44), (118, 58), (117, 40), (108, 20)])
lock([(100, 16), ((124, 26), (122, 54)), (126, 68), (116, 62), (108, 40)])
fill([(50, 40), (84, 12), (116, 28), (108, 26), (96, 30), (86, 26), (76, 28), (68, 34), (62, 38), (56, 46), (50, 52)], HAIR)
# ahoge
shape([(80, 11), ((78, -2), (60, 3)), ((72, 5), (72, 12))], HAIR, HAIR_D)

# two flat bands: lit above, deeper below
p = im.load()
for y in range(H):
    for x in range(W):
        edge = 34 + (6 if 30 < x < 56 else 0) + (abs(x-84)//6) + (3 if (x//7) % 2 else 0)
        if p[x, y] == HAIR and y < edge: p[x, y] = HAIR_L
        elif p[x, y] == HAIR and y > 104 - (x % 11): p[x, y] = HAIR_S
for s in [[(48, 30), (58, 20), (72, 14), (64, 22), (68, 24), (56, 32), (58, 27)], [(96, 14), (112, 20), (122, 32), (112, 27), (112, 31), (104, 22)]]:
    clip(s, HAIR_HI, [HAIR_L])
for s in [[(70, 30), (60, 46), (52, 60), (58, 46)], [(84, 22), (80, 40), (81, 58), (78, 40)], [(96, 26), (100, 44), (99, 52), (95, 36)], [(130, 40), (137, 68), (137, 100), (133, 70)], [(34, 56), (32, 90), (27, 114), (30, 84)]]:
    clip(s, HAIR_S, [HAIR, HAIR_L])
# strands over the eyes
line([(63, 40), ((55, 56), (58, 74))], HAIR_D); line([(114, 46), ((124, 66), (118, 86))], HAIR_D)

# earring
shape([(121, 100), (126, 105), (121, 114), (116, 105)], GOLD, INK)
clip([(121, 102), (124, 105), (121, 111)], GOLD_D, [GOLD]); fill([(119, 104), (121, 102), (120, 106)], GOLD_L)

# ---------- backdrop and the bright rim round her ----------
def backdrop(flip=False):
    bg = Image.new('RGBA', (W, H), hx('#17324a')); g = ImageDraw.Draw(bg)
    g.polygon([(0, 0), (70, 0), (0, 96)], fill=hx('#1f4a62'))
    g.polygon([(160, 40), (160, 120), (108, 160), (84, 160)], fill=hx('#1f4a62'))
    a = im.split()[3].point(lambda v: 255 if v else 0)
    from PIL import ImageFilter
    bg.paste(hx('#ffd9c8'), (0, 0), a.filter(ImageFilter.MaxFilter(5)))
    bg.alpha_composite(im)
    return bg

im.save('woman.png')
big = backdrop().resize((W*5, H*5), Image.NEAREST); big.save('woman_x5.png')

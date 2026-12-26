"""Close-up portrait in chunky flat colour, 176x160. Front view on one centre line, on anime proportions:
eyes below the middle of the head and about an eye apart, nose halfway from the top of the eyes to the chin,
mouth a little above halfway from nose to chin, wide full cheeks curving into a small soft point.
Points are written for the left half (centre line at x = 79.5) and mirrored."""
from PIL import Image, ImageDraw, ImageFilter
W, H, OX = 176, 160, 8

def hx(c): return tuple(int(c[i:i+2], 16) for i in (1, 3, 5)) + (255,)
INK, INK2 = hx('#3a1230'), hx('#8c3446')
SKIN, SKIN_L, SKIN_HI, SKIN_S, SKIN_D, FLUSH = map(hx, ('#f8b296', '#ffd2bc', '#ffece0', '#de8870', '#b4564e', '#f07a70'))
HAIR_HI, HAIR_L, HAIR, HAIR_S, HAIR_D = map(hx, ('#ff9a78', '#f4565a', '#d22c4a', '#961c48', '#5c1240'))
WHITE, LID = map(hx, ('#eef0ff', '#a9a6dc'))
IR_D, IR, IR_L, IR_H = map(hx, ('#0d4a48', '#16a06a', '#66e488', '#d6ffb0'))
RED, TEETH_S = hx('#c2323a'), hx('#c4c4ec')
COAT, COAT_L = map(hx, ('#2c2a52', '#47477c'))
GOLD, GOLD_L, GOLD_D = map(hx, ('#f0a828', '#ffe080', '#a45c14'))

def bez(a, b, c, n=24):
    return [tuple((1-t)**2*a[j] + 2*(1-t)*t*b[j] + t*t*c[j] for j in (0, 1)) for t in [i/n for i in range(n+1)]]
def path(spec):
    out = [spec[0]]
    for p in spec[1:]:
        if isinstance(p[0], tuple): out += bez(out[-1], p[0], p[1])[1:]
        else: out.append(p)
    return [(int(round(x)) + OX, int(round(y))) for x, y in out]
def mir(spec):
    f = lambda p: (159 - p[0], p[1])
    return [(f(p[0]), f(p[1])) if isinstance(p[0], tuple) else f(p) for p in spec]

im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
def mask(spec):
    m = Image.new('1', (W, H), 0); ImageDraw.Draw(m).polygon(path(spec), fill=1); return m.load()
def fill(spec, c): d.polygon(path(spec), fill=c)
def line(spec, c, w=1):
    p = path(spec)
    for dx, dy in [(0, 0), (1, 0), (0, 1)][:1 if w == 1 else 3]:
        d.line([(x+dx, y+dy) for x, y in p], fill=c)
def shape(spec, c, ink=INK, w=1):
    fill(spec, c); line(spec + [spec[0]], ink, w)
def clip(spec, c, only):
    m = mask(spec); p = im.load()
    for y in range(H):
        for x in range(W):
            if m[x, y] and p[x, y] in only: p[x, y] = c
def pair(fn, spec, *a):
    fn(spec, *a); fn(mir(spec), *a)

# ---------- hair behind ----------
back = [(80, 6), ((22, 6), (16, 62)), ((12, 104), (-4, 134)), (10, 130), ((6, 148), (-4, 159)), (46, 159), (46, 108), (80, 108)]
pair(shape, back, HAIR_S, HAIR_D, 2)
pair(clip, [(14, 92), (38, 78), (46, 159), (10, 159), (20, 130)], HAIR_D, [HAIR_S])

# ---------- neck and coat ----------
shape([(68, 110), (68, 142), (79, 153), (80, 153), (91, 142), (91, 110)], SKIN_S, INK, 2)
clip([(68, 134), (79, 140), (80, 140), (91, 134), (91, 142), (80, 153), (79, 153), (68, 142)], SKIN, [SKIN_S])
clip([(66, 110), (93, 110), (93, 127), (84, 134), (75, 134), (66, 127)], SKIN_D, [SKIN_S, SKIN])
shape([(68, 136), ((44, 142), (24, 159)), (135, 159), ((115, 142), (91, 136)), (80, 156), (79, 156)], COAT, INK, 2)
pair(shape, [(68, 132), (52, 148), (65, 148), (79, 158), (76, 146)], COAT_L, INK, 2)
pair(line, [(54, 148), (65, 147), (78, 157)], GOLD, 2)

# ---------- face: wide at the eyes, full cheeks, short soft point ----------
# one unbroken curve from each cheek to the chin
face = [(38, 40), (38, 80), ((38, 99), (50, 110)), ((64, 122), (79, 125)), (80, 125), ((95, 122), (109, 110)), ((121, 99), (121, 80)), (121, 40)]
shape(face, SKIN, INK, 2)
clip([(30, 30), (130, 30), (130, 66), (108, 62), (80, 66), (52, 62), (30, 66)], SKIN_S, [SKIN])
pair(clip, [(38, 80), (41, 80), ((42, 97), (52, 108)), ((65, 119), (79, 122)), (79, 126), ((64, 122), (50, 110)), ((38, 99), (38, 80))], SKIN_S, [SKIN])
pair(clip, [(44, 95), (64, 94), (60, 101), (49, 102)], SKIN_L, [SKIN])
for x in (48, 53, 58): pair(line, [(x+3, 96), (x, 101)], FLUSH)

# ---------- eyes: tall, about one eye apart, below the middle of the head ----------
def small(q):
    f = lambda p: (59 + (p[0] - 59) * .8, 82 + (p[1] - 82) * .78)
    return [(f(p[0]), f(p[1])) if isinstance(p[0], tuple) else f(p) for p in q]
def eye(flip):
    m = (lambda q: mir(small(q))) if flip else small
    white = [(45, 77), (50, 72), (60, 70), (68, 73), (70, 80), (68, 89), (62, 93), (52, 92), (47, 87)]
    fill(m(white), WHITE)
    clip(m([(40, 60), (76, 60), (76, 78), (62, 75), (50, 76), (42, 80)]), LID, [WHITE])
    mk = mask(m(white)); p = im.load()
    cx, cy, rx, ry = (159 - 59 if flip else 59) + OX, 82.5, 6.4, 8.6
    for y in range(H):
        for x in range(W):
            u, v = (x-cx)/rx, (y-cy)/ry
            if u*u + v*v <= 1 and mk[x, y]:
                c = IR_D if v < -.2 else IR
                if v > .35 and u*u + v*v < .85: c = IR_L
                if u*u + v*v > .74: c = IR_D
                if v > .62 and abs(u) < .45: c = IR_H
                p[x, y] = c
    c = cx - OX
    fill([(c-1, 79), (c+1, 79), (c+2, 81), (c+2, 84), (c+1, 86), (c-1, 86), (c-2, 84), (c-2, 81)], INK)
    fill([(c-4, 79), (c-2, 79), (c-2, 81), (c-4, 81)], WHITE); fill([(c+2, 86), (c+3, 86), (c+3, 87), (c+2, 87)], WHITE)
    fill(m([(39, 79), (46, 72), (55, 68), (65, 68), (72, 74), (72, 77), (65, 72), (56, 72), (49, 75), (44, 82), (43, 79), (40, 82)]), INK)
    line(m([(69, 86), (65, 92), (58, 94), (50, 92)]), INK, 1)
    line(m([(50, 66), ((59, 62), (69, 67))]), INK2)

eye(False); eye(True)

# ---------- nose: hardly more than a dot. Mouth: small, a little above halfway to the chin ----------
line([(80, 98), (81, 100)], SKIN_D); line([(78, 101), (79, 101)], INK2)
# full soft lips, pixel by pixel: a bow on top, a rounder lower lip with its shine, corners lifted
def stamp(x, y, rows, key):
    q = im.load()
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch != '.': q[x + i + OX, y + j] = key[ch]
stamp(72, 106, [
    'k..............k',
    '.k..DDD..DDD..k.',
    '..kDUUUDDUUUDk..',
    '...kkUUUUUUkk...',
    '...MMkkkkkkMM...',
    '...LLLLLLLLLL...',
    '...LLHHLLLLLL...',
    '....LLLLLLLL....',
    '.....MMMMMM.....',
    '......ssss......'],
    {'k': hx('#8c2c46'), 'D': hx('#b8485c'), 'U': hx('#dc5c70'), 'M': hx('#c84c62'), 'L': hx('#f27888'), 'H': hx('#ffd0d0'), 's': SKIN_S})

# ---------- brows ----------
pair(shape, [(48, 61), (58, 57), (68, 59), (72, 62), (66, 61), (58, 60), (49, 63)], HAIR_D, HAIR_D)

# ---------- hair in front, outside the cheeks ----------
def lock(spec): shape(spec, HAIR, HAIR_D, 1)
pair(lock, [(82, 6), ((28, 4), (19, 56)), (16, 96), ((14, 126), (-2, 148)), (19, 138), (16, 159), ((36, 140), (38, 116)), ((29, 96), (33, 72)), (37, 56), (45, 32), (82, 14)])
# fringe: ends above the eyes
pair(lock, [(80, 8), ((45, 12), (34, 44)), (33, 66), (32, 82), (41, 64), (52, 46), (66, 28)])
pair(lock, [(78, 12), (55, 30), (48, 50), (50, 67), (59, 50), (65, 61), (68, 42), (80, 20)])
lock([(68, 12), (71, 38), (75, 58), (79, 72), (80, 72), (84, 58), (88, 38), (91, 12)])
pair(fill, [(42, 42), (54, 20), (80, 9), (80, 30), (66, 34), (54, 46), (42, 58)], HAIR)
shape([(80, 9), ((78, -1), (60, 2)), ((72, 4), (72, 10))], HAIR, HAIR_D)

# two flat bands of colour
p = im.load()
for y in range(H):
    for x in range(W):
        n = min(x - OX, 159 - (x - OX))
        edge = 34 + (6 if 24 < n < 52 else 0) + abs(n-79)//6 + (3 if (n//7) % 2 else 0)
        if p[x, y] == HAIR and y < edge: p[x, y] = HAIR_L
        elif p[x, y] == HAIR and y > 104 - (n % 11): p[x, y] = HAIR_S
pair(clip, [(42, 28), (54, 17), (70, 11), (60, 21), (65, 23), (50, 32), (53, 26)], HAIR_HI, [HAIR_L])
pair(clip, [(70, 28), (58, 44), (49, 62), (54, 44)], HAIR_S, [HAIR, HAIR_L])
pair(clip, [(27, 56), (24, 90), (18, 114), (22, 84)], HAIR_S, [HAIR, HAIR_L])

# earrings
for flip in (False, True):
    m = mir if flip else (lambda q: q)
    shape(m([(34, 98), (39, 103), (34, 112), (29, 103)]), GOLD, INK)
    x = 159 - 34 if flip else 34
    clip([(x, 100), (x+3, 103), (x, 109)], GOLD_D, [GOLD]); fill([(x-2, 102), (x, 100), (x-1, 104)], GOLD_L)

# ---------- backdrop and the bright rim ----------
bg = Image.new('RGBA', (W, H), hx('#17324a')); g = ImageDraw.Draw(bg)
g.ellipse((14, 2, W-15, 200), fill=hx('#1f4a62'))
bg.paste(hx('#ffd9c8'), (0, 0), im.split()[3].point(lambda v: 255 if v else 0).filter(ImageFilter.MaxFilter(5)))
bg.alpha_composite(im)
im.save('woman.png')
big = bg.resize((W*5, H*5), Image.NEAREST); big.save('woman_x5.png')
big.transpose(Image.FLIP_LEFT_RIGHT).save('mirror.png')

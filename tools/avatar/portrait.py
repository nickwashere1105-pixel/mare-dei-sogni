"""A 128x140 portrait drawn like a 1990s Japanese game: crisp 1-pixel lines, flat cel tones, every point placed by hand."""
from PIL import Image, ImageDraw
W, H = 128, 140

def hx(c): return tuple(int(c[i:i+2], 16) for i in (1, 3, 5)) + (255,)

LINE = hx('#2a0c14')
SK = dict(line=hx('#7a2c28'), deep=hx('#b85c48'), shade=hx('#e08c6c'), base=hx('#fcc4a0'), light=hx('#ffe2c8'))
HA = dict(line=hx('#2a0618'), deep=hx('#701026'), shade=hx('#a81c2c'), base=hx('#dc3834'), light=hx('#ff7448'), gleam=hx('#ffd084'))
NA = dict(line=hx('#0a0820'), deep=hx('#161848'), shade=hx('#24307c'), base=hx('#3850b0'), light=hx('#6c8ce0'))
WH = dict(line=hx('#3c2c48'), deep=hx('#8478a0'), shade=hx('#c0b4d0'), base=hx('#f4f0f4'), light=hx('#ffffff'))
GD = dict(line=hx('#4a1c04'), deep=hx('#98500c'), shade=hx('#d8880c'), base=hx('#ffbc20'), light=hx('#fff088'))

def bez(a, b, c, n=24):
    return [tuple((1-t)**2*a[j] + 2*(1-t)*t*b[j] + t*t*c[j] for j in (0, 1)) for t in [i/n for i in range(n+1)]]

def path(spec):
    """points; a pair ((cx,cy),(x,y)) is a curve through the control point"""
    out = [spec[0]]
    for p in spec[1:]:
        if isinstance(p[0], tuple): out += bez(out[-1], p[0], p[1])[1:]
        else: out.append(p)
    return [(int(round(x)), int(round(y))) for x, y in out]

def pixels(pts, closed=False):
    """a clean 1px line: no doubled corner pixels"""
    if closed: pts = pts + [pts[0]]
    px = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        dx, dy = abs(x1-x0), -abs(y1-y0); sx = 1 if x0 < x1 else -1; sy = 1 if y0 < y1 else -1; e = dx+dy; x, y = x0, y0
        while True:
            if not px or px[-1] != (x, y): px.append((x, y))
            if (x, y) == (x1, y1): break
            e2 = 2*e
            if e2 >= dy: e += dy; x += sx
            if e2 <= dx: e += dx; y += sy
    i = 1
    while i < len(px)-1:
        a, b, c = px[i-1], px[i], px[i+1]
        if abs(a[0]-c[0]) == 1 and abs(a[1]-c[1]) == 1 and (b[0] == a[0] or b[1] == a[1]) and (b[0] == c[0] or b[1] == c[1]): del px[i]
        else: i += 1
    return px

class Cel:
    def __init__(self, name):
        self.name = name
        self.im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    def mask(self, spec):
        m = Image.new('1', (W, H), 0); ImageDraw.Draw(m).polygon(path(spec), fill=1, outline=1); return m
    def fill(self, spec, col):
        self.im.paste(col, (0, 0), self.mask(spec))
    def line(self, spec, col, only=False):
        p = self.im.load()
        for x, y in pixels(path(spec)):
            if 0 <= x < W and 0 <= y < H and (not only or p[x, y][3]): p[x, y] = col
    def shape(self, spec, ramp, tone='base', line='line'):
        self.fill(spec, ramp[tone]); self.line(spec + [spec[0]], ramp[line])
    def tone(self, spec, col):
        """cel shadow or light: only on what is already painted, never over its lines"""
        m = self.mask(spec).load(); p = self.im.load()
        lines = {SK['line'], HA['line'], NA['line'], WH['line'], GD['line'], LINE}
        for y in range(H):
            for x in range(W):
                if m[x, y] and p[x, y][3] and p[x, y] not in lines: p[x, y] = col
    def grid(self, x, y, rows, key):
        p = self.im.load()
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch != '.': p[x+i, y+j] = key[ch]

def build():
    L = []
    def cel(n):
        c = Cel(n); L.append(c); return c

    # ---------- hair behind ----------
    b = cel('hair_back')
    b.shape([(62, 10), ((28, 14), (26, 50)), ((24, 76), (16, 94)), ((10, 108), (2, 112)), ((12, 116), (18, 112)), ((16, 126), (6, 136)), ((22, 136), (28, 128)), (28, 139), ((40, 130), (44, 116)), (48, 96),
             (94, 92), ((96, 118), (106, 132)), ((108, 128), (108, 122)), ((114, 134), (124, 134)), ((114, 122), (114, 108)), ((118, 112), (126, 110)), ((112, 100), (110, 82)), ((108, 64), (108, 44)), ((100, 12), (62, 10))], HA, 'shade')
    b.tone([(40, 60), (52, 80), (46, 104), (36, 122), (28, 139), (30, 120), (38, 100), (40, 80)], HA['deep'])
    b.tone([(94, 70), (104, 96), (104, 118), (108, 128), (100, 120), (94, 100)], HA['deep'])
    for s in [[(36, 56), ((34, 90), (20, 110))], [(42, 92), ((38, 112), (26, 126))], [(102, 66), ((104, 96), (116, 112))]]:
        b.line(s, HA['line'])
    for s in [[(32, 62), ((30, 84), (22, 100))], [(106, 80), ((108, 94), (114, 104))], [(34, 110), (28, 122)]]:
        b.line(s, HA['base'])

    # ---------- shoulders and coat ----------
    c = cel('coat')
    # neck
    c.shape([(62, 92), (62, 110), ((60, 114), (52, 118)), (72, 132), (92, 116), ((84, 112), (83, 108)), (84, 88)], SK)
    c.tone([(62, 94), (70, 103), (76, 105), (84, 97), (84, 108), (76, 114), (68, 112), (62, 104)], SK['shade'])
    c.tone([(64, 96), (72, 104), (76, 105), (83, 99), (83, 102), (75, 109), (68, 106)], SK['deep'])
    c.line([(65, 108), ((68, 114), (72, 120))], SK['shade'])
    # coat body
    c.shape([(56, 116), ((40, 118), (26, 124)), ((16, 130), (12, 139)), (118, 139), ((116, 128), (104, 122)), ((96, 118), (88, 114)), (73, 136)], NA)
    c.tone([(56, 118), (73, 137), (70, 139), (58, 139), (50, 124)], NA['shade'])
    c.tone([(96, 118), (110, 126), (116, 139), (92, 139), (98, 130)], NA['shade'])
    c.tone([(28, 126), (42, 121), (48, 122), (34, 128), (24, 139), (18, 139), (20, 132)], NA['light'])
    c.line([(34, 139), ((36, 132), (42, 126))], NA['deep'])
    c.line([(104, 139), ((102, 132), (96, 127))], NA['deep'])
    # white cravat
    c.shape([(60, 118), (72, 130), (84, 117), ((86, 126), (80, 132)), (84, 139), (64, 139), (66, 132), ((58, 126), (60, 118))], WH)
    c.tone([(72, 132), (84, 118), (84, 126), (78, 132), (82, 139), (74, 139)], WH['shade'])
    c.line([(68, 128), ((72, 133), (70, 139))], WH['deep'])
    c.line([(76, 130), (76, 139)], WH['shade'])
    # standing collar with gold edge
    for spec, t in (([(62, 104), ((56, 112), (44, 118)), (56, 122), (72, 136), ((66, 124), (64, 116)), (62, 104)], 'base'),
                    ([(83, 102), ((88, 110), (100, 116)), (90, 122), (73, 136), ((80, 122), (83, 112)), (83, 102)], 'shade')):
        c.shape(spec, NA, t)
    for s in [[(62, 105), ((56, 112), (45, 118)), (56, 121), (71, 135)], [(83, 103), ((88, 110), (99, 116)), (90, 121), (74, 135)]]:
        c.line(s, GD['base'])
        c.line([(x, y + 1) for x, y in path(s)], GD['deep'], only=True)
    # brooch
    c.shape([(70, 134), (73, 131), (76, 134), (76, 138), (73, 139), (70, 138)], GD)
    c.tone([(71, 133), (73, 132), (72, 135)], GD['light'])

    # ---------- face ----------
    f = cel('head')
    face = [(42, 44), (42, 66), ((42, 76), (46, 82)), ((52, 92), (64, 99)), ((70, 103), (74, 104)), ((79, 103), (83, 99)), ((90, 92), (93, 85)), ((96, 78), (95, 72)), ((93, 67), (95, 60)), (96, 46), ((90, 22), (68, 20)), ((46, 22), (42, 44))]
    f.shape(face, SK)
    f.tone([(42, 40), (96, 40), (96, 58), (88, 55), (80, 60), (72, 50), (66, 58), (58, 61), (50, 65), (46, 74), (42, 70)], SK['shade'])   # under the fringe
    f.tone([(42, 70), (45, 78), (50, 86), (60, 95), (68, 101), (62, 99), (50, 90), (43, 80)], SK['shade'])
    f.tone([(95, 68), (93, 72), (94, 80), (90, 89), (84, 97), (79, 101), (86, 98), (94, 87), (96, 76)], SK['shade'])
    f.tone([(50, 80), (58, 79), (60, 81), (54, 83), (50, 82)], SK['light'])
    f.tone([(72, 99), (76, 99), (76, 100), (72, 100)], SK['light'])

    # ---------- eyes ----------
    e = cel('eyes')
    K = {'k': LINE, 'm': SK['line'], 'n': SK['deep'], 's': SK['shade'], 'w': WH['base'], 'W': WH['light'], 'z': WH['shade'], 'x': WH['deep'],
         'D': hx('#06321e'), 'i': hx('#0c6c3c'), 'g': hx('#1cac54'), 'l': hx('#74ec7c'), 'y': hx('#e4ffa4'), 'p': hx('#04140c')}
    e.grid(45, 62, [
        '.......kkkkkkkkk.....',
        '....kkkkkkkkkkkkkk...',
        '..kkkkkkkkkkkkkkkkk..',
        'kkkkkkDDDDDDDDDkkkkk.',
        '.kkkzzkDDpppppDDk.kk.',
        'k.kkwwkiiDpppDiik..k.',
        '...kwwDiWWpppiiiD....',
        '...kwwDiWWpppiiiD....',
        '....wwDiiipppiiiD....',
        '....wwDggiiiiiggD....',
        '....zwDglllllllgD....',
        '.....wwDgllyyllDz....',
        '......zzDDggggDD.....',
        '.......mmmkkkmmm.....',
        '..........mm.........'], K)
    e.grid(78, 62, [
        '....kkkkkkk.....',
        '..kkkkkkkkkkk...',
        '.kkkkkkkkkkkkk..',
        'kkkkDDDDDDDkkkkk',
        '.kkDDpppppDzkk.k',
        '.zkiiDpppDiwk...',
        '..DiWWpppiiww...',
        '..DiWWpppiiww...',
        '..DiiipppiiDw...',
        '..DggiiiiggDw...',
        '..DglllllggDz...',
        '..zDgllyylDz....',
        '...DDggggDD.....',
        '....mmkkkmm.....'], K)
    e.line([(50, 59), ((56, 57), (64, 59))], SK['deep'])
    e.line([(80, 59), ((85, 57), (90, 59))], SK['deep'])

    # ---------- nose, mouth, blush ----------
    n = cel('nose_mouth')
    n.grid(76, 82, ['..s', '..s', '...', 'mm.'], {'s': SK['shade'], 'm': SK['line']})
    n.grid(68, 89, [
        'm............m',
        '.mmm......mmm.',
        '....mmmmmm....',
        '.....rrrr.....',
        '......ss......'], {'m': SK['line'], 'r': hx('#e4605c'), 's': SK['shade']})
    for x in (49, 53, 57): n.line([(x + 2, 80), (x, 83)], hx('#f48c78'))
    for x in (87, 90): n.line([(x + 2, 80), (x, 83)], hx('#f48c78'))

    # ---------- hair in front: clumps, each with its own line ----------
    h = cel('hair_front')
    def clump(spec, tone='base', shade=None, light=None):
        h.shape(spec, HA, tone)
        for s in shade or []: h.tone(s, HA['shade'])
        for s in light or []: h.tone(s, HA['light'])
    # the crown
    clump([(64, 9), ((34, 10), (30, 44)), (32, 62), ((38, 46), (48, 40)), (70, 30), ((90, 36), (100, 52)), (106, 60), ((108, 20), (80, 11)), ((72, 8), (64, 9))])
    # side lock, near
    clump([(40, 28), ((28, 44), (31, 68)), ((33, 86), (28, 98)), ((24, 108), (16, 114)), ((28, 114), (33, 108)), ((33, 120), (26, 130)), ((40, 126), (44, 112)), ((48, 98), (44, 84)), ((40, 66), (48, 48)), (56, 34)],
          shade=[[(40, 52), (38, 70), (43, 88), (42, 108), (32, 126), (38, 108), (38, 90), (34, 72), (36, 56)]], light=[[(36, 42), (33, 54), (34, 66), (37, 52), (42, 40)]])
    # side lock, far
    clump([(92, 28), ((104, 42), (103, 66)), ((100, 86), (106, 98)), ((110, 108), (120, 110)), ((110, 114), (104, 108)), ((104, 118), (110, 128)), ((98, 124), (94, 110)), ((90, 96), (96, 82)), ((100, 64), (92, 48)), (84, 34)],
          tone='base', shade=[[(98, 48), (101, 66), (98, 84), (102, 100), (110, 108), (102, 106), (102, 118), (96, 108), (94, 96), (99, 80), (99, 64)]])
    # fringe: from the parting, sweeping down
    clump([(72, 18), ((50, 22), (44, 44)), ((40, 58), (41, 74)), ((46, 62), (52, 58)), ((51, 63), (50, 68)), ((58, 56), (64, 50)), ((64, 56), (62, 62)), ((72, 50), (76, 36)), (78, 22)],
          shade=[[(72, 34), (68, 46), (64, 52), (63, 61), (68, 54), (74, 44), (76, 34)], [(52, 58), (48, 62), (43, 72), (43, 62), (50, 55)]],
          light=[[(48, 34), (58, 24), (68, 21), (58, 28), (52, 34), (48, 42)]])
    clump([(70, 20), ((74, 30), (72, 40)), ((70, 50), (66, 56)), ((74, 54), (78, 48)), ((79, 56), (76, 63)), ((86, 54), (86, 40)), ((87, 30), (80, 20))],
          shade=[[(84, 34), (85, 44), (82, 54), (78, 59), (82, 48), (80, 34)]])
    clump([(76, 18), ((92, 24), (95, 44)), ((97, 54), (94, 70)), ((92, 60), (88, 56)), ((89, 62), (86, 66)), ((84, 56), (82, 50)), ((84, 36), (76, 18))],
          shade=[[(92, 44), (94, 56), (93, 66), (90, 56)]], light=[[(80, 22), (88, 28), (92, 38), (86, 30)]])
    # the ring of light across the crown
    for s in [[(40, 33), (45, 26), (46, 30), (52, 22), (52, 27), (60, 18), (59, 24), (66, 17), (64, 21), (56, 27), (55, 24), (49, 32), (48, 28), (42, 37)],
              [(80, 17), (86, 22), (87, 20), (94, 30), (90, 28), (90, 31), (84, 23), (83, 25)]]:
        h.tone(s, HA['gleam'])
    for s in [[(62, 12), ((46, 16), (38, 32))], [(70, 14), ((88, 16), (98, 34))], [(60, 24), ((50, 34), (46, 48))], [(96, 36), ((102, 48), (101, 60))]]:
        h.line(s, HA['deep'])
    # loose strands
    clump([(66, 11), ((62, 0), (48, 3)), ((58, 4), (60, 13))])
    clump([(31, 56), ((20, 62), (18, 76)), ((24, 68), (32, 66))], tone='shade')

    # ---------- earrings, over the side locks ----------
    er = cel('earrings')
    for cx, cy in ((40, 87), (99, 85)):
        er.line([(cx, cy - 9), (cx, cy - 4)], GD['shade'])
        er.shape([(cx-3, cy-4), (cx+3, cy-4), (cx+6, cy-1), (cx+6, cy+4), (cx+3, cy+7), (cx-3, cy+7), (cx-6, cy+4), (cx-6, cy-1)], GD)
        er.tone([(cx+1, cy-2), (cx+5, cy), (cx+5, cy+4), (cx+2, cy+6), (cx-3, cy+6), (cx+1, cy+3)], GD['shade'])
        er.tone([(cx-4, cy-1), (cx-2, cy-3), (cx, cy-2), (cx-2, cy), (cx-4, cy+1)], GD['light'])

    # ---------- brows, over the hair as these portraits do ----------
    br = cel('brows')
    br.line([(48, 55), ((55, 51), (65, 56))], HA['line']); br.line([(50, 55), ((55, 53), (62, 55))], HA['deep'])
    br.line([(79, 56), ((85, 51), (92, 53))], HA['line']); br.line([(81, 55), ((85, 53), (89, 53))], HA['deep'])
    return L

def flat(L):
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for c in L: out.alpha_composite(c.im)
    return out

if __name__ == '__main__':
    im = flat(build()); im.save('woman.png')
    bg = Image.new('RGBA', (W, H), hx('#f4ead8')); bg.alpha_composite(im)
    bg.resize((W*5, H*5), Image.NEAREST).save('woman_x5.png')

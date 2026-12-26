"""Nick's two base bodies, pixel for pixel (man.txt 29x63, woman.txt 25x64), with face, hair and clothes as separate layers.
k = line, d/m/l = the three skin tones. A garment is the body itself, recoloured inside its region, so it can never miss the anatomy."""
from PIL import Image

def hx(c): return tuple(int(c[i:i+2], 16) for i in (1, 3, 5)) + (255,)
INK = hx('#000000')
SKIN = {'k': INK, 'd': hx('#9e532e'), 'm': hx('#db8c4a'), 'l': hx('#ffd593')}
def ramp(d, m, l): return {'d': hx(d), 'm': hx(m), 'l': hx(l)}

def body(name):
    g = [list(r) for r in open(name + '.txt').read().split('\n')]
    return {(x, y): c for y, r in enumerate(g) for x, c in enumerate(r) if c != '.'}, len(g[0]), len(g)

def layer_body(b): return {p: SKIN[c] for p, c in b.items()}

def garment(b, spans, col, hem=True):
    """spans: {row: [(x0, x1), ...]}. Lines of the body stay; skin tones become cloth tones; the open edge of the cloth gets its darkest tone."""
    cells = {(x, y) for y, ss in spans.items() for a, z in ss for x in range(a, z + 1) if (x, y) in b and b[x, y] != 'k'}
    out = {p: col[b[p]] for p in cells}
    if hem:
        for x, y in cells:
            for q in ((x, y - 1), (x, y + 1)):
                if q not in cells and b.get(q, '.') in 'dml': out[x, y] = col['d']
    return out

def rows(r0, r1, *spans): return {y: list(spans) for y in range(r0, r1 + 1)}
def merge(*ds):
    out = {}
    for d in ds:
        for y, s in d.items(): out.setdefault(y, []).extend(s)
    return out

def stamp(x, y, art, key): return {(x + i, y + j): key[c] for j, r in enumerate(art) for i, c in enumerate(r) if c != '.'}

def man():
    b, w, h = body('man')
    shirt = ramp('#8a86a8', '#c9c6dc', '#f4f2fc'); blue = ramp('#152456', '#243a84', '#3458b4')
    top = garment(b, merge(rows(12, 20, (2, 26)), rows(21, 32, (8, 20))), shirt)
    for (x, y), c in list(top.items()):
        if y in (15, 16, 19, 20, 23, 24, 27, 28, 31): top[x, y] = blue['m' if c == shirt['m'] else 'd' if c == shirt['d'] else 'l']
    for x, y in ((13, 11), (14, 12), (15, 11), (14, 11)): top[x, y] = SKIN['m']
    for x, y in ((12, 11), (13, 12), (14, 13), (15, 12), (16, 11)): top[x, y] = blue['d']
    legs = garment(b, merge(rows(34, 37, (6, 22)), rows(38, 52, (0, 28))), ramp('#1c1622', '#3a2e44', '#54465e'))
    belt = garment(b, rows(33, 34, (8, 20)), ramp('#3a1c0c', '#6e3a1a', '#a05a2a'), hem=False)
    for p in ((13, 33), (14, 33), (15, 33), (13, 34), (15, 34)): belt[p] = hx('#ffc030')
    boots = garment(b, rows(51, 62, (0, 28)), ramp('#2a140a', '#5a3018', '#8a5228'))
    hk = {'k': INK, 'D': hx('#3a1c14'), 'H': hx('#6e3a1e'), 'L': hx('#a8642c'), 'G': hx('#e09a48')}
    hair = stamp(8, -3, [
        '....k...k....',
        '...kLk.kLk...',
        '..kLGLkLGLk..',
        '.kHLLGLLLHHk.',
        '.kHGLLLHLHHk.',
        'kHLLHHLLHHHDk',
        'kHHHHDHHHDHDk',
        '.kHDHDHHHDHk.',
        '.kD.......Dk.',
        '.kD.......Dk.',
        '..k.......k..'], hk)
    fk = {'k': hx('#2a1410'), 'w': hx('#ffffff'), 'E': hx('#173a72'), 'e': hx('#3f8ae0'), 'b': hx('#5a2e18'), 'l': SKIN['l'], 'm': SKIN['m'], 'r': hx('#c26a4a')}
    face = stamp(11, 4, ['lllllll', 'lbblbbl', 'lwklwkl', 'lEelEel', 'lllllll', 'llrrrll'], fk)
    return b, [('body', layer_body(b)), ('trousers', legs), ('boots', boots), ('shirt', top), ('belt', belt), ('face', face), ('hair', hair)]

def woman():
    b, w, h = body('woman')
    hk = {'k': INK, 'D': hx('#5c1240'), 'H': hx('#b8243e'), 'L': hx('#ee4a50'), 'G': hx('#ff9a72')}
    back = stamp(3, -1, [
        '......kkkkkkk......',
        '....kkHHHHHHHkk....',
        '...kHHHHHHHHHHHk...',
        '..kHHHHHHHHHHHHHk..',
        '..kHHHHHHHHHHHHHk..',
        '..kHHHHHHHHHHHHHk..',
        '..kHHHHHHHHHHHHHk..',
        '..kHHHDDDDDDDHHHk..',
        '.kHHHDDDDDDDDDHHHk.',
        '.kHHHDDDDDDDDDHHHk.',
        '.kHHDDDDDDDDDDDHHk.',
        'kHHHDDDDDDDDDDDHHHk',
        'kHHDDDDDDDDDDDDDHHk',
        'kHHDDDDDDDDDDDDDHHk',
        'kHHDDDDDDDDDDDDDHHk',
        'kHHHDDDDDDDDDDDHHHk',
        '.kHHDDDDDDDDDDDHHk.',
        '.kHHHDDDDDDDDDHHHk.',
        'kHHHkDDDDDDDDDkHHHk',
        'kHHk.kDDDDDDDk.kHHk',
        '.kk...kkkkkkk...kk.'], hk)
    vest = ramp('#161c48', '#263a80', '#3a5ab0'); cream = ramp('#a89488', '#e4d4c0', '#fff6e4')
    top = garment(b, merge(rows(15, 16, (6, 18)), rows(17, 24, (7, 17))), cream)
    sides = garment(b, merge(rows(14, 17, (6, 9), (15, 18)), rows(18, 24, (7, 9), (15, 17))), vest, hem=False)
    top.update(sides)
    for x, y in ((9, 14), (9, 15), (9, 16), (10, 17), (10, 18), (10, 19), (10, 20), (9, 22), (9, 23), (15, 14), (15, 15), (15, 16), (14, 17), (14, 18), (14, 19), (14, 20), (15, 22), (15, 23)):
        top[x, y] = hx('#ffc030')
    legs = garment(b, merge(rows(33, 37, (6, 18)), rows(38, 53, (0, 24))), ramp('#1c1622', '#3a2e44', '#54465e'))
    sash = garment(b, rows(31, 33, (6, 18)), ramp('#a45c14', '#e89018', '#ffc43c'), hem=False)
    sash.update(stamp(8, 34, ['mm', 'ml', 'ml', 'm.'], {'m': hx('#a45c14'), 'l': hx('#e89018')}))
    boots = garment(b, rows(52, 63, (0, 24)), ramp('#2a140a', '#5a3018', '#8a5228'))
    front = stamp(6, -2, [
        '....kkkkk....',
        '..kkLLLLLkk..',
        '.kLGGLLLLLLk.',
        'kLGLLLLLLGLLk',
        'kLLLLHLLLLGHk',
        'kHLLLLHLLLHHk',
        'kHHHHD...DHHk',
        'kHD.......DHk',
        'kHD.......DHk',
        'kHD.......DHk',
        'kHD.......DHk',
        'kHHD.....DHHk',
        'kHLD.....DLHk',
        'kHLD.....DLHk',
        'kHHD.....DHHk',
        'kHLD.....DLHk',
        'kHLLk...kLLHk',
        '.kHLk...kLHk.',
        '.kHHk...kHHk.',
        '..kk.....kk..'], hk)
    fk = {'k': hx('#3a0c22'), 'w': hx('#ffffff'), 'E': hx('#0c5c3c'), 'e': hx('#35d080'), 'b': hx('#ff9c90'), 'l': SKIN['l'], 'r': hx('#e0486a'), 's': hx('#f08a82')}
    face = stamp(9, 5, ['lkklkkl', 'lwklwkl', 'lEelEel', 'blllllb', 'llsrsll'], fk)
    return b, [('hair_back', back), ('body', layer_body(b)), ('trousers', legs), ('boots', boots), ('top', top), ('sash', sash), ('face', face), ('hair_front', front)]

PAD = 4
def render(size, layers, S=10):
    b, w, h = size
    im = Image.new('RGBA', (w + PAD * 2, 70), hx('#2e6064'))
    for _, l in layers:
        for (x, y), c in l.items():
            X, Y = x + PAD, y + PAD
            if 0 <= X < im.width and 0 <= Y < im.height: im.putpixel((X, Y), c)
    return im.resize((im.width * S, im.height * S), Image.NEAREST)

if __name__ == '__main__':
    pics = []
    for fn, n in ((man, 'man'), (woman, 'woman')):
        b, ls = fn(); size = body(n)
        pics += [render(size, [('body', layer_body(b))]), render(size, ls)]
    out = Image.new('RGBA', (sum(p.width for p in pics) + 50, 720), (30, 24, 36, 255)); x = 10
    for p in pics: out.paste(p, (x, 10)); x += p.width + 10
    out.save('dressed.png')

#!/usr/bin/env python3
"""Draws the interface kit of Mare dei Sogni into ui/*.png (run it from the repository root: python3 tools/ui_kit.py).
Everything is original pixel art made here: worn bronze lines, wave scrolls in the corners, a compass star as crest, rope knots on the bars.
Every image is painted once at 1x and saved at 3x, because CSS border-image does not keep pixels sharp in every browser."""
from PIL import Image
T = {'1': '#2f2826', '2': '#51423d', '3': '#7d6457', '4': '#ab8f72', '5': '#d6c7a0', '0': '#121113', 'r': '#a52c32', 'k': '#1b191b'}
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
def art(rows, w=None):
    w = w or max(map(len, rows)); im = Image.new('RGBA', (w, len(rows)))
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c in T: im.putpixel((x, y), rgb(T[c]))
    return im
def save(im, n, z=3): im.resize((im.width * z, im.height * z), 0).save(f'ui/{n}.png')
mirror = lambda rows: [r + r[::-1][1:] for r in rows]          # left half + the same half turned around, with one shared column

def frame(corner, c, top, inner=None, crest=None):
    """nine-slice: corner = ascii c x c (top left), top = the c pixels that repeat along the sides, inner = a second line further in"""
    n = 3 * c; im = Image.new('RGBA', (n, n)); co = art(corner, c)
    side = art(top + [''] * (c - len(top)), c)
    im.paste(co, (0, 0)); im.paste(side, (c, 0)); im.paste(side.transpose(Image.ROTATE_90), (0, c))
    im.paste(im.crop((0, 0, 2 * c, 2 * c)), (0, 0))
    q = im.crop((0, 0, c, c)); im.paste(q.transpose(Image.FLIP_LEFT_RIGHT), (2 * c, 0)); im.paste(q.transpose(Image.FLIP_TOP_BOTTOM), (0, 2 * c)); im.paste(q.transpose(Image.ROTATE_180), (2 * c, 2 * c))
    im.paste(side.transpose(Image.FLIP_TOP_BOTTOM), (c, 2 * c)); im.paste(side.transpose(Image.ROTATE_90).transpose(Image.FLIP_LEFT_RIGHT), (2 * c, c))
    return im

# ---- windows: a wave curls in every corner, a thin second line runs inside
WAVE = ['5554444333332222',
        '5444343.........',
        '54.....3443.....',
        '44...44...43.111',
        '43..4..44..4....',
        '4..43.4..4.4....',
        '34.4..4.44.3....',
        '4..4..43..4.....',
        '3..34....43.....',
        '3...434443......',
        '3...............',
        '3...............',
        '2..1............',
        '2..1............',
        '2..1............',
        '2..1............']
WAVE = ['5554444333332222', '5444433.........', '54.....444......', '44....4...4..111', '44...4..4..4....', '43..4..4.4.4....', '43..4..4..4.....', '3...4...44......', '3....4..........', '3.....444.......', '3...............', '3...............', '2...............', '2..1............', '2..1............', '2..1............']
save(frame(WAVE, 16, ['2222222222222222', '', '', '1111111111111111']), 'window')
# ---- boxes of the HUD: bright corners, the middle of the line is worn away
BOX = ['555443322', '54443....', '544......', '44.......', '43.......', '3........', '3........', '2........', '2........']
save(frame(BOX, 9, ['111111111']), 'box')
# ---- slots: the line opens in the middle, a little wave above
SLOT = ['.4554433', '45......', '5.......', '5.......', '4.......', '4.......', '3.......', '3.......']
save(frame(SLOT, 8, ['11111111']), 'slot')
save(frame([r.replace('4', '5').replace('3', '4') for r in SLOT], 8, ['33333333']), 'slot-on')
# ---- rows and buttons
THIN = ['44332', '4....', '3....', '3....', '2....']
save(frame(THIN, 5, ['22222']), 'thin')
save(frame([r.replace('4', '5').replace('3', '4').replace('2', '3') for r in THIN], 5, ['33333']), 'thin-on')
save(frame([r.translate(str.maketrans('4321', '3211')) for r in THIN], 5, ['11111']), 'thin-off')

# ---- crest: a compass star that rises from two waves (centre of titles and windows)
CREST = mirror(['..............4', '..............5', '.............45', '.............35', '....333.....345', '...34443....345', '..34...43..3455', '..4..3..4444455', '.34.343..433345', '.4..4334...4345', '34..43.34444445', '4443343333333334'[:15]])
save(art(CREST), 'crest'); save(art(CREST).transpose(Image.FLIP_TOP_BOTTOM), 'crest-down')
# small one: for slots, bars and thin plates
MINI = mirror(['......4', '.....45', '.33.345', '3443455', '4334445'])
save(art(MINI), 'mini'); save(art(MINI).transpose(Image.FLIP_TOP_BOTTOM), 'mini-down')
# ---- the ends of a title plate: a scallop shell
SHELL = ['.....44', '...4434', '..43343', '.443434', '4343345', '3434335', '4343345', '3434335', '4343345', '.443434', '..43343', '...4434', '.....44']
save(art(SHELL), 'shell-l'); save(art(SHELL).transpose(Image.FLIP_LEFT_RIGHT), 'shell-r')
# ---- bars: a rope knot on the left, on the right a cut end that runs out along the lower lip
KNOT = ['.4554.', '453354', '534435', '543345', '453354', '.4334.', '3.44.3'][:6]
save(art(['344443', '453354', '434434', '445544', '434434', '453354', '333333']), 'bar-l')
save(art(['4443.........', '45543........', '434453.......', '4435443......', '43443443.....', '4543345443...', '3333333334433']), 'bar-r')
# ---- arrow head of the messages, selection mark, diamond, knob of the scroll bar
save(art(['.....44', '...4435', '.443453', '4345345', '.443453', '...4435', '.....44']), 'arrow')
save(art(['4......', '544....', '35544..', '4345544', '35544..', '544....', '4......']), 'mark')
save(art(['...4...', '..454..', '.45354.', '4531354', '.43534.', '..434..', '...3...']), 'gem')
save(art(['...4...', '..454..', '.45554.', '4555554', '.45554.', '..454..', '...4...']), 'gem-on')
save(art(['...4...', '..434..', '.45354.', '.43534.', '4353534', '4535354', '4353534', '4535354', '4353534', '.43534.', '.45354.', '..434..', '...4...']), 'knob')
# ---- sheet to look at everything together
import glob, os
F = sorted(f for f in glob.glob('ui/*.png'))
if os.environ.get('SHEET'):
    W = Image.new('RGBA', (900, 700), rgb(T['k'])); x = y = 10; h = 0
    for f in F:
        i = Image.open(f)
        if x + i.width > 890: x, y, h = 10, y + h + 14, 0
        W.paste(i, (x, y), i); x += i.width + 14; h = max(h, i.height)
    W.save(os.environ['SHEET'])
print(len(F), 'images')

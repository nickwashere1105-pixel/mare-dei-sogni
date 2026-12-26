"""Number 3's face at the body's own pixel size: one pixel of head is one pixel of body."""
from PIL import Image
from dress import *

def heads(who):
    ink = hx('#000000')
    K = {'k': ink, 'l': SKIN['l'], 'm': SKIN['m'], 'w': hx('#ffffff')}
    if who == 'man':
        K.update(D=hx('#3a1c14'), H=hx('#6e3a1e'), L=hx('#a8642c'), G=hx('#e09a48'), b=hx('#4a2210'), c=hx('#2a0c18'), E=hx('#2c6ad0'), r=hx('#a8503c'), q=hx('#c87850'))
        art = [ # x = 8..20, y = -3..8
            '....k...k....',
            '...kLk.kLk...',
            '..kLGLkLGLk..',
            '.kHLLGLLLHHk.',
            '.kHGLLLHLHHk.',
            'kHLLHHLLHHHDk',
            'kHHDHlHHlDHHk',
            '.kDblllllbDk.',
            '.kDcclllccDk.',
            '..kwElllEwk..',
            '..klllmlllk..',
            '..kmlqrqlmk..']
        return (8, -3), art, K
    K.update(D=hx('#5c1240'), H=hx('#b8243e'), L=hx('#ee4a50'), G=hx('#ff9a72'), c=hx('#2a0c18'), E=hx('#14905c'), r=hx('#c83058'), q=hx('#e8788c'), p=hx('#ff9c90'))
    art = [ # x = 6..18, y = -2..8
        '....kkkkk....',
        '..kkLLLLLkk..',
        '.kLGGLLLLLLk.',
        'kLGLLLLLLGLLk',
        'kLLLLHLLLLGHk',
        'kHLHlLHlLHHHk',
        'kHDlllllllDHk',
        'kHDcclllccDHk',
        'kHDwElllEwDHk',
        'kHDpllmllpDHk',
        'kHDllqrqllDHk']
    return (6, -2), art, K

def figure(fn, hair=True):
    who = fn.__name__
    size = body(who)
    b, ls = fn()
    (x, y), art, K = heads(who)
    head = stamp(x, y, art, K)
    out = [(n, l) for n, l in ls if n not in ('face', 'hair', 'hair_front')]
    out.append(('head', head))
    return render(size, out)

if __name__ == '__main__':
    a, b = figure(man), figure(woman)
    full = Image.new('RGBA', (a.width + b.width + 30, a.height + 20), hx('#1e1824'))
    full.paste(a, (10, 10)); full.paste(b, (a.width + 20, 10)); full.save('one.png')
    z = Image.new('RGBA', (1030, 520), hx('#1e1824'))
    for i, (im, c) in enumerate(((a, 18), (b, 16))):
        z.paste(im.crop(((c - 10) * 10, 0, (c + 11) * 10, 210)).resize((500, 500), Image.NEAREST), (10 + i * 510, 10))
    z.save('one_zoom.png')

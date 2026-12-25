import sys, importlib
from px import *
who = sys.argv[1]
mod = importlib.import_module(who)
L = mod.build()
im = compose([L[n] for n in mod.ORDER]).image()
im.save(who + '.png')
bg = Image.new('RGBA', (W, H), (46, 96, 100, 255)); bg.alpha_composite(im)
bg.resize((W*4, H*4), Image.NEAREST).save(who + '_x4.png')
bg.crop((40, 5, 160, 125)).resize((720, 720), Image.NEAREST).save(who + '_face.png')

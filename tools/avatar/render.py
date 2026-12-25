from px import *
import woman
L = woman.build()
im = compose([L[n] for n in woman.ORDER]).image(); im.save('woman.png')
bg = Image.new('RGBA', (W, H), (46, 96, 100, 255)); bg.alpha_composite(im)
bg.resize((W*4, H*4), Image.NEAREST).save('woman_x4.png')

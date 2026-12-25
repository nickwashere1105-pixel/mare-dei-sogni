from px import *
from PIL import ImageDraw
from PIL import ImageFont
import importlib
font=ImageFont.load_default(size=18)
groups=[('Body',['arm_far','body','arm_near']),('Head',['head']),('Eyes',['eyes']),('Brows',['brows']),('Nose, mouth',['nose','mouth','marks']),('Hair back',['hair_back']),('Hair front',['hair_front']),('Top',['shirt','vest']),('Sash',['belt']),('Trousers',['trousers'])]
mod=importlib.import_module('woman'); L=mod.build()
cw,ch=W*2,H*2
out=Image.new('RGBA',(cw*5+60,(ch+40)*2+20),(34,26,38,255)); d=ImageDraw.Draw(out)
for i,(n,ls) in enumerate(groups):
    x=10+(i%5)*(cw+10); y=10+(i//5)*(ch+40)
    d.text((x+6,y+4),n,font=font,fill=(236,224,196,255))
    bg=Image.new('RGBA',(W,H),(46,96,100,255))
    for l in ls:
        bg.alpha_composite(L[l].image())
    out.paste(bg.resize((cw,ch),Image.NEAREST),(x,y+30))
out.save('parts.png')

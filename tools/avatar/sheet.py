from px import *
a=Image.open('man.png'); b=Image.open('woman.png')
S=3
out=Image.new('RGBA',(W*2*S+60, H*S+40),(34,26,38,255))
for i,im in enumerate((a,b)):
    bg=Image.new('RGBA',(W,H),(46,96,100,255)); bg.alpha_composite(im)
    out.paste(bg.resize((W*S,H*S),Image.NEAREST),(20+i*(W*S+20),20))
out.save('pair.png')
out2=Image.new('RGBA',(1500,740),(34,26,38,255))
for i,im in enumerate((a,b)):
    bg=Image.new('RGBA',(W,H),(46,96,100,255)); bg.alpha_composite(im)
    out2.paste(bg.crop((55,5,145,115)).resize((540,660),Image.NEAREST),(100+i*760,40))
out2.save('faces.png')

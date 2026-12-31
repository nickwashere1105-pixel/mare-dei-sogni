# Den's talking picture, from Nick's picture of them (tools/den-source.png). The figure in the world is drawn in story-art.js.
# Run: python3 tools/make_den.py  ->  art/story/den-portrait.png
import os, math
from PIL import Image, ImageDraw
os.chdir(os.path.dirname(os.path.abspath(__file__)) + '/..')

src = Image.open('tools/den-source.png').convert('RGBA')
# the whole figure, on a fine pixel grid and a small palette, so it is drawn like the game is
bust = src.crop(src.getchannel('A').point(lambda a: 255 if a >= 60 else 0).getbbox())
bust = bust.resize((round(bust.width * 380 / bust.height), 380), Image.LANCZOS)
alpha = bust.getchannel('A').point(lambda a: 255 if a >= 128 else 0)
por = bust.convert('RGB').quantize(48, method=Image.MEDIANCUT, dither=Image.Dither.NONE).convert('RGBA')
por.putalpha(alpha)
por.save('art/story/den-portrait.png', optimize=True)


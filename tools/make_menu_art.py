# python3 tools/make_menu_art.py picture.png — the picture of the start menu, made on the pixel grid of the game: 480x270, a few flat colours, no soft edges.
# The page shows it with image-rendering: pixelated, so every pixel stays a square.
import sys, os
from PIL import Image, ImageFilter
src = Image.open(sys.argv[1]).convert('RGB')
small = src.filter(ImageFilter.ModeFilter(3)).resize((480, 270), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1, percent=90, threshold=2))
small.quantize(colors=56, method=Image.MEDIANCUT, dither=Image.NONE).save(os.path.join(os.path.dirname(__file__), '..', 'art', 'menu', 'sea.png'), optimize=True)

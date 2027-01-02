# Pixel Art Style Guide

Source: `ART-STYLE.md` (read it in full). Summary for quick checks:

| Rule | Value |
|---|---|
| Screen picture | 640×360 (some fruit techniques draw the view back) |
| Art pixel | 2×2 screen pixels, even positions. Cutscenes and menu figures 1×1 |
| Tile | 16×16 screen = 8×8 art pixels |
| Scaling | whole numbers only; no rotation of finished pictures, no smoothing, no blur, no gradients on sprites |
| Tones | characters: 2-3 flat tones; effects: light, body, shade, deep. Shade turns to violet/red/blue, never grey |
| Light | upper left |
| Edge | living: black `#08060a` at sides and gaps; background: darker shade of its own colour |
| Palette per place | at most 48 colours; shared edge, skin, wood, stone, white |
| Dither | none on people |
| Ground shadow under people | none (N). Standing scenery throws a soft shadow down-right (`look.js`) |

Place palettes: table in `ART-STYLE.md`, "World".

Known older work that does not yet follow these rules: Sabaody's original painter rules (1×1 with dither, `SABAODY-ART.md`), `art/azure`. `ART-STYLE.md` wins for new work.

UNDECIDED: a single fixed master palette with hex values. Today colours live in each painter.

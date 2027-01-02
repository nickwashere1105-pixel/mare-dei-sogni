# Sprite Sheet Specifications

Most of this game has **no sprite sheets**: characters, effects and places are painted by code and cached (`PX.Shelf`). Use sheets only where one of these formats already applies.

| Source | Format |
|---|---|
| Ordinary pirates (code) | logical sheet 48×64 (`sprite.js` `W`,`H`), margins for long blades; big-pixel cells from `chunk.js`; feet on row 29 of the cell grid |
| Export | `sheets.html`: parts of a saved pirate, 48×64 per frame, rows = down, right, up, left, JSON of pivots |
| Item pictures for menus | `art/items/<id>.png`, made with `node tools/item_pictures.js <folder>` |
| Full Dragon | `art/azure/*.bin`, baked by `tools/dragon/bake.js` |
| Nick's boss / mob sheets | `art/<topic>/source/` originals, processed by `tools/make_<topic>.py` |

## For a new hand-made sheet
- A picture stands on its feet: give its anchor (`ox`, `oy`) and its footprint (`foot`).
- Transparent background, no anti-aliasing, drawn at art-pixel size and doubled by code.
- Keep the original in `source/`, make the packed file with a script so it can be rebuilt.
- UNDECIDED: standard cell size, padding and metadata schema for imported enemy sheets. Decide it with the Technical Artist before the first new one.

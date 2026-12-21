# Mare dei Sogni

Remake in progress: right now the site is only the character creation menu (dark pixel-art, souls-like).

- `data.js`: every race, homeland, background, profession, fighting style, weapon, gift and look option (add entries here to add content)
- `sprite.js`: procedural pixel character renderer (4 views, idle/walk/attack/guard poses per style) and icons
- `creator.js`: the menu (keyboard + controller navigation, stats, summary, saving)

The finished character is saved in the browser (`localStorage["mds.player"]`).
The old version with islands is in branch `v1-isole`.

# Mare dei Sogni

Remake in progress: right now the site is only the character creation menu (dark pixel-art, souls-like).

- `data.js`: every race, homeland, background, profession, fighting style, weapon, gift and look option (add entries here to add content)
- `sprite.js`: procedural pixel character renderer (4 views, idle/walk/attack/guard poses per style) and icons
- `creator.js`: the menu (keyboard + controller navigation, stats, summary, saving)

The finished character is saved in the browser (`localStorage["mds.player"]`).
The old version with islands is in branch `v1-isole`.

## Test island (`game.html`)
- `input.js`: central input (all actions, keyboard/mouse/controller, rebinding saved in `localStorage["mds.controls.v1"]`)
- `combat-data.js`: every movement/combat/enemy number (balance here)
- `game.js`: movement, combat, enemy AI, HUD, menus
- `items.js`: item database, rarity, equip slots, load bands, loot tables, `Inventory` (stacking, equipment, Doubloon transactions `earn`/`spend`)
- `inventory-ui.js`: Inventory (I) and Equipment (B) screens
- `progression.js`: levels, attribute caps, level cost formula, soft-capped stat formulas and attribute perks (balance here)
- `levelup-ui.js`: Level Up and Character (C) screens; the Training Post on the island opens Level Up

Game progress is saved in `localStorage["mds.save.v1"]` (inventory, equipment, bought attributes, finished quests). Race/background bonuses live in the created pirate and are never re-applied.

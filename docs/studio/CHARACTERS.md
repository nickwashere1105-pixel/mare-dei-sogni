# Character Design Standards

Source: `ART-STYLE.md` "Characters". Bodies are drawn **by code** in `chunk.js` (`CHUNK`), posed by `sprite.js`, dressed by `wear.js`. There is one body system: do not make a second.

| | Standard |
|---|---|
| World height | about 22 art pixels (44 on screen), about 10 wide (N) |
| Creator/portrait front view | man 31, woman 29 art pixels; head and hair 12-13 (N) |
| Views | front, back, side, mirrored side (N) |
| Edge | black at sides and gaps (N) |
| Face | narrow, framed by hair; two-pixel lash, two rows of eye; no brows; at most one mouth pixel |
| Hair | 3-5 uneven clumps, three flat tones |
| Women / men | silhouettes as in `ART-STYLE.md` (N) |

## Rules
- The silhouette must say **who** and **what weapon** at game size.
- Everything worn stays visible in every pose and form; creator colours stay the player's.
- A new item = a line in `items.js` (or materials/treasure data) + a line in `LOOKS` in `wear.js` + a tailor function only for a new shape + a line in `wear-buffs.js`. `node tools/check_wear.js` must pass.
- No two items look the same (the check enforces it).
- Bosses and special enemies may use Nick's sprite sheets (`art/story`, `art/mobs`, `art/quest2`), cut by `tools/make_*.py`. A 1:1 sprite must call `CHUNK.sharp`.
- Heights of large enemies and bosses: UNDECIDED as a general rule; each is set per enemy (`RACE_BODY`, its view file).

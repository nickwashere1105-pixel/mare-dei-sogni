# Jiki Jiki no Mi (Eustass Kid)

**Files:** `fruit-jiki.js` (and `fruit-jiki-art.js` if needed), `tools/test_jiki.js`. **Register with** `fruit:`, Finished: it drops in the normal game like the other fruits of its rarity (epic).
**Waits for:** the shared fruit change. **Needs:** nothing else.

**Identity:** magnetism. Gathers metal and builds with it. Strong at mid range and against armed enemies, slow to set up, weak when rushed with nothing gathered.
**To design:** M1 with metal fists or a swung construct; Z a thrown or repelled metal volley; X Punk Gibson (a great metal arm); C Damned Punk (the metal cannon); a passive about metal around you (crates, weapons, rubble: `W.obstacles()`, `W.smash`).
**Must not be:** random objects floating over the head. The metal visibly comes from somewhere, assembles, strikes, falls apart and ends.
**Watch:** many pieces cost frames: paint them into one `ImageData`, cap the count.

## Built (fruit-jiki.js, test: tools/test_jiki.js)
- M1: loose scrap on the fists or beside the weapon, heavier fourth blow.
- Z Repel: a fan of thrown metal that pushes back.
- X Punk Gibson: a dark gunmetal arm that swipes across and carries weak enemies with it.
- C Damned Punk: a blaster clamped on the arm, one straight ray that bites six times (460 in all, 22 s).
- Passive, scrap armour: up to 5 pieces, hovering in a ring behind the pirate, from crates, barrels, stacks and armed enemies. Each takes 3% off a hit and adds 2% to Z, X and C. A hit that is not parried or blocked knocks one off; unused plates drop after 25 s.
- Not yet tested: the friend's view online.

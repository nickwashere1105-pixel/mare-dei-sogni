# Quest 02: A Beautiful Disaster

Built from Nick's design file `quest_02_a_beautiful_disaster.md`. Starts once Quest 01 is finished; Cavendish waits at Rosewater Walk.

## Files
- `quest2-data.js` words and steps · `quest2-core.js` rules · `quest2.js` the quest in the game, save and crew
- `quest2-places.js` the theatre · `quest2-under.js` the house beneath, the Rootstage, the Rehearsal Floor · `quest2-art.js` their pictures
- `quest2-fights.js` masked operators, Masked Swordmaster, falling beams · `hakuba.js` / `hakuba-view.js` the boss
- `art/quest2/` Nick's sheets, cut by `tools/make_quest2.py`

## Order
Cavendish, three witnesses, three reflections, theatre lock (the signal pin), stage search, mirror, trapdoor (knock rhythm: one, wait, two), operators, Mirror Gallery (chalk sketch), counterweights (no notch first, then 1, 2, 3), bell (pin, weight, striker), recording, Hakuba, measurement plate, farewell.
Optional: balcony, hidden poster, three quiet rooms, costume and dressing rooms, Masked Swordmaster, two shortcuts, Den afterwards.
Reward: 2500 Berry, steel plates, leather, the Measurement Marker.

## Tests
`node tools/check_quest2.js` (rules) · `node tools/test_quest2.js` (one player, start to end) · `node tools/test_quest2.js online` (two players, needs `peer`).

## The insides (repainted 2026-12-31)
Nick's direction: go crazy on the places, Sabaody's art style, inside a building so **everything that is not inside is pure black**, after his two reference pictures (thick walls, dense furniture, warm lamps).
- `quest2-interior.js` is the painter for all four: floors, tall walls (timber, brick, velvet paper, curtain, mangrove root), the thick outline, things on the walls, furniture (depth-sorted with the people), lamp pools and flicker. A place is described in `quest2-under.js` as floor rectangles, `back` rectangles (painted, out of reach), `props`, `hang` and `flat`.
- Furniture stops the feet. After moving any of it run `node tools/check_interiors.js`: no spot, companion or enemy may be walled in.
- The Rehearsal Floor's ring went from 28×16 tiles to 34×16 with two aprons (about half as big again). Nothing stands in the ring, so the fight stays readable.

# Ope Ope no Mi (Law): finish it

**Files:** `fruit-ope.js` (new moves, M1, passive), `tools/test_ope.js`. `room.js`, `shambles.js` and the ROOM and Shambles rules in `game.js` stay as they are.
**Register with** `moves:` (X and C are added to the existing entry, which keeps Shambles on Z).
**Waits for:** the shared fruit change. **Needs from Nick:** what MES does (nothing of it survives).

**Keep:** ROOM and Shambles as they work today.
**Identity:** space control and repositioning. Strong inside ROOM, weak outside it, little raw damage.
**To design:** M1 with the sword inside the ROOM; X and C (Amputate, Counter Shock, Gamma Knife, MES); a passive tied to ROOM; the mastery sheet.
**Watch:** moving or cutting an enemy is the keeper's job. Never across an arena edge, never the Admiral in a scene or guarded (`W.movable`). Remove `off: true` only when the kit is complete (that line is in `combat-data.js`: do it at merge).

## Decisions and progress (2026-12-25)

- Nick approves every step: each move, pose or effect is shown as a picture or film before the next one is built.
- The fruit must work with whatever the pirate holds, or with bare hands. No move depends on a sword.
- Approved plan: basic attack (three cuts inside the ROOM), X Amputate, C Gamma Knife, a passive tied to the ROOM, MES on a held X. ROOM and Shambles stay as they are.
- Built, waiting for Nick: the basic attack. Cuts open at 56 / 56 / 68 (a katana reaches 32), `m` 1.05 / 1.15 / 1.6 on the common base attack. Outside the ROOM, or after the technique key, the weapon attacks as usual.
- Nick approved the basic attack.
- Approved by Nick: X, Amputate. 130 damage, cooldown 12, stamina 30, reach 130 over 150 degrees, only inside the ROOM. Holds 1.6 s (0.88 s on captains).
- Approved by Nick: C, Gamma Knife. 380 damage, 60% through armour, cooldown 20, stamina 45, stagger 100, wind-up .65 s, one enemy, only inside the ROOM, steps forward to reach.
- Approved by Nick: the passive. Only while you stand in your own ROOM: dodge 15% farther, 15% more damage to staggered, held or parried enemies. Thin blue lines behind the dodge, a blue cross on the deeper hit.
- Approved by Nick: MES. Hold X for .3 s inside the ROOM next to an enemy (reach 70): the heart comes out in a glass cube. About a second later the fist closes by itself (no second press, Nick's change) and does 420 damage, 80% through armour, wherever the enemy is in the place. If the pirate is never free for 3 s it lands anyway. Cooldown 30, stamina 40. Bosses keep their heart and lose balance (150 stagger). A tap, or a held X with nobody near, is Amputate. Only the move that happens shows its name.
- Admiral (solo test): Gamma Knife cuts her, Amputate costs her balance and does not hold her.
- Built, waiting for Nick: the mastery sheet on the character page (ROOM cuts, MES, the passive; the mastery line now shows for Ope too). Mastery shortens MES like the other techniques.
- 2026-12-26: `test_fruits.js compare` against main: every fruit identical. Online guest tests include the passive.
- 2026-12-26, Nick: Ope drops in the normal game (`off` removed). Chest: the common 1% fruit roll, legendary weight like Gura and Seiryu. Marine Captain: 1% for a fruit, one of five.

## Awakening (Ope mastery 4: hold the ROOM key)


- Z, K-Room: Anesthesia: built; Nick picked the ROOM tunnel, then asked for the tunnel off and more aura on the blade. 420 damage, a line 284 px that widens with the aura, numbs 2 s, no ROOM needed.
- X, R-Room: Shock Wille: built (Nick picked "Lightning everywhere"). 460 damage to everyone within 220 px, shakes them 1.5 s.

Tests: `node tools/test_ope_awake.js` and `node tools/test_ope_awake_online.js` (needs `peer`).

**C, Puncture Wille: World Piercer** (Nick's own description, an original extension of a canon technique). The ROOM itself swells, as a true sphere, until the whole island is inside it (the view pulls back to 3.6 on Dawn Island: game.js now lets a zoom hook ask for up to 3.7) (the small ROOM is hidden meanwhile: `hide` in room.js), the hand stabs down and a shock bursts from deep under the middle: the island splits and the sea floor round it is laid bare. 750 damage (a quarter as the blade goes in, the rest at the burst), 60 stamina, 60 s cooldown. On Dawn Island it reaches the whole island and the view pulls back over it; elsewhere it reaches 430. Bosses only lose balance; the others are numb. The split is drawn only: no tile changes and nobody is moved. The name slams on in Japanese (`fx/ope-world.png`, painted by `tools/make_ope_letters.js` with Noto Sans JP Black, SIL Open Font Licence) for pirates within 1000 of the caster.

Cost: in a headless browser without a graphics card a frame takes about 65 ms while the island is split. Not measured on a real graphics card.

Tests: `node tools/test_ope_awake.js`, `PEER_DIR=... node tools/test_ope_awake_online.js`.

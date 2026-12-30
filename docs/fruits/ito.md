# Ito Ito no Mi (String-String)

Asked by Nick on 2026-12-26: technical and combo fruit, razor strings, traps and pulls, aerial movement, multi-target attacks.

## Approved plan (Nick, 2026-12-26)

- Basic attack: quick string slashes, ending in the five-string claw.
- Z, Bullet Thread: a string that yanks an enemy to you.
- X, Parasite: strings seize everyone in front like puppets, briefly.
- C, Birdcage: a huge cage of strings drops, shrinks and slices everyone inside.
- G, Sky Path: hook the clouds, swing over enemies, dive.
- Passive: chained hits grow stronger, up to 15%.

One move at a time, each shown to Nick. Every move works with any weapon or bare hands. Special moves grand, flashy and fluid.

## Progress (finished 2026-12-26, everything approved by Nick)

- Basic attack: four blows, `m` .8 / .85 / 1 / 1.55, reach 58 / 58 / 62 / 74 (a katana reaches 32). The technique key gives the weapon back.
- Z, Bullet Thread: 190 damage, cooldown 6, stamina 20, stagger 50, wind-up .3 s, recovery .46 s, reach 180. Yanks ordinary enemies to 30 px (at most 120), captains 55% of that; bosses are not moved. A crate is only hit when no enemy is in front. The yank is a status the host runs, so it works for a guest.
- X, Parasite: 60 on the seize and 130 on the crush, cooldown 12, stamina 32, reach 150 in a 130 degree arc. Hold 1.6 s (55% on captains, then 3 s immunity); bosses are not held and lose posture. Three strings into a knot, one to each enemy (Nick: no great hand).
- C, Birdcage (Nick: as big as Dawn Island, you in the middle): radius 560 shrinking to 80 over 3.2 s, slices 70, 7 x 30 and a 180 crush (460), cooldown 24, stamina 48, wind-up .8 s. Whoever is caught does not get out. View drawn back to 2x on Dawn Island only (`zoom` hook). Bosses are cut, not moved. Frame time on the headless test machine (no GPU): about 7 ms idle, 29 ms median while the cage stands; not measured on a real screen.
- G, Sky Path: 210 px swing up to 90 high (lands on a locked enemy within 260), out of reach while airborne, dive hits radius 52 for 140, stagger 40; 25 stamina, 8 s cooldown. Water and walls stop the flight.
- Passive, Chain: +3% per link, 5 links (15%), one link per swing or technique blow however many it hits (weapon swings too, not crates), falls apart after 3 s without a blow.
- A later blow of a technique must use `blow()` in `fruit-ito.js`: a copy of the move keeps the first blow's strength.
- Drops in the normal game, legendary (Nick 2026-12-26).
- Shared changes on this branch: number 13 in `fruits.js`, its script tag in `game.html`, and `game.js` no longer crashes on a fruit that has no technique yet.

## Awakening

At full Ito mastery, hold the G key .6 s: 20 s awake, 60 s wait. A tap is still Sky Path (at full mastery it goes off when the key is let go).  Nick 2026-12-30: thin strings do the attacking, no thick ones.

- Z, Spider's Nest (Nick picked "Cutting web"): thin lines shoot out round a patch 112 ahead (radius 100), snap tight and cut three times (110, 110, 200), one chain link for the whole move, cooldown 12, stamina 40.
- X, God Thread: sixteen lines from your back spear everybody within 230 ahead, three blows (150, 150, 220), one chain link, cooldown 16, stamina 48.
- C, Flap Thread: two wings of thread over the island, lines rain on everything (seven hits of 70), then the wings plunge (260). Reach 960 on Dawn Island, 430 elsewhere (walls stop it). One chain link, cooldown 60, stamina 60. The view draws back to 3.4. Name lettering `fx/ito-flap.png` (`tools/make_ito_letters.js`). It stands by itself after the cast, and travels to friends in `pack`.

Test: `node tools/test_ito_awake.js`. Two players: `tools/test_ito_awake_online.js`.

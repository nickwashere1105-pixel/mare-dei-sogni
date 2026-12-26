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

## Progress

- Approved by Nick: basic attack. Four blows, `m` .8 / .85 / 1 / 1.55, reach 58 / 58 / 62 / 74 (a katana reaches 32). The technique key gives the weapon back.
- Built, waiting for Nick: Z, Bullet Thread. 190 damage, cooldown 6, stamina 20, stagger 50, wind-up .3 s, recovery .46 s, reach 180. Yanks ordinary enemies to 30 px (at most 120), captains 55% of that; bosses are not moved. A crate or barrel is only hit when no enemy is in front. The yank is a status the host runs, so it works for a guest.
- Approved by Nick: Z, Bullet Thread and X, Parasite (three strings into a knot, one to each enemy; no great hand).
- X, Parasite: 60 damage on the seize and 130 on the crush, cooldown 12, stamina 32, reach 150 in a 130 degree arc. Hold 1.6 s (55% on captains, then 3 s immunity, the common hold rule); bosses are not held and lose posture. The crush pulls them up to 120 px into each other with the same yank status as Z.
- Approved by Nick: C, Birdcage (island-sized).
- C, Birdcage, first version: Nick wants it as the grand move, huge. Slices 70, 6 x 35 and a 180 crush (460), cooldown 24, stamina 48, wind-up .8 s. Radius 190 shrinking to 40 over 2.2 s, the screen darkens round it; you are free while it stands. Enemies inside are pulled towards the middle; bosses are cut, not moved. The cage is the owner's state (tick/reset/pack), so friends see it.
- 10:58Z: Nick wants Birdcage as big as Dawn Island with you in the middle. Now: radius 560 shrinking to 80 over 3.2 s round your own position, slices 70, 7 x 30 and a 180 crush (460), view drawn back to 2x on Dawn Island only (zoom hook). It reaches every enemy on the island. Frame time in the headless test machine (no GPU): about 7 ms idle, 29 ms median while the cage stands; not measured on a real screen.
- Approved by Nick: G, Sky Path.
- G, Sky Path: 210 px swing up to 90 high (lands on a locked enemy within 260), out of reach while airborne (invuln), dive hits radius 52 for 140, stagger 40; 25 stamina, 8 s cooldown, own HUD line. Water and walls stop the flight.
- Built, waiting for Nick: the passive, Chain. +3% per link, 5 links (15%), one link per swing or technique blow however many it hits (weapon swings too, not crates), falls apart after 3 s without a blow. Loops of thread show the links, friends see them (pack).
- A later blow of a technique must use blow() in fruit-ito.js: a copy of the move keeps the first blow's strength.
- Not finished: `off: true` in `fruit-ito.js`, so it comes only from the Test Chest.
- Shared changes on this branch: number 13 in `fruits.js`, its script tag in `game.html`, and `game.js` no longer crashes on a fruit that has no technique yet.

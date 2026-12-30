# Zushi Zushi no Mi (Fujitora)

**Files:** `fruit-zushi.js`, `tools/test_zushi.js` (`node tools/test_zushi.js`, and `online` with the npm package `peer`).
**State:** built, each part approved by Nick. Drops in the normal game like the other fruits.

**Identity:** gravity. Pulls, pushes, presses down and lifts. Strong against groups, long startups, weak against one fast enemy.
Works bare-handed and with any weapon. What it creates is outlined in a darker purple, not black.

| Button | Move | Damage | Stamina | Stagger | Cooldown |
|---|---|---|---|---|---|
| Left click | four weighted blows with the weapon's own chain: thud, sideways tip, pull, press | weapon | weapon | weapon | - |
| Right click | Gravity Lift: they leave the ground | weapon | weapon | weapon | - |
| Z | Gravity Blade: tap throws a line of enemies away, hold drags them to you | 200 | 22 | 55 | 7 s |
| X | Jigoku Tabi: a circle that pins, strikes four times, then leaves them heavy | 365 | 36 | 120 | 15 s |
| C | Meteor: marked ground, the rock lands after 1.25 s, bursts, is drawn into a black heart, bursts again | 560 centre, 70% at the edge | 46 | 150 | 22 s |

**Passives**
- Gravity's prey: whoever gravity holds (pulled, pressed, lifted, shoved, dragged, pinned, heavy, blasted) takes 12% more from you. The two light first blows do not count; Jigoku Tabi does not feed on itself.
- Rooted: after half a second without moving, 10% less damage, 30% less stagger and push.

**Rules kept:** nothing lifts, pins or throws the Admiral; pulls are at most 120 and never through walls; no damage between players.
**Shared code it needed:** the status `shape` hook (fruits.js, `renderEnemy` in game.js), which also moves the bars up with a lifted body.

## Awakening (Gravity mastery 4: hold the form key)

20 s awake, then 60 s of rest, as the Ice. New moves on Z, X and C.

- Z, Naraku (420, 40 stamina, 14 s): after a 0.7 s wind-up the island caves into a spiral pit, at a locked enemy (up to 260 px) or 140 px ahead. Whoever is within 170 x 96 px is dragged to its heart (at most 120 px, strong enemies half) and held up to 2.3 s. It wrings them three times, then the whole weight comes down (70% of the damage). The Admiral and Sea Kings only take the damage.
- X, Tenchi Gyakuten (460, 44 stamina, 17 s): the island around the target breaks into five blocks and whoever is within 130 x 76 px falls into the sky, hangs, and crashes back (35% on the way up, 75% on landing).
- X's picture: the tops of the blocks are the very ground that was there, cut off the screen (`cutTops`); holes, roots and air are in `fx/zushi-sky*.png`, painted by the same tool.
- Z's picture: the ground, then the trees and props round the pit, are bent toward it in the game (`bend`, on the big pixels); the pit is painted ahead of time by `tools/make_well.py` into `fx/zushi-well.png`.
- C, Hoshi Otoshi (750, 60 stamina, 60 s, so once an awakening): after a 1 s call a star comes down on the middle of Dawn Island (elsewhere 140 px ahead, 430 px reach, half size). Everyone under it is pressed down as it falls (20% of the damage) and blown away when it lands 2.2 s later (80%). The Admiral and Sea Kings only take the damage. The camera draws back over the island (`zoom`), and the name is written across the screen.
- C's pictures are painted by `tools/make_star.py` into `fx/zushi-star.png`, `zushi-impact.png`, `zushi-rocks.png`, `zushi-slabs.png`, `zushi-name.png`. The landing: impact frames, a fireball over the island that rises into a mushroom cloud, thrown slabs and burning rocks (`debris`), a molten crater and the sea driven back (`seaWave`).

Tests: `node tools/test_zushi_awake.js` and `... online`.

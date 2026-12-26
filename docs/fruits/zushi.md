# Zushi Zushi no Mi (Fujitora)

**Files:** `fruit-zushi.js`, `tools/test_zushi.js` (`node tools/test_zushi.js`, and `online` with the npm package `peer`).
**State:** built, each part approved by Nick. Still `off: true` (does not drop; take it from the Test Chest) until Nick says it goes into the normal game.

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

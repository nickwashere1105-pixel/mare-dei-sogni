# Nikyu Nikyu no Mi (Paw-Paw)

**Files:** `fruit-nikyu.js`, `tools/test_nikyu.js`. Number 12 in `fruits.js`. Finished: drops in the normal game (Nick, 2026-12-26).

Asked by Nick 2026-12-26: repels, deflects, launches, compressed air. Mobility and counters.

## Plan (approved by Nick)
- M1: three palm strikes and a double palm that throws back.
- Z, Repel: a raised palm bounces attacks back; with nothing to bounce it fires a paw blast.
- X, Paw Launch: after 0.4 s the pirate shoots 200 px in 0.28 s, unhittable in flight, striking once everything passed and again around where they land. 240 damage, 11 s.
- X, Paw Launch: the pirate shoots through the enemies.
- C, Ursus Shock: a small paw floats slowly to the target, then a huge explosion (changed by Nick 2026-12-26).
- Passive: the dodge goes 15% further.

Each move is shown to Nick as a film before the next.

## Built
- M1 (bare hands). With a weapon, every fourth blow lets out a paw of air (30% more damage, double knockback).
- Z, Repel: a raised palm from 0.08 s to 0.65 s. A blow that meets it does nothing and goes back as a greater paw (40% more damage, further and wider); otherwise a paw flies ahead. 190 damage, 7 s.
- X, Paw Launch: after 0.4 s the pirate shoots 200 px in 0.28 s, unhittable in flight, striking once everything passed and again around where they land. 240 damage, 11 s.
- C, Ursus Shock: a small paw of air floats from the palm to the enemy in 1.15 s, following them, then blows up at 1.35 s (radius 130), with two impact frames, a pillar of air and eight smaller blasts.
- Passive: every dodge goes 15% further.

Tests: `node tools/test_nikyu.js` (20 checks). Checked by hand with two players in two local browsers: M1, Z, X and C show and do damage from both sides. Tried against a Marine Captain, two story chiefs and the Admiral (one pirate): no errors, nothing got through a raised palm. Not tried: sound, real internet delay.

## Awakening

Form key, needs full Paw mastery. Lasts 20 s, then 60 s wait (same switch as Ice and Magma). Friends see it through the fourth value of `pack`.
Test: `node tools/test_nikyu_awake.js` and `... online` (needs `PEER_DIR`).

### Z, Palm Storm (the look Nick picked)
Both palms strike nonstop: 32 pressed-air paws fan forward over about 300 px, then one far greater one with a two-frame impact flash. The ground is ploughed, dust boils up and turf flies. One enemy is struck at most 9 times plus the great one.

### X, Sky Stamp (the look Nick picked)
A pad throws the pirate into the sky; they come down up to 190 px ahead (on the locked enemy if near) in a paw-shaped crater and strike everyone within 115 px. Nothing can touch them in flight. The height is `p.z`, added to `fx.lift` in the body hook.

### C, Giant Ursus Shock (the look Nick picked)
The air of the sea gathers into a paw dome as big as the island (the view draws back), it is pressed small and bursts at 2.4 s: impact frames, the sky turns to churning pink air, is torn open, and the island is left with a giant paw pressed into it. The name is `fx/nikyu-ursus.png` (`tools/make_ursus.py`). One burst and three small shocks, on everyone within 960 px on Dawn Island (430 elsewhere). A friend sees it from the caster's pose.

# Abyss Abyss Fruit (our own darkness fruit)

**Files:** `fruit-abyss.js`, `tools/test_abyss.js`. Number 19 in `fruits.js`.
**State:** basic attack approved by Nick; Z (Void Grip) approved; X (Event Horizon) approved; C (Supernova) approved; passives built. Finished; drops in the normal game like the other fruits (Nick, 2026-12-26).

Its own name, look and move names (not a copy of any published fruit). Black with the feel of a black hole, a purple shine round its edge, everything running inward (Nick).

## Plan (approved by Nick 2026-12-26)
- M1: two dark-wrapped blows, a shadow lash, a burst from the ground. Bare-handed or with any weapon.
- Z: a grip that drags one enemy to you; they cannot attack while held.
- X: a pool of dark that swallows enemies and shots, then crushes.
- C: what was swallowed bursts back out, stronger the more was taken in.
- Passives: the grip shuts down an enemy's power (the Admiral's light body for a moment); you deal and take 10% more.

Each move is shown to Nick as a film before the next.

## Built
- M1: four hits on the weapon's own chain, 1.15x slower. 1 and 2: black crescents, each opening a small black hole where it lands. 3: a black lash (reach 72) that tugs up to 34 px. 4: the ground opens (reach 68, 130 degrees, at least 1.45x, +30 stagger) and a great black hole swells over it, then shuts. Nothing drags or lifts the Admiral.
- Z, Void Grip: 200 damage, 22 stamina, 55 stagger, 7 s. Reach 140, 120 degrees; drags up to 120 px (half for the strong), holds 1 s (55% on the strong, by the shared hold rule), crushes after 0.4 s. The Admiral is not dragged or held: the hole crushes them where they stand. Stripping their light comes with the passives.
- X, Event Horizon: 300 damage, 32 stamina, 100 stagger, 13 s. A pool 184 x 104 for 1.5 s: slow to 0.45, drawn up to 60 px to the middle (half for the strong, never the Admiral), 15% on stepping in, the rest when it shuts. Enemies fire no shots that exist as objects in the game, so there is nothing to swallow yet.
- C, Supernova: 440 damage, 45 stamina, 140 stagger, 22 s. The grand move (Nick): night falls, no rings round it (Nick), the ground is torn into it. The pirate holds it overhead for 1.5 s while it grows from a marble to 440 px wide, then hurls it (0.3 s). The view draws back 1.5x on Dawn Island. Draws enemies in (up to 90 px) for 0.7 s, then bursts (125 x 72) and throws them. Each swallow (finisher hit, Z grab, caught by X) is kept, up to 5, shown as small holes circling the pirate, +8% burst damage each; C spends them.
- Passives: **Snuffed**: Z's grip on a body of light (the Admiral) leaves `ab_snuff` for 3 s; he counts as solid for everyone (a status with `snuff: true`, read in admiral.js). Ordinary enemies already cannot act while gripped. **The price**: you deal and take 10% more (`deal` and `hurt`).

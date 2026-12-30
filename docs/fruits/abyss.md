# Yami Yami no Mi (id `abyss`)

**Files:** `fruit-abyss.js`, `tools/test_abyss.js`. Number 19 in `fruits.js`.
**State:** basic attack approved by Nick; Z (Void Grip) approved; X (Event Horizon) approved; C (Supernova) approved; passives built. Finished; drops in the normal game like the other fruits (Nick, 2026-12-26).

Called the Yami Yami no Mi (Nick); its look and move names are our own. Black with the feel of a black hole, a purple shine round its edge, everything running inward (Nick).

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

## Awakening (Nick 2026-12-30)
- Form key at full mastery: 20 s awake, then 60 s of rest. All three moves change.
- Z, **Black Tide** (look picked by Nick: "Grasping wave"): 420 damage, 40 stamina, 120 stagger, 12 s. A wave of dark with hands rolls 250 px, takes everyone 52 px to each side, carries them along (never the Admiral) and breaks (86 px). 60% of the damage on being taken, 50% when it breaks. Drawings: `fx/abyss-tide.png` (5 rising, 16 rolling, 7 breaking; one connected body, solid black inside with nothing moving in it, Nick), painted by `tools/make_tide.py`. Test: `tools/test_abyss_awake.js`.
- X, **Fang Crown** (look picked by Nick: "Fang crown"): 560 damage, 42 stamina, 140 stagger, 13 s. A hole (132 x 66 px) opens on a locked enemy or ahead, a crown of fangs rises round it and shuts after 1.8 s. 15% on stepping in (dragged up to 80 px, never the Admiral), 85% when the jaws shut, which toss them. Drawings: `fx/abyss-crown.png` (8 rising, 16 standing, 6 closing, 7 sinking), painted by `tools/make_crown.py`.
- C, **Black Sun** (look picked by Nick: "Black sun"): 750 damage, 60 stamina, 130 stagger, 60 s. A sun of darkness grows over the middle of the island (elsewhere 90 px ahead, 330 px reach), the view draws back to the whole island, slabs of ground tear off into it and everyone is pulled toward it and lifted (never the Admiral). It then swallows the whole screen in black, and in the dark splits with light and explodes violently, with more blasts all over the island (Nick). 20% on being taken, 80% on the explosion, 4.1 s after the sun appears. Its name crosses the screen as "burakku san" in big Japanese lettering. Drawings: `fx/abyss-sun.png` (`tools/make_sun.py`), `fx/black-sun.png` (`tools/make_dark_name.py`).

# Tori Tori no Mi, Model: Phoenix

**Files:** `fruit-tori.js`. Number 20 in `fruits.js`. Finished: drops in the normal game, as rare as the others.

Asked by Nick 2026-12-26: Marco's fruit. Support and healing.

## Plan (approved by Nick 2026-12-26)
- M1: two talon kicks, a wing sweep, a double-talon slam. Holding a weapon, every 4th hit throws a crescent of blue fire.
- Z, Phoenix Brand: leap and two-footed talon dive. 200 damage, 7 s.
- X, Phoenix Pyreapple: swirling wings rain blue flames. Pushes enemies (100 damage), heals the pirate 25% and friends 18% of max health over 4 s. 45 s.
- C, Blue Transmigration Flame (combo, Nick asked 19:08Z): 0.45 s wind-up, 2.1 s rush of eleven blows (two talon kicks, two wing cuts, a launcher, a four-kick flurry, crossed wings, a turning heel slam), 0.55 s recovery. 420 damage in all, the slam reaches 80 px, 22 s cooldown. Small movable enemies are held and lifted (status tori_rush, under 2 s); captains and bosses are not.
- G, Hybrid form: wings for 15 s, 45 s cooldown. Hover, cross water, 15% faster, longer wing strikes.
- Passives: 15% of every hit taken heals back over 4 s. Poison wears off twice as fast.
- No coming back from death. Healing never adds flasks.

Canon: the blue flames, Phoenix Brand, Phoenix Pyreapple, the hybrid form. Blue Transmigration Flame is from the Pirate Warriors games. Made up: the M1 combo, the passive rules, all numbers, the push on X, the speed in hybrid.

Each move is shown to Nick as a film before the next.

## Built
- M1 (bare hands): kick, rising kick, wing sweep, double talon drop. With a weapon the fourth blow throws a crescent (55% of the blow, 130 px).
- Nick 2026-12-26: the bare-handed blows play at half the speed first built (the crescent flies at half speed too).
- Z, Phoenix Brand (second version): 0.65 s where the arms turn into wings and the legs into bird legs, then a 0.85 s leap of up to 190 px onto the enemy in front (or 130 px ahead), a whole giant phoenix in the middle of the dive, 0.7 s recovery. Lands in a 58 px circle, 200 damage, knockback 190, unhittable while diving, 7 s. Stops at walls and obstacles. Art in fruit-tori-art.js.
- X, Phoenix Pyreapple: 0.55 s wind-up, then 1.3 s spinning in the air while 90 flame drops fall around him. 100 damage and a strong push to enemies within 120 px, heals 25% of max health over 4 s (friends within 120 px get 17.5% through the game's own heal message), 45 s cooldown.
- C, Blue Transmigration Flame (combo, Nick asked 19:08Z): 0.45 s wind-up, 2.1 s rush of eleven blows (two talon kicks, two wing cuts, a launcher, a four-kick flurry, crossed wings, a turning heel slam), 0.55 s recovery. 420 damage in all, the slam reaches 80 px, 22 s cooldown. Small movable enemies are held and lifted (status tori_rush, under 2 s); captains and bosses are not.

C legs: the pirate's own legs with knees, under a thin see-through coat of blue fire with small talons; each foot follows its own smooth path (FEET in fruit-tori.js).
C wings: they bend as they beat (shoulder leads, elbow and hand follow), half fold on the way up and the feathers trail (flap in hybrid).
- G, Hybrid form (built): 15 s, 45 s cooldown counted from when it ends. Hover, walks over water, speed x1.15, bare-handed wing blows (3rd and 4th) and the weapon crescent reach x1.35. The arms turn into the wings from the shoulder, none of the arm shows; a held weapon is carried at the wing wrist and swings with the wing (Nick 20:16Z). Cannot be closed over water; if time runs out there the form lasts 3 s more, then carries him back to the last dry ground.
G look (Nick 20:25Z): wings, leg coat and talons are living blue flame with yellow burning inside (Nick 20:31Z) (flameWing and tongue in fruit-tori-art.js), not feathers. Z, X and C unchanged.
G wings and leg coat are solid (not see-through) in muted blues and golds (Nick 20:34Z).
G side view (Nick 20:38Z): both wings sweep back, the far one higher and smaller, the near one over the body; they come forward in a blow.
G blows (Nick 20:40Z): low crescent, back flip with a rising crescent, whirl with a ring of fire, somersault into an eruption of flame; a flame arc behind weapon blows. Damage and timing unchanged.
G strike effects (Nick 20:43Z): crescents with a white-hot heart and chasing arcs, sparks, stars, shockwaves, an eruption with gold cracks, a burst on each enemy struck. About 3 ms of drawing at its heaviest.
G effects use the wings' own blues and golds (Nick 20:47Z).
G fourth blow (Nick 20:55Z): no effects at all, not even a crack.

G wings (Nick 22:39Z): about a fifth smaller, in the hover and in every blow.

Passives (built after Nick approved G, 22:41Z): 15% of the health a blow took grows back over 4 s; poison runs out twice as fast (same damage per second, so half in all); death clears what was still to heal; flasks are untouched. An aura of fire wraps the whole body while a wound closes (Nick 22:55Z: around the player, not on the floor), seen by friends through `pack` (second number). Filmed with real enemy blows: 4 x 18 taken, 10.8 healed; 8 s of poison ended after 4 s.

## Checked before publishing (2026-12-27)

- `tools/test_tori.js`: 53 passed, 0 failed, two players included (needs the npm package `peer`, `PEER_DIR=...`).
- `test_fruits.js compare` against main: every other fruit identical. `online` against main: two "did it hurt" flags differed (Leopard M1, Seiryu Z and X), the known unsteady ones.
- Kit drawing time per frame in headless Chromium (no graphics card): C, the form and the healing fire under 6 ms. Z averages 4.8 ms but its dive peaks at 14 to 22 ms, over the 16.7 ms limit in the worst frames. X peaks at 10.5 ms.
- Not tried by hand on a real computer.

Colours and flames (Nick 2026-12-27 09:37Z): every move, the two healing auras and the great bird of Z now use the hybrid form's muted blues with yellow inside, its flame wings, coat, talons and cuts. Nothing is see-through any more (this replaces the pale X and C). Damage and timing unchanged. Draw time: Z 17.7 ms and X 16 ms in the worst frames, headless.

See-through (Nick 2026-12-27 10:03Z): all the fire is drawn at 0.7, each shape on one sheet so coats do not pile up solid. The pirate, the weapon and the impact frames stay solid. Drop in the normal game turned on 10:05Z (coordinator's pick, easy to change).

## Awakening (2026-12-30: all three moves built)
- Hold the form key 0.6 s at full Phoenix mastery (a tap stays the Hybrid Form). 20 s awake with the wings out all the while, then 60 s of rest.
- Z, Flame Comet (Nick picked this look): 0.75 s gathering, a leap, then the pirate is a comet of blue fire that falls up to 250 px away (180 ahead with no target). 420 damage in a 130 px ring, strong push, 9 s. Art painted by tools/make_comet.py (fx/tori-comet.png, fx/tori-burst.png). Never a whole phoenix at the end.
- X, Fire Pillar (Nick picked this look): 0.7 s gathering, then a twisting column of fire stands round the pirate for 1.6 s. 380 damage and a strong push within 150 px, heals 45% of max health over 4 s (friends within 120 px get 31.5% through the game's own heal message), 45 s. Art painted by tools/make_pillar.py (fx/tori-pillar.png), back and front layers.
- C, Fire Storm (Nick picked "Fire hurricane"): 1.3 s gathering, then the island turns into a spinning storm of fire with a column in its eye for 3 s, which draws in and bursts. 720 damage in all to everything on Dawn Island (four bites of 10%, the burst 60%), 330 px elsewhere, heals 60% of max health over 5 s, 60 s. Code in fruit-tori-storm.js: the fire is painted as it goes (no sheet). Name in Japanese lettering (ファイアストーム, tools/make_storm_name.py, fx/tori-storm-name.png).
- Test: tools/test_tori_awake.js (and `online` with two players).

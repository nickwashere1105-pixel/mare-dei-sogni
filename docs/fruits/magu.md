# Magu Magu no Mi (Akainu)

**Files:** `fruit-magu.js`, `tools/test_magu.js`. **Register with** `fruit:`. Code 15. It drops in the normal game, rarity epic (Nick, 2026-12-26 20:16Z).

**Identity:** magma. The heaviest damage and burns, slow to start, little mobility.

**Plan (Nick's yes, 2026-12-26):** M1 of magma punches with a swollen fist slam last; right click Meigo (molten palm lunge that bursts inside); Z Chitei Funka (was Dai Funka; renamed 2026-12-26 when Nick gave that name to the new X) (giant fist that breaks into lava rocks); X Dai Funka (a dashing magma punch; Nick 2026-12-26 replaced the Inugami Guren hound with it); C Ryusei Kazan (at Nick's word 2026-12-26: a mass of lava thrown into the sky that comes back as a meteor shower); passives: every 10 s one ordinary enemy's hit passes through, and whoever hits you up close is burned.

**Status:** one move at a time, each shown to Nick. M1 approved (two punches 0.85 and 0.95, uppercut 1.1, slam 1.6; burns 6, 6, 7 and 10 a second). Right click Meigo built (lunge up to 64, 0.7 going in, 1.7 from inside 0.3 s later, 24 stamina; burns 8 then 12), approved. Z Chitei Funka (was Dai Funka; renamed 2026-12-26 when Nick gave that name to the new X): Nick replaced the flying fist (crouch, touch the earth, it melts, the ground lights up faintly as the magma runs under it to the closest enemies (Nick: no lava seen under way), fists punch up from below). Built: 260 damage each to up to three within 230, 26 stamina, 8 s, stagger 80, weak ones thrown up, approved. X: the hound was built and approved, then Nick asked for a punch with crazy effects instead. Dai Funka built (dash up to 130, one punch, a fist three men tall and a cone of magma 200 long out of their back, 280 damage to all in it, 32 stamina, 13 s, stagger 100, burns 14 a second), shown to Nick, waiting. C Ryusei Kazan built (the sky darkens, 22 small meteors over a ring of 110, at most 4 hurt one enemy at 62.5 each, then a giant one for 250 within 105; 44 stamina, 22 s, burns 14 a second; frame time about 7 ms typical, 12 worst of 16.7), approved. Passives built (magma body: every 10 s a `weak` enemy's blow goes through, not while guarding; whoever hits from within 56 catches fire, 9 a second for 2.5 s), approved. Finished: `tools/test_magu.js` 53 checks, two players included (`PEER_DIR` with the npm package `peer`). Full film mockups/magu/magma-full.mp4. Still `off` for the 2026-12-26 publish.

2026-12-26, after publish PR 79: the X punch and a bigger C (ring 170, 36 meteors, giant one hurts within 160; damage unchanged) are on the branch, not live, waiting for Nick. Frame time headless: C 9 ms typical / 19 worst, X 5 / about 20.

Same day 19:58Z, Nick: cooler punch, bigger shower. Punch: rocks and fire columns while winding up, a chain of geysers and a volcano at the far end after. Shower: ring 250, 56 meteors, giant r 68, two circles of eruptions round it (look only; it hurts within 220). Repeated magma shapes are painted once and kept (`kept`); headless frame time C 6 ms typical / 19 worst, X 7 / 20.

20:07Z: Nick approved the big meteor shower. Dai Funka again ("make it cooler"): black armament fist with crimson lightning, ground fissures, red sky, the view draws back 1.4 times (`zoom`, Dawn Island only). Shown to Nick, waiting. Headless frame time 8 ms typical, about 25 worst.

20:15Z: Dai Funka approved (no fireball on the volcano). 20:16Z: drop turned on; not published yet.

## Awakening (being built one move at a time, Nick 2026-12-30)
- Form key at full mastery: 20 s awake, then 60 s of rest. Z changes; X and C stay as they are until their awakened moves are built.
- Z, **Splitting Earth** (look picked by Nick): 420 damage, 40 stamina, 120 stagger, 12 s. The ground splits 262 px ahead, takes everyone 36 px to each side (55% of the damage), lava bursts up in turn and a great geyser ends it (86 px, 55%). Fountains, rocks, smoke and lava lumps: `fx/magu-fissure.png`, painted by `tools/make_fissure.py`. The lava river and lakes are worked out in the game, dot by dot (`ground()` in `fruit-magu.js`). Test: `tools/test_magu_awake.js`.
- **Not to be published until all three awakened moves are built.**

### X awake: Volcanic Eruptions (Nick's own description)
Up to 5 volcanoes push up under the closest enemies (spread 150 px apart, within 300), erupt one after another and throw lumps of magma high into the sky that rain back down; enemies no volcano reaches get the rain aimed at them. Damage shares: rising .3, eruption .4, each falling lump .1 (at most 3 per enemy). The ground cracks open round and between them (`cracks()` in fruit-magu.js), heaved turf slabs ring each foot, with dust rings, crater light, ash and violet volcanic lightning. Cones are row 6 of fx/magu-fissure.png (`volcano()` in tools/make_fissure.py, a height field). The caster sends the volcano spots in `c.l`, so a friend sees the same ones.

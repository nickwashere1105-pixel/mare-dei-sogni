# Hana Hana no Mi (Nico Robin)

**Files:** `fruit-hana.js`, `fruit-hana-art.js`, `tools/test_hana.js`. **Registered with** `fruit:`. Finished; drops in the normal game like Ope and Ice (Nick).

**Identity:** limbs that bloom anywhere in sight. Precise control at a distance.

**The arms are Nick's own sprite sheets**, cut out, shrunk and recoloured to the pirate's skin at run time. Change the pictures, not the code, to change their look. Petals are from the same sheets.

| Move | What it does |
|---|---|
| M1 | Four blows: an arm that strikes upwards, one that stands up and snaps forward, a long one from behind the enemy, two big ones that close and knock back |
| Right click | A pillar of braided arms under the enemy, one slow heavy blow |
| Z Seis Fleur: Clutch (200, 7 s) | Six arms hold one enemy in sight (reach 200), then wrench. Captains break out sooner, a boss only loses posture. Nothing is spent with nobody in sight |
| X Gigante Fleur (280, 12 s) | A giant arm falls on the one aimed at and on everything along its length |
| C Mil Fleur (420, 21 s) | A field of arms: four small blows, half speed for those inside, then one great blow |
| Passive | Blows from behind hurt 15% less (a few petals show it, on your own screen only) |

Works bare-handed and with whatever weapon is held; Tab gives M1 and right click back to the weapon.

## Awakening

Form key, needs full Flower mastery. Lasts 20 s, then 60 s wait. Friends see it through the third value of `pack`.
Test: `node tools/test_hana_awake.js` and `... online` (needs `PEER_DIR`).

### Z, Treinta Fleur: Slap Storm (the look Nick picked)
Arms from Nick's sheets (with a deep rose edge) bloom round everyone in a patch ahead, draw back and lunge in from all sides ten times over, then two long arms clap shut on each. ### X, Cien Fleur: Wing (the look Nick picked)
Two great wings put together from the arm pictures (deep rose edge) grow from the back, beat forward three times (the third the hardest) with gusts and petals, and fold away. Everyone within 230 px in a wide front is struck.

C, Hana Mankai: one colossal flower of arms opens over the whole island, strikes it with six small blows while great arms reach out of the petals, draws shut and bursts into petals that swallow the screen. It hits everything on Dawn Island (430 px elsewhere). Its name is fx/hana-bloom.png, made by tools/make_bloom.py.

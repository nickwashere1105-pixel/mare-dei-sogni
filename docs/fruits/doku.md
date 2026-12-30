# Doku Doku no Mi (Magellan)

**Files:** `fruit-doku.js`, `tools/test_doku.js`. **Registered with** `fruit:`. Finished and approved by Nick 2026-12-26; `off` removed, so it drops in the normal game, as rare as the others. Network code 14.

**Identity:** venom. Damage over time and area denial: punishes whoever stays close or stands in the same place.

**Built**
- M1, Venom Claws (bare hands): two raking swipes, a rising claw, both palms (a gush with a venom skull). With a weapon, the weapon's own combo soaked in venom. Every blow poisons: 12% of the blow (at least 3) a second for 4 s, not stacking. The Admiral is poisoned too (Nick), through his own damage rules, so poison cannot pass a phase gate.
- Z, Hydra (approved): one venom dragon pours out of the arm, in the liquid style of Nick's examples (own pixels). 200 damage, poisons, 7 s.
- X, Chloro Ball: thrown about 190 px; bursts on the first enemy, wall or at the end (120 damage, 46 px). The cloud stays 5 s, 52 px round, hits every 0.7 s and poisons. 12 s. In two-player, each screen works out where the ball bursts.
- C, Venom Demon, Hell's Judgment: a demon grows out of a pillar of venom behind the pirate and strikes the ground (Nick's own sprite, 18 frames in doku-demon.png, drawn pixel for pixel after CHUNK.whole through the fruit's `fine` hook; about 1.2 s after the press). Venom floods 170 px round; whoever it reaches is hit once (280) and stands in a column; the ground hurts until 4.9 s (30 every 0.7 s). 22 s, 44 stamina.

**Plan Nick approved (2026-12-26), one move at a time, each shown first**
- Z, Hydra: a huge venom dragon lunges forward.
- X, Chloro Ball: a thrown ball bursts into a lingering poison cloud.
- C, Venom Demon, Hell's Judgment: a giant demon rises behind you and floods the ground with venom.
- Passives: poison cannot hurt you; enemies who stand close are poisoned (built: within 40 px for 0.6 s, then every 1 s a blow of 3 and venom of 6 a second for 2 s; a stronger venom on them stays; fumes round your feet show the reach).

**Shared changes on this branch:** `W.drain` (damage with no blow) and the eating message for a fruit with no moves yet (`game.js`), code 14 (`fruits.js`), script tag (`game.html`).


## Awakening (the form key at full Venom mastery: 20 s awake, then 60 s of rest)
Nick picked each look from three stills (2026-12-30): venom effects with no animals (the demon of C is the one exception, asked for by Nick), liquid lit as a real body.
- Z, Doku Boshi: a venom meteor wound together over the nearest enemy ahead (260 px, else 140 px ahead) and dropped; splash crown, then a lake that eats whoever lies in it. 420 damage (72% on landing, the rest in 5 ticks), 14 s.
- X, Doku Tsunami: a wave rears up in front, rolls 330 px along the aim and crashes, leaving puddles. Drawn side on, from the front or from behind by direction. 460 damage (80% as it passes), 16 s.
- C, Doku Kyojin: the demon of the unawakened third move (`doku-demon.png`, Nick's picture), as big as the island. Venom floods out from the caster, the demon stands up out of the middle of it and slams down three times; its name appears in katakana and the camera draws back (2.5) on Dawn Island. Elsewhere a smaller one, no zoom. 760 damage (25% as the flood arrives, then 25% a blow), 60 s. Nick replaced an earlier thorn field with it.
- Damage is dealt by the caster's screen; friends receive the cast and draw the same thing (the meteor's target travels in `c.tx, c.ty`).
- Pictures: `python3 tools/make_venom.py` paints `fx/doku-*.png` (needs numpy, pillow, scipy; downloads the name's font once). Test: `tools/test_doku_awake.js` (and `online`).

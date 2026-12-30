# Jiki Jiki no Mi (Eustass Kid)

**Files:** `fruit-jiki.js` (and `fruit-jiki-art.js` if needed), `tools/test_jiki.js`. **Register with** `fruit:`, Finished: it drops in the normal game like the other fruits of its rarity (epic).
**Waits for:** the shared fruit change. **Needs:** nothing else.

**Identity:** magnetism. Gathers metal and builds with it. Strong at mid range and against armed enemies, slow to set up, weak when rushed with nothing gathered.
**To design:** M1 with metal fists or a swung construct; Z a thrown or repelled metal volley; X Punk Gibson (a great metal arm); C Damned Punk (the metal cannon); a passive about metal around you (crates, weapons, rubble: `W.obstacles()`, `W.smash`).
**Must not be:** random objects floating over the head. The metal visibly comes from somewhere, assembles, strikes, falls apart and ends.
**Watch:** many pieces cost frames: paint them into one `ImageData`, cap the count.

## Built (fruit-jiki.js, test: tools/test_jiki.js)
- M1: loose scrap on the fists or beside the weapon, heavier fourth blow.
- Z Repel: a fan of thrown metal that pushes back.
- X Punk Gibson: a dark gunmetal arm that swipes across and carries weak enemies with it.
- C Damned Punk: a blaster clamped on the arm, one straight ray that bites six times (460 in all, 22 s).
- Passive, scrap armour: up to 5 pieces, hovering in a ring behind the pirate, from crates, barrels, stacks and armed enemies. Each takes 3% off a hit and adds 2% to Z, X and C. A hit that is not parried or blocked knocks one off; unused plates drop after 25 s.
- Not yet tested: the friend's view online.

## Awakening (Magnet mastery max: the form key)
20 s awake, then 60 s of rest, as the Ice. Built one move at a time. Test: `node tools/test_jiki_awake.js` and `... online`.
- Z, Assign (Nick's pick "Scrap ball"): the enemy turns magnetic, scrap flies in, shuts into one ball round them (and anyone within 44), draws in and bursts. 440 damage, 40 stamina, 12 s. A boss is never held. Approved.
- X, Punk Corna Dio (Nick's pick "Scrap bull"): a great bull builds in front of you (0.7 s), paws, charges up to 190 px through everyone in a 104 px lane and bursts (95 px). 620 damage split 65% charge, 35% burst, 46 stamina, 16 s. The camera pulls back to 1.35. Approved.
- C, Punk Rotten (Nick's own picture): every bit of iron builds a spiked skull with a gold halo and two spiked wheel fists over the island; twelve alternating punches, then both fists land at once; the name in big katakana. 900 damage over 800 px round the caster (10% pin, 4% a punch, the rest at the end), 60 stamina, 60 s. A boss is never held. Camera pulls back to 2.7. Art (modelled in 3D after Nick's pictures, flat pixel shading at the ground's pixel size): every part is a separate piece of junk that flies in and later drops off; fx/jiki-rotten-parts.png + .json and jiki-rotten-name.png, painted by tools/make_rotten.py. It moves: pieces spiral in, the drums, cog, hoop and ship wheel turn (hubs in the .json), punches wind back, whip in an arc and squash on landing, the head sways and nods into each blow. Film shown, waiting.
- Checked by tools/test_jiki_awake.js, alone and with two players.

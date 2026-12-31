# Uma Uma no Mi, Model: Bakotsu (Nusjuro's skeleton horse)

**Files:** `fruit-bakotsu.js`, `tools/test_bakotsu.js`. Number 18 in `fruits.js`. Being built: `off: true` (Test Chest only).

Canon (manga chapter 1110): a skeleton horse and a half-human form, great speed, what he cuts freezes. The manga has not called it a Devil Fruit and names none of its attacks: the fruit's name and every move name here are ours. It replaced the Kirin asked earlier (Nick, 2026-12-26).

## Plan (approved by Nick, 2026-12-26)
- M1: two hoof blows, a rearing kick and a freezing hand cut. With a weapon, its own swings trail cold.
- Z, Grave Cut: a flash past one enemy; a beat later the cut freezes.
- X, Bone Gallop: gallop through a crowd cutting everyone, then they all freeze at once.
- C first build, Underworld Stampede (the giant skeleton horse), was dropped by Nick ("don't use the horse for now", 2026-12-26); the code is in commit 04c0788.
- C now, Thousand Graves (Nick: a mix of the giant frost slash and the hundred cuts, "big as hell"; 480 damage, 46 stamina, 22 s): 26 fast flashes across an ellipse 300 px to each side (most of the screen), then from where they started the pirate raises a great blade and sends a crescent 660 px (200 to each side), made bigger at Nick's request; effects hard-edged and the flashes random each cast (the friend is sent the number in pack[3]). Every enemy caught is hit once, when all cuts open together, and frozen 1.6 s. Untouchable throughout; the flashes are only drawn, the pirate never moves.
- G, hybrid: the pirate's upper body on the horse's body. Much faster, higher leap, same Z X C, usable from the start.
- Passives: faster after running for a second; 15% more damage to frozen enemies.
- The cold: grey-white frost and pale ghost flames. No crystals, no blue (that is Hie Hie).

Each move is shown to Nick as a film before the next. Freezes last 2 s at most, less on bosses; the Admiral loses posture instead.

## Built
- M1 (bare hands): hoof, hoof, rearing stamp, cold cut. The first three chill (frost only, no slow), the fourth freezes for 0.9 s. With a weapon: the weapon's own blows with a cold trail; every fourth one freezes.
- Z, Grave Cut (230 damage, 24 stamina, 8 s): 0.34 s of gathering, a 0.16 s flash past the locked or nearest enemy (180 reach; 140 with nobody there), untouchable while running. The cut opens 0.42 s after passing and freezes for 1.6 s. One enemy only.
- Nick, 2026-12-26: no horse figure in Grave Cut (the skull, the galloping skeleton and the head in the impact frame were removed). Hoofprints and the trail of ghost fire stay.
- X, Bone Gallop (260 damage, 32 stamina, 13 s): 0.4 s of hoofbeats, then from one enemy to the next (up to 6 within 200; 0.11 s each; 160 straight ahead with nobody there), untouchable while running. 0.46 s after the last, every cut opens together and freezes for 1.6 s. No horse figure. Grave Cut approved by Nick 2026-12-26.
- X approved by Nick ("sick", 2026-12-26).
- C, Underworld Stampede (480 damage, 46 stamina, 22 s): 0.75 s in which bones fly in and the pirate rises as the giant skeleton horse, then a 0.9 s charge of 290 px (44 to each side), untouchable, freezing for 1.6 s. The horse is drawn from the side only (turned left or right).
- Nick on that film: "remove the last big slash, make it cooler". The crescent and its frozen road are gone: after the flashes comes 0.65 s of silence (blade sheathed, cuts lighting one by one), a click, then every cut opens in turn and parts down the middle while the screen splits along the three longest and slides. Only the flashed ground is hit now.
- C approved by Nick ("this is good too", 2026-12-26).
- Passives built: after 1 s of running, +15% speed until you stop (hoofprints and torn air); +15% damage to enemies held by this fruit's freeze (a sharp burst shows it). Bosses are never held, so the second does not work on them.
- G (Nick: "the lower part of the body becomes the lower part of a skeletal horse with red hairs on the back"): toggles, free, 0.5 s cooldown; upper body is the pirate, lower a skeleton horse with a red mane and tail; 30% faster (on top of the running passive), and the dodge is a leap about 43 px high. Z, X and C work in it. The horse is drawn side on only. Friend view: form in pack[4].
- Nick: legs in the same direction, calmer hair. All four legs are now fixed-length, bend the same way (back) and trot forward; mane and tail are smooth slow ribbons; the rider always faces the way the horse does. Nick also wants new moves for this form (not built, being planned).
- Half-horse moves (Nick picked "Mounted swordsman"): on horseback Z, X, C change: Z passing slash, X zigzag cutting run, C leap and falling cut. One at a time, each shown. Built: Z, Passing Slash (230 damage, 24 stamina, 8 s, shares Z's cooldown): 0.4 s gather, 0.36 s charge of 230 px, everyone within 42 px of the line cut, all opening 0.42 s later. X and C still do the foot versions.
- Nick on Passing Slash: a katana, iai style, out and back in, cooler. Now: 0.55 s with the hand on the hilt, a flash and one huge arc as it leaves the sheath, the 230 px charge, the blade held, then slid home over 0.36 s; the cuts open on its click (mv.done). Recovery 0.85 s. The katana is drawn by the move whatever weapon is held, and the held weapon is hidden meanwhile (Nick asked for a katana; the other fruit moves still bring no weapon).
- Nick: "remove the katana tho". The drawn katana and sheath are gone and the held weapon shows again; the iai timing, arc, charge and click stay.
- Nick: "make the hair of the horse better". Mane and tail are now separate pointed locks (dark edge, two reds, a lit line), swaying slowly and streaming when moving.
- Nick: "remove the hair". The horse has no mane or tail now: bare bones only.
- Nick: "the legs should move when the horse moves". They stood still while the horse charged (Passing Slash), because movement that fast was ignored. Now they gallop during any charge.
- Nick: "remove the horse effect from m1s" and make the running passive less visible. M1 bare-handed: cold speed lines and a sharp burst, the third a ground slam (no foreleg, horse head or horseshoe). Running: one small faint print and one thin line.
- Mounted X, Zigzag Run (design picked by Nick: "Mounted swordsman"): four hard turns, 312 px ahead, everyone passed is cut and frozen on the spot, the whole zigzag flashes at the end. 260 damage, 32 stamina, 13 s. Friend view reads the path from where the rider has been (not yet checked online).
- Nick: "this is too basic, i want something crazy cool", picked "Six riders cross". Replaces Zigzag Run: the rider splits into six on a ring (170 px) round the aimed enemy, they cross one after another in a star, stillness, then black-and-white frames, the screen shatters and everyone in the ring takes 260 at once; the six fly back into one where he started. Friend view: spot in pack[1],[2] (not checked online).
- Nick: "make it cooler, it needs to feel like it is fast as fuck with a bunch of vfx". Now 24 crossings, each sooner than the last, rings and sparks at each launch, a growing knot of lightning in the middle, speed lines in from the screen edges, two white blinks, and a light pillar with shock rings at the end. In headless Chromium it held 60 fps (one 33 ms frame).
- Nick: "bigger move". The ring is now 300 px (was 170), so it covers the screen and catches enemies in that whole area; a last cut by one rider three times the size tears across the screen before it all opens; the pillar and rings are far larger. Damage unchanged (260). Headless: 60 fps, one 33 ms frame.
- Mounted C, World Split (Nick picked "World split" over comet fall and sky rain): the horse leaps, hangs, one swing, the screen parts into two halves that slide apart over ghost fire, and it closes as the hooves land, hitting everything on screen (340 x 210 px around the rider) for 480. 46 stamina, 22 s. Headless: 60 fps. Friend view not checked online.
- Nick: "make the main cut slicker, not that detailed, the cuts coming afterwards should be crazy". The parting is now a clean dark gap with one line of light; after it shuts, 56 cuts come ever faster over 0.85 s, a beat, then all open at once and the damage lands. Mounted Z test pins enemies (it failed when they wandered).
- Nick: "thinner main cut". The parting and the swing arc are about a third as wide.
- 2026-12-26 finished: all moves approved by Nick. Two-browser check (guest does each move, host sees damage, move and form) passes in tools/test_bakotsu.js (96/96 with PEER_DIR). Full film: bakotsu-full.mp4. The fruit is still `off` (Test Chest only).
- 2026-12-26 22:50Z: Nick chose "Publish, drops in game". `off` removed: rare drop like the others.

## Awakening
- G: two legs, then the horse; G again on horseback awakens it (full Bakotsu mastery): 20 s, then 60 s of rest. G while awake ends it and returns to two legs. Ghost fire pours off the horse.
- Z, Storm of Cuts (Nick picked it from three stills, 2026-12-30): a 300 px charge, cuts opening behind ever faster, then one great slash along the whole way at 1.2 s; everyone within 90 px of the line takes 420 and is frozen. 32 stamina, 14 s.
- X, Hoof Quake (Nick picked it): the horse rears and stamps; splits run 275 px all around (made 25% bigger at Nick's request) with ghost fire erupting along them, a second stamp at 0.55 s, the great eruption at 1.15 s. A first bite (20%) as the split reaches each enemy, the rest of 460 at the eruption, frozen. 38 stamina, 16 s.
- C, Thousand Cuts (Nick picked it): island-sized, camera drawn back to 2.5 on Dawn Island (a smaller patch elsewhere). Ghost fire all over, four giant straight cuts one at a time (black tear in the air, crawling lightning, sparks, a cross of light) that leave glowing crevices in the ground, then 150 straight cuts ever faster, a silence while they go white, two great slashes at 2.35 s, then everything parts. 25% as the cuts reach each enemy, the rest of 780 at the end, frozen. 60 stamina, 60 s. Name sheet: `python3 tools/make_bakotsu_name.py`.

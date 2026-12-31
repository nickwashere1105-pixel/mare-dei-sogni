# Ya Ya no Mi (arrows, an original fruit)

**Files:** `fruit-ya.js`, `tools/test_ya.js`. Number 17. **Register with** `fruit:`. Finished: it drops in the normal game like the other fruits of its rarity (epic).

**Identity:** arrows that grow out of the body. Mid range, control; weak up close against fast enemies while drawing.
**Plan (every move approved by Nick):** M1; Z Snare Shaft (wrap and squeeze); X Turnabout (giant arrow that sends shots back and shoves); C Thousand Fletchings (marked ground, arrow rain, one great arrow); passives: a shot now and then bends away, a bound enemy takes a bit more from the next arrow.

## Built
- Look (Nick, 2026-12-26): each arrow is a long flat white band with a triangle at its end, out of the ground at the feet. They bend and turn: each leaves to one side and at every corner turns toward the nearest enemy ahead.
- M1 bare hands: dart, dart, thick arrow point-blank, great bolt that pierces. With a weapon: its own blows, every fourth looses an arrow (60% of the blow).
- Z Snare Shaft: the arrow winds round the enemy, holds, squeezes three times (210 in all, 7 s, 22 stamina). Strong enemies are held less; the Admiral is never held.
- X Turnabout: a giant arrow swings round to the front and drives forward (180, shoves, 12 s, 30 stamina); blows and shots from the front are turned away, far shots go back as an arrow.
- C Thousand Fletchings (Nick: random and with strong effects; the fall is different at every cast): arrows climb from the feet, marks show the ground, four volleys and a great arrow (440 in all, radius 92, 22 s, 45 stamina).
- Passives: Bent Flight (every 8 s a blow from 80+ px bends away); Marked Prey (the enemy held by Snare Shaft takes 15% more from the next arrow).
- Checked: tools/test_ya.js, a two-player room (guest hits, host sees every move), frame time in the rain (worst 11.5 ms). Nick approved it for the normal game, 2026-12-26.

## Awakening (Z, X and C built; full mastery, the G key, 20 s awake, 60 s rest)
At full Arrow mastery, the G key: 20 s awake, 60 s wait. C is the ordinary one until its own is built.
- Z, Arrow Network (Nick, 2026-12-30: "a network of arrows throughout the battlefield, controlling the movement and direction of anyone caught on them"): three rings of arrows (62, 128, 196) joined by more, for 5 s. Whoever touches one is carried along it (status `ya_net`; captains at under half speed, the greatest only lose posture). 90 when caught, then 40 every 0.9 s. Cooldown 14, stamina 40. Travels to friends in `pack`.
- X, Giant Arrow Limbs (Nick, 2026-12-30: "covers the arms and legs with multiple layers of enormous arrow constructs. unleashes a relentless combination of punches, kicks, piercing strikes and projectile launches", then: cooler gauntlets and boots that fit the character, a cooler combo with great effects). Layered arrow armour (Nick's pick of three looks): arrow plates laid over one another, small on the hands and feet at rest (`WORN`), great ones as they strike (`MODELS`, lit and painted on the 2 x 2 grid, cached by angle and size), carried out on a chain of arrow plates, with arrows bursting off each hit. Punches, a kick, a drill (bites three times), a flurry, then both fists as one with a full-screen impact frame and five great arrows. 50 a punch times the share in `COMBO`. Cooldown 18, stamina 55. Friends draw it from the move clip.
- Tests: `tools/test_ya_awake.js`, `tools/test_ya_awake_online.js`.
- C, Arrow Armageddon (アローアルマゲドン; Nick, 2026-12-30: "creates gigantic arrows across the sky above an entire island and rains them down with tremendous force. The bombardment destroys settlements, pierces mountains and devastates the island before a colossal final arrow strikes its centre"). The pirate is held for the 1.2 s wind-up, then free. 28 great arrows (`DROPS`) hang over the island and fall one by one with a small rain round them; five waves of 90 to everybody in reach, then the colossal arrow (300) at 4.5 s, whose blast breaks the others off. Craters and splits are drawn only, the island is not changed. On Dawn Island it lies over the island's middle and the camera pulls back (`zoom` hook); elsewhere it is round the caster, 430 px, walls in the way. Stamina 60, cooldown 60, bosses only lose balance. Name: fx/ya-armageddon.png (tools/make_ya_letters.js).
- A friend is sent at most eight numbers (game.js cuts `fk`): 0-3 the ordinary C and bent shots, 4 awake, 5-6 the network (centre in one number, age), 7 the age of the bombardment.
- Every flying arrow of the awakening is a plain white one, a rectangle with a triangle on its end, like the basic ones (Nick, 2026-12-30): `PALE` / `FLIES` in fruit-ya.js. The X armour stays black.

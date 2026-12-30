# Hie Hie no Mi (Aokiji)

**Files:** `fruit-hie.js`, `tools/test_hie.js`. **Registered with** `fruit:`, drops like the other fruits.

**Identity:** ice. Control first, damage second; can cross water; weak to being rushed during long casts.

**Built**
- M1: with bare hands, four ice punches (the last breaks the ice). With a weapon, the weapon's own combo with ice on it. The ice keeps one size and has a dark blue outline.
- Z, Ice Block: Partisan: three ice spears, 70 base damage each, 7 s, 22 stamina, 210 px reach. They slow to 55% for 3 s and never freeze.

- X, Ice Time: frost runs to one enemy (140 px) and ice closes round them in steps, then cracks. 160 base damage, 12 s, 30 stamina. Holds 2 s (strong enemies 55%), never a boss.
- C, Ice Age (waiting for Nick's yes): the ground freezes all round you (150 px), rings of ice rise and everyone reached is frozen. Impact frames, the whole screen freezes (looks only), blizzard, great shatter. 360 base damage, 21 s, 45 stamina. Holds 2 s (strong enemies 55%), never a boss.

**To build, shown to Nick first**
- Passives: the sea freezes under your feet (walk on water, with `floor`); enemies within 40 px move 15% slower (`hie_frost`).

**Freezing:** visible steps (frost, ice climbing, solid, cracking), never a sudden blue enemy. A freeze is a `hold`.
**Old version** (`a976371`): use it only for ideas.

## Awakening (Ice mastery 4: hold the form key)

20 s awake, then 60 s of rest. Z X C change while awake (`fruit-hie.js`, `awake: [beak, capsule, world]`); normal Ice Age and the rest stay as they were.

- Z, Ice Block: Pheasant Beak: a great hawk of ice flies through everyone ahead and bursts.
- X, Ice Time Capsule: seals those it reaches in one crystal, then bursts.
- C, Frozen World (750, 60 s wait, so once per awakening): the sea and land freeze, an island-sized ice mountain bursts up and shatters. On Dawn Island it reaches the whole island and the view draws back (zoom hook, up to 2.5). Elsewhere it reaches 430 px and the view stays normal.

Tests: `node tools/test_hie_awake.js` and `... online`.

### Frozen World: the name on screen
As the mountain erupts, アイスワールド (Ice World) slams on letter by letter in the style of a Pokémon Mega card, with rays, speed lines, frost lightning, ice shards, rings and snow, and breaks apart at the shatter. The pirate who cast it and pirates within 1000 px see it. The lettering is `fx/ice-world.png` (7 cells of 132x150 game pixels), drawn from Noto Sans JP Black (SIL Open Font Licence). There is no voice line (Nick asked for it to be removed).

The mountain itself is one glacier (the design Nick picked, "Real glacier"): `fx/glacier.png`, painted by `tools/make_glacier.py` and cut into nine upright pieces (`GLACIER` in `fruit-hie.js`) that rise from the ground, hide behind pirates and break apart at the shatter.

# Mare dei Sogni

An unofficial, free One Piece fan game: create your pirate, land on Dawn Island, fight the Marines and find a Devil Fruit, alone or online. One Piece belongs to Eiichiro Oda, Shueisha and Toei Animation; this project is not affiliated with them.

The internal ids (`tide`, `pelt`, `dawn`, `brute`…) are the old names on purpose: saved pirates depend on them.

- `data.js`: every race, homeland, background, profession, fighting style, weapon, gift and look option (add entries here to add content)
- `sprite.js`: procedural pixel character renderer (4 views, idle/walk/attack/guard poses per style) and icons
- `anims.js`: combat animations, one set per fighting style (stance, walk, run, guard, combo, heavy, dodge attack, counter, skill) and the poses of the fruit abilities. Hitboxes read `arc`, `sweep`, `hits` and `radius` from the same clip that is drawn
- `creator.js`: the menu (keyboard + controller navigation, stats, summary, saving)

The finished character is saved in the browser (`localStorage["mds.player"]`).
The old version with islands is in branch `v1-isole`.

## Dawn Island (`game.html`)
- `input.js`: central input (all actions, keyboard/mouse/controller, rebinding saved in `localStorage["mds.controls.v1"]`)
- `combat-data.js`: every movement/combat/enemy number (balance here)
- `game.js`: movement, combat, enemy AI, HUD, menus
- `items.js`: item database, rarity, equip slots, load bands, loot tables, `Inventory` (stacking, equipment, Berry transactions `earn`/`spend`)
- `inventory-ui.js`: Inventory (I) and Equipment (B) screens
- `progression.js`: levels, attribute caps, level cost formula, soft-capped stat formulas and attribute perks (balance here)
- `levelup-ui.js`: Level Up and Character (K) screens; the Training Post on the island opens Level Up

Game progress is saved in `localStorage["mds.save.v1"]` (inventory, equipment, bought attributes, finished quests). Race/background bonuses live in the created pirate and are never re-applied. `mds.save.v1` holds the pirate played last; before another pirate writes over it, it is put aside as `mds.save.v1:<owner>` and taken up again when its owner comes back. There is no button to switch pirates yet. "Start over" removes only the progress of the pirate in play.

## Places
- `places.js`: the rules. `PLACES.add({ id, name, make })` registers an island or a room, `PLACES.door({ … })` a way between two of them (fields and locks are described in the file). `TILES`: what each ground is (walkable, sea, wall, stairs); a second map gives every tile a level, 0-3. Levels only meet on stairs. Bridges cross water and gaps, never ground you can also walk on
- `game.js`, section PLACES: `travel(to, door)` fades out, `setPlace` changes the island, fades in. Dawn Island is the place `dawn`: it is built by the same code as before and only registered. Saves have two new fields, `at` (place and door) and `places` (seen, flags); a save without them starts on Dawn Island
- Online every pirate goes where they want: a door only moves who opens it (see Online co-op)
- `places-test.js`: a bare test room, reachable only with `game.html?test=places`. Not part of the adventure
- `node tools/check_places.js` checks grounds, stairs, doors and locks

## Online
- `net.js`: rooms. The host waits on two roads: direct (WebRTC through the free PeerJS server) and relay (`relay.js`, public MQTT servers over secure WebSocket). A guest tries the direct one, and after 4 seconds, or as soon as it fails, the relay too. The first that answers is kept
- The relay servers are free test services (EMQX, HiveMQ, Mosquitto) with no promise about uptime. All three are tried. Messages are encrypted with a key made from the room code, but the code is short: do not treat it as private. For guaranteed service, use a relay of your own and put its address in `SERVERS`
- `node tools/stamp.js` before every release: it stamps the file names in the pages, so a browser never mixes old and new files

## Speed
How the game keeps 60 pictures a second. Nothing here changes what you see: every step was compared with the old version pixel by pixel.
- Painted in memory first: `sprite.js` has a `Sheet` (one pirate, 48×64 plain numbers), an `Easel` (a whole moving body, as in `neko.js`, `leopard.js` and `dragon.js`: only the part with something on it goes on a canvas, the smallest that holds it) and `PX.pen(ctx)`, which is used like a canvas but collects small opaque squares and round stamps and puts them down together. Use the pen for anything made of many `fillRect`; call `flush()` at the end (`inked` and `aloft` in `game.js` do it for you). Never one `getImageData` per picture
- Painted once: things that never change (palms, crates, soft lights, the fist of the Elephant Gun, the poses of Gear 2) are kept on a `PX.Shelf(n)`. It forgets the oldest half, never everything at once
- Painted ahead: a place has `steps()`, a generator that stops (`yield`) every few milliseconds. `prepare()` in `game.js` runs it while you play. Anything new that takes longer than 3 ms belongs in a step
- The page around the game (bars, buttons, texts) is written only when a value really changes: `write(key, value, how)` in `game.js`
- The clock: the game always moves in steps of 1/60 s. `even()` takes away the rounding of the browser, `between()` draws bodies in the right place on faster screens, `PX.ease(k)` makes a glide last the same time on every screen. In `game.js` a pressed button waits in the time of the game (`p.buffer.age`), so the pause of a hit does not eat it
- Online: `lean()` leaves out every value that is the usual one. A new field needs a usual value of 0, or a line in `ME0`

## The admiral (in progress)
- Done: Stage 1 (inspection), Stage 2 (test zone and tools), first half of Stage 3 (Admiral Kizuna stands, walks, hunts and has five moves)
- `kizuna.js`: Admiral Kizuna, a character by the author of the game: only how she looks. Her frames are the author's own animation sheet, in `kizuna.png`; `CELL` says where each frame is, `POSES` which frames make a pose, `HAND` where the light starts. Also the brushes for light (`rod`, `glint`, `shine`)
- No loading screens: `prepare()` in `game.js` builds and paints the places behind the open doors a few milliseconds per frame while you play, the nearest bridge first, at most three big maps at a time (`steps()` in `sabaody.js` and `rooms.js`, `groundSteps`, `sceneSteps` and `sharedSteps` in `sabaody-art.js`). A door only swaps them in
- `grove13.js`: grove 13, the Abandoned District, where the Admiral arrives, and grove 50, the short road to it from the Tourist District. Both are ordinary sections of Sabaody (`sabaody-data.js`). `GROVE13.DATA` is the arena: `fixed: true` means nothing there can break and no mark stays, in any phase
- `port.js`: the Marine port, the place of the fight: quay, piers, warehouses, containers, signal mirrors, crane. It changes with the phase of the encounter
- `admiral-data.js`: the Admiral of Light in numbers and words: health, gates between the phases, cooldowns, combinations, dialogue, reward. Change the difficulty here
- `admiral.js`: how the fight works. The host runs her mind (`decide`, `WANT`) and one script for each technique (`SCRIPT`), and sends out *strikes*: shapes on the ground with a warning time, that never change once they exist. Every machine checks its own hits. Also the body of light, the scenes (`SCENES`), the messages
- `admiral-view.js`: pictures, warnings, boss bar, scenes on the screen. `admiral-sound.js`: her sounds and three pieces of music, synthesised
- `arena.js`: the Ruined Grove, place `sab-ruins`, and `ARENA.DATA` (centre, radius, gate, start points). `dev: true` keeps it out of the adventure: no door leads there and saves made inside point to the Tourist District
- `encounter.js`: the rules of a boss fight for any place with an `arena`: gate, limit of the ring, phase, reset, what guests are told
- `devtools.js`: tools, only with `game.html?dev=1` (`?dev=0` switches them off). The page is public, so they are hidden, not locked
- Cover: `COMBAT.OBJECTS.barricade` and `pillar`. `GAME.smash(x, y, radius, strength)` breaks what is in reach

## Shops
- `shops.js`: categories and their catalogues, `PRICE`, `RARITY` (chance per restock, pieces), `LEGENDS` (weapons with a name, their price and the story flags that must be set before one can ever be sold), `DEFAULT_STOCK_REFRESH_HOURS = 6`. No screen, no money, no network
- The stock is drawn from shop id + world seed + time window (UTC), then saved. Closing, reloading or travelling never draws it again. Every shop has its own hours; a shop can have its own `refresh`
- `rooms.js`: the inside of a building as a place, with its two doors (`ROOMS.add`, `ROOMS.house`). `shop-ui.js`: the window. `game.js`, section SHOPS: purse, save, room
- To open a legendary blade: `GAME.setFlag('canon.yoru.free')` from the story step that takes it from its owner. Without its flag it stays in the pool, locked
- Online the host keeps the counters. A guest asks with a request id that is saved first: a repeated or interrupted request is answered once. Guests pay from their own purse, so the host has to trust the amount they declare
- Limits: there is no server, so stock is shared inside a room and never between separate games. The clock is the one of the computer: moving it forward brings the next stock early (moving it back does nothing). Only a server with its own time could prevent that
- `node tools/check_shops.js` checks the tables and counts what comes out in 100,000 restocks

**The casino of the dome (grove 33)**
- `casino-rules.js`: the tables and what each bet gives back, without pictures or purse. `node tools/check_casino.js` counts every table: reels 94.8%, roulette 97.3%, dice 95-96%, blackjack about 99% when played with sense
- `casino.js`: the hall, a place of its own (50 × 32 tiles) reached through `INNS` in `sabaody-data.js` (`hall: 'casino'`): floor, machines, tables, staff (`STAFF`), guests. A prop of kind `play` opens the table it names
- `casino-ui.js`: the window. The stake leaves the purse and the winnings enter it in the same moment as the draw; what turns after that only tells you. Leaving in the middle never costs or gives anything. Everybody plays with their own purse, so nothing is sent online
- Only Berry of the game: nothing here can be bought, lent or sold

## Sabaody Archipelago
Reached by the ship on the western beach of Dawn Island (`BOAT` in `sabaody-data.js`; `false` takes the ship away). All 79 groves can be walked, in eleven sections joined by seventeen bridges: Arrival Shore (41-42), Tourist District (40, 43-49), Grove 50, Grove 13, Shipyard (51-59), Sabaody Park (30-39), Waterside (60-69), Hotels (70-79) and the three maps of the Lawless District (1-9, 10-19, 20-29).
- `sabaody-data.js`: the facts. `CHART` and `BRIDGES` are the grove map of the series: established geography. Sections may only be linked where the chart has a crossing, or where one round was cut in two to keep maps small (`kind()` says which). `SHOPS`: the houses you can enter. Then 79 groves, districts, landmarks, `DOORS`, `FOES`
- `folk.js`: the people of the streets, their walk and what they do near a fight. Only pictures: nobody hits them, they stop nobody, each player sees their own
- `sabaody.js`: the shapes. `board()` draws a map with `land`, `road`, `trunk`, `block`, `rect`; one function for each section, with its `decor` (lamps, stalls, bubbles…) and `folk` (people of the streets, without names). A new section: write its function, add it to `BUILT`, open its doors
- The great expansion (groves 1-12, 14-39, 51-79): `sab-yard.js`, `sab-park.js`, `sab-town.js`, `sab-hotel.js`, `sab-lawless.js`, one function for each section, written grove by grove: `C.grove(52, 'The Great Slipway', x, y, () => { … })`, and inside it every position is counted from the centre of that grove
- `sabaody-kit.js`: their drawing table. `city()` collects land, squares, streets, terraces, trees, houses and things, and lays them down in the right order; it ends in the same `finish()` as every other section. `put('derrick', x, y)` = a picture from `sabaody-parts.js` with its own footprint. `dusk()` = the light of the lawless groves
- `sabaody-parts.js`: the pictures of the expansion. `PARTS`: things (`live` ones have several pictures: rides, fires, flags, fountains), `STYLES`: houses that paint themselves, `coaster()`: rails in the air with a train
- `SABAODY.SIZE` and the table of bridges in `sabaody-data.js`: one line for each bridge makes both doors. `PEOPLE` with a name, `INNS` = houses you can enter that sell nothing (hotels, taverns, a café, a gambling den; `rest` = you can sleep there), `SHOPS`, `FOES`
- The coater of the crew's ship is `coater` in `PEOPLE` (Barnaby Glaze, grove 53, the Coating Dock). His quest is not written yet: he only talks
- New enemies in `combat-data.js`: `rogue`, `thug`, `hunter`, with their loot in `items.js`
- `sabaody-art.js`: how it looks. Water, ground, giant mangroves, roots, houses, all painted by code when you enter. `bubbles.js`: a fixed pool of at most 84. `SABAODY-ART.md`: the rules of the style and the plan for the districts still to build
- `nav.js`: how enemies find their way in places with walls, water or levels. One distance field per goal, shared by all enemies and kept until the goal changes tile; a second grid for wide bodies. `game.js`, section ENEMY AI, decides when to hunt, search and go home (`MIND`). Open ground like Dawn Island does not use it
- `node tools/check_sabaody.js` checks the facts and the geography, `node tools/check_places.js` the shapes: everything reachable, no traps, room for giants, no enemy near an arrival

## The ship of the crew
One ship for everybody, docked at berth 55 of the Shipyard (`sab-yard`) or in the west cove of Dawn Island (`cove.js`). Walk up the gangplank: four places, `ship-deck`, `ship-cabin` (captain's quarters, chart room), `ship-mid` (crew quarters, galley, infirmary, armoury, one empty room), `ship-low` (storage, workshop, engine room, one empty hold).

**Data, to change without touching the rules**
- `materials.js`: groups, icons, where each material comes from (`from`), what it is used for (`uses`, read from the plans by itself). The materials are items like the others (`items.js`)
- `ship-data.js`: colours, woods, lights; `UPGRADES` (what each tier costs, `does` = what the player reads, `gives` = the numbers read by `stats()`); `LOOK` (every choice outside), `FINISH` (floors, walls, lamps, windows, doors)
- `ship-plan.js`: `PLACES`, `DECK` (the shape of the hull), `ROOMS`, `NOOK` (the private corners), `KINDS` (what an empty room can become), `RECIPES`, `FORGE`, `MEND`, `PERMS` and `RULES`, `COAT`, `PORTS`, `VOYAGE`, `KINGS` (the Sea Kings), `SMALL` and `GREAT` (contracts), `FINDS`
- `ship-furniture.js` (how a piece is painted), `ship-pieces.js` (the 121 pieces: name, room, size, cost, drawing). One more piece = one more `add(…)`

**Rules and record**
- `ship-core.js`: the record of a ship and everything that may happen to it. `run(record, who, request)` returns a new record, the answer and what has changed; it never touches the old one, so a refused request changes nothing. No pictures, no net, no clock of its own: `node tools/check_ship.js` plays thousands of random requests and counts every plank
- `ship.js` (`CREWSHIP`): whose record is the true one. In a room it is the host's machine, wherever the host's pirate is. `ask(request, { pay, coin })`: what you pay leaves the bag together with a note (`pend`) in the same save; the host answers every number once and remembers the answer (`done`, `owed`); if the line drops the same question is asked again. Each machine keeps a copy of the last ships it has sailed with; `tip` and `trail` tell which copy is the later one
- Only who is aboard gets all of the record, whoever stands in a harbour gets the outside, everybody else hears only that she has left or arrived
- The private chest never leaves its own machine

**Pictures**
- `ship-side.js` the ship from the quay, `ship-deck.js` the open deck, `ship-rooms.js` the rooms below, `ship-berth.js` where she lies in a harbour (`SPOT`). All painted from the record; after a change only the visible place is painted again, a little in every frame

**Windows**
- `ship-builder.js` the outside, `ship-decor.js` the rooms, `ship-ui.js` the common wooden window, `ship-pages.js` its pages (stores, workshop, stove, medicine, captain's book, chart, engine, coating, contracts, equipment sets, corners), `tiny.js` the smallest letters

**At sea**
- `ship-voyage.js`: what a pirate notices of a voyage (doors, words, the strip with the seconds, the ship that slides along the pier). Time is measured by the clock of the machine that keeps the record
- `ship-king.js` the Sea King (states, attacks, cannons, harpoon, reward), `ship-king-art.js` how it looks. Whoever runs the deck thinks for it, everybody decides alone whether they were hit
- `ship-fx.js`: sounds and small gestures on board

One more harbour = a line in `PORTS`, a line in `SPOT`, `SHIPBERTH.moor(…)` around the `make` of its place, and a door like `cove-ramp`.

## Treasures
Chests of six kinds, keys, maps, papers, glass animals, puzzles, hidden places, and containers that fill themselves again. Everybody finds their own: a chest that a friend has opened is still full for you.

**Data, to change without touching the rules: `treasure-data.js`**
- `CONFIG.DEVIL_FRUIT_CHEST_DROP_CHANCE` (0.01) is the chance of a Devil Fruit for every chest of every kind. It is one more roll with dice of its own: the normal reward is never replaced. `RESPAWN_HOURS` (half an hour, 2 hours, 6 hours) are the times of the containers
- `POOLS` and `TABLES`: what a kind of chest can hold, with weights, quantities and chances. A piece of equipment comes only once; `spare` says what comes in its place
- `CHESTS`: every chest with its id, grove, tile, kind and where it is. The id is what a save remembers: a chest may move, but its id is never changed and never used again. `key`, `solve`, `hidden`, `dig`, `give` are explained above the list
- `ONCE` (found once), `FILLS` (kinds of containers) and `FILL` (where they stand; new ones go at the end of a row, because the number is their name in the saves), `KEYS`, `MAPS`, `DOCS`, `ANIMALS`, `SECRETS`, `DENS` (hidden doors), `PUZZLES`

**Rules and record**
- `treasure-core.js`: no pictures, no net, no clock. What a chest holds follows from who the pirate is and which chest it is (`dice`), so asking again, after a restart or a dropped line, always gives the same answer. `run(book, who, request, situation)` answers and changes nothing, `enter` writes the answer into a book and returns only what was new
- `treasure.js` (`TREASURE`): in a room the host decides, wherever the host's pirate is; alone everybody decides with the same rules. A friend only sends which chest. The host checks who it is, where they stand (`follow`: nobody is believed to be faster than `FASTEST`), their notes, keys and puzzles, writes the answer into the notes (`localStorage["mds.treasure.v1"]`) and only then sends it. The question is saved before it is sent, and book and bag are saved together: if the line drops, the same question is asked again. `seal` keeps somebody who uses the id of another pirate away from that pirate's notes
- What does not fit into the bag goes into the private chest aboard (`CREWSHIP.gain`)

**Pictures and windows**
- `treasure-art.js` chests, containers, hidden doors, big fruits, and what some accessories do around their owner (`auras`); `treasure-ui.js` sounds, reward cards, the scene of a Devil Fruit, the Explorer's Journal, the lock with three rings, the stopped clock
- `treasure-dens.js`: the eight hidden places, each one drawn in letters
- `treasure-maps.js`: the sketches on the maps. `node tools/draw_maps.js` draws them again from the real places: run it when a place that a map shows has changed

`node tools/check_treasure.js` checks the data, plays one pirate through everything, looks at every position (nothing blocks a door, a road, a person or a fight), rolls 200,000 chests of every kind and asks 60,000 hostile questions.

## Equipment you can see
Everything that can be put on or held is seen on the pirate: in the world, in every form, in the menus and on the screens of the friends. An outfit is a **row of eight item ids** (`main, off, third, head, body, legs, acc1, acc2`) and nothing else: clothes only ever come from that row, so what you see is always what is equipped.

**One list for everything: `wear.js` (`WEAR`)**
- `LOOKS[id]`: one line for each item, with its slot, its cut, its colours, how long the sleeves and tails are, where an accessory sits (`at`: neck, chest, shoulder, ear, hip, hand, eyes, mouth, gloves) and how a weapon is carried when it is not in the hand. A colour of `null` is the colour the pirate chose in the creator. `OWNHAT` is what somebody has on the head from the day they were made: it shows when the head slot is empty
- `of(look)` puts an outfit together once and keeps it: every slot by itself, so a change in one never touches another. Two accessories that belong to the same place share it (short and long cord, one hip and the other, one hand and the other). `LAYERS` is the order from back to front
- **A new item**: a line in `items.js` (or `materials.js`, `treasure-data.js`), a line in `LOOKS`, and, only if it has a new shape, a function in the tailor below. `node tools/check_wear.js` complains about whoever is missing, cannot be seen (on the pirate, on both hybrids), or looks like something else

**The tailor**
- `wear-art.js` (`WEARART`): the ordinary drawing (`sprite.js`). It is called at every layer of the body with the points of that very instant (`k`), so clothes and weapons follow each pose, also from behind and from the side. `hang`, `offHands`, `tucked` and `hatOnBack` dress the big bodies of Gear 4 and Gear 5; `hang`, `ringOn` and `onMuzzle` the two hybrids
- Neko, Gura and Seiryu in their human form are the pirate's own drawing taken apart and moved by a skeleton (`NEKO.draw`), so whatever is worn comes along by itself. The hands are painted there: `ringOn`, and for the fists of Gura and Seiryu `ironOn` and `ironArm`
- What happens in a form is decided form by form, and nothing that is worn disappears before the full dragon: Gear 2 and 3 keep everything · Bounceman and Snakeman tear the clothes open (the second colour of each garment stays on its edge), carry the weapons on the back, and what cannot stay on hands as big as barrels (gloves, rings, iron for the fists: `offHands`) hangs from the belt beside pendants, medals and charms, all at their own size · Snakeman and Gear 5 take the hat off and hang it on the back, because the hair needs the room · Gear 5 turns everything half white (`worn`, `pale`, `knuckled` in `nika.js`): round spectacles stay on the big eyes, dark ones are pushed up into the hair, the half-mask hangs under the chin, the snail climbs on the head, long weapons slant across the small of the back, pistols are stuck in the sash (`tucked`), every pair of shoes has its own purple · in the hybrids (`charms`, `onFace`, `ringOn` in `leopard.js`, used by `dragon.js` too) the chest and the shoulders tear the clothes, boots are gone, gloves and rings stay on the hands, glasses get a dark edge so that they are seen on fur and scales, the half-mask hangs under the chin, pendants hang from the neck also on all fours, medals and charms from the belt · the full dragon wears nothing. When a form ends the pirate is as before: the row never changes

**The mirror: `wear-view.js` (`MIRROR`)** shows your pirate with the thing you are looking at, in the equipment screen, in the bag and in the shops. It uses the painters of the world.

**Online**: `hello` brings the row (`w`) and what the friend owns (`own`); a change is one `wear` message with the row, its number, and what is new in the bag (only the answer to the last question counts: ten quick changes are fine). The host lets a row pass only if every thing exists, fits its slot and is on the list of that friend (`WEAR.allow`), and tells everybody the row that is allowed, also whoever asked. No pictures and no colours travel. The list of what somebody owns comes from their own save, so the host trusts it once: it stops mistakes and simple tricks, not somebody who rewrites their save.

## One Piece systems
- `combat-data.js` → `FRUITS`: four Devil Fruits with three abilities each (Z, X, C or RB + X, Y, B), plus the Ope Ope no Mi, still `off` (only its ROOM): damage, timing, range, cooldown, stamina, effects. `MASTERY` (levels gained by using the fruit), `FRUIT_SCALE` (damage from Willpower and level). Every fruit has an empty `awakening` for later
- `fruits.js`: the registry for fruits that live in their own files (`fruit-<id>.js`). `game.js` asks it at a few places; a fruit without a kit changes nothing. Audit, standard and hooks: `docs/fruits/STANDARD.md`, one brief for each fruit beside it. `node tools/test_fruits.js` compares all fruits with another copy of the game, checks the hooks and plays online
- `combat-data.js` → `TEST_CHEST`: the chest near the start where every Devil Fruit can be tried and swapped. Set it to `false` to remove it
- `rubber.js`: the Gomu Gomu no Mi. Draws arms that really stretch (`limb`, `hand`: thickness, fist size and curve are parameters) and holds the rhythm of each move (`GAT`, `BAZ`)
- `steam.js`: the steam of Gear 2 (a fixed pool of pixel clouds, so it never grows)
- `jet.js`: Gear 2 in pure 2D pixel art (stance, transformation, walk, run, dash, punches, headbutt, Jet Pistol, Jet Gatling, Jet Bazooka). Every picture is painted from a pose for the player's own pirate and kept; the blows themselves are never drawn, only what they leave
- `grand.js`: Gear 3 in pure 2D pixel art: the transformation, the Elephant Gun (his whole body fills with air, the air runs down his arm like an egg, a huge ball swells far behind his back, the light of Haki climbs over it and turns it black, he coils, and it flies in a straight line past him into the enemy: `GUN` holds the seconds, `EP` the poses), Red Roc (the same course in flames: `ROC` holds the seconds, `flame` the fire around the fist, `bolt`, `storm` and `crawl` the black and red lightning, `roast` the explosion, `ink` and `press` the frames of the impact, shown by `IMPACT` in `game.js` for less than a fifth of a second and only when the camera shake is on) and the Grizzly Magnum (both arms at once: he hops away, blows them up behind his back, runs, leaps, hardens them in the air and strikes with both). Between the blows Gear 3 looks and moves like the base form
- `giant.js`: Gear 3 artwork: giant fists, feet and tapered limbs drawn at their real size (never a stretched sprite), and the flying rocks. Motion and hitboxes are in `rubber.js` (`heavy`, `elephant`, `gear3On`; the whole course of the Elephant Gun, of Red Roc and of the Grizzly Magnum is in `tick`, their moments travel in `m.x` so that friends see the same)
- `b4art.js`: the drawings of Gear 4 Bounceman, redrawn picture by picture from the author's own animations: `BOUNCE` (the nine pictures of the bounce, 100 ms each: height of the belt, squash of the body, arms, legs, shirt tails), `DRAW` (the arms: `guard`, `reach`, `punch` and the ones seen from behind; `aheadBack` = the arm that points at the enemy, going away from us), `trunk` (round body: front, turned, side, back), `legs`, `tails`, `dust`. His flight comes from the author's second animation: `KICK` (six pictures: how the legs go up and down and which jet leaves each of them), `hang` (the hanging arms), `shorts`, `jet` (`JETS`, strokes of steam cut where the ground is). `Sheet` turns curves into flat pixels with an outline; every picture is made once and kept
- `bman.js`: the parts of Bounceman that move freely (walk, dodge, guard, King Kong Gun): `arm`, `fist`, `leg`, `seat`, `foot`, `muscle` (their shading), with the same colours as `b4art.js`. It keeps the pirate's own head, hair, clothes, wings
- `bound.js`: Gear 4 Bounceman: where every part of the body goes (`geo`, `stance`), bounces and King Kong Gun; at rest (`F.still` = number of the picture) and in the air (`F.fly`, `F.jet` = 0 when he falls) it lays down the drawings of `b4art.js`, in the other poses it draws with `bman.js`. `air()` is the flight. Numbers are in `combat-data.js` (`GEARS`, entry `bounceman`), the way to unlock it in `UNLOCK`; the quest itself is in `game.js` (`hermitMenu`, `trial…`)
- `kong.js`: Kong Gun, the first move of Bounceman: `forearm` (the fist goes back inside it, one edge behind the other), `upper`, `pulled` and `head` (the arm that shoots out and its fist, of the same thickness), `fist`, `swept`, the poses (`LOAD` picture by picture, `FLY`, `FUSE`, `SHOT`, `BACK`), `tick` (load, flight at the enemy, shot, the arm comes home; seconds in `T`, the rest in `rig` in `combat-data.js`) and `blast`
- `organ.js`: Kong Organ, the second move of Bounceman: six arms, three on each side, all solid, with the drawings of `kong.js`. `HOLD` and `FIRE` = where the elbows are, `ORDER` = who fires after whom, `T` = the seconds, `tick` = the shots look for the enemy nearest to their lane, then all six together
- `snake.js`: Gear 4 Snakeman: lean body, flame hair, scarf of steam, and Python (`launch`, `next`, `fly`): fists that turn at sharp angles, speed up and look for their target. Settings of every move are under `python:` in `combat-data.js`. The fist that sinks into the arm (both Gear 4 forms) is `sleeve()` in `bound.js`
- `nika.js`: Gear 5, the awakening: the cartoon body (every part painted at the size it needs), poses, nine moves (`MOVES`, rules in `tick`), the giant fist and the dark sky of the Bajrang Gun (`fist`, `sky`), rubber ground and rocks (`patch`, `ball`) and how enemies are deformed (`toon`, only what you see). Numbers are in `combat-data.js` (`GEARS`, entry `gear5`; `UNLOCK.gear5`); jump, rebounds, mastery and the quest of Mama Dunbo are in `game.js`
- `neko.js`: Neko Neko no Mi, Model: Leopard, stage 1, the human form. A small two-joint skeleton that wears the pirate's own sprite (`draw`), poses (`POSE`, `stance`), the claw combo (`SET`, chosen by `pick`), the three abilities (`MOVES`, rules in `tick`), claw trails, echoes and impacts. The ten mastery levels, Feline Instinct, Predator Momentum and the list of future forms (`stages`) are in `combat-data.js`.
- `leopard.js`: stage 2 of the Leopard, the Hybrid Form. A body painted pixel by pixel on a skeleton (`tube`: torso that stretches the pirate's own clothes, arms, legs that walk on the toes), the pirate's own head turned into a leopard's (`head`), a tail with its own physics (`tail`), poses, the claw set (`SET`, `pick`), the three techniques, the transformation (`change`, `back`, `kOf`) and their rules (`tick`). Numbers, ten mastery levels, Apex Instinct and momentum: `FRUITS.neko.hybrid` in `combat-data.js`. Full Leopard and Awakening are not built yet.
- `seiryu.js`: Uo Uo no Mi, Model: Seiryu, normal form. Poses (`POSE`, `stance`), the four fists and Dragon Breaker (`SET`, `pick`), the three techniques (`tick`), pictures (`impact`, `front`, `gather`, `trail`, `presence`), sounds (`SND`). Every number is in `combat-data.js` → `seiryu`: `body` (Mythical Zoan Constitution), `resolve` (Mythical Resolve and Stable Stance), `hunt` (Predator's Momentum), `mast` (ten levels). In `game.js` look for `SEI`
- `dragon.js`: the Hybrid Form of the same fruit (the Full Dragon is in `azure.js`; Flame Dragon and Awakening do not exist). Poses and gaits (`POSE`, `stance`, `GAITS`), five claw and tail blows, Dragon Mauler, Dragon Dash (`SET`, `pick`), three techniques and the transformation (`MOVES`, `tick`; `ON` says when each part of the body changes), the painter (`draw`, `head`, `tail`: it uses the brushes of `leopard.js`, `HYB.kit`), pictures and sounds. Every number is in `combat-data.js` → `seiryu.hybrid`: `body`, `scales`, `ferocity`, `recover`, `resolve`, `dash`, `mast`. In `game.js` look for `DRG`, `isDrg`, `wyrm`. Transformations of every fruit with a `hybrid` go through `hybKey`, `setForm`, `hybLv`
- `azure.js`: the Full Dragon of the same fruit, an original azure serpent. Rules, blows, lights and sounds are here; what you see are the drawings of `azure-art.js`. `draw` (a live 3D body) is shown only while the drawings are still loading, or if they cannot load. `POSE`, `stance`, `MOVES` are also the first idea of each pose for `tools/dragon`. **Blows touch where the body was drawn** (`touching` reads `p.az`). Four blows, Dragon's Wrath, Boro Breath, Kaifu (`BL`: the blades), Tatsumaki, pictures and sounds. Every number is in `combat-data.js` → `seiryu.full`: `body`, `scales`, `fly` (speeds, ceiling, energy), `presence`, `resolve`, `mast`. In `game.js` look for `FUL`, `isFull`, `fullKey` (hold G), `dragonSteer`, `flightTick`, `skyMax`, `fullHit`, `FG`, `rideTick` (a friend on the neck). Rooms: no dragon. Arenas: low ceiling, bosses always reach it; common enemies do not above `fly.high`
- `azure-art.js`, `art/azure/*.bin`: the drawings of the Full Dragon. Every instant of every movement is a whole picture (28 animations, 306 instants, 2522 pictures, 9 or 5 sides and their mirrors). They hold palette numbers: hair colour, Haki and eyes are coloured when shown. They load (16 MB) as soon as somebody here is in the Hybrid Form or owns the dragon. Each picture also knows where head, claws and joints are, and the blows touch there.
- Neko, Gura, Seiryu and the two hybrids are drawn live, in flat 2D pixel art, by `neko.js`, `leopard.js` and `dragon.js`. For a day whole pictures painted from solid shapes took their place (`figures.js`, `figure-scene.js`, `figure-worker.js`, `figure-wear.js`, `figure.wasm`, `tools/figure`); they were taken out again and are in the commit `81aac90`
- `tools/dragon`: how the drawings are made. `frames.js` = the list, one line per animation, one number per picture (its moment); `rig.js` = the shape; `paint.c` = the brush (flat tones, shadows, scales, ink). `node tools/dragon/bake.js` paints everything again (half an hour, needs gcc), `node tools/dragon/bake.js az:claw` only one. If a blow changes its times in `azure.js` or `combat-data.js`, change them in `frames.js` too
- `quake.js`: Gura Gura no Mi, normal human form. Heavy poses (`POSE`, `stance`), the fists' combo and heavy blows (`SET`, chosen by `pick`), the pictures (`pane`: glass broken in the air, refracting what is behind it; `web`: cracks in the ground; `front`: the crests of a wave), and one reusable shockwave (`wave`, `tickWaves`: centre, direction, width, radius, speed, damage, what it does to objects; each target is hit once, rocks stop those that run in the air). Numbers, ten mastery levels, Tremor Resonance, Quake Charge and Tremor Guard: `FRUITS.gura` in `combat-data.js`. What tremors may break is the `OBJECTS` table there: a kind that is not listed cannot be touched. Awakening and other forms are not built.
- `ui.css`: the look of every screen (HUD, menus, inventory, level up, creator), loaded after the styles of each page. `ui/*.png`: frames, crest, bars and knots, original pixel art drawn by `tools/ui_kit.py`. Titles use Jacquard 12, everything else Jersey 15. The HUD and the menus follow the size of the window (`--z`, set in `game.js`).
- `combat-data.js` → `GEARS`: Gears 2-5. Gear 2 and Gear 3 are playable, each with: `cost`, `dur`, `cd`, `heat` (penalty when stamina runs out), `mods` (every bonus and malus) and its three `moves`. `ready: false` = not playable yet. Bonuses are read through `gm()` in `game.js`, never written on the pirate, so ending a Gear always restores everything
- `bara.js`: the Bara Bara no Mi. `PX.parts()` in `sprite.js` draws the same pirate on one canvas per body part (head, neck, torso, arms, hands, legs, feet); `BARA` says where every part is at each moment. Drawing and hitboxes read the same positions. Numbers: `FRUITS.bara` (speed, distance, evasion window) and `BARA.FEST` (timeline of the Festival)
- Fruits in the game now: Gomu, Gura, Neko, Seiryu, and Ope with ROOM and Shambles (`off: true` keeps it out of the chests: test chest only). Bara, Suna, Hie, Mera, Goro and Tori were taken out to be remade; their data, and the old abilities of Ope, are in the commit `a976371`
- `room.js`: ROOM, the space of the Ope Ope no Mi (key: Gear). `CFG` = radius (240, the largest of `SIZES`: change both), times, number of motes. `p.room` is what is seen of it, with `x`, `y` = the spot on the ground where it stays: `wait` (the hand is gathering light) → `open` → `on` → `close` → nothing, moved only by `step`; `begin` refuses if there is one already. The sphere is painted in memory from lists made once for 24 sizes (`shell`: the pixels of the rim and those of a net of triangles on a sphere), repainted 24 times a second (14 for friends), only the rows the camera sees. `under` = what lies below everybody (the veil, the circle on the ground, the first waves), `over` = the sphere, with the picture bent along its rim; `gesture` = the light in the hand. Sheets, lists and sounds are used again, and there is one hum for the whole game. The body is an ordinary clip (`roomon` in `anims.js`, with drawings for each side and for a hand that holds a weapon); the gesture that closes it is one arm (`roomHold` in `game.js`), so the legs never stop
- ROOM, the rules (`game.js`, `roomKey` … `roomTick`): `rm` = yes or no, one for each pirate. No clock, no cost, no damage. It stays where it was opened (`ra` = place, x, y): the pirate can walk out of it (`ROOM.inside`, `ROOM.away`) and close it from anywhere in that place. It closes only when its owner says so, falls, changes fruit, goes to another place or leaves; it is not saved. The spheres belong to the ground: `roomsHere` = those of this place, `roomsAgain` = when I come to a place. A fruit without abilities (`moves: []`) is not among the prizes of the chests
- `shambles.js`: Shambles, the exchange of the Ope Ope no Mi (key: first ability). Times (`CFG`), the ten rings on the ground, bodies in solid pieces (`pieces`), the air around them (`over`), the word, the fold of the screen (`fold`, off together with the camera shake), the corners on whoever would be taken (`mark`), sounds. It paints, it decides nothing
- Shambles, the rules (`game.js`, `useShambles` … `shHome`; numbers in `COMBAT.SHAMBLES`): `shPick` = whom (lock first, then in front, enemies before things), `shWhy` = can it be moved at all (no Sea Kings, no dummies, no copies of Kizuna, not Kizuna in a scene or guarded: `ADMIRAL.movable`), `shEnds` = where both would stand (inside the ROOM, no wall between, on free ground, never across the edge of an arena). `SHX` = the exchanges going on; `shTurn` moves both in the same step. Cooldown and stamina are paid only there. Moved crates, barrels and stacks remember their home (`hx`, `hy`) and go back when you return to the place
- `sheets.html`: exports the body parts of your saved pirate as transparent sprite sheets (48×64 per frame, rows = down, right, up, left) with a JSON of the pivots
- `combat-data.js` → `RACE_BODY`, `RACE_FLAME` (Giant, Oni, Lunarian, Seraphim), `STYLE_SKILLS`, `EXTRA` (dodge attack and counter), `WEAPONS.katana2/katana3` (two and three swords)
- `data.js` → `UNLOCKS`: how locked races open. Counters live in `localStorage["mds.unlocks"]`, shared by all pirates of that browser
- `combat-data.js` → `HAKI` (Willpower needed, duration), `POSTERS` (bounties that print a new poster), `bounty` on each enemy
- `combat-data.js` → `lightStep`: the small step of a light attack (M1), and how far it may stretch to reach somebody
- `admiral-data.js` → `falls` (deaths the whole crew can afford in one boss fight), `flasks` (given back to each pirate when a phase begins), `reward.bounty` (for whoever did the most; the others get their share of it, see `credit` and `shares` in `admiral.js`)
- Rules: the highest level is 100 (`progression.js` → `levelMax`). Ordinary enemies gain 3% health and 1% damage for every average crew level above 1 (`combat-data.js` → `FOE`). Dying refills no healing flasks (resting does), and each phase of a boss gives 2 back (`BOSS_FLASKS`, and `admiral-data.js` for the Admiral). The Supreme King's Haki shakes a boss once a fight. A Marine Captain drops a Devil Fruit 1 time in 100
- `anims.js` → `gait` (walking and running), `blend` (from one pose to the next), `CYCLE` (ground covered by one stride); `game.js` → `motion` (how a body really moves on the screen)
- `game.js`, sections DEVIL FRUIT AND HAKI and BOUNTY. Fruit and bounty are saved in `mds.save.v1`
- `fonts/`: Bangers and Pixelify Sans (Open Font License), served from here

## Online co-op (up to 5 pirates)
Menu (Esc) → Play online → open a room and send the code or the link (`game.html?room=CODE`).
- `net.js`: connection only (room codes, joining, leaving, timeouts). Browsers connect directly (WebRTC) through `vendor/peerjs.min.js`; the free PeerJS server only finds the host from the code. Raise `VERSION` when a message changes.
- ROOM online: the host keeps the yes or no of everybody. A guest asks (`rm`, with a number), the host looks at their last picture (right fruit, on their feet, in a place, and really where they say) and tells everybody where it opens; the sphere of a guest comes out of the hand only after that yes. It is repeated in the roster (`who`, twice a second), so nobody can stay with a wrong one, and who comes in is told in `crew`. Who comes back starts with it closed
- Shambles online: a pirate asks (`shb`), the keeper of the place checks everything again and tells everybody (`shgo`: from where, to where, in how long) or says why not (`shno`); each machine does the exchange by itself. Pictures sent before it are ignored for a moment (`shOld`), so nobody slides back. The host keeps the cooldown of each pirate (`SHCD`) wherever they go. `shob` = a moved thing, for whoever comes later
- `game.js`, section CO-OP: what the messages mean, friends' pirates, enemies for guests, the online menu
- `combat-data.js` → `ONLINE`: pirates per room, extra enemy health per pirate, update rate

- `crew.js`: who is where. `CREW.book()` has one line for each pirate and one keeper for each place; no pictures and no messages inside, so `node tools/check_crew.js` can test it alone

Each machine runs its own pirate and checks the hits it takes, so dodges and parries do not lag. Chests, loot, Berry and quests are separate for each pirate. What is in a chest is decided by the host (see Treasures); for the rest guests are trusted: every machine keeps the save of its own pirate, it is made for friends and there is no anti-cheat.

Everybody goes where they want, alone or together:
- In every place one of those who are there runs the enemies: its keeper. When the keeper leaves, or does not answer for 2.6 seconds, the one who has been there the longest goes on with the same enemies. The host decides who (`book`), wherever the host's own pirate is
- The host passes the messages along and keeps what the crew shares (shop counters, the ship). The host's pirate never has to be in a place for the others to use it
- On each machine 0 is always me; in the room the host is 0 and the guests are 1, 2, 3… Only `loc` and `wire` know the difference
- `tell` = everybody in my place · `askKeeper` = whoever runs its enemies · `whisper` = one of them. A message about a place carries `z`, and never reaches anybody who is not there
- Positions travel twenty times a second between pirates in the same place, every 0.4 seconds from whoever is alone; `who` (where everybody is) goes out twice a second
- `mates` = the friends who are here with me; `crewmates` = everybody in the room
- If the host closes the game the room is over: everybody goes on alone from where they are, and keeps what is theirs

// Mare dei Sogni: treasures. Everything that can be changed without touching the rules: chances, times, what a chest can hold, where every chest, crate, key, map and paper is.
// The rules are in treasure-core.js, what they do to the game in treasure.js, the pictures in treasure-art.js, the hidden places in treasure-dens.js. node tools/check_treasure.js checks this file.
'use strict';
window.TREASURES = (() => {
  const CONFIG = {
    // The chance of a Devil Fruit: one more roll for every chest that a pirate opens for the first time. It is the same for all six categories, and it never takes the place of the normal reward
    DEVIL_FRUIT_CHEST_DROP_CHANCE: 0.01,
    FRUIT_WEIGHT: { common: 5, uncommon: 5, rare: 4, epic: 3, legendary: 2, mythical: 1 }, // which fruit, once the roll is won. Only fruits that exist and work are in the pool; one you have already found comes again only when you have found them all
    FRUIT_TELLS_FRIENDS: true, // the others in the room read that you have found a Devil Fruit, not which one
    // how long it takes until something has grown back or has been filled again, in hours of the real clock. Everybody has their own hours
    RESPAWN_HOURS: { basic: 0.5, uncommon: 2, special: 6 },
    RANGE: 30,       // how close you must stand to open something, in pixels (a tile is 16)
    HOST_SLACK: 64,  // the host allows this much more: a friend with a slow line is a few steps ahead of what the host sees
    FASTEST: 520,    // how many pixels in a second the host believes of a friend: four times as fast as anybody can run. Whoever is further away than that has to wait until the way could have been made
    SEE: 104,        // a chest that comes closer than this counts as discovered
    HINT: 74,        // with the right map in the bag, the ground feels soft from this far
    LEDGER: 40,      // how many pirates the host remembers
    // how long the card with the reward stays on the screen, in seconds
    SHOW: { common: 2.8, reinforced: 3.2, rare: 3.8, epic: 4.6, legendary: 6, secret: 6, fruit: 7.5 },
  };

  // ================= the six kinds of chest =================
  // table = its loot · open = how long the lid takes, in seconds · color = its light
  const CATS = {
    common:     { name: 'Common Chest',     order: 0, color: '#d8b080', table: 'common',     open: .42 },
    reinforced: { name: 'Reinforced Chest', order: 1, color: '#a8c0d8', table: 'reinforced', open: .55 },
    rare:       { name: 'Rare Chest',       order: 2, color: '#6fb4f0', table: 'rare',       open: .7 },
    epic:       { name: 'Epic Chest',       order: 3, color: '#c08af0', table: 'epic',       open: .85 },
    legendary:  { name: 'Legendary Chest',  order: 4, color: '#ffc94a', table: 'legendary',  open: 1.15 },
    secret:     { name: 'Secret Chest',     order: 5, color: '#6ff0d0', table: 'secret',     open: 1.15 },
  };

  // ================= what a chest can hold =================
  // POOLS: [weight, item, from, to]. A table has coins (from, to, in Berry) and slots, one after the other: { from: pool, chance (1 if nothing is written), n: how many draws }
  // Equipment is given only once by the chests: if you already found that piece, the slot gives something from the pool in `spare`
  const POOLS = {
    snacks: [[20, 'riceball', 1, 3], [14, 'biscuit', 2, 3], [14, 'driedfish', 1, 2], [12, 'stamtonic', 1, 1], [14, 'medkit', 1, 1], [8, 'antidote', 1, 1], [6, 'smoke', 1, 1], [8, 'herbs', 2, 3], [6, 'spice', 1, 2]],
    parts: [[16, 'scrap', 2, 4], [16, 'driftwood', 2, 5], [14, 'nails', 6, 12], [12, 'rope', 1, 3], [12, 'plank', 2, 4], [8, 'salt', 2, 4], [8, 'pitch', 1, 2], [8, 'sailcloth', 1, 2], [6, 'copper', 1, 1]],
    trinkets: [[10, 'bandana', 1, 1], [8, 'ironring', 1, 1], [8, 'festival', 1, 1], [6, 'featherhat', 1, 1], [6, 'soapglass', 1, 1]],
    remedies: [[20, 'medkit', 1, 2], [12, 'bonemeat', 1, 1], [12, 'herbtea', 1, 1], [12, 'stamtonic', 1, 2], [10, 'repairkit', 1, 1], [8, 'smoke', 2, 2], [8, 'antidote', 2, 2]],
    goods: [[14, 'ironingot', 2, 4], [12, 'bronzefit', 2, 3], [12, 'copper', 2, 4], [12, 'plank', 6, 10], [12, 'nails', 15, 25], [10, 'sailcloth', 2, 4], [10, 'rope', 3, 6], [10, 'leather', 2, 3], [8, 'pitch', 3, 5], [8, 'glass', 1, 2], [6, 'steelplate', 1, 1]],
    gear1: [[10, 'officercutlass', 1, 1], [10, 'ironstaff', 1, 1], [10, 'steelspear', 1, 1], [8, 'brass', 1, 1], [8, 'jacket', 1, 1], [8, 'boots', 1, 1], [8, 'irongreaves', 1, 1], [8, 'ironhelm', 1, 1], [8, 'gullfeather', 1, 1], [6, 'seaglass', 1, 1], [8, 'soapglass', 1, 1], [8, 'dockpants', 1, 1], [8, 'festival', 1, 1], [6, 'featherhat', 1, 1]],
    remedies2: [[14, 'bigmedkit', 1, 1], [12, 'herbtea', 1, 2], [12, 'bonemeat', 1, 2], [10, 'repairkit', 1, 2], [6, 'stamtonic', 2, 3]],
    valuables: [[14, 'steelplate', 2, 4], [12, 'glass', 3, 5], [12, 'resin', 2, 3], [10, 'leather', 4, 6], [10, 'bronzefit', 5, 8], [10, 'copper', 5, 8], [6, 'skscale', 1, 1], [4, 'skhide', 1, 1]],
    gear2: [[8, 'fangs', 1, 1], [8, 'gauntlets', 1, 1], [8, 'finepistol', 1, 1], [8, 'finekatana', 1, 1], [8, 'temperedgreat', 1, 1], [8, 'medal', 1, 1], [8, 'reinforced', 1, 1], [10, 'luckycoin', 1, 1], [10, 'nightbell', 1, 1], [10, 'lanternhat', 1, 1], [10, 'harbourcoat', 1, 1]],
    treasure: [[12, 'steelplate', 8, 12], [12, 'glass', 7, 10], [10, 'resin', 5, 8], [10, 'skscale', 2, 4], [10, 'skhide', 2, 3], [8, 'skbone', 1, 3], [4, 'skfang', 1, 1], [2, 'wapometal', 1, 1]],
    gear3: [[10, 'twinterns', 1, 1], [10, 'crescentsabre', 1, 1], [10, 'coralcrown', 1, 1], [10, 'bubblecoat', 1, 1], [10, 'rootboots', 1, 1], [4, 'longrifle', 1, 1], [4, 'masterkatana', 1, 1]],
    hoard: [[10, 'skfang', 1, 2], [8, 'wapometal', 1, 1], [8, 'adamplank', 1, 1], [8, 'skbone', 3, 5], [6, 'steelplate', 14, 18]],
  };
  const TABLES = {
    common:     { coins: [30, 70],     slots: [{ from: 'snacks' }, { from: 'parts', chance: .55 }, { from: 'trinkets', chance: .04, spare: 'parts' }] },
    reinforced: { coins: [80, 150],    slots: [{ from: 'goods' }, { from: 'remedies' }, { from: 'goods', chance: .3 }, { from: 'gear1', chance: .1, spare: 'goods' }] },
    rare:       { coins: [180, 320],   slots: [{ from: 'valuables' }, { from: 'remedies2' }, { from: 'gear2', chance: .45, spare: 'valuables' }] },
    epic:       { coins: [450, 800],   slots: [{ from: 'treasure' }, { from: 'gear3', spare: 'treasure' }, { from: 'remedies2', chance: .5 }] },
    legendary:  { coins: [1200, 2000], slots: [{ from: 'hoard' }, { from: 'treasure' }, { from: 'remedies2' }] }, // and the piece of its own, written next to each of them
    secret:     { coins: [300, 700],   slots: [{ from: 'treasure' }] }, // and its own discovery
    none:       { coins: [0, 0],       slots: [] },
  };

  // ================= the things that only treasures give =================
  const W = (id, name, kind, cls, dmg, speed, stam, weight, scale, rarity, desc, more = {}) => ({ id, name, cat: 'weapon', base: kind, kind, cls, dmg, speed, stam, weight, scale, rarity, desc, upgrade: 0, ...more });
  const A = (id, name, part, def, weight, poise, rarity, desc, sprite, icon, more = {}) => ({ id, name, cat: 'armor', part, def, weight, poise, rarity, desc, sprite, icon, ...more });
  const AC = (id, name, rarity, desc, passive, fx, icon) => ({ id, name, cat: 'accessory', rarity, desc, passive, weight: .2, ...fx, icon });
  const Q = (id, name, rarity, desc, icon, more = {}) => ({ id, name, cat: 'quest', rarity, desc, icon, stack: 1, weight: 0, noDrop: true, ...more });
  const GEAR = [
    W('twinterns', 'Two Terns', 'daggers', 'Sword', 94, 'Very fast', 12, 2.4, { dex: 'B', tec: 'B' }, 'epic', 'Two curved blades as thin as wings. One of them always arrives a little before the other.', { blade: '#dff2f6' }),
    W('crescentsabre', 'Crescent Sabre', 'cutlass', 'Sword', 130, 'Medium', 20, 4.2, { str: 'C', dex: 'B' }, 'epic', 'The blade bends like the moon on its third night. Whoever made it had looked at the moon for a long time.', { blade: '#f0e2b0' }),
    W('dockfists', 'Stevedore’s Fists', 'knuckles', 'Fist', 104, 'Very fast', 11, 1.6, { str: 'B', dex: 'B' }, 'legendary', 'Once they were hooks for lifting crates. Somebody bent them into something more personal.', { blade: '#e0a24a' }),
    W('starling', 'Starling', 'slingshot', 'Ranged', 88, 'Fast', 8, .5, { dex: 'B', tec: 'B' }, 'legendary', 'The toymaker built it for a daughter who could ring a bell from the other end of the park.', { blade: '#5fc8d8' }),
    W('rootstaff', 'Rootwood Staff', 'staff', 'Polearm', 116, 'Medium', 16, 3.4, { str: 'C', dex: 'C', tec: 'B' }, 'legendary', 'Cut from a root that was already dead when the archipelago was young. It still carries one green leaf.', { blade: '#9adbcd' }),
    W('bellbreaker', 'Bellbreaker', 'greatsword', 'Heavy Sword', 176, 'Slow', 29, 9.2, { str: 'A', end: 'C' }, 'legendary', 'The clapper of a bell that was never hung, sharpened on one side. It hums before it hits.', { blade: '#d8b870' }),
    W('tidefork', 'Tidefork', 'spear', 'Polearm', 144, 'Medium', 20, 5.2, { str: 'B', dex: 'B', tec: 'C' }, 'legendary', 'It lay in the hold of a sunken ship, and there was not one speck of rust on it.', { blade: '#6fd8e0', skill: { name: 'Ebb and Flood', kind: 'spin', m: 2.3, wu: .3, act: .22, rec: .44, stam: 32, stag: 52, lunge: 0, radius: 50 } }),
    W('lastword', 'The Last Word', 'pistol', 'Ranged', 148, 'Slow reload', 10, 2.1, { dex: 'B', tec: 'B' }, 'legendary', 'Lot twelve of an auction that nobody likes to remember. One word is engraved on the silver: “Sold.”', { blade: '#e8eef4' }),
    A('featherhat', 'Hat with a Long Feather', 'head', 3, .5, 0, 'uncommon', 'The hat is ordinary. The feather has seen things.', { acc: 'wide' }, ['plumed', { c: '#4a663c', d: '#5a7a4a', g: '#33261a', o: '#ffc070', p: '#e8743a' }], { passive: '+5% Berry found.', coinMul: 1.05 }),
    A('lanternhat', 'Lamplighter’s Hat', 'head', 5, .8, 1, 'rare', 'Stiff black felt with a brim against the drops of hot oil. It belonged to somebody who knew every corner at night.', { acc: 'wide' }, ['lamphat', { c: '#3a3a52', d: '#4a4a66', g: '#8a5a20', y: '#ffe08a' }], { passive: '+5% Berry found. Lock-on range +15%.', coinMul: 1.05, lockMul: 1.15 }),
    A('coralcrown', 'Coral Circlet', 'head', 6, .6, 2, 'epic', 'It was not carved. It grew like this, around a head that is not there any more.', { acc: 'headband' }, ['tr_crown', { c: '#f0806a', d: '#a83a4a', l: '#ffc8b0' }], { passive: '+50 max HP.', hpAdd: 50 }),
    A('festival', 'Festival Vest', 'body', 6, 1.2, 1, 'uncommon', 'Orange, with teal edges. You cannot be sad in it. People have tried.', { clothes: 'vest', clothHex: '#e8963a', trimHex: '#3fb0ac' }, ['vest', { c: '#e8963a', d: '#2f8a86', g: '#3fb0ac' }]),
    A('harbourcoat', 'Harbour Master’s Coat', 'body', 16, 4.5, 6, 'rare', 'Two rows of buttons and the smell of ink. Ships used to wait for the man who wore it.', { clothes: 'coat', clothHex: '#2f4a6e', trimHex: '#d8b04a' }, ['coat', { c: '#2f4a6e', d: '#d8b04a' }], { passive: 'Blocking costs 10% less stamina.', blockMul: .9 }),
    A('bubblecoat', 'Bubblesilk Coat', 'body', 17, 2.2, 4, 'epic', 'Woven from the skin of bubbles by people who never told how. It weighs less than its own shadow.', { clothes: 'coat', clothHex: '#bfe8e2', trimHex: '#f4c8dc' }, ['coat', { c: '#bfe8e2', d: '#e8a0c0' }], { passive: 'Rolling costs 12% less stamina.', dodgeCostMul: .88 }),
    A('skycoat', 'Coat of the Open Sky', 'body', 21, 3, 7, 'legendary', 'Blue outside, gold inside. The concierge said it had been left by a guest who went up to the roof one evening and did not come down again.', { clothes: 'coat', clothHex: '#3f7fd0', trimHex: '#ffd86a' }, ['coat', { c: '#3f7fd0', d: '#ffd86a' }], { passive: '+4 poise. You move 4% faster.', poiseAdd: 4, speedMul: 1.04 }),
    A('dockpants', 'Dock Runner’s Trousers', 'legs', 4, 1, 1, 'uncommon', 'Cut short, sewn twice, washed once.', { pantsHex: '#7a6a4a' }, ['legs', { c: '#7a6a4a', d: '#4a3a2a' }], { passive: 'Sprinting costs 12% less.', sprintMul: .88 }),
    A('rootboots', 'Rootwalker Boots', 'legs', 8, 2, 4, 'epic', 'The soles are living bark. On wet roots they hold like a hand.', { pantsHex: '#3a5a4a', bootsHex: '#6fbcb8' }, ['boots', { c: '#6fbcb8', d: '#2f6f7c' }], { passive: 'Move 7% faster; sprinting costs 15% less.', speedMul: 1.07, sprintMul: .85 }),
    AC('soapglass', 'Soap-Glass Pendant', 'uncommon', 'A bubble that forgot to burst, on a silver thread.', '+35 max HP.', { hpAdd: 35 }, ['charm', { c: '#a8e2f0' }]),
    AC('luckycoin', 'Coin with Two Heads', 'rare', 'Somebody won a great many arguments with this.', '+12% Berry found.', { coinMul: 1.12 }, ['tr_coin', { c: '#f0c050', d: '#a87028', l: '#fff0b0' }]),
    AC('nightbell', 'Little Night Bell', 'rare', 'It rings only when somebody else is awake.', 'Lock-on range +20%. Blocking costs 6% less stamina.', { lockMul: 1.2, blockMul: .94 }, ['tr_bell', { c: '#c8d4e8', d: '#6a7a9a', l: '#ffffff' }]),
    AC('tidering', 'Ring of Low Tide', 'epic', 'A garden kept it for the one guest who read the rules.', '+8 defense. Rolling costs 10% less stamina.', { defAdd: 8, dodgeCostMul: .9 }, ['ring', { g: '#7feaf0', r: '#ffffff' }]),
    AC('firefly', 'Firefly Lantern', 'epic', 'There is no oil in it and there never was. It simply likes to be carried.', 'Sprinting costs 15% less. It lights up the ground around you.', { sprintMul: .85, glow: 1 }, ['tr_lantern', { c: '#ffe070', d: '#6a4a2a', l: '#fffbd0' }]),
    AC('rattle', 'The Compass That Hates Gold', 'epic', 'The needle points away from treasure, and trembles with disgust. Somebody clever turned the glass around.', 'It rattles when an unopened chest is close, and faster the closer you are.', { rattle: 230 }, ['tr_compass', { c: '#e8c060', d: '#7a4a2a', l: '#fff4d0', e: '#d8443a' }]),
    AC('glassbreath', 'Breath of the Glassblower', 'epic', 'The last bubble of somebody who made twelve animals and then stopped.', 'Healing items restore 12% more. Small bubbles follow you.', { healMul: 1.12, bubbles: 1 }, ['charm', { c: '#f0c8e8' }]),
  ];

  // ================= keys, maps, papers, glass animals =================
  // a key is used up only when its lock has really opened. A map is used up when you have dug up what it shows
  const KEYS = [
    Q('key_rust', 'Rusty Key', 'uncommon', 'Red with rust, but the teeth are still good. It opens a small chest, somewhere with a view.', ['tr_key', { c: '#c06a3a', d: '#6a3020', l: '#f0a878' }]),
    Q('key_twelve', 'Key Number Twelve', 'rare', 'A heavy key with a brass tag: 12. It smells of candles and old paper.', ['tr_key', { c: '#8a93a8', d: '#3f4860', l: '#dfe6f2' }]),
    Q('key_roof', 'Concierge’s Golden Key', 'epic', 'Polished every morning, until it went for a swim. The bow is shaped like a small sun.', ['tr_key', { c: '#f4c848', d: '#a86a20', l: '#fff6c0' }]),
    Q('key_toys', 'Wind-Up Key', 'uncommon', 'Too big for a music box and too small for a door. It turns by itself if you hold it long enough.', ['tr_key', { c: '#e0607a', d: '#7a2440', l: '#ffc0cc' }]),
    Q('key_fish', 'Key That Smells of Fish', 'uncommon', 'You washed it. It did not help.', ['tr_key', { c: '#5fb0a8', d: '#1f5a5a', l: '#c0f0e8' }]),
    Q('key_light', 'Lighthouse Keeper’s Key', 'uncommon', 'Lost between two lighthouses. There is a little soap in the teeth.', ['tr_key', { c: '#e8e0c8', d: '#8a7a60', l: '#ffffff' }]),
  ];
  // dig = the chest it leads to · sketch = its picture (treasure-maps.js) · words = what is written on it · mark: the cross is drawn on the paper
  const MAPS = [
    { ...Q('map_anchor', 'Crumpled Map', 'uncommon', 'Somebody sat on it. The drawing is still clear enough.', ['tr_map']), dig: 'dig-anchor', sketch: 'anchor', mark: 1, words: ['A cross. That is all it says.', 'That, and a very careful drawing of an anchor by somebody who had never seen one up close.'] },
    { ...Q('map_swans', 'Map on a Napkin', 'rare', 'Drawn with coffee, in the shade of something very tall.', ['tr_map']), dig: 'dig-swans', sketch: 'swans', words: ['Three swans on the water under the big wheel.', 'The white one was told to keep an eye on it. She is looking the wrong way.'] },
    { ...Q('map_ship', 'Shipwright’s Chart', 'rare', 'Exact, clean, and without a single name on it.', ['tr_map']), dig: 'dig-wrecks', sketch: 'wrecks', mark: 1, words: ['I built both of them, and I buried what they paid me between them.', 'I will not write down where they lie. Whoever loves ships will know their bones.'] },
    { ...Q('map_left', 'Torn Chart, Left Half', 'rare', 'Half a map. The other half must be somewhere: nobody tears a map to throw away one piece.', ['tr_map']), dig: 'dig-halves', with: ['map_right'], sketch: 'halves', half: 0, words: ['…where the pirates sleep in tents…', '…past the last fire, on the side of…'] },
    { ...Q('map_right', 'Torn Chart, Right Half', 'rare', 'Half a map. The tear runs exactly through the important part.', ['tr_map']), dig: 'dig-halves', with: ['map_left'], sketch: 'halves', half: 1, words: ['…and they never once looked under…', '…the sunrise, where the grass ends.'] },
    { ...Q('map_names', 'Map Without Names', 'epic', 'Only shapes: land, water, streets. “The printer said that names cost extra.”', ['tr_map']), dig: 'dig-pond', sketch: 'pond', mark: 1, words: ['There are no names on it.', 'Water, walls, streets, and one small cross.'] },
  ];
  const DOCS = [
    ['doc_list', 'Lost and Found, Page 3', '“One glove (left). One glove (also left). One glass eye, brown. One key, rusty: it fell out of my pocket on the beach of grove 41 when I ran for the ship. It opens the little chest on the highest terrace of grove 44. Whoever finds it may keep what is inside. I am not coming back. The weather here is too good, it makes me suspicious.”'],
    ['doc_bubbles', 'Why the Bubbles Rise', '“The roots breathe out resin. The resin catches the air. The air is warmer than the sea. That is the whole secret. My students would rather hear that the islands dream. I tell them: lie on your back in grove 42 at noon, and you will see that both answers are the same one.”'],
    ['doc_sexton', 'The Sexton’s Song', '“The bird was up before the light. / The fish went down and out of sight. / The rose lay open on the stone. / The moon came in and sat alone. / And last, as always, late for all: / the crown. It had the longest fall.” Under it, in pencil: “Ring them like this, and the white pavilion remembers what is under its floor.”'],
    ['doc_clock', 'A Letter Never Sent', '“Dear Odile, I stood under the big clock at noon, as we had said. I told myself: one more round of the long hand, then I go. I told myself that seven and a half times. They say the clock has stopped now. Good. If anybody ever puts the hands back to where they were when I gave up, I hope something nice happens to them. It did not happen to me.”'],
    ['doc_arches', 'Rules of the Green Garden', '“1. Guests come in through the middle arch. They do not know any better. 2. A guest with manners then says good evening to the lighthouse, through the arch that stands next to it. 3. Only after that do we let them out, through the arch by the road. 4. Whoever does it the other way round is a goat.”'],
    ['doc_lamps', 'Note for the Night Watch', '“The six blue lamps between groves 37, 38 and 39 hang on one line. The resin is bad: none of them burns for more than twenty-six seconds after the first one is lit. If all six burn at the same moment, the old lift next to the slide comes up by itself. I have seen it once. I was younger and I had both knees.”'],
    ['doc_rings', 'Notebook of an Apprentice', '“Old Tom locks his lunch in the iron chest on the terrace of grove 52. Three rings, three pictures. He says nobody will ever guess them, and he is right, because he has chalked them on the yard so that he does not forget them himself. The first is at the foot of the crane in the timber yard. The second is where the red hull waits for water. The third is on the anchor in front of the toolmakers. He changes the lunch every day and the pictures never.”'],
    ['doc_vault', 'From the Book of the Auction House', '“Lot 12. A pair of silver pistols, one word engraved on each. One was sold. The other is still below, behind the building, because the buyer in seat twelve never came back for it. He took the key to the place where he slept: the old terraces with the clean laundry, in the grove that has his number.”'],
    ['doc_tunnel', 'Price List for a Short Walk', '“Barrels: 40 a piece. Crates: 60. People: no. We are smugglers, not auctioneers. Goods go down where twenty-five drinks, and come up where seven sleeps. Between the third lamp and the fourth, lean on the wall. It is not a wall.”'],
    ['doc_roof', 'House Rules, Grand Hotel', '“9. Staff use the stairs at the back. 10. The roof is not a place. If a guest asks, there is no roof. 11. The golden key stays with the concierge. Hector, this means you. 12. If Hector has gone swimming behind grove 75 with the golden key in his pocket again, nobody says a word to the director.”'],
    ['doc_wreck', 'Last Page of a Logbook', '“The sea came in on the left side and we went out on the right. I closed the hold and did not look back. If somebody finds this: in the wreck that lies nearest to the water, between the ribs, the planks are loose. What is down there is worth more than the ship was. It is heavier too. That was the problem.”'],
    ['doc_toys', 'The Toymaker’s Bill', '“For one stage, one curtain and forty-one puppets: paid. For the cellar behind the stage: not paid. So I have taken my key back. It is in a chest behind the green house of the gardener, grove 39. He has no idea what it opens. He thinks it belongs to a music box.”'],
    ['doc_hollow', 'A Drawing by Pim, Age Six', '“This is me. This is the tree. It is in twenty nine. This is the dore. You cant see the dore from the road, you have to go behind the tree where nobody goes. Inside it is warm and the walls are shiny. Dont tell Mama.”'],
    ['doc_keeper', 'Note on the Old Lighthouse', '“I have moved to the new lighthouse, grove 69. It has stairs that do not scream. I lost my key somewhere behind this one. My chest over there has been closed since spring, with my good soap in it. The keeper.”'],
    ['doc_slate', 'The Fishmonger’s Slate', '“I owe: two crates of mackerel, one apology. The key of the strongbox at the end of the middle pier fell into the nets by the houses on stilts. I am not going in there. They bite. (The nets.)”'],
  ].map(([id, name, desc]) => ({ ...Q(id, name, 'uncommon', desc, ['tr_paper']), doc: 1 }));
  // twelve animals of bubble glass. Whoever finds them all receives GLASS.prize, once
  const GLASS = { name: 'The Glass Animals', prize: 'glassbreath', say: 'Twelve animals of bubble glass, blown by somebody who hid them and never said why.' };
  const ANIMALS = [
    ['gl_fish', 'Glass Fish', 'It swims in the light, if you turn it.', '#6fd0e8'], ['gl_snail', 'Glass Snail', 'The shell is one single breath.', '#f0b0c8'], ['gl_hare', 'Glass Hare', 'One ear is a little shorter. It is not a mistake.', '#f4ecd8'], ['gl_whale', 'Glass Whale', 'The smallest whale of all the seas.', '#5b8fe0'],
    ['gl_crane', 'Glass Crane', 'It stands on one leg, and it does not fall.', '#eef6fa'], ['gl_fox', 'Glass Fox', 'It looks as if it had just heard its name.', '#f09a5a'], ['gl_turtle', 'Glass Turtle', 'There is an air bubble in it, and in the bubble there is the sea.', '#7cc98a'], ['gl_moth', 'Glass Moth', 'It is warm on the side where the lamp is.', '#cdbdf0'],
    ['gl_crab', 'Glass Crab', 'It holds something in its claw. You will never know what.', '#e8605a'], ['gl_owl', 'Glass Owl', 'It turned its head when you were not looking. Probably.', '#c8a878'], ['gl_jelly', 'Glass Jellyfish', 'So thin that you find it with your fingers first.', '#b0f0e8'], ['gl_mouse', 'Glass Mouse', 'It lived in a clock and was never late.', '#d8d8e4'],
  ].map(([id, name, desc, c]) => ({ ...Q(id, name, 'rare', desc, ['tr_' + id.slice(3), { c }]), glass: 1 }));

  // ================= the chests =================
  // [id, place, grove, x, y (tiles), category, where it is (for the journal, once opened), more]
  // The id is what a save remembers. A chest can move, change category or contents: its id never changes, and is never used again for another chest
  // more: key = the key it needs · solve = the puzzle that makes it appear or opens it · hidden: nobody sees it before that · dig = it lies under the ground: only a map leads to it
  //       give = { coins, items: [[id, how many]], fruit: a Devil Fruit up to this rarity } always, besides the table · table = another table · old: it was already there before the six kinds existed
  const L = [], chest = (place, grove, rows) => { for (const [id, x, y, cat, where, more] of rows) L.push({ id, place, grove, x, y, cat, where, ...more }); };
  chest('dawn', 0, [
    ['c-rack', 35, 24, 'common', 'Next to the weapon rack of the camp.', { give: { coins: 100, items: [['ironkatana', 1]] }, table: 'none', old: 1 }],
    ['c-north', 70, 16, 'legendary', 'In the north-east of Dawn Island, where the grass meets the rocks.', { give: { coins: 150, items: [['tidecaller', 1], ['seaglass', 1]] }, table: 'none', old: 1 }],
    ['c-west', 18, 40, 'common', 'In the south-west, close to the beach.', { old: 1 }],
    ['c-fruit', 45, 13, 'epic', 'In the north of the island. This is the one everybody whispers about.', { give: { coins: 60, fruit: 'epic' }, table: 'none', old: 1 }], // the first Devil Fruit of every pirate: it is always there, and it is never one of the legendary ones
  ]);
  chest('sab-shore', 42, [
    ['sh-islet', 20, 56, 'common', 'On the little islet, under the crown of the tree.'],
    ['sh-trunk', 28, 16, 'common', 'Behind the great trunk of grove 42.'],
  ]);
  chest('sab-shore', 41, [
    ['sh-walk', 61, 19, 'common', 'Where the northern walkway ends, in the shade.'],
    ['sh-east', 102, 57, 'reinforced', 'On the eastern islet. Somebody rowed here once, and walked back.'],
  ]);
  chest('sab-tourist', 40, [['to-crown', 19, 11, 'common', 'Behind the trunk of grove 40, where the sellers throw their boxes.']]);
  chest('sab-tourist', 43, [['to-domes', 43, 4, 'reinforced', 'Behind the house with the golden domes.']]);
  chest('sab-tourist', 44, [['to-tall', 68, 12, 'common', 'Behind the trunk of grove 44.', { give: { items: [['map_anchor', 1]] } }], ['to-terrace', 79, 12, 'rare', 'On the highest terrace of grove 44, with a rusty lock.', { key: 'key_rust' }]]);
  chest('sab-tourist', 45, [['to-onion', 97, 28, 'common', 'Behind the shop with the striped dome.']]);
  chest('sab-tourist', 46, [['to-hill', 17, 71, 'common', 'Behind the round green house. The chimney smells of bread.']]);
  chest('sab-tourist', 48, [['to-south', 69, 71, 'reinforced', 'Behind the last house in the south of grove 48.']]);
  chest('sab-tourist', 49, [['to-forty9', 104, 58, 'common', 'Behind the trunk of grove 49.']]);
  chest('sab-road', 50, [
    ['ro-west', 14, 20, 'common', 'Behind the western trunk of grove 50.'],
    ['ro-tent', 53, 16, 'reinforced', 'Behind the house with the striped roof.'],
    ['dig-anchor', 65, 42, 'reinforced', 'Under the grass of grove 50, a few steps from the old anchor.', { dig: 1 }],
  ]);
  chest('sab-grove13', 13, [
    ['gk-west', 16, 18, 'common', 'Behind the trunk in the north-west of grove 13, far from the square.'],
    ['gk-east', 110, 16, 'reinforced', 'Behind the trunk in the north-east of grove 13, far from the square.'],
  ]);
  chest('sab-yard', 51, [['ya-fifty1', 19, 10, 'common', 'Behind the trunk of grove 51.']]);
  chest('sab-yard', 52, [['ya-ribs', 121, 17, 'reinforced', 'Behind the ribs of the great ship on the slipway.'], ['ya-terrace', 140, 12, 'rare', 'On the terrace of grove 52: Old Tom’s lunch chest. There was no lunch in it.', { solve: 'rings' }]]);
  chest('sab-yard', 55, [['ya-sail', 35, 80, 'reinforced', 'Behind a sail that is hung up to dry.'], ['ya-quay', 13, 109, 'common', 'At the very end of the long quay.']]);
  chest('sab-yard', 57, [['ya-fifty7', 18, 40, 'common', 'Behind the trunk of grove 57.'], ['ya-chimney', 26, 58, 'common', 'Behind the round green house of grove 57.', { give: { items: [['map_ship', 1]] } }]]);
  chest('sab-yard', 58, [['ya-fifty8', 76, 78, 'common', 'Behind the trunk of grove 58.'], ['ya-dome', 97, 80, 'common', 'Behind the observatory. The door is on the other side, the view is on this one.']]);
  chest('sab-yard', 59, [['ya-fifty9', 141, 81, 'reinforced', 'Behind the trunk of grove 59.'], ['dig-wrecks', 116, 96, 'rare', 'Under the sand of the Breakers’ Beach, between the two wrecks.', { dig: 1 }]]);
  chest('sab-park', 30, [['pa-tower', 117, 57, 'common', 'In the shade of the gate tower.']]);
  chest('sab-park', 32, [['pa-thirty2', 139, 74, 'common', 'Behind the trunk of grove 32.']]);
  chest('sab-park', 33, [['pa-dome', 75, 15, 'reinforced', 'Behind the glass dome of the casino. The players can see it. Nobody has ever got up.']]);
  chest('sab-park', 34, [['pa-thirty4', 130, 14, 'common', 'Behind the trunk of grove 34.'], ['dig-swans', 97, 14, 'rare', 'On the bank behind the white swan.', { dig: 1 }]]);
  chest('sab-park', 35, [['pa-arcade', 119, 83, 'common', 'Behind the pink arcade.']]);
  chest('sab-park', 36, [['pa-thirty6', 24, 17, 'common', 'Behind the trunk of grove 36, under the coaster.'], ['pa-station', 29, 36, 'common', 'Behind the station of the coaster.']]);
  chest('sab-park', 38, [['pa-lamps', 57, 89, 'secret', 'On the old lift next to the slide, with six blue lamps burning.', { solve: 'lamps', hidden: 1, give: { items: [['firefly', 1]] } }]]);
  chest('sab-park', 39, [['pa-thirty9', 35, 82, 'reinforced', 'Behind the trunk of grove 39.'], ['pa-gardener', 7, 87, 'rare', 'Behind the green house of the gardener.', { give: { items: [['key_toys', 1]] } }]]);
  chest('sab-town', 60, [['tw-sixty', 131, 9, 'reinforced', 'Behind the trunk of grove 60.']]);
  chest('sab-town', 61, [['tw-crowns', 58, 65, 'common', 'Under the low crowns of grove 61.', { give: { items: [['map_swans', 1]] } }]]);
  chest('sab-town', 63, [['tw-clock', 74, 9, 'common', 'Behind the clock tower. It is always a quarter past something here.']]);
  chest('sab-town', 64, [['tw-sixty4', 122, 34, 'common', 'Behind the trunk of grove 64.']]);
  chest('sab-town', 65, [['tw-sixty5', 127, 68, 'common', 'Behind the trunk of grove 65.'], ['tw-palace', 84, 66, 'reinforced', 'Behind the white palace by the pond.'], ['dig-pond', 93, 73, 'epic', 'South of the pond that stands on its corner.', { dig: 1 }]]);
  chest('sab-town', 66, [['tw-sixty6', 49, 10, 'common', 'Behind the trunk of grove 66.'], ['tw-castle', 31, 14, 'reinforced', 'Behind the eastern tower of the little fortress.']]);
  chest('sab-town', 67, [['tw-sixty7', 17, 45, 'common', 'Behind the trunk of grove 67.']]);
  chest('sab-town', 68, [['tw-pier', 104, 103, 'common', 'At the end of the short pier, in front of everybody.']]);
  chest('sab-town', 69, [['tw-light', 8, 88, 'rare', 'Behind the new lighthouse. There was no soap in it any more.', { key: 'key_light' }], ['tw-arches', 11, 80, 'secret', 'In the green garden, for a guest who knows the rules.', { solve: 'arches', hidden: 1, give: { items: [['tidering', 1]] } }]]);
  chest('sab-hotel', 71, [['ho-seventy1', 16, 15, 'common', 'Behind the trunk of grove 71.']]);
  chest('sab-hotel', 72, [['ho-north', 119, 13, 'common', 'On the northernmost grass of the Hotel District.', { give: { items: [['map_names', 1]] } }]]);
  chest('sab-hotel', 73, [['ho-seventy3', 36, 75, 'reinforced', 'Behind the trunk of grove 73.'], ['ho-coral', 25, 78, 'reinforced', 'Behind the coral hotel, under the middle dome.']]);
  chest('sab-hotel', 74, [['ho-seventy4', 65, 32, 'common', 'Behind the trunk of grove 74.'], ['ho-golden', 62, 12, 'epic', 'Behind the palace with the golden domes. The guests pay more for less.']]);
  chest('sab-hotel', 75, [['ho-crown', 43, 42, 'common', 'Under the crown of a young mangrove.']]);
  chest('sab-hotel', 76, [['ho-view', 122, 41, 'rare', 'Behind the hotel with the blue dome.']]);
  chest('sab-hotel', 77, [['ho-seventy7', 62, 77, 'common', 'Behind the trunk of grove 77.']]);
  chest('sab-hotel', 78, [['ho-deck', 112, 59, 'reinforced', 'On the highest terrace of grove 78, next to the telescope.']]);
  chest('sab-hotel', 79, [['ho-seventy9', 137, 79, 'common', 'Behind the trunk of grove 79.'], ['ho-islet', 144, 98, 'epic', 'In the far south-east, behind the leaves, where the last boat lies.']]);
  chest('sab-auction', 1, [['au-one', 74, 15, 'common', 'Behind the trunk of grove 1.']]);
  chest('sab-auction', 2, [['sab-c2', 9, 32, 'reinforced', 'Next to the empty cages of grove 2.', { give: { coins: 60, items: [['repairkit', 1]] }, old: 1 }], ['au-two', 4, 20, 'common', 'Behind the trunk of grove 2.']]);
  chest('sab-auction', 3, [['au-three', 88, 18, 'common', 'Behind the trunk of grove 3, a few steps from the black market.']]);
  chest('sab-auction', 4, [['sab-c4', 136, 29, 'reinforced', 'On the terrace of grove 4, with a very good view of the bridge.', { give: { coins: 90, items: [['stamtonic', 2]] }, old: 1 }], ['au-young', 129, 15, 'reinforced', 'Behind the young trunk of grove 4.'], ['au-twin', 143, 28, 'rare', 'Behind the trunk that stands closest to the eastern sea.']]);
  chest('sab-auction', 5, [['au-five', 36, 52, 'common', 'Behind the trunk of grove 5, next to the ring.']]);
  chest('sab-auction', 6, [['sab-c6', 115, 71, 'reinforced', 'Behind the fence of the abandoned house in grove 6.', { give: { coins: 120, items: [['medkit', 1]] }, old: 1 }], ['au-six', 127, 52, 'common', 'Behind the trunk of grove 6.']]);
  chest('sab-auction', 7, [['au-wharf', 128, 104, 'reinforced', 'At the end of the western wharf of grove 7, in front of the wreck.']]);
  chest('sab-auction', 8, [['sab-c8', 44, 99, 'rare', 'In the camp of grove 8, under everybody’s nose.', { give: { coins: 180, items: [['bigmedkit', 1]] }, old: 1 }], ['au-eight', 15, 85, 'common', 'Behind the trunk of grove 8.']]);
  chest('sab-bar', 10, [['ba-ten', 68, 38, 'common', 'Behind the trunk of grove 10.']]);
  chest('sab-bar', 11, [['ba-eleven', 132, 18, 'common', 'Behind the trunk of grove 11.']]);
  chest('sab-bar', 12, [['sab-c12', 39, 13, 'reinforced', 'On the terraces of grove 12, next to the tent.', { give: { coins: 110, items: [['goggles', 1]] }, old: 1 }], ['ba-twelve', 11, 12, 'common', 'Behind the trunk of grove 12.']]);
  chest('sab-bar', 14, [['ba-fourteen', 140, 46, 'common', 'Behind the trunk of grove 14.'], ['ba-hull', 124, 56, 'epic', 'Behind the ship that became an inn, between the hull and the grass.']]);
  chest('sab-bar', 15, [['sab-c15', 145, 92, 'reinforced', 'At the end of the floating village.', { give: { coins: 130, items: [['shell', 1]] }, old: 1 }], ['ba-fifteen', 107, 79, 'reinforced', 'Behind the trunk of grove 15.']]);
  chest('sab-bar', 16, [['ba-sixteen', 8, 48, 'common', 'Behind the trunk of grove 16.']]);
  chest('sab-bar', 17, [['ba-seventeen', 28, 81, 'reinforced', 'Behind the trunk of grove 17, with a view of the graves.']]);
  chest('sab-bar', 18, [['ba-eighteen', 102, 72, 'common', 'Behind the trunk of grove 18.', { give: { items: [['map_right', 1]] } }]]);
  chest('sab-port', 20, [['po-twenty', 70, 11, 'common', 'Behind the trunk of grove 20.']]);
  chest('sab-port', 21, [['sab-c21', 79, 9, 'rare', 'Under the watchtower of grove 21.', { give: { coins: 150, items: [['bigmedkit', 1]] }, old: 1 }], ['po-twenty1', 111, 8, 'common', 'Behind the trunk of grove 21.']]);
  chest('sab-port', 24, [['po-twenty4', 110, 50, 'common', 'Behind the trunk of grove 24.', { give: { items: [['map_left', 1]] } }]]);
  chest('sab-port', 25, [['sab-c25', 23, 100, 'reinforced', 'Behind the warehouses of grove 25.', { give: { coins: 140, items: [['smoke', 2]] }, old: 1 }], ['po-twenty5', 47, 74, 'reinforced', 'Behind the trunk of grove 25.']]);
  chest('sab-port', 26, [['po-twenty6', 138, 48, 'common', 'Behind the trunk of grove 26.'], ['dig-halves', 144, 64, 'epic', 'Under the sand east of the pirates’ tents.', { dig: 1 }]]);
  chest('sab-port', 27, [['po-twenty7', 40, 32, 'common', 'Behind the trunk of grove 27.'], ['po-dock', 14, 56, 'rare', 'At the end of the middle pier, in front of the big ship.', { key: 'key_fish' }]]);
  chest('sab-port', 28, [['sab-c28', 11, 15, 'reinforced', 'Between the stones, next to the old lighthouse.', { give: { coins: 130, items: [['medkit', 2]] }, old: 1 }], ['po-twenty8', 27, 8, 'common', 'Behind the trunk of grove 28.']]);
  chest('sab-port', 29, [['sab-c29', 142, 101, 'rare', 'Behind the leaves in the far south-east of grove 29.', { give: { coins: 220, items: [['bigmedkit', 1], ['stamtonic', 2]] }, old: 1 }], ['po-roots', 125, 96, 'reinforced', 'In the ring of roots of grove 29.']]);
  // the hidden places (treasure-dens.js)
  chest('den-vault', 1, [['dv-twelve', 15, 5, 'legendary', 'In the vault of the auction house, on shelf twelve.', { give: { items: [['lastword', 1]] } }]]);
  chest('den-tunnel', 25, [['dn-wall', 26, 4, 'secret', 'In the tunnel between grove 25 and grove 7, behind a wall that is not a wall.', { give: { items: [['dockfists', 1]] } }]]);
  chest('den-crypt', 17, [['dc-bell', 13, 11, 'secret', 'Under the white pavilion of grove 17.', { give: { items: [['bellbreaker', 1]] } }]]);
  chest('den-clock', 63, [['dk-gears', 14, 8, 'secret', 'Behind the face of the great clock.', { give: { items: [['rattle', 1]] } }]]);
  chest('den-toys', 33, [['dt-toys', 13, 6, 'secret', 'In the cellar behind the puppet stage.', { give: { items: [['starling', 1]] } }]]);
  chest('den-roof', 70, [['dr-sky', 20, 9, 'legendary', 'On the roof of the Grand Hotel, which does not exist.', { key: 'key_roof', give: { items: [['skycoat', 1]] } }]]);
  chest('den-hollow', 29, [['dh-heart', 14, 8, 'secret', 'In the heart of the great tree of grove 29.', { give: { items: [['rootstaff', 1]] } }]]);
  chest('den-wreck', 59, [['dw-hold', 23, 6, 'legendary', 'In the drowned hold, where the sea never quite left.', { give: { items: [['tidefork', 1]] } }]]);

  // ================= found once: keys, papers, glass animals =================
  // [id, place, x, y, item, picture]. The picture is how it lies there: key, paper, glass
  const ONCE = [];
  const once = (place, look, rows) => { for (const [item, x, y, where] of rows) ONCE.push({ id: 'on-' + item, place, x, y, item, look, where }); };
  once('sab-shore', 'key', [['key_rust', 57, 46, 'On the beach of grove 41.']]);
  once('sab-bar', 'key', [['key_twelve', 25, 18, 'On the terraces of grove 12, under the laundry.']]);
  once('sab-hotel', 'key', [['key_roof', 14, 44, 'Behind the trunk of grove 75.']]);
  once('sab-port', 'key', [['key_fish', 61, 78, 'By the nets, at the houses on stilts.'], ['key_light', 16, 11, 'Behind the old lighthouse.']]);
  once('sab-shore', 'paper', [['doc_bubbles', 93, 26, 'On the terrace of grove 41.']]);
  once('sab-tourist', 'paper', [['doc_list', 86, 16, 'On the lower terrace of grove 44.']]);
  once('sab-yard', 'paper', [['doc_rings', 45, 62, 'In front of the workshops of grove 57.'], ['doc_wreck', 133, 100, 'On the Breakers’ Beach.']]);
  once('sab-park', 'paper', [['doc_lamps', 28, 98, 'By the benches of grove 39.'], ['doc_toys', 94, 31, 'Next to the puppet stage.']]);
  once('sab-town', 'paper', [['doc_clock', 51, 52, 'Behind the trunk of grove 61.'], ['doc_arches', 29, 58, 'In front of the theatre.']]);
  once('sab-hotel', 'paper', [['doc_roof', 62, 62, 'Behind the little white palace.']]);
  once('sab-auction', 'paper', [['doc_vault', 18, 28, 'Among the cages of grove 2.']]);
  once('sab-bar', 'paper', [['doc_sexton', 51, 92, 'Behind the hut above the southern beach.']]);
  once('sab-port', 'paper', [['doc_tunnel', 36, 94, 'Between the warehouses of grove 25.'], ['doc_keeper', 14, 20, 'At the camp of the old lighthouse.'], ['doc_hollow', 117, 97, 'Between the roots of grove 29.'], ['doc_slate', 60, 26, 'At the fish market of grove 20.']]);
  once('sab-shore', 'glass', [['gl_fish', 85, 63, 'At the corner of the docks.']]);
  once('sab-tourist', 'glass', [['gl_snail', 38, 58, 'Behind the trunk of grove 47.']]);
  once('sab-road', 'glass', [['gl_hare', 67, 21, 'Behind the eastern trunk of grove 50.']]);
  once('sab-yard', 'glass', [['gl_whale', 101, 55, 'Behind the trunk of grove 54.']]);
  once('sab-park', 'glass', [['gl_crane', 56, 14, 'Behind the trunk of grove 33.'], ['gl_fox', 46, 57, 'Behind the trunk of grove 37.']]);
  once('sab-town', 'glass', [['gl_turtle', 92, 13, 'Behind the trunk of grove 63.']]);
  once('sab-hotel', 'glass', [['gl_moth', 101, 22, 'Behind the trunk of grove 70.']]);
  once('sab-port', 'glass', [['gl_crab', 112, 22, 'Behind the trunk of grove 22.']]);
  once('sab-bar', 'glass', [['gl_owl', 92, 16, 'Behind the trunk of grove 19.']]);
  once('den-wreck', 'glass', [['gl_jelly', 2, 7, 'In the drowned hold.']]);
  once('den-clock', 'glass', [['gl_mouse', 4, 10, 'Between the wheels of the great clock.']]);

  // ================= what fills itself again =================
  // KINDS of containers and of things on the ground: tier = how long they take (CONFIG.RESPAWN_HOURS), one = one of these, luck = and sometimes this
  const FILLS = {
    crate:   { tier: 'basic', name: 'Straw Crate', label: 'Look into the crate', one: [{ nails: 4 }, { plank: 1, nails: 2 }, { scrap: 2 }, { rope: 1, nails: 2 }], luck: { copper: .08 } },
    keg:     { tier: 'basic', name: 'Barrel with a Tap', label: 'Open the tap', one: [{ stamtonic: 1 }, { salt: 3 }, { pitch: 1 }, { spice: 1 }], luck: {} },
    sacks:   { tier: 'basic', name: 'Pile of Sacks', label: 'Look between the sacks', one: [{ rice: 3 }, { rice: 1, salt: 2 }, { greens: 2 }, { spice: 1 }], luck: {} },
    basket:  { tier: 'basic', name: 'Fish Basket', label: 'Take a few fish', one: [{ seafish: 2 }, { seafish: 1, salt: 1 }, { seafish: 3 }], luck: {} },
    toolbox: { tier: 'uncommon', name: 'Tool Chest', label: 'Search the tool chest', one: [{ nails: 12 }, { bronzefit: 1, nails: 5 }, { ironingot: 1, nails: 4 }, { copper: 2 }], luck: { repairkit: .1, steelplate: .06 } },
    medcrate: { tier: 'uncommon', name: 'Doctor’s Crate', label: 'Open the doctor’s crate', one: [{ herbs: 3 }, { medkit: 1 }, { antidote: 1, herbs: 1 }, { sailcloth: 1, herbs: 1 }], luck: { herbtea: .08 } },
    bale:    { tier: 'uncommon', name: 'Bale of Cloth', label: 'Untie the bale', one: [{ sailcloth: 2 }, { leather: 1, sailcloth: 1 }, { rope: 3 }], luck: { leather: .2 } },
    cache:   { tier: 'special', name: 'Abandoned Supplies', label: 'Look under the tarp', one: [{ steelplate: 1, nails: 10 }, { ironingot: 3, rope: 3 }, { leather: 3, copper: 3 }, { glass: 2, bronzefit: 3 }], luck: { bigmedkit: .12, wapometal: .008 } },
    // on the ground: they only grow or wash up again
    timber:  { tier: 'basic', ground: 1, name: 'Washed-up Timber', label: 'Pick up the timber', one: [{ driftwood: 1 }, { driftwood: 2 }], luck: {} },
    herb:    { tier: 'basic', ground: 1, name: 'Wild Herbs', label: 'Pick the herbs', one: [{ herbs: 1 }], luck: { greens: .3 } },
    cord:    { tier: 'basic', ground: 1, name: 'Lost Rope', label: 'Pick up the rope', one: [{ rope: 1 }], luck: {} },
    shells:  { tier: 'basic', ground: 1, name: 'Salt Shells', label: 'Pick up the shells', one: [{ salt: 1 }, { salt: 2 }], luck: {} },
    // these were already there: piles, nets, gardens, wrecks (their places are in the maps of the groves)
    logs:       { tier: 'uncommon', name: 'Log Pile', label: 'Take some good timber', one: [{ driftwood: 4 }, { driftwood: 5 }, { driftwood: 6 }], luck: {} },
    planks:     { tier: 'uncommon', name: 'Stack of Planks', label: 'Take a few planks', one: [{ plank: 3 }, { plank: 4 }, { plank: 5 }], luck: {} },
    scrapheap:  { tier: 'uncommon', name: 'Scrap Heap', label: 'Search the scrap heap', one: [{ scrap: 4, nails: 5 }, { copper: 2, scrap: 2 }, { bronzefit: 1, nails: 6 }, { ironingot: 1, scrap: 3 }, { nails: 10 }], luck: { glass: .12, steelplate: .08, wapometal: .006 } },
    nets:       { tier: 'uncommon', name: 'Drying Nets', label: 'Take what is in the nets', one: [{ seafish: 3, rope: 1 }, { seafish: 2, rope: 2 }, { seafish: 4 }], luck: {} },
    crops:      { tier: 'uncommon', name: 'Vegetable Bed', label: 'Pick a few vegetables', one: [{ greens: 4 }, { greens: 3, herbs: 1 }], luck: {} },
    mushrooms:  { tier: 'uncommon', name: 'Mushrooms', label: 'Look between the mushrooms', one: [{ herbs: 2 }, { greens: 2, herbs: 1 }, { herbs: 3 }], luck: {} },
    flowers:    { tier: 'uncommon', name: 'Flower Bed', label: 'Pick what a doctor would pick', one: [{ herbs: 1 }, { herbs: 2 }, { greens: 2 }], luck: {} },
    resin:      { tier: 'special', name: 'Resin Barrels', label: 'Scrape a little resin', one: [{ resin: 2 }, { resin: 2, pitch: 3 }, { resin: 1, pitch: 6 }], luck: {} },
    sails:      { tier: 'special', name: 'Drying Sail', label: 'Ask for a cut of sailcloth', one: [{ sailcloth: 4 }, { sailcloth: 5 }, { sailcloth: 6 }], luck: {} },
    wreck:      { tier: 'special', name: 'Wreck', label: 'Search the wreck', one: [{ plank: 5, nails: 8 }, { ironingot: 2, rope: 3 }, { copper: 3, glass: 1 }, { leather: 2, bronzefit: 2 }], luck: { steelplate: .2, skbone: .06, wapometal: .01 } },
    still:      { tier: 'uncommon', name: 'Still', label: 'Look behind the still', one: [{ spice: 2 }, { spice: 1 }, { stamtonic: 1 }, { glass: 1 }], luck: { copper: .3 } },
    rowboat:    { tier: 'uncommon', name: 'Rowing Boat', label: 'Look under the seats', one: [{ rope: 1 }, { seafish: 2 }, { nails: 4 }], luck: { sailcloth: .15 } },
    laundry:    { tier: 'special', name: 'Laundry', label: 'Take a cloth nobody wants', one: [{ sailcloth: 2 }, { sailcloth: 3 }], luck: {} },
  };
  // [picture, x, y]. The number of a container inside its section is its name in the saves: add new ones at the end of a row, never in the middle
  const FILL = {
    'sab-shore': [['crate', 83, 61], ['timber', 16, 66], ['shells', 41, 42], ['timber', 95, 45], ['herb', 60, 47], ['shells', 105, 66], ['cord', 29, 64], ['basket', 65, 64]],
    'sab-tourist': [['crate', 46, 44], ['keg', 64, 29], ['sacks', 104, 43], ['medcrate', 11, 33], ['shells', 10, 59], ['herb', 27, 63], ['timber', 40, 73], ['crate', 88, 63], ['shells', 113, 29], ['bale', 45, 49]],
    'sab-road': [['basket', 62, 36], ['timber', 9, 30], ['shells', 76, 33], ['herb', 24, 42], ['cord', 34, 47]],
    'sab-grove13': [['herb', 26, 88], ['timber', 6, 60], ['crate', 24, 81]],
    'sab-yard': [['toolbox', 30, 47], ['crate', 45, 35], ['keg', 52, 47], ['toolbox', 90, 75], ['cache', 144, 30], ['crate', 104, 68], ['toolbox', 128, 57], ['sacks', 38, 62], ['cache', 110, 102], ['timber', 141, 92], ['timber', 8, 44], ['shells', 145, 97], ['cord', 102, 102], ['crate', 46, 84], ['basket', 89, 87], ['timber', 12, 88], ['toolbox', 67, 47], ['crate', 24, 110]],
    'sab-park': [['sacks', 62, 65], ['crate', 95, 22], ['keg', 100, 97], ['herb', 12, 23], ['herb', 116, 40], ['crate', 12, 91], ['shells', 135, 30], ['bale', 67, 60], ['medcrate', 126, 64], ['crate', 128, 98], ['herb', 53, 44], ['cache', 88, 10]],
    'sab-town': [['crate', 33, 28], ['sacks', 98, 24], ['toolbox', 126, 8], ['keg', 107, 28], ['basket', 118, 100], ['bale', 47, 86], ['medcrate', 20, 30], ['crate', 88, 56], ['herb', 68, 42], ['shells', 137, 81], ['timber', 33, 96], ['sacks', 82, 88], ['crate', 134, 22], ['herb', 33, 73], ['cache', 139, 60]],
    'sab-hotel': [['medcrate', 33, 66], ['crate', 55, 15], ['bale', 110, 28], ['herb', 82, 17], ['shells', 9, 64], ['sacks', 76, 85], ['keg', 100, 86], ['crate', 132, 92], ['timber', 40, 93], ['herb', 128, 50], ['herb', 92, 15], ['basket', 118, 98], ['cache', 138, 16], ['crate', 30, 48]],
    'sab-auction': [['crate', 39, 40], ['keg', 57, 43], ['sacks', 110, 37], ['toolbox', 21, 18], ['cache', 139, 24], ['crate', 101, 87], ['keg', 47, 66], ['medcrate', 16, 59], ['bale', 125, 63], ['crate', 90, 34], ['cache', 8, 90], ['basket', 128, 88], ['timber', 86, 96], ['herb', 52, 15], ['timber', 136, 56], ['toolbox', 136, 89], ['crate', 58, 91], ['sacks', 101, 44]],
    'sab-bar': [['crate', 13, 24], ['keg', 116, 19], ['sacks', 66, 32], ['toolbox', 21, 53], ['cache', 7, 66], ['crate', 122, 90], ['basket', 134, 101], ['medcrate', 82, 29], ['bale', 94, 85], ['crate', 63, 97], ['keg', 112, 61], ['cache', 100, 10], ['timber', 20, 104], ['herb', 28, 9], ['herb', 60, 9], ['timber', 139, 75], ['crate', 69, 79], ['sacks', 95, 53]],
    'sab-port': [['crate', 35, 65], ['basket', 45, 21], ['keg', 105, 57], ['sacks', 51, 60], ['toolbox', 10, 91], ['cache', 8, 84], ['crate', 101, 6], ['bale', 121, 13], ['medcrate', 96, 31], ['crate', 144, 21], ['cache', 121, 89], ['keg', 118, 57], ['timber', 7, 25], ['shells', 24, 29], ['timber', 52, 96], ['basket', 69, 78], ['cord', 35, 45], ['toolbox', 29, 94], ['herb', 100, 23], ['crate', 52, 84]],
    'dawn-cove': [['timber', 16, 41], ['shells', 47, 33], ['basket', 28, 25], ['herb', 40, 49]],
    'den-tunnel': [['crate', 9, 9], ['keg', 41, 9]],
    'den-wreck': [['cache', 12, 5]],
  };

  // ================= secrets =================
  // den: you find it by walking in · at: [x, y, how close, in tiles]
  const SECRETS = [
    { id: 'vault', grove: 1, place: 'den-vault', name: 'The Vault of the Auction House', text: 'Twelve shelves. Eleven are empty, and it is better that way.' },
    { id: 'tunnel', grove: 25, place: 'den-tunnel', name: 'The Root Tunnel', text: 'From grove 25 to grove 7 without seeing the sun. The smugglers did not dig it. They only swept it.' },
    { id: 'crypt', grove: 17, place: 'den-crypt', name: 'The Hollow of the Bell', text: 'Under the white pavilion there is a bell as big as a house. It was never rung, because nobody ever got it out.' },
    { id: 'clock', grove: 63, place: 'den-clock', name: 'Behind the Clock Face', text: 'From inside, all the numbers are the wrong way round.' },
    { id: 'toys', grove: 33, place: 'den-toys', name: 'The Toymaker’s Cellar', text: 'Forty-one puppets upstairs. The forty-second never wanted to go on stage.' },
    { id: 'roof', grove: 70, place: 'den-roof', name: 'The Roof That Does Not Exist', text: 'The whole archipelago lies at your feet, and the wind smells of soap.' },
    { id: 'hollow', grove: 29, place: 'den-hollow', name: 'The Heart of the Tree', text: 'It is warm in here, and the walls are shiny. Pim was right.' },
    { id: 'hold', grove: 59, place: 'den-wreck', name: 'The Drowned Hold', text: 'The sea came in on the left side. It liked it here, and it stayed.' },
    { id: 'garden', grove: 69, place: 'sab-town', at: [9, 79, 4], solve: 'arches', name: 'The Garden with Manners', text: 'First in, then good evening, then out. The garden has not forgotten how it is done.' },
    { id: 'lift', grove: 38, place: 'sab-park', at: [57, 89, 4], solve: 'lamps', name: 'The Night Watchman’s Lift', text: 'Six blue lamps at the same moment. You did it with both your knees.' },
    { id: 'leaves', grove: 29, place: 'sab-port', at: [142, 101, 3], name: 'Behind the Leaves', text: 'Everybody sees the little island. Nobody sees what is behind it.' },
    { id: 'lastboat', grove: 79, place: 'sab-hotel', at: [144, 98, 3], name: 'Where the Last Boat Lies', text: 'The end of the archipelago: a landing stage, a boat, and a view that belongs to nobody.' },
  ];
  // doors that are not on any map. from = [place, x, y], step = where you stand when you come out (pixels away from the door; usually just below it), look = its picture · solve = the puzzle that opens it · key = the key that opens it (it stays open)
  const DENS = [
    { id: 'vault', place: 'den-vault', from: ['sab-auction', 61, 20], look: 'gate', label: 'Go down behind the auction house', key: 'key_twelve' },
    { id: 'tunnel', place: 'den-tunnel', from: ['sab-port', 43, 78], step: [-22, 3], look: 'hole', label: 'Crawl in between the roots' },
    { id: 'tunnel2', place: 'den-tunnel', far: 1, from: ['sab-auction', 111, 96], step: [-20, 0], look: 'hole', label: 'Crawl in between the roots' },
    { id: 'crypt', place: 'den-crypt', from: ['sab-bar', 12, 93], look: 'hatch', label: 'Climb down under the pavilion', solve: 'bells' },
    { id: 'clock', place: 'den-clock', from: ['sab-town', 71, 18], look: 'dial', label: 'Step behind the clock', solve: 'clock' },
    { id: 'toys', place: 'den-toys', from: ['sab-park', 88, 28], look: 'hatch', label: 'Go down behind the stage', key: 'key_toys' },
    { id: 'roof', place: 'den-roof', from: ['sab-hotel', 85, 25], look: 'stairs', label: 'Take the stairs of the staff' },
    { id: 'hollow', place: 'den-hollow', from: ['sab-port', 139, 87], look: 'crack', label: 'Squeeze through the crack in the bark' },
    { id: 'wreck', place: 'den-wreck', from: ['sab-yard', 132, 99], step: [0, 21], look: 'planks', label: 'Lift the loose planks' },
  ];

  // ================= puzzles =================
  // kind: order = touch things in the right order · dial = put the hands of a clock · path = walk through gates in the right order · run = light everything before the first one goes out · rings = three rings with pictures on a chest
  const SIGNS = ['bird', 'fish', 'rose', 'moon', 'crown', 'star', 'wave', 'anchor', 'hammer', 'key'];
  const PUZZLES = {
    bells: { name: 'The Five Bells of Grove 17', kind: 'order', place: 'sab-bar', near: 26, center: [27, 97], nodes: [['rose', 14, 98], ['crown', 22, 101], ['bird', 31, 100], ['moon', 37, 101], ['fish', 43, 97]], answer: ['bird', 'fish', 'rose', 'moon', 'crown'], done: 'Under the white pavilion something very heavy has moved.', sets: 'crypt' },
    clock: { name: 'The Stopped Clock', kind: 'dial', place: 'sab-town', near: 4, center: [71, 18], answer: [7, 30], done: 'The clock takes a breath. Behind it, a door opens.', sets: 'clock' },
    arches: { name: 'The Green Garden', kind: 'path', place: 'sab-town', near: 16, center: [10, 77], nodes: [['road', 9, 71], ['middle', 9, 77], ['light', 9, 83]], wide: 1, answer: ['middle', 'light', 'road'], done: 'The garden bows. Between the arches stands something that was not there before.' },
    lamps: { name: 'The Six Blue Lamps', kind: 'run', place: 'sab-park', near: 40, center: [57, 89], time: 26, nodes: [['a', 36, 68], ['b', 53, 66], ['c', 71, 67], ['d', 69, 85], ['e', 48, 98], ['f', 32, 93]], done: 'Six lamps burn at once. Next to the slide something comes up from below.' },
    rings: { name: 'Old Tom’s Lunch Chest', kind: 'rings', place: 'sab-yard', near: 4, center: [140, 12], signs: ['star', 'fish', 'anchor', 'wave', 'moon', 'hammer'], answer: ['wave', 'star', 'fish'], done: 'Click, click, click. Old Tom would be very angry.', marks: [['wave', 32, 31, 'Chalk on the foot of the crane: a wave.'], ['star', 91, 64, 'Chalk on the edge of the dock: a star.'], ['fish', 21, 51, 'Chalk on the old anchor: a fish.']] },
  };

  return { CONFIG, CATS, POOLS, TABLES, GEAR, KEYS, MAPS, DOCS, GLASS, ANIMALS, CHESTS: L, ONCE, FILLS, FILL, SECRETS, DENS, PUZZLES, SIGNS };
})();
if (window.ITEMS) { const T = TREASURES; ITEMS.add([...T.GEAR, ...T.KEYS, ...T.MAPS, ...T.DOCS, ...T.ANIMALS]); }

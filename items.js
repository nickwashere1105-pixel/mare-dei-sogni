// Mare dei Sogni — item database, rarity, loot tables and the inventory model.
// Add an entry to ITEMS and it exists everywhere: inventory, equipment, loot, icons.
'use strict';
window.ITEMS = (() => {
  const RARITY = {
    common:    { name: 'Common',    color: '#b8b0a0', order: 0 },
    uncommon:  { name: 'Uncommon',  color: '#7fc46a', order: 1 },
    rare:      { name: 'Rare',      color: '#5a9ae8', order: 2 },
    epic:      { name: 'Epic',      color: '#b07ae8', order: 3 },
    legendary: { name: 'Legendary', color: '#e8a83a', order: 4 },
    mythical:  { name: 'Mythical',  color: '#ff6a5e', order: 5 },
  };
  const CATEGORIES = [
    { id: 'all', name: 'All', icon: 'bag' }, { id: 'weapon', name: 'Weapons', icon: 'sword' }, { id: 'armor', name: 'Armor', icon: 'shirt' },
    { id: 'accessory', name: 'Accessories', icon: 'ring' }, { id: 'consumable', name: 'Consumables', icon: 'potion' }, { id: 'material', name: 'Materials', icon: 'wood' },
    { id: 'quest', name: 'Quest Items', icon: 'map' }, { id: 'misc', name: 'Miscellaneous', icon: 'scroll' },
  ];
  const CURRENCY = { name: 'Berry', short: 'B', icon: 'coins', deathLoss: 0 }; // deathLoss = fraction lost on death (future death penalty)
  // equip load bands: ratio of current / max load
  const LOAD = [
    { id: 'light', name: 'Light', max: 0.3, speed: 1.06, dodge: 1.15, dodgeCost: 0.9, color: '#7fc46a' },
    { id: 'medium', name: 'Medium', max: 0.7, speed: 1, dodge: 1, dodgeCost: 1, color: '#d2a94e' },
    { id: 'heavy', name: 'Heavy', max: 1.0, speed: 0.9, dodge: 0.78, dodgeCost: 1.15, color: '#d88a3a' },
    { id: 'over', name: 'Overloaded', max: Infinity, speed: 0.62, dodge: 0.4, dodgeCost: 1.5, color: '#d8644e' },
  ];
  const SLOTS = [
    { id: 'main', name: 'Main Hand', accepts: ['weapon'] }, { id: 'off', name: 'Off-Hand', accepts: ['weapon'], note: 'Swap with the mouse wheel / D-pad ← →' },
    { id: 'third', name: 'Third Sword', accepts: ['weapon'], kind: 'katana', note: 'Held between the teeth: Santoryu only' },
    { id: 'head', name: 'Head', accepts: ['armor'], part: 'head' }, { id: 'body', name: 'Body', accepts: ['armor'], part: 'body' }, { id: 'legs', name: 'Legs', accepts: ['armor'], part: 'legs' },
    { id: 'acc1', name: 'Accessory 1', accepts: ['accessory'] }, { id: 'acc2', name: 'Accessory 2', accepts: ['accessory'] },
    { id: 'q1', name: 'Quick Item 1', accepts: ['consumable'], quick: 0 }, { id: 'q2', name: 'Quick Item 2', accepts: ['consumable'], quick: 1 },
    { id: 'q3', name: 'Quick Item 3', accepts: ['consumable'], quick: 2 }, { id: 'q4', name: 'Quick Item 4', accepts: ['consumable'], quick: 3 },
  ];

  // ---------- weapons (base = creator weapon id, used for fighting-style compatibility; kind = combat profile + sprite) ----------
  const W = (id, name, base, kind, cls, dmg, speed, stam, weight, scale, rarity, desc, extra = {}) => ({ id, name, cat: 'weapon', base, kind, cls, dmg, speed, stam, weight, scale, rarity, desc, upgrade: 0, ...extra });
  const LIST = [
    // the old weapons are gone: the new ones are written here (W above), and their two signature moves in swords.js
    W('wado', 'Wado Ichimonji', 'katana', 'katana', 'Sword', 142, 'Fast', 17, 3.8, { str: 'C', dex: 'B', tec: 'A' }, 'legendary', 'One of the 21 Great Grade swords. White scabbard, white hilt, a straight and honest edge. Zoro carries it for a promise.', { skill: { name: 'Shishi Sonson' }, skill2: '36 Pound Phoenix' }),
    W('kitetsu', 'Sandai Kitetsu', 'katana', 'katana', 'Sword', 130, 'Fast', 17, 3.9, { str: 'B', dex: 'B', tec: 'B' }, 'epic', 'The third Kitetsu, a cursed blade with a wild wave along its edge. It bought Zoro\'s trust by failing to take his arm.', { skill: { name: 'Yakkodori' }, skill2: 'Baki' }),
    W('shusui', 'Shusui', 'katana', 'katana', 'Sword', 150, 'Fast', 20, 5.2, { str: 'B', dex: 'C', tec: 'B' }, 'legendary', 'A black blade, one of the 21 Great Grade swords. The samurai Ryuma wielded it, and it is heavy in the hand.', { skill: { name: 'Daishinkan' }, skill2: '360 Pound Phoenix' }),
    W('enma', 'Enma', 'katana', 'katana', 'Sword', 156, 'Fast', 20, 4.4, { str: 'B', dex: 'B', tec: 'A' }, 'legendary', 'One of the 21 Great Grade swords, once Kozuki Oden\'s. It draws the Haki out of whoever swings it and cuts deeper than asked.', { skill: { name: 'Hiryu Kaen' }, skill2: '1080 Pound Phoenix' }),
    W('habakiri', 'Ame no Habakiri', 'katana', 'katana', 'Sword', 158, 'Fast', 20, 4.6, { str: 'B', dex: 'B', tec: 'A' }, 'legendary', 'One of the 21 Great Grade swords, the other of Kozuki Oden\'s two blades. Its name says it can cut the heavens.', { skill: { name: 'Heavenly Severance' }, skill2: 'Ama no Ryu' }),
    W('yoru', 'Yoru', 'greatsword', 'greatsword', 'Sword', 172, 'Slow', 28, 9, { str: 'A', dex: 'C', tec: 'B' }, 'legendary', 'The black blade of Dracule Mihawk, one of the twelve Supreme Grade swords. A cross as long as its bearer, and it cuts whatever he asks of it.', { skill: { name: "World's Edge" }, skill2: 'Black Horizon' }),
    // clubs, staffs and the rest: their moves are in arms.js
    W('hassaikai', 'Hassaikai', 'greatsword', 'greatsword', 'Club', 188, 'Slow', 26, 14, { str: 'A', dex: 'D', tec: 'C' }, 'mythical', 'Kaido\'s iron club, studded from the middle to the head. Heavier than a man, and he swings it with one hand.', { skill: { name: 'Thunder Bagua' }, skill2: 'Ragnaraku' }),
    W('takeru', 'Takeru', 'greatsword', 'greatsword', 'Club', 174, 'Slow', 24, 12, { str: 'B', dex: 'C', tec: 'C' }, 'mythical', 'The iron club Yamato swings in Wano. Long, studded and as cold to the touch as snow.', { skill: { name: 'Raimei Hakke' }, skill2: 'Shinsoku Hakujaku' }),
    W('ragnir', 'Ragnir', 'greatsword', 'greatsword', 'Hammer', 196, 'Slow', 28, 16, { str: 'S', dex: 'D', tec: 'C' }, 'mythical', 'The hammer of Elbaph that Loki carries. Purple lightning wakes when it lands.', { skill: { name: 'Thorheim' }, skill2: 'Ragna Izuchi' }),
    W('mogura', 'Mogura', 'spear', 'spear', 'Spear', 118, 'Normal', 13, 3, { str: 'B', dex: 'B', tec: 'A' }, 'legendary', 'Katakuri\'s great trident. He stabs with it faster than the eye follows.', { skill: { name: 'Triple Jab' }, skill2: 'Spiral Drill' }),
    W('jitte', 'Nanashaku Jitte', 'staff', 'staff', 'Jitte', 122, 'Normal', 13, 4, { str: 'B', dex: 'B', tec: 'B' }, 'legendary', 'Smoker\'s long jitte. Its tip is Seastone, which takes the strength out of a Devil Fruit user.', { skill: { name: 'Seastone Thrust' }, skill2: 'Tidal Swing' }),
    W('alvidamace', 'Alvida\'s Iron Mace', 'greatsword', 'greatsword', 'Mace', 150, 'Slow', 20, 10, { str: 'B', dex: 'D', tec: 'D' }, 'epic', 'The studded iron mace Alvida swung at anyone who did not call her beautiful.', { skill: { name: 'Iron Swing' }, skill2: 'Iron Twister' }),
    W('nonosama', 'Nonosama Staff', 'staff', 'staff', 'Staff', 118, 'Fast', 13, 3, { str: 'C', dex: 'A', tec: 'B' }, 'legendary', 'Enel\'s golden staff from Skypiea. Gold carries lightning.', { skill: { name: 'Golden Bolt' }, skill2: { name: 'Sky Judgment' } }),
    W('sabopipe', 'Sabo\'s Pipe', 'staff', 'staff', 'Staff', 112, 'Fast', 12, 3, { str: 'B', dex: 'B', tec: 'C' }, 'legendary', 'The iron pipe Sabo has carried since Gray Terminal.', { skill: { name: 'Pipe Storm' }, skill2: { name: 'Gale Crescent' } }),
    W('kumadoristaff', 'Kumadori\'s Staff', 'staff', 'staff', 'Staff', 114, 'Fast', 12, 3, { str: 'B', dex: 'B', tec: 'B' }, 'legendary', 'The ringed staff of CP9\'s Kumadori. It chimes before it strikes.', { skill: { name: 'Spiral Thrust' }, skill2: { name: 'Chime Waves' } }),
    W('mr4bat', 'Mr. 4\'s Bat', 'greatsword', 'greatsword', 'Bat', 146, 'Slow', 22, 12, { str: 'A', dex: 'E', tec: 'C' }, 'epic', 'The four-ton metal bat of Mr. 4 of Baroque Works.', { skill: { name: 'Punk Knock' }, skill2: { name: 'Cleanup Charge' } }),
    W('kalifawhip', 'Kalifa\'s Thorn Whip', 'cutlass', 'cutlass', 'Whip', 116, 'Fast', 13, 2, { str: 'D', dex: 'A', tec: 'B' }, 'epic', 'The thorned whip of Kalifa of CP9.', { skill: { name: 'Thorn Whirl' }, skill2: { name: 'Thorn Cage' } }),
    W('sadiwhip', 'Sadi\'s Red Whip', 'cutlass', 'cutlass', 'Whip', 118, 'Fast', 13, 2, { str: 'C', dex: 'A', tec: 'C' }, 'epic', 'The long red whip of Sadi, chief guard of Impel Down.', { skill: { name: 'Red Storm' }, skill2: { name: 'Red Viper' } }),
    W('ironfist', 'Fullbody\'s Iron Knuckles', 'knuckles', 'knuckles', 'Knuckles', 110, 'Fast', 11, 2, { str: 'B', dex: 'B', tec: 'D' }, 'epic', 'The iron knuckles of the Marine called Iron Fist Fullbody.', { skill: { name: 'Iron Quake' }, skill2: { name: 'Shockwave Cannon' } }),
    W('ganfalllance', 'Gan Fall\'s Lance', 'spear', 'spear', 'Lance', 128, 'Normal', 16, 7, { str: 'B', dex: 'B', tec: 'C' }, 'epic', 'The knight\'s lance of Gan Fall, the Sky Knight of Skypiea.', { skill: { name: 'Sky Whirlwind' }, skill2: { name: 'Sky Knight\'s Dive' } }),
    W('gintonfa', 'Gin\'s Iron Tonfas', 'daggers', 'daggers', 'Tonfas', 108, 'Fast', 12, 5, { str: 'B', dex: 'A', tec: 'D' }, 'epic', 'The ball-weighted tonfas of Gin, battle commander of the Krieg Pirates.', { skill: { name: 'Man-Demon Whirl' }, skill2: { name: 'Man-Demon Smash' } }),
    W('onitake', 'Onitake', 'staff', 'staff', 'Staff', 122, 'Fast', 14, 3, { str: 'A', dex: 'B', tec: 'C' }, 'legendary', 'Vice Admiral Vergo\'s bamboo pole. Coated in Haki it hits like iron.', { skill: { name: 'Demon Sweep' }, skill2: { name: 'Crushing Blow' } }),
    W('daisenso', 'Great War Spear', 'spear', 'spear', 'Spear', 126, 'Slow', 17, 4, { str: 'A', dex: 'C', tec: 'B' }, 'legendary', 'Don Krieg\'s spear. The harder it strikes, the bigger the blast.', { skill: { name: 'Blast Wheel' }, skill2: { name: 'Point-Blank Blast' } }),
    W('fukaboshi', 'Fukaboshi\'s Trident', 'spear', 'spear', 'Trident', 120, 'Normal', 14, 3, { str: 'A', dex: 'B', tec: 'B' }, 'legendary', 'The trident of the eldest prince of Ryugu Kingdom. The sea answers it.', { skill: { name: 'Maelstrom' }, skill2: { name: 'Sea Fall' } }),
    W('beckman', 'Beckman\'s Rifle', 'rifle', 'rifle', 'Rifle', 124, 'Normal', 14, 3, { str: 'B', dex: 'A', tec: 'A' }, 'legendary', 'The long flintlock of Benn Beckman, first mate of the Red Hair Pirates.', { skill: { name: 'Piercing Shot' }, skill2: { name: 'Scatter Volley' } }),
    W('burnbazooka', 'Wyper\'s Burn Bazooka', 'rifle', 'rifle', 'Bazooka', 132, 'Slow', 18, 9, { str: 'B', dex: 'C', tec: 'A' }, 'epic', 'The bazooka of Wyper, leader of the Shandian warriors.', { skill: { name: 'Burn Shell' }, skill2: { name: 'Triple Shell' } }),
    W('senriku', 'Van Augur\'s Senriku', 'rifle', 'rifle', 'Rifle', 130, 'Normal', 15, 3, { str: 'C', dex: 'S', tec: 'A' }, 'legendary', 'The long rifle of Van Augur, sniper of the Blackbeard Pirates.', { skill: { name: 'Perfect Shot' }, skill2: { name: 'Thousand-Mile Shot' } }),
    W('heatjavelin', 'Shura\'s Heat Javelin', 'spear', 'spear', 'Lance', 126, 'Normal', 16, 6, { str: 'B', dex: 'B', tec: 'C' }, 'epic', 'The red-hot lance of Shura, priest of Skypiea, heated by a dial in its shaft.', { skill: { name: 'Heat Sweep' }, skill2: { name: 'Burning Pierce' } }),
    W('neptunetrident', 'Neptune\'s Trident', 'spear', 'spear', 'Trident', 138, 'Slow', 19, 8, { str: 'A', dex: 'C', tec: 'C' }, 'legendary', 'The great golden trident of Neptune, king of the Ryugu Kingdom.', { skill: { name: 'Sea King\'s Thrust' }, skill2: { name: 'Abyss Whirlpool' } }),
    W('kalgaraspear', 'Kalgara\'s Spear', 'spear', 'spear', 'Spear', 124, 'Normal', 15, 6, { str: 'B', dex: 'B', tec: 'C' }, 'epic', 'The spear of Kalgara, the great warrior of Shandora.', { skill: { name: 'Serpent Slayer' }, skill2: { name: 'Twin Fangs' } }),
    W('burnblade', 'Burn Blade', 'spear', 'spear', 'Spear', 118, 'Normal', 14, 5, { str: 'C', dex: 'B', tec: 'B' }, 'rare', 'The Shandian spear Kamakiri carries: a wooden stick with a Breath Dial that burns as a blade.', { skill: { name: 'Burn Slash' }, skill2: { name: 'Burning Whirlwind' } }),
    W('dosunhammer', 'Dosun\'s Hammer', 'greatsword', 'greatsword', 'Hammer', 140, 'Slow', 20, 12, { str: 'S', dex: 'D', tec: 'D' }, 'epic', 'The giant hammer of Dosun, hammerhead fish-man of the New Fish-Man Pirates.', { skill: { name: 'T Shot' }, skill2: { name: 'Leaping Smash' } }),
    W('izopistol', 'Izo\'s Pistols', 'pistol', 'pistol', 'Pistol', 104, 'Fast', 10, 2, { str: 'C', dex: 'S', tec: 'B' }, 'legendary', 'The flintlocks of Izo, 16th division commander of the Whitebeard Pirates.', { skill: { name: 'Ricochet' }, skill2: { name: 'Weaving Shots' } }),
    W('climatact', 'Clima-Tact', 'staff', 'staff', 'Staff', 104, 'Fast', 12, 2.2, { str: 'D', dex: 'B', tec: 'S' }, 'legendary', 'Nami\'s weather staff. It gathers cloud and lets the thunder out.', { skill: { name: 'Thunder Lance Tempo' }, skill2: 'Thunderbolt Tempo' }),
    W('kurokabuto', 'Kuro Kabuto', 'slingshot', 'slingshot', 'Slingshot', 112, 'Normal', 11, 2.4, { str: 'D', dex: 'S', tec: 'B' }, 'legendary', 'Usopp\'s great black slingshot. The seeds it fires grow where they land.', { skill: { name: 'Devil' }, skill2: 'Firebird Star' }),
    W('unarmed', 'Unarmed', 'unarmed', 'unarmed', 'Fist', 50, 'Very fast', 9, 0, { str: 'D', dex: 'D', tec: 'D' }, 'common', 'Your own fists and feet. The style decides the rest.', { hidden: true }),
  ];
  // ---------- armor ----------
  const A = (id, name, part, def, weight, poise, rarity, desc, sprite, icon, extra = {}) => ({ id, name, cat: 'armor', part, def, weight, poise, rarity, desc, sprite, icon, ...extra });
  LIST.push(
    A('bandana', 'Pirate Bandana', 'head', 2, 0.3, 0, 'common', 'A sun-faded red cloth. Keeps sweat and hair out of your eyes.', { acc: 'bandana' }, ['bandana', { c: '#b0302a', d: '#7a2020' }]),
    A('tricorn', 'Captain’s Hat', 'head', 3, 0.8, 0, 'uncommon', 'A proper pirate captain’s hat, slightly crushed.', { acc: 'tricorn' }, ['hat', { c: '#2a2028', d: '#2a2028' }], { passive: '+10% Berry found.', coinMul: 1.1 }),
    A('ironhelm', 'Iron Helm', 'head', 8, 3.5, 3, 'uncommon', 'A dented iron cap. Heavy, hot and very reassuring.', { acc: 'helm' }, ['helm']),
    A('goggles', 'Sniper Goggles', 'head', 1, 0.4, 0, 'common', 'Tinted lenses for glare off the water.', { acc: 'goggles' }, ['goggles'], { passive: 'Lock-on range +25%.', lockMul: 1.25 }),
    A('shirt', 'Striped Shirt', 'body', 4, 1, 1, 'common', 'A sailor\'s striped shirt. Cheap and comfortable.', { clothes: 'shirt' }, ['striped', { c: '#e8e4d8', d: '#2f4a7a' }]),
    A('vest', 'Open Vest', 'body', 3, 0.8, 0, 'common', 'Shows off the scars. Protects almost nothing.', { clothes: 'vest' }, ['vest', { c: '#6a4a2a', d: '#4a2e1a' }]),
    A('tunic', 'Belted Tunic', 'body', 5, 2, 2, 'common', 'A long tunic cinched with a leather belt.', { clothes: 'tunic' }, ['tunic', { c: '#3a6a3a', d: '#5a3a1e' }]),
    A('wraps', 'Cloth Wraps', 'body', 3, 0.8, 1, 'common', 'Strips of cloth wound around chest and arms.', { clothes: 'wrap' }, ['wraps', { c: '#ddd4bc', d: '#a89878', e: '#2f4a7a' }]),
    A('rags', 'Ragged Clothes', 'body', 2, 0.6, 0, 'common', 'More holes than cloth.', { clothes: 'rags' }, ['rags', { c: '#8a7552', d: '#5a4632', e: '#2f4a7a' }]),
    A('tee', 'Plain T-Shirt', 'body', 3, 0.7, 0, 'common', 'Soft, square and honest. Somebody painted a wave on the chest, and it almost looks like a wave.', { clothes: 'tunic' }, ['tee', { c: '#4a7ab0', d: '#2f4a7a', w: '#f4eedc' }]),
    A('hoodie', 'Hooded Jumper', 'body', 6, 1.8, 1, 'uncommon', 'Thick wool, one big pocket for cold hands, and a hood for the days when you would rather not be seen.', { clothes: 'leather', clothHex: '#4f7a72' }, ['hoodie', { c: '#4f7a72', d: '#38584f' }]),
    A('jacket', 'Leather Jacket', 'body', 9, 3, 3, 'uncommon', 'Supple oiled leather. Turns a glancing cut.', { clothes: 'jacket', clothHex: '#6a4422' }, ['jacket', { c: '#6a4422', d: '#3a2414' }]),
    A('piratecoat', 'Pirate Captain’s Coat', 'body', 12, 5, 5, 'uncommon', 'A long red coat with brass buttons and a hundred stories in its stains.', { clothes: 'coat', clothHex: '#7a2424' }, ['coat', { c: '#7a2424', d: '#4a1414' }], { passive: '+3 poise.', poiseAdd: 3 }),
    A('guardcoat', 'Marine Coat', 'body', 14, 5.5, 5, 'rare', 'A white officer’s coat worn over the shoulders. The word on the back says Justice. Somebody is missing it.', { clothes: 'coat', clothHex: '#e4e8ea', trimHex: '#2a8a8a' }, ['coat', { c: '#e4e8ea', d: '#2a8a8a' }], { passive: 'Blocking costs 15% less stamina.', blockMul: 0.85 }),
    A('reinforced', 'Reinforced Leather Armor', 'body', 18, 8, 8, 'rare', 'Boiled leather plates riveted over a padded jerkin.', { clothes: 'leather', clothHex: '#5a3a1e' }, ['plate', { s: '#8a5a32', S: '#4a2e1a' }]),
    A('ironarmor', 'Heavy Iron Armor', 'body', 30, 16, 14, 'rare', 'A full iron cuirass. You will not be staggered easily. You will not be running far either.', { clothes: 'plate' }, ['plate']),
    A('trousers', 'Sailor Trousers', 'legs', 2, 1, 0, 'common', 'Rolled canvas trousers.', { pantsHex: '#2a3550' }, ['legs', { c: '#2a3550', d: '#1a2238' }]),
    A('shorts', 'Cut-Off Shorts', 'legs', 1, 0.4, 0, 'common', 'They were trousers until one very hot afternoon.', { pantsHex: '#4a6a94' }, ['shorts', { c: '#4a6a94', d: '#a8c0dc' }]),
    A('boots', 'Traveler\'s Boots', 'legs', 3, 1.2, 1, 'uncommon', 'Soft, broken-in boots that have walked half the world.', { bootsHex: '#5a3a1e' }, ['boots', { c: '#6a4422', d: '#3a2414' }], { passive: 'Move 5% faster; sprinting costs 10% less.', speedMul: 1.05, sprintMul: 0.9 }),
    A('greaves', 'Leather Greaves', 'legs', 6, 3, 2, 'common', 'Thick leather leggings with knee guards.', { pantsHex: '#5a3a1e', bootsHex: '#3a2414' }, ['legs', { c: '#5a3a1e', d: '#3a2414' }]),
    A('irongreaves', 'Iron Greaves', 'legs', 11, 7, 5, 'uncommon', 'Iron shin plates over heavy boots.', { pantsHex: '#6a6e78', bootsHex: '#4a4e58' }, ['boots', { c: '#8a8e98', d: '#5a5e68' }]),
  );
  // ---------- accessories ----------
  const AC = (id, name, rarity, desc, passive, fx, icon) => ({ id, name, cat: 'accessory', rarity, desc, passive, weight: 0.2, ...fx, icon });
  LIST.push(
    AC('seaglass', 'Kairoseki Shard', 'uncommon', 'A chip of Seastone, solid as the sea itself. Devil Fruit users feel weak just looking at it.', '+60 max HP.', { hpAdd: 60 }, ['charm', { c: '#4aa88a' }]),
    AC('ironring', 'Iron Ring', 'common', 'A plain iron band. Heavier than it should be.', '+6 defense.', { defAdd: 6 }, ['ring', { g: '#b4bac6', r: '#5a6070' }]),
    AC('gullfeather', 'News Coo Feather', 'uncommon', 'A feather from the birds that deliver the newspaper. Light on your feet, light in your head.', 'Rolling costs 15% less stamina.', { dodgeCostMul: 0.85 }, ['feather']),
    AC('medal', 'Drum Island Medal', 'rare', 'The medal of a doctor of Drum Island, the cherry blossom kingdom.', 'Healing items restore 20% more.', { healMul: 1.2 }, ['charm', { c: '#c0392b' }]),
    AC('shell', 'Baby Den Den Mushi', 'uncommon', 'A small snail that carries voices to its paired snail. Purupurupuru…', 'A keepsake: it does nothing yet.', {}, ['shell']),
    AC('lightinsignia', 'Light-Scarred Insignia', 'rare', 'A piece of gold braid from the coat of Admiral Kizaru, half melted by his own light. He did not come back for it.', 'You move 3% faster, rolling costs 10% less stamina, and light hurts you 10% less.', { speedMul: 1.03, dodgeCostMul: 0.9, lightMul: 0.9 }, ['star']),
    AC('compass', 'Vivre Card', 'common', 'A piece of paper made from someone’s nail. It moves on its own toward that person.', 'A keepsake: it does nothing yet.', {}, ['scroll']),
    // worn on the face and on the hands: they go together with any hat
    AC('spectacles', 'Round Spectacles', 'common', 'Thin brass and two clean circles of glass. The far end of the street has edges again.', 'Lock-on range +10%.', { lockMul: 1.1 }, ['glasses', { g: '#e8c04a', b: '#dff4fa' }]),
    AC('darkglasses', 'Smoked Glasses', 'uncommon', 'Black lenses in a straight frame. Nobody knows where you are looking, and that is most of a fight.', 'Lock-on range +8%. Light hurts you 6% less.', { lockMul: 1.08, lightMul: 0.94 }, ['glasses', { g: '#2a2430', b: '#5a5070' }]),
    AC('grinmask', 'Grinning Half-Mask', 'uncommon', 'It covers your mouth with a much better one.', '+3 poise.', { poiseAdd: 3 }, ['halfmask', { c: '#f4efe2', d: '#b0302a' }]),
    AC('ropegloves', 'Rope-Hand Gloves', 'common', 'Thick palms, open wrists. A thousand fathoms of rope have run through them.', 'Blocking costs 5% less stamina.', { blockMul: 0.95 }, ['glove', { c: '#a8743a', d: '#6a4420', l: '#e0c490' }]),
  );
  // ---------- consumables ----------
  const C = (id, name, rarity, desc, effect, use, icon, extra = {}) => ({ id, name, cat: 'consumable', rarity, desc, effect, stack: 99, weight: 0.2, use, icon, ...extra });
  LIST.push(
    C('crimson', 'Drum Island Tonic', 'uncommon', 'A refillable flask of bitter red medicine from the best doctors of the Grand Line.', 'Restores 40% HP. Refilled at campfires.', { kind: 'heal', frac: 0.4, time: 0.95 }, ['potion', { c: '#c0392b' }], { refill: true, stack: 9 }),
    C('medkit', 'Small Medical Kit', 'common', 'Bandages, a needle and a bitter tonic in a tin box.', 'Restores 30% HP.', { kind: 'heal', frac: 0.3, time: 1.1 }, ['medkit']),
    C('bigmedkit', 'Large Medical Kit', 'rare', 'A surgeon\'s satchel: splints, stitches and strong spirits.', 'Restores 65% HP. Slow to apply.', { kind: 'heal', frac: 0.65, time: 1.6 }, ['medkit']),
    C('herbtea', 'Healing Herb Tea', 'uncommon', 'Leaves, roots and honey. It tastes like the inside of a drawer.', 'Restores 45% HP. Slow to drink.', { kind: 'heal', frac: 0.45, time: 1.7 }, ['potion', { c: '#6aa84a' }]),
    C('riceball', 'Rice Ball', 'common', 'White rice and a strip of seaweed. The food of people who fight for their dreams.', 'Restores 12% HP. Quick to eat.', { kind: 'heal', frac: 0.12, time: 0.7 }, ['riceball']),
    C('biscuit', 'Ship’s Biscuit', 'common', 'Flour, water and stubbornness. It keeps for a year.', 'Restores 8% HP.', { kind: 'heal', frac: 0.08, time: 0.7 }, ['biscuit']),
    C('driedfish', 'Dried Fish', 'common', 'Salted, dried in the sun, tied with a string.', 'Restores 20% HP. Slow to chew.', { kind: 'heal', frac: 0.2, time: 1.3 }, ['fish']),
    C('bonemeat', 'Meat on the Bone', 'uncommon', 'A piece of roast meat as big as your head. Every pirate knows that this is what heals wounds.', 'Restores 50% HP. Slow to eat.', { kind: 'heal', frac: 0.5, time: 1.9 }, ['meat']),
    C('stamtonic', 'Cola', 'common', 'Fizzy, very sweet and very cold. Fuel for ships, cyborgs and pirates.', 'Instantly refills stamina and speeds its regeneration by 50% for 15 s.', { kind: 'stamina', time: 0.6, dur: 15, cooldown: 5 }, ['potion', { c: '#5a2a16' }]),
    C('antidote', 'Antidote', 'common', 'A chalky blue draught that tastes of seaweed.', 'Cures poison and blocks it for 20 s.', { kind: 'antidote', time: 0.6, dur: 20 }, ['potion', { c: '#3a6ac8' }]),
    C('repairkit', 'Repair Kit', 'uncommon', 'Oil, rivets, twine and a tiny hammer.', 'Weapons don\'t wear down yet, so for now it hones your blade: +10% weapon damage for 60 s.', { kind: 'hone', time: 1.2, dur: 60 }, ['repair']),
    C('smoke', 'Smoke Star', 'common', 'A sniper’s pellet packed with soot and pepper.', 'Enemies nearby lose track of you for 5 s.', { kind: 'smoke', time: 0.3, dur: 5, radius: 130, cooldown: 8 }, ['bomb']),
  );
  // ---------- Devil Fruits (powers and numbers are in combat-data.js) ----------
  for (const f of Object.values(window.COMBAT.FRUITS)) LIST.push(C('fruit_' + f.id, f.name, f.rarity, f.desc, `${f.type}. Eat it to gain its power for good: ${[...(f.room ? [f.room.title] : []), ...f.moves.map((m) => m.name)].join(', ')}. ${f.passive} One per life: a second fruit would kill you, and you will never swim again.`, { kind: 'fruit', fruit: f.id, time: 1.4 }, ['fruit_' + f.id, { c: f.color, d: f.dark }], { stack: 1, weight: 0.3 }));
  // ---------- materials / quest / misc ----------
  const M = (id, name, cat, rarity, desc, icon, extra = {}) => ({ id, name, cat, rarity, desc, icon, stack: cat === 'material' ? 999 : 1, weight: cat === 'material' ? 0.1 : 0.1, ...extra });
  LIST.push(
    M('driftwood', 'Adam Wood Splinter', 'material', 'common', 'A splinter of the Treasure Tree Adam. Shipwrights would sell their hammer for a plank of it.', ['wood']),
    M('scrap', 'Iron Scrap', 'material', 'common', 'Bent nails, chain links and broken blades. Can be reforged.', ['scrap']),
    M('salt', 'Sea Salt', 'material', 'common', 'Coarse salt scraped from rocks. Used to cure food and leather.', ['salt']),
    M('bilgefur', 'Agent’s Number Card', 'material', 'common', 'A card with a number and no name. Baroque Works does not like questions.', ['scroll']),
    M('mapfrag', 'Poneglyph Rubbing', 'quest', 'rare', 'A charcoal rubbing of a stone nobody is allowed to read. The signs seem to glow at night.', ['map'], { noDrop: true }),
    M('brutetooth', 'Marine Captain’s Insignia', 'quest', 'uncommon', 'Torn from the coat of a Marine Captain. Proof of the fight, and the start of a bounty.', ['star'], { noDrop: true, stack: 99 }),
    M('lightdossier', 'Dossier: Admirals', 'quest', 'rare', 'Left behind in the port office. “A body that is light cannot be cut. It must become a body to strike, and that is when it can be struck. Those who have learned Armament Haki need not wait. Mirrors carry the light: break the mirrors, and you break the road.”', ['scroll'], { noDrop: true }),
    M('q1_pin', 'Three-Groove Signal Pin', 'quest', 'rare', 'A small metal pin recovered from the hidden mechanism beneath the ship. Its three grooves match the pressure valves. It appears to be used to identify or open a section of the concealed route. Its full purpose is unknown.', ['needle'], { noDrop: true }),
    M('q1_frag', 'Water-Stained Route Fragment', 'quest', 'rare', 'A fragment of a larger route diagram. Most of the markings have been rubbed away by water. One number remains clearly visible: 13.', ['map'], { noDrop: true }),
    M('q2_plate', 'Measurement Marker', 'quest', 'rare', 'A metal plate from the Rehearsal Floor. Its three grooves match the old signal system, but the reverse side carries a new symbol: a narrow stage.', ['map'], { noDrop: true }),
    M('tideneedle', 'Log Pose', 'quest', 'rare', 'A glass bead with a floating needle that locks onto an island’s magnetic field.', ['needle'], { noDrop: true }),
  );
  const DB = Object.fromEntries(LIST.map((i) => [i.id, i]));
  // creator item names -> item ids (anything unknown becomes a misc item with that name)
  const NAME_TO_ID = Object.fromEntries(LIST.map((i) => [i.name, i.id]));
  Object.assign(NAME_TO_ID, { 'Twin Daggers': 'daggers', 'Leather Slingshot': 'slingshot', 'Short Jacket': 'jacket', 'Long Coat': 'piratecoat', 'Small Medical Kit': 'medkit', 'Repair Kit': 'repairkit', 'Fragment of an Ancient Map': 'mapfrag', 'Old Tide Needle': 'tideneedle', 'Whisper Shell': 'shell', 'Worn Compass': 'compass' });
  // names from before the One Piece version, still written inside older saved pirates
  Object.assign(NAME_TO_ID, { 'Iron Katana': 'ironkatana', 'Heavy Saber': 'saber', 'Tidecaller Blade': 'tidecaller', 'Tricorn Hat': 'tricorn', 'Brass Goggles': 'goggles', 'Worn Pirate Coat': 'piratecoat', 'Sea Guard Coat': 'guardcoat', 'Sea-Glass Charm': 'seaglass', 'Gull Feather': 'gullfeather', 'Surgeon\'s Medal': 'medal', 'Whisper Shell': 'shell', 'Worn Compass': 'compass', 'Crimson Tonic': 'crimson', 'Stamina Tonic': 'stamtonic', 'Smoke Bomb': 'smoke', 'Driftwood': 'driftwood', 'Bilge Fur': 'bilgefur', 'Fragment of an Ancient Map': 'mapfrag', 'Brute\'s Tooth': 'brutetooth', 'Old Tide Needle': 'tideneedle' });
  function miscItem(name) {
    const id = 'misc:' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (!DB[id]) DB[id] = { id, name, cat: 'misc', rarity: 'common', desc: 'Something you brought from home. It may matter to someone, someday.', icon: ['bag'], stack: 99, weight: 0.1 };
    return id;
  }

  // ---------- loot tables of the enemies (simple and configurable: guaranteed coins + independent chances). What is in the chests: treasure-data.js ----------
  const LOOT = {
    brute: { coins: [150, 220], drops: [{ id: 'brutetooth', chance: 1 }, { id: 'scrap', chance: 1, qty: [1, 2] }, { id: 'medkit', chance: 0.5 }, { id: 'steelplate', chance: 0.6, qty: [1, 2] }, { id: 'leather', chance: 0.6, qty: [1, 3] }, { pick: ['piratecoat', 'irongreaves'], chance: 0.23 }, { pick: Object.keys(window.COMBAT.FRUITS).filter((k) => !window.COMBAT.FRUITS[k].off).map((k) => 'fruit_' + k), chance: 0.01 }] },
    marine: { coins: [20, 35], drops: [{ id: 'medkit', chance: 0.2 }, { id: 'scrap', chance: 0.4 }, { id: 'nails', chance: 0.25, qty: [2, 5] }, { id: 'ironingot', chance: 0.18 }] },
    scamp: { coins: [30, 45], drops: [{ id: 'bilgefur', chance: 0.6 }, { id: 'antidote', chance: 0.35 }, { id: 'smoke', chance: 0.15 }, { id: 'rope', chance: 0.25, qty: [1, 2] }, { id: 'spice', chance: 0.18 }] },
    rogue: { coins: [30, 50], drops: [{ id: 'medkit', chance: 0.22 }, { id: 'scrap', chance: 0.4 }, { id: 'driedfish', chance: 0.2 }, { id: 'rope', chance: 0.25, qty: [1, 2] }, { id: 'rawmeat', chance: 0.2 }, { pick: ['bandana'], chance: 0.027 }] },
    thug: { coins: [70, 110], drops: [{ id: 'scrap', chance: 1, qty: [1, 2] }, { id: 'medkit', chance: 0.4 }, { id: 'bonemeat', chance: 0.3 }, { id: 'leather', chance: 0.4, qty: [1, 2] }, { id: 'rawmeat', chance: 0.35, qty: [1, 2] }, { pick: ['vest'], chance: 0.04 }] },
    veteran: { coins: [260, 360], drops: [{ id: 'ironingot', chance: 1, qty: [2, 4] }, { id: 'stamtonic', chance: 1 }, { id: 'medkit', chance: 0.6 }, { id: 'spice', chance: 0.5 }, { pick: ['goggles', 'piratecoat'], chance: 0.25 }] },
    enforcer: { coins: [300, 420], drops: [{ id: 'steelplate', chance: 1, qty: [1, 2] }, { id: 'bigmedkit', chance: 0.5 }, { id: 'leather', chance: 1, qty: [2, 3] }, { id: 'scrap', chance: 1, qty: [2, 4] }, { pick: ['irongreaves', 'piratecoat'], chance: 0.25 }] },
    hunter: { coins: [60, 90], drops: [{ id: 'stamtonic', chance: 0.4 }, { id: 'medkit', chance: 0.3 }, { id: 'ironingot', chance: 0.3, qty: [1, 2] }, { id: 'spice', chance: 0.25 }, { pick: ['goggles'], chance: 0.033 }] },
  };
  function roll(table) {
    const t = LOOT[table]; if (!t) return { coins: 0, items: [] };
    const r = (a) => a[0] + Math.floor(Math.random() * (a[1] - a[0] + 1));
    const items = [];
    for (const d of t.drops) if (Math.random() < d.chance) items.push({ id: d.pick ? d.pick[Math.floor(Math.random() * d.pick.length)] : d.id, qty: d.qty ? r(d.qty) : 1 });
    return { coins: t.coins ? r(t.coins) : 0, items };
  }

  // ---------- inventory model ----------
  let uidN = 1;
  const newUid = () => 'u' + Date.now().toString(36) + (uidN++).toString(36);
  const isStack = (it) => !!it.stack && it.stack > 1;
  // a weapon that has been worked on at a forge (ship-plan.js, FORGE): the same weapon, with a grade in its name and more damage. Everybody who asks the bag what a thing is (def) sees the better one
  const GRADE = 0.06, GRADED = new Map(); function graded(id, up) { const k = id + '+' + up; if (!GRADED.has(k)) { const d = DB[id]; GRADED.set(k, d && d.cat === 'weapon' ? { ...d, name: `${d.name} +${up}`, dmg: Math.round(d.dmg * (1 + GRADE * up)), grade: up } : d); } return GRADED.get(k); }
  class Inventory {
    constructor() { this.items = []; this.equip = Object.fromEntries(SLOTS.map((s) => [s.id, null])); this.coins = 0; this.picked = []; this.listeners = []; }
    get(uid) { return this.items.find((e) => e.uid === uid); }
    def(e) { return e && (e.up ? graded(e.id, e.up) : DB[e.id]); }
    count(id) { return this.items.filter((e) => e.id === id).reduce((a, e) => a + e.qty, 0); }
    add(id, qty = 1) {
      const it = DB[id]; if (!it || qty <= 0) return null;
      if (isStack(it)) { let e = this.items.find((x) => x.id === id); if (!e) { e = { uid: newUid(), id, qty: 0, t: Date.now() }; this.items.push(e); } e.qty = Math.min(it.stack, e.qty + qty); this.changed(); return e; }
      let last = null; for (let i = 0; i < qty; i++) { last = { uid: newUid(), id, qty: 1, t: Date.now() }; this.items.push(last); }
      this.changed(); return last;
    }
    remove(uid, qty = 1) {
      const e = this.get(uid); if (!e) return false;
      e.qty -= qty; if (e.qty <= 0) { this.items = this.items.filter((x) => x !== e); for (const s in this.equip) if (this.equip[s] === uid) this.equip[s] = null; }
      this.changed(); return true;
    }
    slotOf(uid) { return Object.keys(this.equip).find((s) => this.equip[s] === uid) || null; }
    canEquip(slotId, e) { const s = SLOTS.find((x) => x.id === slotId), it = this.def(e); if (!s || !it) return false; if (!s.accepts.includes(it.cat)) return false; if (s.part && it.part !== s.part) return false; if (s.kind && it.kind !== s.kind) return false; return true; }
    setSlot(slotId, uid) {
      if (uid) { const e = this.get(uid); if (!this.canEquip(slotId, e)) return false; for (const s in this.equip) if (this.equip[s] === uid && s !== slotId && !SLOTS.find((x) => x.id === s).quick) this.equip[s] = null; if (SLOTS.find((x) => x.id === slotId).quick) for (const s of ['q1', 'q2', 'q3', 'q4']) if (this.equip[s] === uid) this.equip[s] = null; }
      this.equip[slotId] = uid || null; this.changed(); return true;
    }
    autoSlot(e) { const it = this.def(e); if (!it) return null; if (it.cat === 'weapon') return 'main'; if (it.cat === 'armor') return it.part; if (it.cat === 'accessory') return this.equip.acc1 && this.equip.acc1 !== e.uid ? (this.equip.acc2 ? 'acc1' : 'acc2') : 'acc1'; return null; }
    changed(what) { this.listeners.forEach((f) => f(what)); }
    // ---- currency transactions: every service (leveling, merchants, upgrades) goes through these ----
    canAfford(n) { return Number.isFinite(n) && n >= 0 && this.coins >= n; }
    earn(n, source = 'misc') { n = Math.floor(n); if (!Number.isFinite(n) || n <= 0) return 0; this.coins += n; this.log(n, source); this.changed('coins'); return n; }
    spend(n, reason = 'misc') { n = Math.floor(n); if (!Number.isFinite(n) || n < 0 || this.coins < n) return false; this.coins -= n; this.log(-n, reason); this.changed('coins'); return true; }
    log(n, why) { (this.ledger = this.ledger || []).push({ n, why, t: Date.now() }); if (this.ledger.length > 30) this.ledger.shift(); }
    weight() { let w = 0; const seen = new Set(); for (const s of SLOTS) { if (s.quick) continue; const e = this.get(this.equip[s.id]); if (e && !seen.has(e.uid)) { seen.add(e.uid); w += this.def(e).weight || 0; } } return +w.toFixed(1); }
    toJSON() { return { v: 1, items: this.items.map(({ uid, id, qty, t, up, xp }) => ({ uid, id, qty, t, ...(up ? { up } : {}), ...(xp ? { xp } : {}) })), equip: this.equip, coins: this.coins, picked: this.picked }; }
    static from(data) {
      const inv = new Inventory();
      if (!data || !Array.isArray(data.items)) return null;
      for (const e of data.items) { if (!e || typeof e.id !== 'string') continue; if (window.FORGE) FORGE.ensure(e.id); if (!DB[e.id] && e.id.startsWith('misc:')) miscItem(e.id.slice(5).replace(/-/g, ' ')); if (!DB[e.id]) continue; inv.items.push({ uid: String(e.uid || newUid()), id: e.id, qty: Math.max(1, Math.min(DB[e.id].stack || 1, e.qty | 0 || 1)), t: e.t || 0, ...(DB[e.id].cat === 'weapon' && e.up > 0 ? { up: Math.min(9, e.up | 0) } : {}), ...(DB[e.id].forge && e.xp > 0 ? { xp: Math.min(FORGE.BLACK.need, e.xp | 0) } : {}) }); }
      for (const s of SLOTS) { const u = data.equip && data.equip[s.id]; inv.equip[s.id] = u && inv.get(u) && inv.canEquip(s.id, inv.get(u)) ? u : null; }
      inv.coins = Math.max(0, data.coins | 0); inv.picked = Array.isArray(data.picked) ? data.picked.filter((x) => typeof x === 'string') : [];
      return inv;
    }
  }
  // items written in other files (materials.js). One that exists already keeps its id and takes the new name, text and picture; its old name still finds it
  function add(more) { for (const d of more) { const old = DB[d.id]; if (old) { NAME_TO_ID[old.name] = d.id; Object.assign(old, d); } else { LIST.push(d); DB[d.id] = d; } NAME_TO_ID[d.name] = d.id; } }
  // the same colour, light enough to be read on the dark plates of the menus
  const ink = (c) => { const n = parseInt(c.slice(1), 16), v = [n >> 16, n >> 8 & 255, n & 255], l = v[0] * .3 + v[1] * .59 + v[2] * .11, k = Math.max(0, (150 - l) / (255 - l || 1)); return '#' + v.map((q) => Math.round(q + (255 - q) * k).toString(16).padStart(2, '0')).join(''); };
  // smooth pictures for the menus (art/items/<id>.png, made by tools/item_pictures.js). The world and the game screen keep the pixel icons.
  const PICTURES = { "ace": '2e0b0681', "alvidamace": '95c75118', "antidote": 'afbd62b7', "bamboo": '5f309cc2', "beckman": 'e34d2231', "burger": '063c5d81', "burnbazooka": '5b5f8c8f', "burnblade": '51b0a234', "cerberus": 'fd088b15', "climatact": '5ee5f100', "crimson": '606b8d01', "daisenso": '4fb4cd69', "dosunhammer": '7286950f', "durandal": '4da93cc6', "eclipse": '433c0c38', "enma": 'c0c3934b', "fruit_abyss": '21295413', "fruit_bakotsu": '7946a4de', "fruit_doku": 'c9b41c4d', "fruit_gomu": '858b59c8', "fruit_gura": 'a27edbe4', "fruit_hana": 'b987d9f1', "fruit_hie": '3da72cd1', "fruit_ito": '02bba511', "fruit_jiki": '1e812b63', "fruit_magu": '7b90a6fd', "fruit_mochi": 'eabbcadb', "fruit_neko": '6cfccf67', "fruit_nikyu": 'd8e9e87c', "fruit_ope": '3f137f51', "fruit_seiryu": '64759eb1', "fruit_tori": '691ca9ff', "fruit_ya": '388cbb68', "fruit_zushi": '51b231fa', "fukaboshi": '558a1e60', "funkfreed": '9cd7243f', "gabanaxes": 'bd1cde28', "ganfalllance": 'f7ffef20', "garlingsword": 'e85f4d4f', "gintonfa": 'bee61cae', "gryphon": 'f3fc8ace', "habakiri": '96ffadb9', "haraldsword": '21fab235', "hassaikai": 'a2a2e2d2', "heatjavelin": '381ba2e3', "herbtea": '05d4cfd7', "ironfist": '9b4b7c69', "ironskin": '750b2c0a', "izopistol": '44885eda', "jitte": '58aa6ed0', "kalgaraspear": 'b177089e', "kazemachi": '77127d6f', "kessui": '9cc14725', "kikoku": '94c5ed18', "kingsword": 'd2de0f91', "kitetsu": '3b9f2100', "kogatana": '5004c1bc', "kumadoristaff": '06329e9c', "kurokabuto": '9a7d1f51', "mending": '06b83627', "mogura": '2b3007cb', "mr4bat": '1567a68c', "murakumogiri": 'a371f071', "napoleon": 'b6fdce89', "neptunetrident": 'd7e7f032', "nidaikitetsu": '4e904a91', "nonosama": '56723093', "onitake": 'd574af07', "panacea": '97f8a54c', "pancakes": 'a0b5522a', "pasta": '8bd15374', "pizza": '80bfdac3', "pretzel": 'fe5415c6', "punishers": 'c4c4888d', "ragnir": '6e95e911', "raiu": '0820c232', "ramen": '40783db2', "sabopipe": '6f0f4db7', "sadiwhip": '07750c77', "secondwind": '1ea3e5c5', "senriku": 'ba21d943', "shigure": '1a3183c5', "shikiswords": '58476e86', "shirauo": '8a8899a2', "shodaikitetsu": '633a0935', "shusui": '7c010de3', "sotomuso": 'fcd87b46', "soulsolid": '369a68c2', "stamtonic": 'e9d9fd4e', "steak": '1b829193', "strength": '7c668a09', "sushi": 'f70e6383', "takeru": '25f141a2', "tart": '1942cbdd', "tsujishibai": '973d7490', "vistaswords": 'cabc9617', "wado": 'f999d686', "windelixir": 'f1a9843c', "yoru": 'f000c7b3', "yubashiri": '7935dcae' };
  const ART = (typeof document !== 'undefined' && document.currentScript && document.currentScript.src || '').split('?')[0].replace(/[^/]*$/, 'art/items/');
  const picture = (d) => { if (d && d.forge && window.FORGE) return FORGE.picture(d.forge); const k = d && (d.art || d.id); if (!k || !PICTURES[k]) return null; const im = new Image(); im.src = ART + k + '.png?v=' + PICTURES[k]; im.className = 'pic'; im.alt = ''; im.draggable = false; return im; };
  // pirates made before the weapons were taken out still list theirs by name: it must not come back as a loose thing
  const GONE = new Set(['Basic Katana', 'Iron Katana', 'Rusty Cutlass', 'Chipped Greatsword', 'Twin Daggers', 'Wooden Staff', 'Iron Spear', 'Flintlock Pistol', 'Basic Rifle', 'Leather Slingshot', 'Slingshot', 'Knuckle Wraps']);
  return { GONE, picture, ink, RARITY, CATEGORIES, CURRENCY, LOAD, SLOTS, DB, LIST, LOOT, roll, Inventory, NAME_TO_ID, miscItem, isStack, add, graded, GRADE };
})();

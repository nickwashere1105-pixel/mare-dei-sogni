// Mare dei Sogni — character creation data.
// Everything here is data-driven: add an entry to a list and it shows up in the menu.
// Unofficial One Piece fan game: seas, races, styles and items use the names of Eiichiro Oda's world.
// The internal ids (tide, pelt, dawn…) are the old ones on purpose: saved pirates depend on them.
'use strict';
window.CC = (() => {
  const ATTRS = [
    { id: 'vit', name: 'Vitality',  short: 'VIT', icon: 'heart',  tip: 'Maximum health. Every point adds HP and a little defense.' },
    { id: 'end', name: 'Endurance', short: 'END', icon: 'wind',   tip: 'Maximum stamina, stamina recovery and how much gear you can carry.' },
    { id: 'str', name: 'Strength',  short: 'STR', icon: 'fist',   tip: 'Heavy weapon damage, physical power, poise and carry weight.' },
    { id: 'dex', name: 'Dexterity', short: 'DEX', icon: 'boot',   tip: 'Attack speed, mobility and precision weapons (daggers, guns).' },
    { id: 'tec', name: 'Technique', short: 'TEC', icon: 'gear',   tip: 'Weapon mastery, combos and special fighting techniques.' },
    { id: 'wil', name: 'Willpower', short: 'WIL', icon: 'flame',  tip: 'Resistance, composure and Haki. 12 awakens Observation, 15 Armament, 22 the Haki of the Supreme King.' },
  ];
  const BASE_ATTR = 8, POINT_BUDGET = 10, ATTR_CAP = 20;

  const IDENTITY = {
    gender: [ { id: 'masc', name: 'Masculine' }, { id: 'fem', name: 'Feminine' }, { id: 'andro', name: 'Androgynous' } ],
    body:   [ { id: 'slim', name: 'Slim' }, { id: 'avg', name: 'Average' }, { id: 'broad', name: 'Broad' }, { id: 'heavy', name: 'Heavy' } ],
    age:    [ { id: 'young', name: 'Young' }, { id: 'adult', name: 'Adult' }, { id: 'seasoned', name: 'Seasoned' }, { id: 'elder', name: 'Elder' } ],
  };

  const RACES = [
    { id: 'human', name: 'Human', mods: {}, bonusPoints: 2,
      desc: 'The most common people of the seas. No gills, no wings, no tricks: just stubbornness and a dream too big for their island.',
      trait: 'Adaptable: +2 extra attribute points at creation and +5% experience.',
      pros: ['No weaknesses', '+2 free attribute points'], cons: ['No special body abilities'] },
    { id: 'tide', name: 'Fish-Man', mods: { str: 2, vit: 1, dex: -1 },
      desc: 'Born under the sea around Fish-Man Island, with fins, scales and gills. A Fish-Man is ten times stronger than a human from birth, and remembers how humans treated them.',
      trait: 'Gills: breathe and fight underwater, +30% swim speed.',
      pros: ['Strong body', 'Fights underwater'], cons: ['Dries out on hot islands (-stamina regen)', 'Hated in some human ports'] },
    { id: 'pelt', name: 'Mink', mods: { dex: 2, end: 1, wil: -1 },
      desc: 'Furred warriors of Zou, the country on the back of a giant elephant. Every Mink is born a fighter, and greets friends by rubbing cheeks.',
      trait: 'Electro: sprint attacks crackle with electricity and deal +15% damage.',
      pros: ['Very agile', 'Born fighters'], cons: ['Fur burns easily (-fire resistance)'] },
    { id: 'cloud', name: 'Sky Islander', mods: { dex: 1, wil: 1, str: -1 },
      desc: 'From Skypiea and the islands of the White Sea, ten thousand meters up. Small feathered wings that cannot quite fly, and a habit of saying “heso!”',
      trait: 'Light Step: fall slowly and hop once in mid-air.',
      pros: ['Great mobility', 'No fall damage from low heights'], cons: ['Light frame: -10% poise'] },
    { id: 'reach', name: 'Longarm Tribe', mods: { tec: 2, str: 1, end: -1 },
      desc: 'People of the Grand Line with two elbows on each arm. Feared grapplers, and rivals of the Longlegs for a thousand years.',
      trait: 'Long Reach: melee range +20%, can grab ledges from further away.',
      pros: ['Longer melee range', 'Great grapplers'], cons: ['Wide swings cost +5% stamina'] },
    { id: 'stride', name: 'Longleg Tribe', mods: { dex: 1, end: 1 },
      desc: 'Their legs are far longer than any human’s. Their kicks arrive from where others cannot, and they never forgave the Longarms.',
      trait: 'Long Stride: kicks reach +20% further and sprinting is faster.',
      pros: ['Fast runner', 'Long kicks'], cons: ['Tall target: easier to hit with ranged attacks'] },
    { id: 'seer', name: 'Three-Eye Tribe', mods: { wil: 2, tec: 1, vit: -1 },
      desc: 'A very rare people with a third eye on the forehead, usually hidden. It is said that, once truly awakened, it can hear the voice of the Poneglyphs.',
      trait: 'Inner Eye: heavy enemy attacks flash a moment before they land.',
      pros: ['Reads enemy attacks', 'High Haki potential'], cons: ['Frail: -5% HP', 'Hunted by slavers'] },
    { id: 'oni', name: 'Oni', mods: { str: 3, vit: 1, dex: -2 },
      desc: 'A lost bloodline of horned warriors. An Oni child can already break stones, and nobody in their right mind arm-wrestles an adult.',
      trait: 'Oni Physique: melee damage +8% and poise +20%, but rolls travel 12% less.',
      pros: ['Strongest punches of the seas', 'Very hard to stagger'], cons: ['Clumsy: shorter rolls', 'Big target'] },
    { id: 'lunarian', name: 'Lunarian', mods: { end: 1, wil: 2, dex: -1 },
      desc: 'The people who lived on top of the Red Line and were called gods. Dark skin, white hair, black wings, and a fire that burns on their back.',
      trait: 'Lunarian Flame: switch between Flame (28% less damage taken, blows burn, slower) and Swift (faster, +8% damage, but you take 10% more). The flame burns out if you never rest it.',
      pros: ['Two ways to fight', 'Fire Devil Fruit damage +10%'], cons: ['The flame runs out', 'Fragile while the flame is off'] },
    { id: 'seraphim', name: 'Seraphim', mods: { str: 1, vit: 2, tec: 1, dex: -1, wil: -2 },
      desc: 'Artificial humans made with Lunarian blood for the Marines. You are one that woke up and walked away. White hair, dark wings, a black fire with a red edge.',
      trait: 'Flame Defense: while the black flame burns you take 38% less damage but move slowly. Putting it out gives 4 seconds of speed and +18% damage.',
      pros: ['Best defense of all races', 'Strong bursts'], cons: ['The flame burns out fast', '-8% HP, weak Willpower'] },
    { id: 'titan', name: 'Giant', unlock: 'titan', mods: { str: 3, vit: 3, dex: -2 },
      desc: 'Warriors of Elbaph, proud and enormous. When they walk, the birds leave first.',
      trait: 'Giant’s Frame: a much bigger body, melee reach +25%, HP +10%, poise +25%, carry +8. You run 10% slower and rolls cost 15% more.',
      pros: ['Huge reach and health', 'Almost impossible to stagger'], cons: ['Slow', 'Expensive rolls'] },
  ];
  // how locked races open. counter = something the island counts; need = how many times. Change it here.
  const UNLOCKS = { titan: { counter: 'brute', need: 3, text: 'Defeat the Marine Captain 3 times, with any pirate.' } };

  const ORIGINS = [
    { id: 'dawn',  name: 'East Blue',     mods: { wil: 1 }, desc: 'The weakest of the four seas, they say. The Pirate King was born here, and died here. Nobody says it twice.', perk: 'Humble start: shops are 5% cheaper for you.' },
    { id: 'dusk',  name: 'West Blue',     mods: { tec: 1 }, desc: 'A sea of crime families, smugglers and old secrets. The scholars of Ohara lived here, before the Buster Call.', perk: 'Street smarts: crates and chests drop slightly better loot.' },
    { id: 'frost', name: 'North Blue',    mods: { vit: 1 }, desc: 'Cold waters full of wars, kingdoms for hire and hard winters. People here tell the story of Noland the Liar to their children.', perk: 'Cold-hardened: resist freezing and frostbite.' },
    { id: 'ember', name: 'South Blue',    mods: { end: 1 }, desc: 'Warm waters, strange animals and famous mechanics. Ships from here are seen in every port of the world.', perk: 'Heat-hardened: resist burning and heat exhaustion.' },
    { id: 'spine', name: 'Grand Line',    mods: { str: 1 }, desc: 'The sea where compasses go mad and the weather changes every hour. Being born here means you grew up with the sky trying to kill you.', perk: 'Storm-born: wild weather affects you less.' },
    { id: 'far',   name: 'New World', mods: { dex: 1 }, desc: 'The second half of the Grand Line, ruled by the Four Emperors. You do not talk much about home.', perk: 'Dangerous home: +5% critical damage.' },
  ];

  const BACKGROUNDS = [
    { id: 'dojo',   name: 'Former Dojo Student', mods: { tec: 1, wil: 1 }, items: ['Dojo Sash', 'Rice Ball x2'], desc: 'You swung a sword a thousand times a day until you left, or were thrown out. Masters on the road might recognize your form.', note: 'Unlocks Fish-Man Karate for any race.' },
    { id: 'thief',  name: 'Street Thief',        mods: { dex: 2 },         items: ['Lockpick x3', 'Smoke Pellet'], desc: 'You grew up stealing bread in port towns and selling maps to pirates. Locks, pockets and guards are puzzles to you.', note: 'Can pick simple locks. Some merchants will not trust you.' },
    { id: 'yard',   name: 'Galley-La Apprentice',     mods: { str: 2 },         items: ['Hammer & Nails', 'Tar Bucket'], desc: 'You hauled timber and hammered hulls in the docks of Water 7. You know every plank of a ship.', note: 'Ship repairs cost less wood.' },
    { id: 'hunter', name: 'Bounty Hunter',       mods: { str: 1, tec: 1 }, items: ['Old Wanted Posters', 'Rope'], desc: 'You chased bounties for Berry. Now your own face might end up on a poster. Funny how the sea works.', note: 'See bounties on enemies. Some pirates hold a grudge.' },
    { id: 'guard',  name: 'Marine Deserter',  mods: { vit: 1, end: 1 }, items: ['Torn Marine Cap', 'Field Ration'], desc: 'You wore the word Justice on your back, then saw what it was used for and walked away. They have not forgotten.', note: 'Know Marine patrol routes. They hunt you a little harder.' },
    { id: 'merch',  name: "Merchant's Child",    mods: { wil: 1, tec: 1 }, items: ['Coin Purse (+300 Berry)', 'Ledger'], desc: 'You grew up counting coins on a trading ship. You know the price of everything.', note: 'Start with 300 extra Berry. Better selling prices.' },
    { id: 'surv',   name: 'Island Survivor',     mods: { vit: 1, end: 1 }, items: ['Fishing Line', 'Coconut Flask'], desc: 'Shipwrecked as a child, you grew up alone on a rock in the sea. You can live on almost anything.', note: 'Food and water last longer. You can fish anywhere.' },
    { id: 'wander', name: 'Wandering Adventurer', mods: { dex: 1, end: 1 }, items: ['Bedroll', 'Travel Journal'], desc: 'No home, no captain, no crew yet. Just the next horizon.', note: 'Resting at camps restores more stamina.' },
  ];

  const PROFESSIONS = [
    { id: 'sword',  name: 'Swordsman',    item: 'Whetstone',               desc: 'The crew’s blade. Steps first into every duel, and dreams of being the greatest in the world.', passive: 'Edge Care: blades dull 30% slower; parry window slightly longer.' },
    { id: 'nav',    name: 'Navigator',    item: 'Sea Chart',               desc: 'Reads the sky, the wind and the Log Pose. On the Grand Line, a crew without one is already dead.', passive: 'Weather Sense: see storms and currents on the map earlier.' },
    { id: 'cook',   name: 'Cook',         item: 'Frying Pan & Spices',     desc: 'Keeps the crew alive and happy. Never lets anyone go hungry, not even an enemy.', passive: 'Hearty Meals: food heals 30% more; can cook at camps.' },
    { id: 'doc',    name: 'Doctor',       item: 'Bandages x3',             desc: 'Patches wounds, cures fevers and argues with stubborn patients.', passive: 'Field Medicine: healing items +25%; revive allies faster.' },
    { id: 'wright', name: 'Shipwright',   item: 'Adam Wood Mallet',                desc: 'Builds and repairs the ship, and anything else that breaks.', passive: 'Repairs: fix the ship and build barricades in the field.' },
    { id: 'sniper', name: 'Sniper',       item: 'Spyglass',                desc: 'Eyes of the crew. Hits the target before anyone else has seen it, then tells the story with eight thousand men in it.', passive: 'Keen Aim: ranged reach +10%; spot enemy weak points.' },
    { id: 'helm',   name: 'Helmsman',     item: 'Rope Coil',               desc: 'Steers the ship through storms and narrow passages.', passive: 'Steady Hand: ship speed +10%; no sea-sickness.' },
    { id: 'arch',   name: 'Archaeologist',item: 'Charcoal & Rubbing Paper',desc: 'Studies ruins and the Void Century. The World Government calls that a crime.', passive: 'Voice of the Stones: read Poneglyphs and ruin writing.' },
    { id: 'music',  name: 'Musician',     item: 'Old Violin',              desc: 'A pirate crew needs music, at sea and in battle. Ask anyone who ever sailed.', passive: 'Rousing Tune: songs at rest restore the crew\'s stamina.' },
    { id: 'fight',  name: 'Fighter',      item: 'Tonic of Grit',           desc: 'Lives for a good fight. The crew\'s wall when things go wrong.', passive: 'Battle Hardened: +5% poise damage dealt.' },
  ];

  // Fighting styles: category -> specializations. weapons = compatible starting weapons.
  const STYLE_GROUPS = [
    { id: 'swords', name: 'Swordsmanship', styles: [
      { id: 'oneblade', name: 'Ittoryu', diff: 2, stam: 20, mods: { str: 1, tec: 1 }, weapons: ['katana', 'cutlass'], anim: 'slash',
        desc: 'One Sword Style: balanced slashes with one blade and an open hand for parries.', pros: ['Versatile', 'Good parries'], cons: ['Average damage'], skills: ['Shishi Sonson', '36 Pound Ho'] },
      { id: 'twin', name: 'Nitoryu', diff: 4, stam: 26, mods: { dex: 2 }, weapons: ['katana', 'daggers'], anim: 'flurry', blades: 2,
        desc: 'Two Sword Style: a katana in each hand. Faster and more aggressive than one blade, with cuts that alternate and cross.', pros: ['Fast five-hit combo', 'Both blades hit'], cons: ['Weak blocking', 'Hungry for stamina'], skills: ['Taka Nami', 'Nigiri'] },
      { id: 'santoryu', name: 'Santoryu', diff: 5, stam: 34, mods: { str: 1, tec: 1 }, weapons: ['katana'], anim: 'heavy', blades: 3,
        desc: 'Three Sword Style: one blade in each hand and one between the teeth. Wide, brutal cuts that need lungs, neck and nerve.', pros: ['Hits up to three times per swing', 'Spinning attacks'], cons: ['Highest stamina cost', 'Long recovery'], skills: ['Oni Giri', 'Tatsu Maki'] },
      { id: 'heavy', name: 'Great Blade', diff: 3, stam: 32, mods: { str: 2 }, weapons: ['greatsword', 'cutlass'], anim: 'heavy',
        desc: 'The way of the giant swords: big, slow, crushing swings that stagger anything they hit.', pros: ['Huge damage', 'High poise'], cons: ['Slow', 'Highest stamina cost'], skills: ['Ship Splitter', 'Iron Wall'] },
      { id: 'katana', name: 'Iai Style', diff: 4, stam: 22, mods: { dex: 1, tec: 1 }, weapons: ['katana'], anim: 'draw',
        desc: 'Precise draw-cuts from the sheath, as taught in Wano, and patient counters.', pros: ['Lethal precision', 'Strong counters'], cons: ['Punishing timing', 'Katana only'], skills: ['Iai: Death Lion Song', 'Still Water Stance'] },
    ]},
    { id: 'brawl', name: 'Brawling', styles: [
      { id: 'bare', name: 'Pirate Brawler', diff: 1, stam: 14, mods: { str: 1, vit: 1 }, weapons: ['unarmed', 'knuckles'], anim: 'punch',
        desc: 'No style, no rules: just fists, elbows and a thick skull.', pros: ['Easy to learn', 'Cheap stamina'], cons: ['Short range'], skills: ['Haymaker', 'Headbutt'] },
      { id: 'boxer', name: 'Boxing', diff: 2, stam: 16, mods: { dex: 1, end: 1 }, weapons: ['knuckles', 'unarmed'], anim: 'jab',
        desc: 'Fast punches and footwork. Slip a hit, answer with three.', pros: ['Fast', 'Good evasion'], cons: ['Low damage per hit'], skills: ['Jab Chain', 'Weave'] },
      { id: 'bruiser', name: 'Giant Brawling', diff: 2, stam: 24, mods: { str: 2 }, weapons: ['unarmed', 'knuckles'], anim: 'slam',
        desc: 'Heavy blows, grabs and throws. You are the wall the enemy breaks on.', pros: ['Heavy hits', 'Grabs and throws'], cons: ['Slow recovery'], skills: ['Grapple Slam', 'Shoulder Charge'] },
    ]},
    { id: 'martial', name: 'Martial Arts', styles: [
      { id: 'flow', name: 'Ryusoken', diff: 3, stam: 16, mods: { dex: 1, tec: 1 }, weapons: ['unarmed', 'knuckles'], anim: 'jab',
        desc: 'The Dragon Claw Fist: fingers like claws, strikes that look for the core of things and break it.', pros: ['Long combos', 'Builds momentum'], cons: ['Weak if interrupted'], skills: ['Ryusoken: Dragon Claw', 'Dragon’s Breath'] },
      { id: 'counter', name: 'Rokushiki: Kami-e', diff: 5, stam: 12, mods: { tec: 1, wil: 1 }, weapons: ['unarmed', 'knuckles'], anim: 'counter',
        desc: 'One of the Six Powers of the Marines: your body bends like paper, then answers.', pros: ['Devastating counters', 'Very low stamina'], cons: ['Hardest timing in the game'], skills: ['Kami-e', 'Shigan'] },
      { id: 'guardd', name: 'Rokushiki: Tekkai', diff: 3, stam: 14, mods: { vit: 1, wil: 1 }, weapons: ['unarmed', 'knuckles', 'staff'], anim: 'guard',
        desc: 'One of the Six Powers of the Marines: harden your body like iron, root yourself, outlast.', pros: ['Strong defense', 'Rarely staggered'], cons: ['Slow to kill'], skills: ['Tekkai', 'Tekkai: Goho'] },
      { id: 'tidefist', name: 'Fish-Man Karate', diff: 4, stam: 18, mods: { str: 1, tec: 1 }, weapons: ['unarmed'], anim: 'palm',
        req: { races: ['tide'], backgrounds: ['dojo'], text: 'Requires the Fish-Man race or the Former Dojo Student background.' },
        desc: 'The art of Fish-Man Island: strikes push the water inside the body and hit through guards.', pros: ['Hits through guards', 'Stronger near water'], cons: ['Needs training or blood to learn'], skills: ['Karakusagawara Seiken', 'Sea Current Shoulder Throw'] },
    ]},
    { id: 'kick', name: 'Kicking Style', styles: [
      { id: 'quick', name: 'Black Leg', diff: 2, stam: 15, mods: { dex: 1, end: 1 }, weapons: ['unarmed'], anim: 'kick',
        desc: 'The style of a cook who protects his hands: snapping kicks chained into combos.', pros: ['Fast combos', 'Good range for unarmed'], cons: ['Hands unused'], skills: ['Collier Shoot', 'Party Table Kick'] },
      { id: 'windstep', name: 'Rokushiki: Soru', diff: 3, stam: 18, mods: { dex: 2 }, weapons: ['unarmed'], anim: 'kick',
        desc: 'One of the Six Powers of the Marines: kick the ground ten times in an instant and vanish.', pros: ['Highest mobility', 'Hard to pin down'], cons: ['Low poise'], skills: ['Soru', 'Rankyaku'] },
      { id: 'aerial', name: 'Jao Kun Do', diff: 4, stam: 20, mods: { dex: 1, str: 1 }, weapons: ['unarmed'], anim: 'aerial',
        desc: 'The leg art of the Longleg masters: leap, juggle, crash down heel-first.', pros: ['Aerial combos', 'Crushing dive kicks'], cons: ['Risky landings'], skills: ['Sky Wheel', 'Diving Heel'] },
    ]},
    { id: 'pole', name: 'Polearm / Staff', styles: [
      { id: 'thrust', name: 'Elbaph Spear', diff: 2, stam: 20, mods: { dex: 1, str: 1 }, weapons: ['spear', 'staff'], anim: 'thrust',
        desc: 'The spear of the warriors of Elbaph: poke from where swords cannot reach.', pros: ['Long reach', 'Safe spacing'], cons: ['Weak up close'], skills: ['Hakoku Thrust', 'Step Back Jab'] },
      { id: 'sweep', name: 'Bisento Style', diff: 2, stam: 22, mods: { str: 1, end: 1 }, weapons: ['staff', 'spear'], anim: 'sweep',
        desc: 'Wide sweeps with a long weapon, like the great captains of the New World.', pros: ['Hits crowds', 'Trips enemies'], cons: ['Slow wind-up'], skills: ['Full Moon Sweep', 'Leg Breaker'] },
      { id: 'space', name: 'Clima-Tact', diff: 3, stam: 18, mods: { tec: 1, vit: 1 }, weapons: ['staff', 'spear'], anim: 'guard',
        desc: 'The science of a weather staff: keep enemies at a distance and never let them in.', pros: ['Great defense', 'Controls distance'], cons: ['Low burst damage'], skills: ['Thunder Tempo', 'Mirage Tempo'] },
    ]},
    { id: 'ranged', name: 'Ranged Combat', styles: [
      { id: 'flint', name: 'Flintlock', diff: 3, stam: 12, mods: { dex: 1, tec: 1 }, weapons: ['pistol'], anim: 'shoot',
        desc: 'One loud shot, then reload. Make it count.', pros: ['High damage shot', 'Works at mid range'], cons: ['Slow reload'], skills: ['Quickdraw', 'Pistol Whip'] },
      { id: 'rifle', name: 'Marksman', diff: 3, stam: 14, mods: { dex: 1, wil: 1 }, weapons: ['rifle'], anim: 'shoot',
        desc: 'Long shots from cover. Deadly if nobody reaches you.', pros: ['Longest range', 'Huge shots'], cons: ['Very slow reload', 'Weak in melee'], skills: ['Steady Aim', 'Butt Stroke'] },
      { id: 'sling', name: 'Sniper King Style', diff: 2, stam: 10, mods: { dex: 1, tec: 1 }, weapons: ['slingshot'], anim: 'shoot',
        desc: 'Fast shots and trick ammo: smoke stars, pepper stars, lead stars. Courage optional.', pros: ['Fast fire', 'Trick ammo'], cons: ['Low damage'], skills: ['Special: Pepper Star', 'Special: Smoke Star'] },
      { id: 'deadeye', name: 'Deadeye', diff: 4, stam: 14, mods: { tec: 2 }, weapons: ['rifle', 'pistol'], anim: 'shoot',
        desc: 'Precision combat: aim for weak points and finish fights in one shot.', pros: ['Critical shots', 'Weak point damage'], cons: ['Missing is costly'], skills: ['Weak Point', 'Held Breath'] },
    ]},
  ];

  const WEAPONS = [
    { id: 'katana',     name: 'Basic Katana',       kind: 'katana',     type: 'Slash',        dmg: 95,  speed: 'Fast',      stam: 18, weight: 3.5, scale: { str: 'D', dex: 'C', tec: 'C' }, desc: 'A plain, well-balanced single-edged blade. Nothing special, but it will not betray you.' },
    { id: 'cutlass',    name: 'Rusty Cutlass',      kind: 'cutlass',    type: 'Slash',        dmg: 100, speed: 'Medium',    stam: 20, weight: 4,   scale: { str: 'C', dex: 'D' },           desc: 'A curved ship\'s blade, flaked with rust. Heavier than it looks.' },
    { id: 'greatsword', name: 'Chipped Greatsword', kind: 'greatsword', type: 'Strike/Slash', dmg: 138, speed: 'Slow',      stam: 30, weight: 9,   scale: { str: 'B', end: 'E' },           desc: 'A slab of notched iron taken from a wreck. More club than sword.' },
    { id: 'daggers',    name: 'Twin Daggers',       kind: 'daggers',    type: 'Pierce',       dmg: 68,  speed: 'Very fast', stam: 12, weight: 2.5, scale: { dex: 'B', tec: 'D' },           desc: 'A matched pair of short blades. Each hit is small; there are many hits.' },
    { id: 'staff',      name: 'Wooden Staff',       kind: 'staff',      type: 'Strike',       dmg: 80,  speed: 'Medium',    stam: 16, weight: 3,   scale: { str: 'D', dex: 'D', tec: 'C' }, desc: 'A long oak staff, polished by years of hands.' },
    { id: 'spear',      name: 'Iron Spear',         kind: 'spear',      type: 'Thrust',       dmg: 98,  speed: 'Medium',    stam: 20, weight: 5,   scale: { str: 'C', dex: 'C' },           desc: 'An iron head on an ash shaft. Simple and deadly at range.' },
    { id: 'pistol',     name: 'Flintlock Pistol',   kind: 'pistol',     type: 'Ranged',       dmg: 110, speed: 'Slow reload', stam: 10, weight: 2, scale: { dex: 'C', tec: 'C' },          desc: 'One shot, then a long reload. Loud enough to make anyone duck.' },
    { id: 'rifle',      name: 'Basic Rifle',        kind: 'rifle',      type: 'Ranged',       dmg: 135, speed: 'Very slow reload', stam: 14, weight: 5.5, scale: { dex: 'B', tec: 'D' },    desc: 'A long musket with a scratched stock. Accurate, if you are patient.' },
    { id: 'slingshot',  name: 'Leather Slingshot',  kind: 'slingshot',  type: 'Ranged',       dmg: 55,  speed: 'Fast',      stam: 8,  weight: 0.5, scale: { dex: 'C', tec: 'C' },           desc: 'A forked branch and a leather band. Takes stones, pepper or anything else.' },
    { id: 'knuckles',   name: 'Knuckle Wraps',      kind: 'knuckles',   type: 'Strike',       dmg: 62,  speed: 'Very fast', stam: 10, weight: 0.5, scale: { str: 'C', dex: 'C' },           desc: 'Tight cloth wraps around the fists, stiffened with tar.' },
    { id: 'unarmed',    name: 'Unarmed',            kind: 'unarmed',    type: 'Strike',       dmg: 50,  speed: 'Very fast', stam: 9,  weight: 0,   scale: { str: 'D', dex: 'D', tec: 'D' }, desc: 'Your own fists and feet. The style decides the rest.' },
  ];

  const GIFTS = [
    { id: 'none',    name: 'No Gift',                 icon: 'none',    weight: 0,   desc: 'Nothing. Just you and the sea.', effect: 'No benefit. For those who want to start with truly nothing.' },
    { id: 'medkit',  name: 'Small Medical Kit',       icon: 'medkit',  weight: 1,   desc: 'Bandages, a needle and a bitter tonic in a tin box.', effect: 'Restore 40% HP. 3 uses, refilled at campfires.' },
    { id: 'compass', name: 'Vivre Card',            icon: 'compass', weight: 0.2, desc: 'A piece of paper made from someone’s nail. It moves on its own toward that person.', effect: 'Always points to the last campfire you used. Never get lost in fog.' },
    { id: 'repair',  name: 'Repair Kit',              icon: 'repair',  weight: 1.5, desc: 'Oil, rivets, twine and a tiny hammer.', effect: 'Fully repair a weapon or patch the hull. 3 uses.' },
    { id: 'needle',  name: 'Log Pose',         icon: 'needle',  weight: 0.3, desc: 'A glass bead with a floating needle that locks onto an island’s magnetic field. The only compass that works on the Grand Line.', effect: 'Shows the route to the next island from day one.' },
    { id: 'shell',   name: 'Baby Den Den Mushi',           icon: 'shell',   weight: 0.3, desc: 'A small snail that carries voices to its paired snail. Purupurupuru…', effect: 'Talk to and ping crewmates anywhere on the map.' },
    { id: 'map',     name: 'Poneglyph Rubbing', icon: 'map',  weight: 0.1, desc: 'A charcoal rubbing of a stone nobody is allowed to read. The signs seem to glow at night.', effect: 'Reveals one hidden place on the first island. Maybe more, if you find the other pieces.' },
  ];

  const LOOK = {
    skin: ['#f6d2b0', '#e9b98f', '#d39a6a', '#b07447', '#8a5534', '#5e3a23', '#3f281a'],
    skinTide: ['#7fb8c4', '#5a93a8', '#8fc2a0', '#6e86b8'],
    skinOni: ['#c8463a', '#4a6ac0', '#e0a890', '#8a4a9a'],
    hairColor: ['#1d1b22', '#4a2e1e', '#7a4b2a', '#9c3b22', '#d0702a', '#e6c25a', '#e9e4d4', '#9a9a9a', '#3e8f8a', '#a8203a', '#6b4a9a', '#2c3e75', '#3e7a3a'],
    eyeColor: ['#5a3a1e', '#8a6a2a', '#3f8a4a', '#3a6ac8', '#8a96a0', '#d8a020', '#7a4ab8', '#c02a2a'],
    clothColor: ['#2f4a7a', '#8a2a2a', '#3a6a3a', '#6a4a2a', '#2a2a30', '#d8d0b8', '#6a3a7a', '#a8782a'],
    hair:     [ ['short', 'Short'], ['spiky', 'Spiky'], ['swept', 'Swept'], ['long', 'Long'], ['ponytail', 'Ponytail'], ['bun', 'Bun'], ['braids', 'Braids'], ['wild', 'Wild'], ['mohawk', 'Crest'], ['bob', 'Bob'], ['twintail', 'Twin Tails'], ['wavy', 'Long Wavy'], ['curly', 'Big Curls'], ['buzz', 'Buzzed'], ['bald', 'Bald'] ],
    face:     [ ['soft', 'Soft'], ['sharp', 'Sharp'], ['stern', 'Stern'], ['bright', 'Bright-eyed'], ['weary', 'Weary'], ['freckles', 'Freckled'] ],
    scar:     [ ['none', 'None'], ['eye', 'Eye Slash'], ['cheek', 'Cheek Cut'], ['cross', 'Crossed Scar'], ['nose', 'Nose Bridge'], ['chin', 'Chin Nick'] ],
    tattoo:   [ ['none', 'None'], ['anchor', 'Arm Anchor'], ['bands', 'Arm Bands'], ['face', 'Face Marks'], ['wave', 'Neck Wave'] ],
    beard:    [ ['none', 'None'], ['stubble', 'Stubble'], ['mustache', 'Mustache'], ['goatee', 'Goatee'], ['full', 'Full Beard'], ['sideburns', 'Sideburns'] ],
    clothes:  [ ['shirt', 'Striped Shirt', 1, 4, 1], ['vest', 'Open Vest', 1, 3, 0], ['jacket', 'Short Jacket', 2, 6, 2], ['coat', 'Long Coat', 3.5, 9, 4], ['tunic', 'Belted Tunic', 2, 5, 2], ['wrap', 'Cloth Wraps', 0.8, 3, 1], ['rags', 'Ragged Clothes', 0.6, 2, 0] ], // name, weight, defense, poise
    acc:      [ ['none', 'None'], ['bandana', 'Bandana'], ['tricorn', 'Tricorn Hat'], ['wide', 'Wide-brim Hat'], ['headband', 'Headband'], ['goggles', 'Goggles'], ['patch', 'Eyepatch'], ['earring', 'Gold Earring'], ['scarf', 'Scarf'] ],
  };

  // what your pirate sails for. Shown on the character sheet; the story will come back to it.
  const DREAMS = [
    ['king', 'Become the King of the Pirates', 'Find the One Piece and be the freest person on the sea.'],
    ['sword', 'Be the greatest swordsman in the world', 'One duel at a time, all the way to the top.'],
    ['map', 'Draw a map of the whole world', 'Every island, every current, with your own hand.'],
    ['blue', 'Find the All Blue', 'The sea where the fish of all the seas swim together.'],
    ['sea', 'Be a brave warrior of the sea', 'Even if your knees shake.'],
    ['cure', 'Cure every illness', 'There is no such thing as an incurable disease.'],
    ['history', 'Read the true history', 'The Void Century is written in stone. Somebody has to read it.'],
    ['ship', 'Build a ship that sails to the end', 'And be on board when it gets there.'],
    ['free', 'Free those who can’t free themselves', 'Nobody should be born with a master.'],
    ['revenge', 'Settle an old score', 'Someone took something from you. They are out there.'],
  ].map(([id, name, desc]) => ({ id, name, desc }));

  const SECTIONS = [
    { id: 'identity',   name: 'Identity',       icon: 'mask' },
    { id: 'race',       name: 'Race',           icon: 'race' },
    { id: 'origin',     name: 'Origin',         icon: 'anchor' },
    { id: 'profession', name: 'Profession',     icon: 'wheel' },
    { id: 'style',      name: 'Fighting Style', icon: 'fistI' },
    { id: 'weapon',     name: 'Weapon',         icon: 'sword' },
    { id: 'attributes', name: 'Attributes',     icon: 'scroll' },
    { id: 'appearance', name: 'Appearance',     icon: 'mirror' },
    { id: 'gift',       name: 'Starting Gift',  icon: 'chest' },
    { id: 'finalize',   name: 'Finalize',       icon: 'flag' },
  ];

  const NAMES = ['Rokuro', 'Marina', 'Teo', 'Isla', 'Corvo', 'Haru', 'Bastian', 'Akane', 'Dario', 'Juno', 'Kaito', 'Lio', 'Sabine', 'Ryoma D.', 'Pia', 'Ansel', 'Mirai', 'Tobia', 'Umi', 'Gale D.'];

  return { ATTRS, BASE_ATTR, POINT_BUDGET, ATTR_CAP, IDENTITY, RACES, UNLOCKS, ORIGINS, BACKGROUNDS, PROFESSIONS, STYLE_GROUPS, WEAPONS, GIFTS, DREAMS, LOOK, SECTIONS, NAMES, START_COIN: 100 };
})();

// Mare dei Sogni — character creation data.
// Everything here is data-driven: add an entry to a list and it shows up in the menu.
// All names are original (inspired by classic pirate adventure, no official characters or places).
'use strict';
window.CC = (() => {
  const ATTRS = [
    { id: 'vit', name: 'Vitality',  short: 'VIT', icon: 'heart',  tip: 'Maximum health. Every point adds HP and a little defense.' },
    { id: 'end', name: 'Endurance', short: 'END', icon: 'wind',   tip: 'Maximum stamina, stamina recovery and how much gear you can carry.' },
    { id: 'str', name: 'Strength',  short: 'STR', icon: 'fist',   tip: 'Heavy weapon damage, physical power, poise and carry weight.' },
    { id: 'dex', name: 'Dexterity', short: 'DEX', icon: 'boot',   tip: 'Attack speed, mobility and precision weapons (daggers, guns).' },
    { id: 'tec', name: 'Technique', short: 'TEC', icon: 'gear',   tip: 'Weapon mastery, combos and special fighting techniques.' },
    { id: 'wil', name: 'Willpower', short: 'WIL', icon: 'flame',  tip: 'Resistance, composure and your hidden potential for the Will Aura. It does nothing flashy yet: it grows into something later.' },
  ];
  const BASE_ATTR = 8, POINT_BUDGET = 10, ATTR_CAP = 20;

  const IDENTITY = {
    gender: [ { id: 'masc', name: 'Masculine' }, { id: 'fem', name: 'Feminine' }, { id: 'andro', name: 'Androgynous' } ],
    body:   [ { id: 'slim', name: 'Slim' }, { id: 'avg', name: 'Average' }, { id: 'broad', name: 'Broad' }, { id: 'heavy', name: 'Heavy' } ],
    age:    [ { id: 'young', name: 'Young' }, { id: 'adult', name: 'Adult' }, { id: 'seasoned', name: 'Seasoned' }, { id: 'elder', name: 'Elder' } ],
  };

  const RACES = [
    { id: 'human', name: 'Human', mods: {}, bonusPoints: 2,
      desc: 'The most common people of the seas. No gills, no wings, no tricks: just stubbornness and the will to keep sailing.',
      trait: 'Adaptable: +2 extra attribute points at creation and +5% experience.',
      pros: ['No weaknesses', '+2 free attribute points'], cons: ['No special body abilities'] },
    { id: 'tide', name: 'Tidefolk', mods: { str: 2, vit: 1, dex: -1 },
      desc: 'Reef-dwellers with fins, scales and gills along the neck. Born under the waves, they are twice as strong as a surface dweller.',
      trait: 'Gillbreath: breathe and fight underwater, +30% swim speed.',
      pros: ['Strong body', 'Fights underwater'], cons: ['Dries out on hot islands (-stamina regen)', 'Distrusted in some ports'] },
    { id: 'pelt', name: 'Pelt-kin', mods: { dex: 2, end: 1, wil: -1 },
      desc: 'Fur-covered beast-folk with sharp ears and a tail. Fast, loud and loyal, they live in tight tribes deep in jungle islands.',
      trait: 'Wild Senses: hear hidden enemies nearby; sprint attacks deal +15% damage.',
      pros: ['Very agile', 'Senses hidden foes'], cons: ['Fur burns easily (-fire resistance)'] },
    { id: 'cloud', name: 'Cloudborn', mods: { dex: 1, wil: 1, str: -1 },
      desc: 'Light-boned folk from islands that float on the clouds, with small feathered wings that cannot quite fly.',
      trait: 'Glide: fall slowly and hop once in mid-air.',
      pros: ['Great mobility', 'No fall damage from low heights'], cons: ['Light frame: -10% poise'] },
    { id: 'reach', name: 'Reachfolk', mods: { tec: 2, str: 1, end: -1 },
      desc: 'Their arms have an extra joint and reach almost to their knees. Famous as climbers, fishers and terrifying grapplers.',
      trait: 'Long Reach: melee range +20%, can grab ledges from further away.',
      pros: ['Longer melee range', 'Great grapplers'], cons: ['Wide swings cost +5% stamina'] },
    { id: 'stride', name: 'Stridefolk', mods: { dex: 1, end: 1 },
      desc: 'Tall people with very long legs who cross shallow seas on foot. Their kicks can hit from where others cannot.',
      trait: 'Long Stride: kicks reach +20% further and sprinting is faster.',
      pros: ['Fast runner', 'Long kicks'], cons: ['Tall target: easier to hit with ranged attacks'] },
    { id: 'seer', name: 'Thirdsight', mods: { wil: 2, tec: 1, vit: -1 },
      desc: 'A rare people with a third eye on the forehead. Most keep it covered. Some say it can see what is about to happen.',
      trait: 'Inner Eye: heavy enemy attacks flash a moment before they land.',
      pros: ['Reads enemy attacks', 'High Will Aura potential'], cons: ['Frail: -5% HP', 'Hunted by collectors'] },
    { id: 'titan', name: 'Titanborn', locked: true, mods: { str: 3, vit: 3, dex: -2 },
      desc: 'Descendants of the giants of the far north. Locked: this bloodline is found during the adventure.',
      trait: '???', pros: ['Unlocked later in the game'], cons: [] },
  ];

  const ORIGINS = [
    { id: 'dawn',  name: 'Dawn Sea',     mods: { wil: 1 }, desc: 'The calmest of the four seas, where dawn breaks first. Many say nothing great ever came from here. Many are wrong.', perk: 'Humble start: shops are 5% cheaper for you.' },
    { id: 'dusk',  name: 'Dusk Sea',     mods: { tec: 1 }, desc: 'A sea of rival gangs, gambling towns and old feuds, where the sun sets last.', perk: 'Street smarts: crates and chests drop slightly better loot.' },
    { id: 'frost', name: 'Frost Sea',    mods: { vit: 1 }, desc: 'Cold northern waters full of ice floes, hard winters and harder people.', perk: 'Cold-hardened: resist freezing and frostbite.' },
    { id: 'ember', name: 'Ember Sea',    mods: { end: 1 }, desc: 'Warm southern waters with volcanic islands and endless summer.', perk: 'Heat-hardened: resist burning and heat exhaustion.' },
    { id: 'spine', name: 'The Spine',    mods: { str: 1 }, desc: 'The wild route of storms that cuts the world in two. Being born here means you grew up with the weather trying to kill you.', perk: 'Storm-born: wild weather affects you less.' },
    { id: 'far',   name: 'The Far Reach', mods: { dex: 1 }, desc: 'The last and most dangerous sea, where only monsters and legends live. You do not talk much about home.', perk: 'Dangerous home: +5% critical damage.' },
  ];

  const BACKGROUNDS = [
    { id: 'dojo',   name: 'Former Dojo Student', mods: { tec: 1, wil: 1 }, items: ['Dojo Sash', 'Rice Ball x2'], desc: 'You trained at a dojo until you left, or were thrown out. Masters on the road might recognize your form.', note: 'Unlocks the Tide Fist fighting style for any race.' },
    { id: 'thief',  name: 'Street Thief',        mods: { dex: 2 },         items: ['Lockpick x3', 'Smoke Pellet'], desc: 'You grew up stealing bread in port towns. Locks, pockets and guards are puzzles to you.', note: 'Can pick simple locks. Some merchants will not trust you.' },
    { id: 'yard',   name: 'Shipyard Worker',     mods: { str: 2 },         items: ['Hammer & Nails', 'Tar Bucket'], desc: 'You hauled timber and hammered hulls since you could walk. You know every plank of a ship.', note: 'Ship repairs cost less wood.' },
    { id: 'hunter', name: 'Bounty Hunter',       mods: { str: 1, tec: 1 }, items: ['Old Wanted Posters', 'Rope'], desc: 'You chased pirates for coin. Now you are one. Funny how the sea works.', note: 'See bounties on enemies. Some pirates hold a grudge.' },
    { id: 'guard',  name: 'Sea Guard Deserter',  mods: { vit: 1, end: 1 }, items: ['Torn Guard Badge', 'Field Ration'], desc: 'You wore the white and blue of the Sea Guard, then walked away. They have not forgotten.', note: 'Know Sea Guard patrol routes. They hunt you a little harder.' },
    { id: 'merch',  name: "Merchant's Child",    mods: { wil: 1, tec: 1 }, items: ['Coin Purse (+300 doubloons)', 'Ledger'], desc: 'You grew up counting coins on a trading ship. You know the price of everything.', note: 'Start with 300 extra doubloons. Better selling prices.' },
    { id: 'surv',   name: 'Island Survivor',     mods: { vit: 1, end: 1 }, items: ['Fishing Line', 'Coconut Flask'], desc: 'Shipwrecked as a child, you grew up alone on a rock in the sea. You can live on almost anything.', note: 'Food and water last longer. You can fish anywhere.' },
    { id: 'wander', name: 'Wandering Adventurer', mods: { dex: 1, end: 1 }, items: ['Bedroll', 'Travel Journal'], desc: 'No home, no master, no crew. Just the next horizon.', note: 'Resting at camps restores more stamina.' },
  ];

  const PROFESSIONS = [
    { id: 'sword',  name: 'Swordsman',    item: 'Whetstone',               desc: 'The crew\'s blade. Keeps weapons sharp and steps first into a fight.', passive: 'Edge Care: blades dull 30% slower; parry window slightly longer.' },
    { id: 'nav',    name: 'Navigator',    item: 'Sea Chart',               desc: 'Reads the sky, the wind and the currents. A ship without one is lost.', passive: 'Weather Sense: see storms and currents on the map earlier.' },
    { id: 'cook',   name: 'Cook',         item: 'Frying Pan & Spices',     desc: 'Keeps the crew alive and happy. Nobody fights well on an empty stomach.', passive: 'Hearty Meals: food heals 30% more; can cook at camps.' },
    { id: 'doc',    name: 'Doctor',       item: 'Bandages x3',             desc: 'Patches wounds, cures fevers and argues with stubborn patients.', passive: 'Field Medicine: healing items +25%; revive allies faster.' },
    { id: 'wright', name: 'Shipwright',   item: 'Toolbelt',                desc: 'Builds and repairs the ship, and anything else that breaks.', passive: 'Repairs: fix the ship and build barricades in the field.' },
    { id: 'sniper', name: 'Sniper',       item: 'Spyglass',                desc: 'Eyes of the crew. Spots danger long before it arrives.', passive: 'Keen Aim: ranged reach +10%; spot enemy weak points.' },
    { id: 'helm',   name: 'Helmsman',     item: 'Rope Coil',               desc: 'Steers the ship through storms and narrow passages.', passive: 'Steady Hand: ship speed +10%; no sea-sickness.' },
    { id: 'arch',   name: 'Archaeologist',item: 'Charcoal & Rubbing Paper',desc: 'Studies ruins and the forgotten history of the seas.', passive: 'Old Tongues: read ancient stones and ruin writing.' },
    { id: 'music',  name: 'Musician',     item: 'Old Fiddle',              desc: 'Plays to lift the crew\'s spirits, at sea and in battle.', passive: 'Rousing Tune: songs at rest restore the crew\'s stamina.' },
    { id: 'fight',  name: 'Fighter',      item: 'Tonic of Grit',           desc: 'Lives for a good fight. The crew\'s wall when things go wrong.', passive: 'Battle Hardened: +5% poise damage dealt.' },
  ];

  // Fighting styles: category -> specializations. weapons = compatible starting weapons.
  const STYLE_GROUPS = [
    { id: 'swords', name: 'Swordsmanship', styles: [
      { id: 'oneblade', name: 'One Blade', diff: 2, stam: 20, mods: { str: 1, tec: 1 }, weapons: ['katana', 'cutlass'], anim: 'slash',
        desc: 'Balanced slashes with one sword and an open hand for parries.', pros: ['Versatile', 'Good parries'], cons: ['Average damage'], skills: ['Rising Cut', 'Riposte'] },
      { id: 'twin', name: 'Twin Blades', diff: 4, stam: 26, mods: { dex: 2 }, weapons: ['daggers'], anim: 'flurry',
        desc: 'A blade in each hand. Fast flurries that shred guards, but you cannot block well.', pros: ['Very fast combos', 'Breaks guards'], cons: ['Weak blocking', 'Hungry for stamina'], skills: ['Crosswind Flurry', 'Scissor Step'] },
      { id: 'heavy', name: 'Heavy Blade', diff: 3, stam: 32, mods: { str: 2 }, weapons: ['greatsword', 'cutlass'], anim: 'heavy',
        desc: 'Big, slow, crushing swings that stagger anything they hit.', pros: ['Huge damage', 'High poise'], cons: ['Slow', 'Highest stamina cost'], skills: ['Anchor Drop', 'Iron Wall'] },
      { id: 'katana', name: 'Katana Way', diff: 4, stam: 22, mods: { dex: 1, tec: 1 }, weapons: ['katana'], anim: 'draw',
        desc: 'Precise draw-cuts from the sheath and patient counters.', pros: ['Lethal precision', 'Strong counters'], cons: ['Punishing timing', 'Katana only'], skills: ['Sheath Flash', 'Still Water Stance'] },
    ]},
    { id: 'brawl', name: 'Brawling', styles: [
      { id: 'bare', name: 'Bare Knuckle', diff: 1, stam: 14, mods: { str: 1, vit: 1 }, weapons: ['unarmed', 'knuckles'], anim: 'punch',
        desc: 'No style, no rules: just fists, elbows and a thick skull.', pros: ['Easy to learn', 'Cheap stamina'], cons: ['Short range'], skills: ['Haymaker', 'Headbutt'] },
      { id: 'boxer', name: 'Boxer', diff: 2, stam: 16, mods: { dex: 1, end: 1 }, weapons: ['knuckles', 'unarmed'], anim: 'jab',
        desc: 'Fast punches and footwork. Slip a hit, answer with three.', pros: ['Fast', 'Good evasion'], cons: ['Low damage per hit'], skills: ['Jab Chain', 'Weave'] },
      { id: 'bruiser', name: 'Bruiser', diff: 2, stam: 24, mods: { str: 2 }, weapons: ['unarmed', 'knuckles'], anim: 'slam',
        desc: 'Heavy blows, grabs and throws. You are the wall the enemy breaks on.', pros: ['Heavy hits', 'Grabs and throws'], cons: ['Slow recovery'], skills: ['Grapple Slam', 'Shoulder Charge'] },
    ]},
    { id: 'martial', name: 'Martial Arts', styles: [
      { id: 'flow', name: 'Flowing Fist', diff: 3, stam: 16, mods: { dex: 1, tec: 1 }, weapons: ['unarmed', 'knuckles'], anim: 'jab',
        desc: 'Long, fast combos where each strike opens the next.', pros: ['Long combos', 'Builds momentum'], cons: ['Weak if interrupted'], skills: ['Seven-Strike Chain', 'Palm Burst'] },
      { id: 'counter', name: 'Counter Form', diff: 5, stam: 12, mods: { tec: 1, wil: 1 }, weapons: ['unarmed', 'knuckles'], anim: 'counter',
        desc: 'Wait, read, turn the enemy\'s strength against them.', pros: ['Devastating counters', 'Very low stamina'], cons: ['Hardest timing in the game'], skills: ['Turning Tide', 'Iron Shell'] },
      { id: 'guardd', name: 'Guard Discipline', diff: 3, stam: 14, mods: { vit: 1, wil: 1 }, weapons: ['unarmed', 'knuckles', 'staff'], anim: 'guard',
        desc: 'Defensive techniques: deflect, root yourself, outlast.', pros: ['Strong defense', 'Rarely staggered'], cons: ['Slow to kill'], skills: ['Deflect', 'Rooted Stance'] },
      { id: 'tidefist', name: 'Tide Fist', diff: 4, stam: 18, mods: { str: 1, tec: 1 }, weapons: ['unarmed'], anim: 'palm',
        req: { races: ['tide'], backgrounds: ['dojo'], text: 'Requires Tidefolk race or the Former Dojo Student background.' },
        desc: 'An old reef discipline: strikes push the water inside the body and hit through guards.', pros: ['Hits through guards', 'Stronger near water'], cons: ['Needs training or blood to learn'], skills: ['Ripple Palm', 'Undertow Throw'] },
    ]},
    { id: 'kick', name: 'Kicking Style', styles: [
      { id: 'quick', name: 'Quick Kicks', diff: 2, stam: 15, mods: { dex: 1, end: 1 }, weapons: ['unarmed'], anim: 'kick',
        desc: 'Snapping kicks chained into combos. Hands stay free for balance.', pros: ['Fast combos', 'Good range for unarmed'], cons: ['Hands unused'], skills: ['Snap Kick', 'Heel Hook'] },
      { id: 'windstep', name: 'Windstep', diff: 3, stam: 18, mods: { dex: 2 }, weapons: ['unarmed'], anim: 'kick',
        desc: 'High mobility: dash, spin and kick on the move.', pros: ['Highest mobility', 'Hard to pin down'], cons: ['Low poise'], skills: ['Gale Dash', 'Spinning Heel'] },
      { id: 'aerial', name: 'Aerial Kicks', diff: 4, stam: 20, mods: { dex: 1, str: 1 }, weapons: ['unarmed'], anim: 'aerial',
        desc: 'Fight in the air: leap, juggle, crash down heel-first.', pros: ['Aerial combos', 'Crushing dive kicks'], cons: ['Risky landings'], skills: ['Sky Wheel', 'Diving Heel'] },
    ]},
    { id: 'pole', name: 'Polearm / Staff', styles: [
      { id: 'thrust', name: 'Reach Thrusts', diff: 2, stam: 20, mods: { dex: 1, str: 1 }, weapons: ['spear', 'staff'], anim: 'thrust',
        desc: 'Long-range melee: poke from where swords cannot reach.', pros: ['Long reach', 'Safe spacing'], cons: ['Weak up close'], skills: ['Piercing Line', 'Step Back Jab'] },
      { id: 'sweep', name: 'Sweeping Arc', diff: 2, stam: 22, mods: { str: 1, end: 1 }, weapons: ['staff', 'spear'], anim: 'sweep',
        desc: 'Wide sweeps that hit groups and knock legs out.', pros: ['Hits crowds', 'Trips enemies'], cons: ['Slow wind-up'], skills: ['Full Moon Sweep', 'Leg Breaker'] },
      { id: 'space', name: 'Spacing Guard', diff: 3, stam: 18, mods: { tec: 1, vit: 1 }, weapons: ['staff', 'spear'], anim: 'guard',
        desc: 'Keep enemies at the end of your pole and never let them in.', pros: ['Great defense', 'Controls distance'], cons: ['Low burst damage'], skills: ['Pole Vault', 'Wheel Guard'] },
    ]},
    { id: 'ranged', name: 'Ranged Combat', styles: [
      { id: 'flint', name: 'Flintlock', diff: 3, stam: 12, mods: { dex: 1, tec: 1 }, weapons: ['pistol'], anim: 'shoot',
        desc: 'One loud shot, then reload. Make it count.', pros: ['High damage shot', 'Works at mid range'], cons: ['Slow reload'], skills: ['Quickdraw', 'Pistol Whip'] },
      { id: 'rifle', name: 'Rifleman', diff: 3, stam: 14, mods: { dex: 1, wil: 1 }, weapons: ['rifle'], anim: 'shoot',
        desc: 'Long shots from cover. Deadly if nobody reaches you.', pros: ['Longest range', 'Huge shots'], cons: ['Very slow reload', 'Weak in melee'], skills: ['Steady Aim', 'Butt Stroke'] },
      { id: 'sling', name: 'Slingshot', diff: 2, stam: 10, mods: { dex: 1, tec: 1 }, weapons: ['slingshot'], anim: 'shoot',
        desc: 'Fast shots and trick ammo: smoke, pepper, stones.', pros: ['Fast fire', 'Trick ammo'], cons: ['Low damage'], skills: ['Pepper Shot', 'Ricochet'] },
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
    { id: 'medkit',  name: 'Small Medical Kit',       icon: 'medkit',  weight: 1,   desc: 'Bandages, a needle and a bitter tonic in a tin box.', effect: 'Restore 40% HP. 3 uses, refilled at Rest Beacons.' },
    { id: 'compass', name: 'Worn Compass',            icon: 'compass', weight: 0.2, desc: 'Its needle shivers, but it always finds home.', effect: 'Always points to the last Rest Beacon you used. Never get lost in fog.' },
    { id: 'repair',  name: 'Repair Kit',              icon: 'repair',  weight: 1.5, desc: 'Oil, rivets, twine and a tiny hammer.', effect: 'Fully repair a weapon or patch the hull. 3 uses.' },
    { id: 'needle',  name: 'Old Tide Needle',         icon: 'needle',  weight: 0.3, desc: 'A glass bead with a floating needle that locks onto an island\'s pull.', effect: 'Shows the route to the next island from day one.' },
    { id: 'shell',   name: 'Whisper Shell',           icon: 'shell',   weight: 0.3, desc: 'A spiral conch that carries voices to its paired shell.', effect: 'Talk to and ping crewmates anywhere on the map.' },
    { id: 'map',     name: 'Fragment of an Ancient Map', icon: 'map',  weight: 0.1, desc: 'A torn corner of a very old map. The ink still glows faintly at night.', effect: 'Reveals one hidden place on the first island. Maybe more, if you find the other pieces.' },
  ];

  const LOOK = {
    skin: ['#f6d2b0', '#e9b98f', '#d39a6a', '#b07447', '#8a5534', '#5e3a23', '#3f281a'],
    skinTide: ['#7fb8c4', '#5a93a8', '#8fc2a0', '#6e86b8'],
    hairColor: ['#1d1b22', '#4a2e1e', '#7a4b2a', '#9c3b22', '#d0702a', '#e6c25a', '#e9e4d4', '#9a9a9a', '#3e8f8a', '#a8203a', '#6b4a9a', '#2c3e75', '#3e7a3a'],
    eyeColor: ['#5a3a1e', '#8a6a2a', '#3f8a4a', '#3a6ac8', '#8a96a0', '#d8a020', '#7a4ab8', '#c02a2a'],
    clothColor: ['#2f4a7a', '#8a2a2a', '#3a6a3a', '#6a4a2a', '#2a2a30', '#d8d0b8', '#6a3a7a', '#a8782a'],
    hair:     [ ['short', 'Short'], ['spiky', 'Spiky'], ['swept', 'Swept'], ['long', 'Long'], ['ponytail', 'Ponytail'], ['bun', 'Bun'], ['braids', 'Braids'], ['wild', 'Wild'], ['mohawk', 'Crest'], ['buzz', 'Buzzed'], ['bald', 'Bald'] ],
    face:     [ ['soft', 'Soft'], ['sharp', 'Sharp'], ['stern', 'Stern'], ['bright', 'Bright-eyed'], ['weary', 'Weary'], ['freckles', 'Freckled'] ],
    scar:     [ ['none', 'None'], ['eye', 'Eye Slash'], ['cheek', 'Cheek Cut'], ['cross', 'Crossed Scar'], ['nose', 'Nose Bridge'], ['chin', 'Chin Nick'] ],
    tattoo:   [ ['none', 'None'], ['anchor', 'Arm Anchor'], ['bands', 'Arm Bands'], ['face', 'Face Marks'], ['wave', 'Neck Wave'] ],
    beard:    [ ['none', 'None'], ['stubble', 'Stubble'], ['mustache', 'Mustache'], ['goatee', 'Goatee'], ['full', 'Full Beard'], ['sideburns', 'Sideburns'] ],
    clothes:  [ ['shirt', 'Striped Shirt', 1, 4, 1], ['vest', 'Open Vest', 1, 3, 0], ['jacket', 'Short Jacket', 2, 6, 2], ['coat', 'Long Coat', 3.5, 9, 4], ['tunic', 'Belted Tunic', 2, 5, 2], ['wrap', 'Cloth Wraps', 0.8, 3, 1], ['rags', 'Ragged Clothes', 0.6, 2, 0] ], // name, weight, defense, poise
    acc:      [ ['none', 'None'], ['bandana', 'Bandana'], ['tricorn', 'Tricorn Hat'], ['wide', 'Wide-brim Hat'], ['headband', 'Headband'], ['goggles', 'Goggles'], ['patch', 'Eyepatch'], ['earring', 'Gold Earring'], ['scarf', 'Scarf'] ],
  };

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

  const NAMES = ['Rook', 'Maren', 'Teo', 'Isla', 'Corvo', 'Nell', 'Bastian', 'Wren', 'Dario', 'Juno', 'Kestrel', 'Lio', 'Sabine', 'Orrin', 'Pia', 'Ansel', 'Mira', 'Tobia', 'Vela', 'Gale'];

  return { ATTRS, BASE_ATTR, POINT_BUDGET, ATTR_CAP, IDENTITY, RACES, ORIGINS, BACKGROUNDS, PROFESSIONS, STYLE_GROUPS, WEAPONS, GIFTS, LOOK, SECTIONS, NAMES, START_COIN: 100 };
})();

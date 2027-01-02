// Mare dei Sogni: the dishes of the ship’s cook and the potions of the ship’s doctor. Only they can make them, each with a game of their own (kitchen-games.js), and the game gives a grade: S, A, B or C.
// Here is what each one needs, what it does and what the grade changes. The ingredients are materials like all the others; the finished things are items like all the others.
// Every grade of a dish or potion is its own item (pasta_s, pasta_a, …), so bags, chests, the hold, saves and rooms need nothing new. d.art = the picture they share.
'use strict';
window.KITCHEN = (() => {
  const GRADES = ['s', 'a', 'b', 'c'], MUL = { s: 1.3, a: 1, b: .7, c: .4 }, WORD = { s: 'Masterpiece', a: 'Excellent', b: 'Good', c: 'Edible' }, PWORD = { s: 'Flawless', a: 'Excellent', b: 'Good', c: 'Weak' };
  // the grade of a game: score from 0 to 100
  const grade = (n) => (n >= 90 ? 's' : n >= 72 ? 'a' : n >= 50 ? 'b' : 'c');
  const graded = (id, g) => id.replace(/_[sabc]$/, '') + '_' + (GRADES.includes(g) ? g : 'c');

  // ---------- new ingredients ----------
  const pal = (c, d, l, e) => ({ c, d, l, ...(e ? { e } : {}) });
  const ICONS = {
    m_egg: ['.........', '...lll...', '..llccc..', '.llccccc.', '.lcccccd.', '.cccccdd.', '.ccccddd.', '..dddd...', '.........'],
    m_tomato: ['.........', '...eee...', '..ceeec..', '.lccecccd', '.llcccccd', '.lccccccd', '.cccccccd', '..ccccdd.', '...ddd...'],
    m_cheese: ['.........', '......ll.', '....llll.', '..llllll.', 'llllllllc', 'ccdccccdc', 'ccccccccc', 'cccdccddc', '.........'],
    m_butter: ['.........', '.........', '..lllll..', '.llllllc.', 'ccccccccd', 'cccccccdd', 'cccccccd.', 'eeeeeeee.', '.........'],
    m_potato: ['.........', '...llc...', '..lcccc..', '.lccdccc.', '.cccccccd', '.ccccdccd', '..cdcccd.', '...ddd...', '.........'],
    m_berry: ['....e....', '...ee.e..', '..lc.e...', '.lccdlc..', '.cccdccd.', '..dd.ccd.', '.lc...dd.', '.ccd.....', '..d......'],
    m_mush: ['.........', '...lll...', '.llcwccc.', 'lcwcccwcd', 'cccccwccd', '.ddddddd.', '...eee...', '...eee...', '..eeeee..'],
    m_coral: ['.l.....l.', '.c..l..c.', '.cc.c.cc.', '..ccc.c..', '.l..ccc.l', '.cc.cc.cc', '..ccccccd', '....ccd..', '...dddd..'],
    m_blossom: ['...lll...', '..lcccl..', '.ll.c.ll.', 'lccceeccl', 'lccceeccd', '.cc.c.cc.', '..lcccd..', '...cdd...', '.........'],
  };
  for (const [k, v] of Object.entries(ICONS)) if (window.PX) PX.ICONS[k] = v;
  const GENERAL = 'General stores', MEDICAL = 'Medical shops';
  const ING = [['flour', 'Flour', 8, 'A sack of white flour. Half of it ends up on the cook.', ['m_sack', pal('#f4f0e4', '#c0b8a8', '#ffffff', '#c8b490')], GENERAL],
    ['egg', 'Eggs', 7, 'From hens that have never seen the sea, and are happy about it.', ['m_egg', pal('#f0dcc0', '#c0a080', '#fffaf0')], GENERAL],
    ['tomato', 'Tomatoes', 9, 'Red, round and still warm from the sun.', ['m_tomato', pal('#d8483a', '#8a2430', '#ff9a80', '#4a9a4a')], GENERAL],
    ['cheese', 'Cheese', 16, 'A wedge from a wheel that rolled across half a port.', ['m_cheese', pal('#f0c04a', '#b88a2a', '#ffe49a')], GENERAL],
    ['butter', 'Butter', 12, 'Wrapped in paper and kept as far from the stove as possible.', ['m_butter', pal('#f8d868', '#c8a038', '#fff0a8', '#c8b490')], GENERAL],
    ['potato', 'Potatoes', 6, 'They keep for months and forgive everything.', ['m_potato', pal('#c89a5a', '#8a6238', '#e8c890')], GENERAL],
    ['berries', 'Island Berries', 14, 'Sweet, dark and counted twice, because somebody always steals some.', ['m_berry', pal('#8a3a9a', '#54226a', '#d080d8', '#4a9a4a')], GENERAL],
    ['nori', 'Dried Seaweed', 8, 'Thin dark sheets that smell of the harbour.', ['m_cloth', pal('#2f5a44', '#1c3a2c', '#5a8a6a', '#3a6a50')], GENERAL],
    ['honey', 'Honey', 20, 'It makes anything a doctor prepares easier to swallow.', ['m_jar', pal('#f0a830', '#a86818', '#ffd878')], MEDICAL],
    ['mushroom', 'Mangrove Mushroom', 16, 'Grows in the shade of the great roots. A doctor knows which one.', ['m_mush', pal('#a86ac0', '#6a3a80', '#d8a8e8', '#f0e8d0')], MEDICAL],
    ['coral', 'Red Coral', 24, 'Ground fine, it goes into the stubborn remedies.', ['m_coral', pal('#e86a6a', '#a83a4a', '#ffb0a8')], MEDICAL],
    ['blossom', 'Cherry Blossom', 22, 'Pressed petals from a winter island. A doctor of Drum swore by them.', ['m_blossom', pal('#f0a0c0', '#c06a90', '#ffd8e8', '#f8e070')], MEDICAL]];

  // ---------- the cook’s dishes: what is needed for one cooking, which gives 4 portions ----------
  // fx(m) = what a portion does at strength m (1 = grade A)
  const pct = (v) => Math.round(v * 100), mins = (s) => `${Math.round(s / 60)} minutes`;
  const DISHES = [
    { id: 'pasta', name: 'Tomato Tagliatelle', desc: 'Fresh ribbons under a sauce that has been talking to itself for an hour.', cost: 'flour 2 egg 1 tomato 2 cheese 1 herbs 1', fx: (m) => ({ buff: { stRegen: 1 + .35 * m }, heal: .2 * m, words: `Stamina comes back ${pct(.35 * m)}% faster` }) },
    { id: 'ramen', name: 'Pork Ramen', desc: 'Broth, noodles, two eggs and three slices. Nobody speaks until the bowl is empty.', cost: 'flour 2 egg 2 rawmeat 1 greens 1 nori 1', fx: (m) => ({ buff: { take: 1 - .12 * m }, heal: .3 * m, words: `You take ${pct(.12 * m)}% less damage` }) },
    { id: 'pancakes', name: 'Pancake Breakfast', desc: 'Three of them, syrup, eggs and bacon. Mornings were invented for this.', cost: 'flour 2 egg 2 butter 1 berries 1 rawmeat 1', fx: (m) => ({ buff: { gather: .6 * m, stRegen: 1 + .15 * m }, heal: .3 * m, words: `Stamina comes back ${pct(.15 * m)}% faster and you more often find a piece more when you gather` }) },
    { id: 'sushi', name: 'Sushi Platter', desc: 'Cut with one clean stroke each. The fish would be proud.', cost: 'rice 2 seafish 2 nori 2 greens 1', fx: (m) => ({ buff: { speed: 1 + .1 * m, stRegen: 1 + .15 * m }, heal: .15 * m, words: `You move ${pct(.1 * m)}% faster and stamina comes back ${pct(.15 * m)}% faster` }) },
    { id: 'pizza', name: 'Margherita Pizza', desc: 'Black blisters on the crust, white cheese, green leaves. A flag you can eat.', cost: 'flour 2 tomato 2 cheese 2 herbs 1', fx: (m) => ({ buff: { atk: 1 + .1 * m, stRegen: 1 + .2 * m }, heal: .15 * m, words: `You deal ${pct(.1 * m)}% more damage and stamina comes back ${pct(.2 * m)}% faster` }) },
    { id: 'steak', name: 'Butter Steak Plate', desc: 'Pink in the middle, butter on top, potatoes at its side.', cost: 'rawmeat 3 potato 2 greens 1 butter 1 spice 1', fx: (m) => ({ buff: { atk: 1 + .15 * m }, heal: .25 * m, words: `You deal ${pct(.15 * m)}% more damage` }) },
    { id: 'burger', name: 'Cheeseburger and Fries', desc: 'It takes two hands and some courage.', cost: 'rawmeat 2 flour 1 cheese 1 tomato 1 potato 2', fx: (m) => ({ buff: { atk: 1 + .08 * m, take: 1 - .08 * m }, heal: .25 * m, words: `You deal ${pct(.08 * m)}% more damage and take ${pct(.08 * m)}% less` }) },
    { id: 'tart', name: 'Berry Tart', desc: 'A crown of berries on sweet cream. It does not survive the crew.', cost: 'flour 1 butter 1 egg 1 berries 3', fx: (m) => ({ buff: { venom: 1 - .5 * m, stRegen: 1 + .2 * m }, heal: .2 * m, words: `Poison lasts ${pct(.5 * m)}% less on you and stamina comes back ${pct(.2 * m)}% faster` }) },
  ];
  // ---------- the doctor’s potions: one brewing gives 2 bottles. Antidote and Herb Tea are the ones the game already had ----------
  const POTIONS = [
    { id: 'herbtea', name: 'Healing Herb Tea', desc: 'Leaves, roots and honey. It tastes like the inside of a drawer.', cost: 'herbs 2 honey 1', icon: '#6aa84a', liquid: '#5ac84a', use: (m) => ({ kind: 'heal', frac: +(.45 * m).toFixed(3), time: 1.7 }), words: (m) => `Restores ${pct(.45 * m)}% HP. Slow to drink.` },
    { id: 'antidote', name: 'Antidote', desc: 'A chalky blue draught that tastes of seaweed.', cost: 'herbs 1 mushroom 1 salt 1', icon: '#3a6ac8', liquid: '#3a5ab8', use: (m) => ({ kind: 'antidote', time: .6, dur: Math.round(20 * m) }), words: (m) => `Cures poison and blocks it for ${Math.round(20 * m)} s.` },
    { id: 'strength', name: 'Strength Draught', desc: 'Purple, thick and bubbling. The arm believes it at once.', cost: 'mushroom 2 spice 1 herbs 1', icon: '#8a4ab8', liquid: '#9a4ac8', use: (m) => ({ kind: 'potion', time: .8, dur: 120, buff: { atk: 1 + .12 * m } }), words: (m) => `You deal ${pct(.12 * m)}% more damage for 2 minutes. One potion at a time.` },
    { id: 'ironskin', name: 'Iron Skin Tonic', desc: 'Gold in the glass, and it goes down like a warm coat of mail.', cost: 'coral 2 honey 1 salt 1', icon: '#e8a828', liquid: '#f0b030', use: (m) => ({ kind: 'potion', time: .8, dur: 120, buff: { take: 1 - .15 * m } }), words: (m) => `You take ${pct(.15 * m)}% less damage for 2 minutes. One potion at a time.` },
    { id: 'mending', name: 'Mending Serum', desc: 'Pink and sweet. Cuts close while you are still looking at them.', cost: 'blossom 2 honey 1 herbs 1', icon: '#f080a0', liquid: '#f07898', use: (m) => ({ kind: 'potion', time: .8, dur: 20, mend: +(.6 * m).toFixed(3) }), words: (m) => `Restores ${pct(.6 * m)}% HP, little by little over 20 s. One potion at a time.` },
    { id: 'panacea', name: 'Panacea', desc: 'Clear as a pearl, with every colour inside. The work of a real doctor.', cost: 'blossom 1 coral 1 mushroom 1 honey 1 herbs 2', icon: '#e8e4f0', liquid: '#e8e0f8', use: (m) => ({ kind: 'potion', time: .9, dur: Math.round(60 * m), cure: 1, heal: +(.25 * m).toFixed(3), buff: { venom: 0 } }), words: (m) => `Restores ${pct(.25 * m)}% HP, cures poison and blocks it for ${Math.round(60 * m)} s. One potion at a time.` },
    { id: 'windelixir', name: 'Wind Elixir', desc: 'Sea green and restless. The bottle tries to walk away.', cost: 'coral 1 blossom 1 spice 1', icon: '#30d8d8', liquid: '#28d0d0', use: (m) => ({ kind: 'potion', time: .7, dur: 90, buff: { speed: 1 + .12 * m } }), words: (m) => `You move ${pct(.12 * m)}% faster for 90 s. One potion at a time.` },
    { id: 'secondwind', name: 'Second Wind', desc: 'Pale mint, cold enough to make the lungs sit up.', cost: 'herbs 2 honey 1 greens 1', icon: '#90e0c8', liquid: '#80dcc0', use: (m) => ({ kind: 'potion', time: .7, dur: 90, breath: 1, buff: { stRegen: 1 + .5 * m } }), words: (m) => `Fills your stamina, which then comes back ${pct(.5 * m)}% faster for 90 s. One potion at a time.` },
  ];

  const L = [], K = (s) => { const w = s.split(' '), o = {}; for (let i = 0; i < w.length; i += 2) o[w[i]] = +w[i + 1]; return o; };
  for (const [id, name, price, desc, icon, from] of ING) L.push({ id, name, cat: 'material', group: 'food', rarity: 'common', price, desc, icon, from: [from], stack: 999, weight: .1 });
  const RAR = { s: 'epic', a: 'rare', b: 'uncommon', c: 'common' }, DUR = 420, ICON = { pasta: ['m_bowl', { c: '#c8402a', e: '#f0c060', l: '#f8e8c0', b: '#c8b490', d: '#8a7a5a' }], ramen: ['m_bowl', { c: '#b8783a', e: '#f8d870', l: '#f8ecd0', b: '#e8e0d0', d: '#8a7a6a' }], pancakes: ['m_plate2', { c: '#e0a050', l: '#f8d890', e: '#8a3a9a' }], sushi: ['m_plate2', { c: '#f08050', l: '#ffffff', e: '#2f5a44' }], pizza: ['m_plate2', { c: '#d8482a', l: '#f8ecc0', e: '#4a9a4a' }], steak: ['m_roast', { c: '#8a3a2a', l: '#d86a60', d: '#5a2420', e: '#5aa84a' }], burger: ['m_roast', { c: '#d8903a', l: '#f8c060', d: '#7a3a20', e: '#5aa84a' }], tart: ['m_bowl', { c: '#c83a6a', e: '#8a3a9a', l: '#f8e8c0', b: '#d8a050', d: '#a06a28' }] };
  for (const D of DISHES) for (const g of GRADES) {
    const f = D.fx(MUL[g]);
    L.push({ id: D.id + '_' + g, art: D.id, name: `${D.name} (${g.toUpperCase()})`, cat: 'consumable', meal: true, rarity: RAR[g], desc: D.desc, effect: `${WORD[g]}. ${f.heal ? `Restores ${pct(f.heal)}% HP. ` : ''}${f.words} for ${mins(DUR)}. One meal at a time.`, stack: 20, weight: .3, use: { kind: 'meal', time: 1.5, dur: DUR, buff: f.buff, heal: +f.heal.toFixed(3) }, icon: ICON[D.id] });
  }
  for (const P of POTIONS) for (const g of GRADES) L.push({ id: P.id + '_' + g, art: P.id, name: `${P.name} (${g.toUpperCase()})`, cat: 'consumable', potion: true, rarity: RAR[g], desc: P.desc, effect: `${PWORD[g]}. ${P.words(MUL[g])}`, stack: 20, weight: .2, use: P.use(MUL[g]), icon: ['potion', { c: P.icon }] });
  if (window.ITEMS) ITEMS.add(L);

  // the recipes of the ship (ship-plan.js adds them to its own). role: who may · graded: the game decides which item comes out
  const RECIPES = [...DISHES.map((D) => ({ id: 'chef_' + D.id, where: 'stove', tier: 0, make: D.id + '_a', n: 4, cost: K(D.cost), group: 'chef', role: 'cook', graded: true })),
    ...POTIONS.map((P) => ({ id: 'brew_' + P.id, where: 'meds', tier: 0, make: P.id + '_a', n: 2, cost: K(P.cost), group: 'potion', role: 'doc', graded: true }))];
  const ROLE = { cook: 'cook', doc: 'doctor' };
  const of = (recipe) => [...DISHES, ...POTIONS].find((d) => d.id === recipe.make.replace(/_[sabc]$/, ''));
  return { GRADES, MUL, WORD, PWORD, ROLE, grade, graded, of, DISHES, POTIONS, ING, ICONS, RECIPES };
})();

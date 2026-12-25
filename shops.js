// Mare dei Sogni: shops. What each kind of shop sells, for how much, and what is on the counter right now.
// Only rules and data: the window is in shop-ui.js, the money and the saves are in game.js (section SHOPS), where a shop stands is in the data of its island.
// To open a shop on another island: write { id, name, category } in its data and give it a room (rooms.js). Nothing here has to change.
'use strict';
window.SHOPS = (() => {
  const { floor, round, max, min, imul } = Math, HOUR = 3600000;
  // ================= what can be adjusted =================
  const DEFAULT_STOCK_REFRESH_HOURS = 6; // real hours. A shop can have its own: { refresh: hours }
  const CONFIG = {
    drift: .08,       // prices move up to 8% up or down at every restock
    round: 5,         // and end in 0 or 5
    ahead: 28,        // a saved stock this many windows in the future can only come from a clock that was wrong: it is thrown away
    keep: 80,         // answered purchases remembered, so that a repeated message is never a second purchase
  };
  // chance = how often a restock brings ONE thing of this rarity (common: always). One draw for each restock, not one for each item, so a shop never fills up with rarities
  // qty = how many pieces, first for things that stack, then for weapons and clothes
  const RARITY = {
    common:    { chance: 1,    qty: [[4, 9], [1, 3]] },
    uncommon:  { chance: .2,   qty: [[2, 4], [1, 2]] },
    rare:      { chance: .07,  qty: [[1, 2], [1, 1]] },
    epic:      { chance: .02,  qty: [[1, 1], [1, 1]] },
    legendary: { chance: .005, qty: [[1, 1], [1, 1]] },
    mythical:  { chance: .001, qty: [[1, 1], [1, 1]] },
  };
  const SPECIAL = ['mythical', 'legendary', 'epic', 'rare']; // the order of the draw

  // ================= the catalogues =================
  // always = on the counter at every restock · rotate = what changes · slots = how many of the second · legends: true = the weapons of LEGENDS with this category can appear
  // An item is only written here; its rarity, its numbers and its text are in items.js. The price is in PRICE
  const CATEGORIES = {
    sword: { name: 'Sword Shop', sells: 'Blades of every length', icon: 'sword', slots: 5, always: ['katana'], legends: true,
      rotate: ['cutlass', 'daggers', 'greatsword', 'saber', 'officercutlass', 'finekatana', 'temperedgreat', 'fangs', 'masterkatana'] },
    weapon: { name: 'Weapon Shop', sells: 'Guns, polearms and fists', icon: 'bomb', slots: 5, always: ['pistol'], legends: true,
      rotate: ['rifle', 'slingshot', 'staff', 'spear', 'knuckles', 'cutlass', 'brass', 'ironstaff', 'steelspear', 'finepistol', 'gauntlets', 'longrifle'] },
    medical: { name: 'Medical Shop', sells: 'Remedies and bandages', icon: 'medkit', slots: 2, always: ['medkit', 'antidote', 'herbs'], rotate: ['stamtonic', 'herbtea', 'bigmedkit', 'medal'] },
    general: { name: 'General Store', sells: 'Food and supplies', icon: 'bag', slots: 8, always: ['riceball', 'stamtonic', 'rice'], rotate: ['seafish', 'rawmeat', 'greens', 'spice', 'biscuit', 'bonemeat', 'smoke', 'repairkit', 'driedfish', 'salt', 'goggles', 'ironring', 'compass', 'shell'] },
    materials: { name: 'Materials Dealer', sells: 'Wood, iron and salt', icon: 'wood', slots: 4, always: ['scrap', 'driftwood'], rotate: ['plank', 'nails', 'rope', 'ironingot', 'copper', 'salt', 'repairkit', 'seaglass'] },
    // the shipyard sells what a ship is made of; the tinker of the lawless groves sells what somebody else's ship was made of, and once in a long while something nobody can explain
    chandler: { name: 'Ship Chandler', sells: 'Everything a ship is made of', icon: 'wood', look: 'materials', slots: 6, always: ['driftwood', 'plank', 'nails', 'rope', 'sailcloth'], rotate: ['ironingot', 'copper', 'bronzefit', 'leather', 'pitch', 'scrap', 'salt', 'steelplate', 'glass', 'skhide', 'skbone'] },
    black: { name: 'Black Market', sells: 'No questions, no receipts', icon: 'wood', look: 'materials', slots: 4, always: ['scrap'], rotate: ['copper', 'leather', 'ironingot', 'nails', 'steelplate', 'glass', 'skscale', 'skhide', 'wapometal', 'skfang', 'adamlog', 'adamplank', 'seaprism'] },
    clothing: { name: 'Clothing Shop', sells: 'Clothes, armour and accessories', icon: 'shirt', slots: 6, always: ['trousers'],
      rotate: ['bandana', 'goggles', 'shirt', 'vest', 'tunic', 'greaves', 'ironring', 'jacket', 'boots', 'tricorn', 'piratecoat', 'ironhelm', 'irongreaves', 'gullfeather', 'reinforced', 'ironarmor', 'tee', 'shorts', 'hoodie', 'spectacles', 'darkglasses', 'grinmask', 'ropegloves'] },
  };

  // ================= prices, in Berry =================
  // Measured on what the game pays: a Marine drops 20-35, an agent 30-45, a captain 150-220, a quest 40, a big chest 100-150. A quiet hour of fighting is worth about 3,000.
  // common gear = a few minutes · uncommon = a quarter of an hour · rare = about an hour · epic = an evening · the legendary blades = weeks
  const PRICE = {
    // food and remedies
    riceball: 15, biscuit: 10, driedfish: 30, bonemeat: 90, stamtonic: 40, medkit: 50, antidote: 30, herbtea: 110, bigmedkit: 240, smoke: 60, repairkit: 90,
    // materials
    scrap: 12, driftwood: 18, salt: 8, plank: 28, nails: 12, rope: 24, sailcloth: 36, ironingot: 44, copper: 48, bronzefit: 58, leather: 42, pitch: 26, glass: 68, steelplate: 125,
    skhide: 720, skbone: 780, skscale: 640, skfang: 2100, wapometal: 9800, adamplank: 12800, adamlog: 36000, seaprism: 23000,
    // ingredients
    rice: 10, seafish: 18, rawmeat: 28, greens: 12, herbs: 24, spice: 34,
    // blades
    cutlass: 220, katana: 240, daggers: 200, greatsword: 320, saber: 780, officercutlass: 720, fangs: 2200, finekatana: 2600, temperedgreat: 2800, masterkatana: 9500,
    // other weapons
    slingshot: 120, knuckles: 120, staff: 180, spear: 240, pistol: 280, rifle: 420, brass: 560, ironstaff: 640, steelspear: 760, gauntlets: 2100, finepistol: 2700, longrifle: 9000,
    // clothes, armour, accessories
    tee: 70, shorts: 50, spectacles: 160, ropegloves: 180, hoodie: 420, darkglasses: 560, grinmask: 620,
    trousers: 60, bandana: 70, shirt: 80, vest: 60, tunic: 140, greaves: 190, goggles: 170, ironring: 150, compass: 90, shell: 380, jacket: 520, boots: 620, ironhelm: 600, gullfeather: 640, irongreaves: 740, tricorn: 880, seaglass: 760, piratecoat: 900, medal: 2300, reinforced: 2400, ironarmor: 3600,
  };

  // ================= the weapons with a name =================
  // They are in the pool from the first day, and locked: each belongs to somebody. `need` lists the story flags that must be true (GAME.setFlag('…')) before one can ever be offered.
  // A later chapter that takes a blade from its owner sets the flag; nothing here decides it. owner and why are for the writer: the player never sees them.
  // They are unique: one piece, and never again once somebody in this world has it.
  const LEGENDS = {
    yoru:         { item: 'yoru', category: 'sword', price: 480000, need: ['canon.yoru.free'], owner: 'Dracule Mihawk', why: 'The black blade of the greatest swordsman in the world. It can only be for sale if he has given it up.' },
    murakumogiri: { item: 'murakumogiri', category: 'weapon', price: 420000, need: ['canon.murakumogiri.free'], owner: 'Edward Newgate', why: 'Whitebeard carries it. After his death it stands at his grave.' },
    enma:         { item: 'enma', category: 'sword', price: 190000, need: ['canon.enma.free'], owner: 'The Kozuki family, later Roronoa Zoro', why: 'A blade of Kozuki Oden, kept in Wano for his heirs.' },
    habakiri:     { item: 'habakiri', category: 'sword', price: 180000, need: ['canon.habakiri.free'], owner: 'The Kozuki family', why: 'The other blade of Kozuki Oden, meant for his son.' },
    shusui:       { item: 'shusui', category: 'sword', price: 170000, need: ['canon.shusui.free'], owner: 'Ryuma, then Roronoa Zoro, then Wano', why: 'A national treasure of Wano, taken from the grave of Ryuma.' },
    wado:         { item: 'wado', category: 'sword', price: 160000, need: ['canon.wado.free'], owner: 'Roronoa Zoro', why: 'The sword of Kuina. He would not sell it for the whole sea.' },
    nidai:        { item: 'tidecaller', category: 'sword', price: 120000, need: ['canon.nidai.free'], chest: 'c-north', owner: 'Tenguyama Hitetsu, in Wano', why: 'Kept by its smith. A copy of this item already lies in a chest of Dawn Island: whoever took it will never see it here.' },
  };

  // ================= lots that everybody draws the same way =================
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = imul(h, 16777619); } h ^= h >>> 15; h = imul(h, 2246822507); h ^= h >>> 13; h = imul(h, 3266489909); return (h ^ (h >>> 16)) >>> 0; }
  function dice(seed) { let a = hash(seed); return () => { a = (a + 0x6D2B79F5) | 0; let t = imul(a ^ (a >>> 15), 1 | a); t = (t + imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ================= the shops =================
  const SHOP = new Map();
  function add(s) { if (SHOP.has(s.id)) throw new Error('Two shops with the same id: ' + s.id); if (!CATEGORIES[s.category]) throw new Error(`${s.id}: no category ${s.category}`); SHOP.set(s.id, { refresh: DEFAULT_STOCK_REFRESH_HOURS, name: CATEGORIES[s.category].name, ...s }); }
  const get = (id) => SHOP.get(id) || null, ids = () => [...SHOP.keys()];
  // time is cut in windows of UTC milliseconds, so time zones and summer time change nothing. Every shop starts its windows at a moment of its own
  function windowOf(s, now) { const len = s.refresh * HOUR, off = hash('hours:' + s.id) % len, w = floor((now - off) / len); return { w, from: w * len + off, until: (w + 1) * len + off }; }
  const DB = () => window.ITEMS.DB, stacks = (id) => window.ITEMS.isStack(DB()[id]);
  const pays = (base, r) => max(CONFIG.round, round(base * (1 + (r * 2 - 1) * CONFIG.drift) / CONFIG.round) * CONFIG.round);

  // what a shop puts out in window w. world = the seed of this save · W = { flag(id), taken(item) }: what the story allows and which unique weapons are already in somebody's hands
  // The same shop, world and window always give the same answer; it is also saved the first time (see fresh), so a flag that changes later does not change it
  function generate(s, w, world, W) {
    const C = CATEGORIES[s.category], R = dice(`${world}|${s.id}|${w}`), between = ([a, b]) => a + floor(R() * (b - a + 1)), L = [], has = (id) => L.some((q) => q.id === id);
    const put = (id, rarity, price) => L.push({ id, price: price == null ? pays(PRICE[id], R()) : price, qty: between(RARITY[rarity].qty[stacks(id) ? 0 : 1]) });
    for (const id of C.always) put(id, DB()[id].rarity);
    // one draw for the whole restock: the thing people talk about
    let u = R(), pick = null; for (const r of SPECIAL) { if (u < RARITY[r].chance) { pick = r; break; } u -= RARITY[r].chance; }
    let star = null; if (pick) { const pool = C.rotate.filter((id) => DB()[id].rarity === pick).map((id) => ({ id })).concat(C.legends ? Object.entries(LEGENDS).filter(([, g]) => g.category === s.category && DB()[g.item].rarity === pick && g.need.every((f) => W.flag(f)) && !W.taken(g.item, g)).map(([k, g]) => ({ id: g.item, legend: k, price: g.price })) : []); if (pool.length) star = pool[floor(R() * pool.length)]; }
    for (let i = star ? 1 : 0; i < C.slots; i++) { const want = R() < RARITY.uncommon.chance ? 'uncommon' : 'common', free = C.rotate.filter((id) => !has(id) && ['common', 'uncommon'].includes(DB()[id].rarity)), pool = free.filter((id) => DB()[id].rarity === want); if (!free.length) break; const from = pool.length ? pool : want === 'uncommon' ? free : []; if (!from.length) continue; put(from[floor(R() * from.length)], want); } // when the common things are over, the place stays empty: it is not filled with better ones
    if (star) { put(star.id, pick, star.price); L[L.length - 1].star = 1; if (star.legend) { L[L.length - 1].legend = star.legend; L[L.length - 1].qty = 1; } L.unshift(L.pop()); }
    return L;
  }

  // ================= the state of the counters =================
  // S = { seed, stock: { shop: { w, L: [{id, price, qty, star?, legend?}] } }, done: [[request, answer]] }. It is what the save keeps; in a room, the one of the host
  const newSeed = () => Array.from({ length: 4 }, () => floor(Math.random() * 0x100000000).toString(36)).join('');
  const int = (v, a, b) => max(a, min(b, floor(+v) || 0));
  function restore(o) {
    const S = { seed: o && typeof o.seed === 'string' && /^[a-z0-9]{8,40}$/.test(o.seed) ? o.seed : newSeed(), stock: {}, done: [], wait: null };
    if (o && o.stock && typeof o.stock === 'object') for (const [id, q] of Object.entries(o.stock)) if (q && Number.isInteger(q.w) && Array.isArray(q.L)) S.stock[id] = { w: q.w, L: q.L.filter((v) => v && DB()[v.id] && v.price > 0).slice(0, 20).map((v) => ({ id: v.id, price: int(v.price, 1, 1e8), qty: int(v.qty, 0, 99), ...(v.star ? { star: 1 } : {}), ...(LEGENDS[v.legend] ? { legend: v.legend } : {}) })) };
    if (o && Array.isArray(o.done)) S.done = o.done.filter((v) => Array.isArray(v) && typeof v[0] === 'string').slice(-CONFIG.keep);
    if (o && o.wait && typeof o.wait.r === 'string') S.wait = o.wait; // a purchase asked to a host and never answered
    return S;
  }
  // the counter as it is now: the saved one while its window lasts, otherwise a new one. A clock set back never brings a new stock
  function fresh(S, id, now, W) {
    const s = get(id); if (!s) return null; const T = windowOf(s, now), old = S.stock[id];
    if (!old || old.w < T.w || old.w > T.w + CONFIG.ahead) S.stock[id] = { w: T.w, L: generate(s, T.w, S.seed, W) };
    const q = S.stock[id], len = s.refresh * HOUR; return { id, w: q.w, L: q.L, until: T.until + (q.w - T.w) * len, isNew: q !== old };
  }
  // can this purse and this bag take it? Returns null, or the reason. bag = the inventory of items.js
  function refuse(bag, v) {
    const d = v && DB()[v.id]; if (!d) return 'This is not for sale.'; if (v.qty < 1) return 'Sold out. It may be back after the next restock.'; if (!bag.canAfford(v.price)) return `Not enough Berry: you need ${(v.price - bag.coins).toLocaleString('en-US')} more.`;
    if (window.ITEMS.isStack(d) && bag.count(v.id) + 1 > d.stack) return `You cannot carry more than ${d.stack} of these.`; if (v.legend && bag.count(v.id)) return 'There is only one of these in the world, and you have it.'; return null;
  }
  // take one piece off the counter. ask = { r: request id, s: shop, i: item, p: the price the buyer saw, w: the window }. The same request asked twice gets the same answer and takes nothing twice
  function take(S, ask, now, W) {
    const was = S.done.find((v) => v[0] === ask.r); if (was) return { ...was[1], again: true };
    const T = fresh(S, ask.s, now, W), say = (o) => { S.done.push([ask.r, o]); if (S.done.length > CONFIG.keep) S.done.shift(); return o; }; if (!T) return { ok: 0, why: 'This shop does not exist.' };
    if (T.w !== ask.w) return say({ ok: 0, why: 'The shop has just restocked. Look again.' }); const v = T.L.find((q) => q.id === ask.i); if (!v || v.price !== ask.p) return say({ ok: 0, why: 'This is not for sale any more.' }); if (v.qty < 1) return say({ ok: 0, why: 'Somebody was faster: sold out.' });
    v.qty--; return say({ ok: 1, i: v.id, p: v.price, s: ask.s, ...(v.legend ? { g: v.legend } : {}) });
  }
  // the buyer could not take it after all: the piece goes back, once. Returns the shop, or null
  function giveBack(S, r) { const q = S.done.find((v) => v[0] === r); if (!q || !q[1].ok || q[1].undone) return null; q[1].undone = 1; q[1].ok = 0; q[1].why = 'This purchase was called off.'; const T = S.stock[q[1].s], v = T && T.L.find((c) => c.id === q[1].i && c.price === q[1].p); if (v) v.qty++; return q[1].s; }
  // everything that can be wrong in the tables, in words
  function check() {
    const bad = [], D = DB(), ok = (v, t) => { if (!v) bad.push(t); };
    for (const [k, C] of Object.entries(CATEGORIES)) { for (const id of [...C.always, ...C.rotate]) { ok(D[id], `${k}: ${id} is not an item`); ok(PRICE[id] > 0, `${k}: ${id} has no price`); if (D[id]) ok(!(D[id].cat === 'weapon' && ['legendary', 'mythical'].includes(D[id].rarity)) && !Object.values(LEGENDS).some((g) => g.item === id), `${k}: ${id} is a weapon with a name, it belongs in LEGENDS`); } ok(new Set([...C.always, ...C.rotate]).size === C.always.length + C.rotate.length, `${k}: something is written twice`); }
    for (const [k, g] of Object.entries(LEGENDS)) { const d = D[g.item]; ok(d && d.cat === 'weapon', `${k}: ${g.item} is not a weapon`); ok(d && ['legendary', 'mythical'].includes(d.rarity), `${k}: it must be legendary or mythical`); ok(g.price > 0, `${k}: no price`); ok(g.need.length, `${k}: nothing keeps it from being sold`); ok(CATEGORIES[g.category] && CATEGORIES[g.category].legends, `${k}: its shop does not sell legends`); }
    return bad;
  }
  return { DEFAULT_STOCK_REFRESH_HOURS, CONFIG, RARITY, CATEGORIES, PRICE, LEGENDS, add, get, ids, windowOf, generate, restore, fresh, refuse, take, giveBack, check, hash, HOUR };
})();

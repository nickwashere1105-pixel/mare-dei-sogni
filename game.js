// Mare dei Sogni — test island: movement, combat, enemy AI, HUD and menus.
// Systems are split by section: player data · audio · world · movement · combat · enemy AI · render · HUD · menus · loop.
'use strict';
{
  const $ = (s) => document.querySelector(s);
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return Math.abs(d); };
  const CFG = COMBAT.CONFIG, IN = INPUT, FK = window.FRUITKIT;
  const byId = (l, id) => l.find((x) => x.id === id);

  // =============== PLAYER DATA (from character creation, with safe fallbacks) ===============
  function loadCharacter() {
    let p = null; try { p = JSON.parse(localStorage.getItem('mds.player')); } catch (e) {}
    const fallback = { name: 'Nameless', identity: { gender: 'masc', body: 'avg', age: 'adult' }, race: 'human', origin: 'dawn', background: 'wander', profession: 'sword', style: 'oneblade',
      look: { skin: 1, hair: 'short', hairColor: 1, eye: 0, face: 'soft', scar: 'none', tattoo: 'none', beard: 'none', clothes: 'shirt', clothColor: 0, acc: 'none' },
      attributes: { vit: 10, end: 10, str: 10, dex: 10, tec: 10, wil: 8 }, derived: { hp: 540, stamina: 110, defense: 60, poise: 15, regen: 42 },
      equipment: { weapon: 'unarmed', body: 'shirt', gift: null }, inventory: ['Striped Shirt'], coin: 100 };
    if (!p || !p.attributes) return { ...fallback, missing: true };
    p.identity = p.identity || fallback.identity; p.look = { ...fallback.look, ...(p.look || {}) };
    p.derived = { ...fallback.derived, ...(p.derived || {}) }; p.equipment = { ...fallback.equipment, ...(p.equipment || {}) };
    if (!byId(CC.WEAPONS, p.equipment.weapon)) p.equipment.weapon = 'unarmed';
    if (!CC.STYLE_GROUPS.some((g) => g.styles.some((s) => s.id === p.style))) p.style = 'bare';
    p.inventory = p.inventory || [];
    return p;
  }
  const PC = loadCharacter();
  const styleGroup = CC.STYLE_GROUPS.find((g) => g.styles.some((s) => s.id === PC.style));
  const styleDef = styleGroup.styles.find((s) => s.id === PC.style);
  const SP = COMBAT.STYLES[styleGroup.id] || COMBAT.STYLES.brawl;
  const GRADE = { S: 1.2, A: 1, B: 0.8, C: 0.6, D: 0.4, E: 0.2 };
  const DB = ITEMS.DB;
  // weapon stats come from the item (damage, scaling, upgrade) + the combat profile of its kind + your attributes
  function styleCompat(item) { return !item || item.kind === 'unarmed' || styleDef.weapons.includes(item.base); }
  const BODY = COMBAT.RACE_BODY[PC.race] || {};
  let admiralFight = () => false; // set once the Admiral exists: his fight keeps the damage it was made with
  // a weapon's damage (RULES.balance): the family sets the weight of a blow, the weapon's own number places it in the family, attributes add a little. 0 = this family is not in the table
  function balanced(w, kind, A, extra, pen) {
    const B = COMBAT.RULES.balance, base = B.base[kind]; if (!B.on || !base) return 0;
    let g = 0, W = 0; for (const [k, gr] of Object.entries(w.scale)) { g += GRADE[gr]; W += GRADE[gr] * (PROG.effective(A[k] || 8) - 8); }
    const grown = Math.max(0, W / g);
    if (kind === 'unarmed') { let sc = 0; for (const [k, gr] of Object.entries(w.scale)) sc += GRADE[gr] * PROG.effective(A[k] || 8) * 1.6; return Math.round((base + sc * B.fist) * pen); }
    return Math.round(base * (w.dmg / (B.typical[w.kind] || w.dmg)) * (1 + extra.reduce((q, e) => q + e.dmg / 150 * B.sword, 0)) * (1 + B.attr * grown) * (1 + 0.08 * (w.upgrade || 0)) * pen);
  }
  // kind = how it is held (katana2 and katana3 are two and three swords), extra = the other swords: each adds part of its damage
  function weaponBuild(item, A = PC.attributes, kind, extra = []) {
    const w = item || DB.unarmed; kind = kind || w.kind; const prof = COMBAT.WEAPONS[kind] || COMBAT.WEAPONS.unarmed;
    let sc = 0; for (const [k, g] of Object.entries(w.scale)) sc += GRADE[g] * PROG.effective(A[k] || 8) * 1.6;
    let [la, ha] = COMBAT.ANIM[w.kind] || COMBAT.ANIM.unarmed;
    if (w.kind === 'unarmed' && styleGroup.id === 'kick') { la = 'kick'; ha = 'aerial'; }
    if ((w.kind === 'unarmed' || w.kind === 'knuckles') && styleGroup.id === 'martial') { la = 'jab'; ha = 'palm'; }
    const compat = styleCompat(w), pen = compat ? 1 : 0.85;
    const old = Math.round((w.dmg * (1 + 0.08 * (w.upgrade || 0)) + extra.reduce((q, e) => q + e.dmg * 0.18, 0) + sc) * pen), fresh = balanced(w, kind, A, extra, pen); // old = what Devil Fruit attacks still build on
    return { id: w.id + kind, w, kind, prof, set: ANIMS.setOf(PC.style, kind), blades: [w, ...extra].map((q) => q.blade || null), old, get atk() { return fresh && !admiralFight() ? fresh : old; }, la, ha, range: Math.round((prof.range + (SP.mods.range || 0)) * (prof.ranged ? 1 : BODY.reach || 1)), compat, stamMul: compat ? 1 : 1.2, skill: w.skill || (compat && COMBAT.STYLE_SKILLS[PC.style] && ANIMS.setId(PC.style, kind) === PC.style ? COMBAT.STYLE_SKILLS[PC.style] : SP.skill) };
  }

  // =============== AUDIO (tiny synth, no files) ===============
  let AC = null, soundOn = true; try { soundOn = localStorage.getItem('mds.sound') !== '0'; } catch (e) {} // Off stays off after a reload
  const ensureAudio = () => { if (!AC) try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} if (AC && AC.state === 'suspended') AC.resume(); };
  addEventListener('keydown', ensureAudio); addEventListener('mousedown', ensureAudio);
  function tone(f, d, type = 'square', vol = 0.06, slide = 0, delay = 0) {
    if (!AC || !soundOn) return; const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + d);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d);
  }
  // the hiss of a blow is made once for every length, in three versions that take turns: making thousands of random numbers in the very moment of an impact cost a frame
  const HISS = new Map();
  function hiss(d) { const n = Math.max(1, Math.floor(AC.sampleRate * d)); let L = HISS.get(n); if (!L) { if (HISS.size > 90) HISS.clear(); HISS.set(n, L = { i: 0, b: [] }); } const i = L.i++ % 3; if (!L.b[i]) { const b = L.b[i] = AC.createBuffer(1, n, AC.sampleRate), ch = b.getChannelData(0); for (let k = 0; k < n; k++) ch[k] = (Math.random() * 2 - 1) * (1 - k / n); } return L.b[i]; }
  function noise(d, vol = 0.08, freq = 1200, delay = 0) {
    if (!AC || !soundOn) return; const t = AC.currentTime + delay, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = hiss(d); f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
    s.connect(f).connect(g).connect(AC.destination); s.start(t);
  }
  const SFX = {
    swing: () => noise(0.12, 0.07, 2200), heavy: () => noise(0.22, 0.09, 900), hit: () => { tone(120, 0.12, 'square', 0.08, -60); noise(0.08, 0.1, 600); },
    block: () => { tone(880, 0.08, 'square', 0.05); tone(660, 0.12, 'triangle', 0.05, 0, 0.03); }, parry: () => { tone(1320, 0.1, 'square', 0.06); tone(1760, 0.18, 'square', 0.05, 0, 0.06); },
    roll: () => noise(0.18, 0.05, 400), hurt: () => tone(220, 0.18, 'sawtooth', 0.06, -120), heal: () => [523, 659, 784].forEach((f, i) => tone(f, 0.15, 'triangle', 0.05, 0, i * 0.08)),
    die: () => tone(196, 0.9, 'sawtooth', 0.07, -150), shot: () => { noise(0.15, 0.14, 1800); tone(90, 0.15, 'square', 0.06, -40); }, step: () => noise(0.03, 0.015, 300),
    telegraph: () => tone(300, 0.12, 'square', 0.03, 200), crush: () => { tone(110, 0.22, 'sawtooth', 0.07, -40); tone(110, 0.22, 'sawtooth', 0.07, -40, 0.18); }, felled: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.3, 'triangle', 0.05, 0, i * 0.12)), whiff: () => tone(180, 0.1, 'triangle', 0.04, -60),
  };

  // =============== WORLD: blank test island ===============
  const TS = 16; let MW = 90, MH = 60, WW = MW * TS, WH = MH * TS; // the size of the place you are in
  let VW = 640, VH = 360; // how much of the world is on the screen: a fruit can draw back for a great technique (viewSize)
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let map = new Uint8Array(MW * MH); // 0 deep, 1 shallow, 2 sand, 3 grass, 4 dark grass
  const noiseAt = (x, y) => Math.sin(x * 0.31) * 0.5 + Math.sin(y * 0.27 + 1.3) * 0.5 + Math.sin((x + y) * 0.17) * 0.6;
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const dx = (x - 45) / 36, dy = (y - 30) / 23, d = Math.hypot(dx, dy) + noiseAt(x, y) * 0.06;
    map[y * MW + x] = d < 0.86 ? (noiseAt(x * 1.7, y * 1.9) > 0.9 ? 4 : 3) : d < 0.95 ? 2 : d < 1.06 ? 1 : 0;
  }
  const tileAt = (px, py) => { const x = Math.floor(px / TS), y = Math.floor(py / TS); return x < 0 || y < 0 || x >= MW || y >= MH ? 0 : map[y * MW + x]; };
  const TILE = PLACES.TILES, walkable = (px, py) => !!TILE[tileAt(px, py)].walk;
  const obstacles = []; // {x,y,r,kind}
  const props = []; // interactables
  const spawnPoint = { x: 30 * TS, y: 31 * TS };
  props.push({ kind: 'beacon', x: 28 * TS, y: 29 * TS, r: 7, label: 'Rest at the campfire' });
  props.push({ kind: 'dummy', x: 38 * TS, y: 33 * TS, r: 6, label: null });
  props.push({ kind: 'bell', x: 52 * TS, y: 24 * TS, r: 6, label: 'Ring the bell (call the Marines)' });
  props.push({ kind: 'trainer', x: 25 * TS, y: 33 * TS, r: 8, label: 'Train at the post (level up)' });
  props.push({ kind: 'sign', x: 31 * TS, y: 34 * TS, r: 5, label: 'Read the sign' });
  for (const p of props) obstacles.push({ x: p.x, y: p.y, r: p.r, kind: p.kind });
  // chests and loose items (world ids persist once taken). Where the chests are and what is in them is written in treasure-data.js, with all the others; here they only keep rocks and palms away while the island is laid out
  for (const c of TREASURES.CHESTS) if (c.place === 'dawn') props.push({ kind: 'chest', x: c.x * TS, y: c.y * TS, r: 7 });
  const SPOTS = [
    ['w-jacket', 'jacket', 1, 40, 22], ['w-boots', 'boots', 1, 24, 25], ['w-helm', 'ironhelm', 1, 57, 37], ['w-iron', 'ironarmor', 1, 50, 19], ['w-stam', 'stamtonic', 2, 36, 37],
    ['w-smoke', 'smoke', 2, 26, 37], ['w-anti', 'antidote', 1, 44, 41], ['w-wood', 'driftwood', 3, 61, 42], ['w-feather', 'gullfeather', 1, 67, 24], ['w-medal', 'medal', 1, 14, 30],
    ['w-guard', 'guardcoat', 1, 74, 34], ['w-bigkit', 'bigmedkit', 1, 58, 17], ['w-reinf', 'reinforced', 1, 29, 18], ['w-greaves', 'greaves', 1, 48, 39],
    ['w-tricorn', 'tricorn', 1, 64, 44], ['w-goggles', 'goggles', 1, 21, 20], ['w-ring', 'ironring', 1, 54, 45], ['w-repair', 'repairkit', 1, 33, 40], ['w-salt', 'salt', 2, 72, 26], ['w-scrap', 'scrap', 2, 46, 15],
  ].map(([wid, id, qty, x, y]) => { let px = x * TS, py = y * TS; for (let k = 0; k < 20 && !walkable(px, py); k++) { px += (45 * TS - px) * 0.15; py += (30 * TS - py) * 0.15; } return { wid, id, qty, x: px, y: py }; });
  for (const s of SPOTS) TREASURECORE.learn({ id: s.wid, place: 'dawn', X: s.x, Y: s.y, give: { [s.id]: s.qty } }); // found once by every pirate, by the same rules as everything else that is found once (treasure-core.js)
  const clearOf = (x, y, d) => SPOTS.every((p) => Math.hypot(p.x - x, p.y - y) > 24) && props.every((p) => Math.hypot(p.x - x, p.y - y) > d) && Math.hypot(x - 62 * TS, y - 30 * TS) > 70 && Math.hypot(x - spawnPoint.x, y - spawnPoint.y) > 50;
  for (let i = 0, n = 0; i < 400 && n < 16; i++) { const x = (12 + rnd() * 66) * TS, y = (10 + rnd() * 40) * TS; if (tileAt(x, y) >= 3 && clearOf(x, y, 50)) { obstacles.push({ x, y, r: 7 + rnd() * 5, kind: 'rock' }); n++; } }
  for (let i = 0, n = 0; i < 600 && n < 22; i++) { const x = (6 + rnd() * 78) * TS, y = (6 + rnd() * 48) * TS; const t = tileAt(x, y); if ((t === 2 || (t >= 3 && rnd() < 0.3)) && clearOf(x, y, 40)) { obstacles.push({ x, y, r: 4, kind: 'palm', h: 34 + rnd() * 10 }); n++; } }
  if (COMBAT.TEST_CHEST) props.push({ kind: 'fruitchest', x: 33 * TS, y: 30 * TS, r: 9, label: 'Open the test chest (all Devil Fruits)' }); // for trying fruits: switch it off in combat-data.js
  if (COMBAT.TEST_CHEST) props.push({ kind: 'clothingchest', x: 29 * TS, y: 30 * TS, r: 9, label: 'Open the clothing chest' }); // and for the clothes: everything with wardrobe: true
  if (COMBAT.TEST_CHEST) props.push({ kind: 'weaponchest', x: 31 * TS, y: 30 * TS, r: 9, label: 'Open the weapon chest (all weapons)' }); // the same for the weapons

  // Old Morrow, once a master of Armament Haki. rx, ry = the centre of the ring for the last trial
  const HERMIT = { x: 36 * TS, y: 18 * TS, rx: 45 * TS, ry: 17 * TS, sprite: { gender: 'masc', body: 'broad', age: 'elder', race: 'human', style: 'bare', weapon: 'staff', look: { skin: 3, hair: 'ponytail', hairColor: 6, eye: 5, face: 'stern', scar: 'eye', tattoo: 'none', beard: 'full', clothes: 'wrap', clothColor: 0, clothHex: '#5a2a34', pantsHex: '#3a3034', acc: 'none' } } };
  const RING0 = { x: HERMIT.rx, y: HERMIT.ry }, WREN = { x: 55 * TS, y: 20 * TS, sprite: { gender: 'fem', body: 'slim', age: 'elder', race: 'human', style: 'bare', weapon: 'unarmed', look: { skin: 1, hair: 'bun', hairColor: 6, eye: 1, face: 'soft', scar: 'none', tattoo: 'none', beard: 'none', clothes: 'tunic', clothColor: 0, clothHex: '#5a6a8a', trimHex: '#d8c8a0', pantsHex: '#3a4258', acc: 'headband' } } }; // Sister Wren, who listens to where things are going
  // Mama Dunbo, who still remembers the rhythm, and the three drum stones of her people
  const DUNBO = { x: 27 * TS, y: 24 * TS, sprite: { gender: 'fem', body: 'heavy', age: 'elder', race: 'human', style: 'bare', weapon: 'unarmed', look: { skin: 5, hair: 'curly', hairColor: 6, eye: 5, face: 'soft', scar: 'none', tattoo: 'bands', beard: 'none', clothes: 'tunic', clothColor: 0, clothHex: '#b0482a', trimHex: '#e8c84a', pantsHex: '#4a2a4a', acc: 'headband' } } };
  const STELES = [[68, 37, 'The first stone', 'A round face is carved here, laughing. Under it: “Before the captains there were masters, and before the masters there was a drum. Whoever heard it forgot to be afraid.”'], [17, 26, 'The second stone', 'Hands, dozens of them, all different, all open. “He had no weapon. He pulled the ground like a blanket, he wore the lightning like a belt, and the chains slid off him because he would not stop dancing.”'], [47, 43, 'The third stone', 'Half of it was scraped away with a sword, a long time ago. “They gave the fruit another name, so that nobody would look for it. But a fruit knows what it is. It waits for a heart with the right beat.”']].map(([x, y, name, text], i) => ({ x: x * TS, y: y * TS, i, name, text }));
  props.push({ kind: 'dunbo', x: DUNBO.x, y: DUNBO.y, r: 8, label: 'Talk to Mama Dunbo' }); for (const q of STELES) props.push({ kind: 'stele', x: q.x, y: q.y, r: 7, st: q, label: 'Read ' + q.name.toLowerCase() }); for (let i = obstacles.length - 1; i >= 0; i--) if ([DUNBO, ...STELES].some((q) => Math.hypot(q.x - obstacles[i].x, q.y - obstacles[i].y) < 34)) obstacles.splice(i, 1); // nothing grows on them
  props.push({ kind: 'wren', x: WREN.x, y: WREN.y, r: 7, label: 'Talk to Sister Wren' });
  props.push({ kind: 'hermit', x: HERMIT.x, y: HERMIT.y, r: 7, label: 'Talk to Old Morrow' });

  // things that can break: crates, barrels, pieces of an old wall. Their places come from their own dice, so the island stays the same
  const BREAKS = []; { let s = 7331; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647), O = COMBAT.OBJECTS, free = (x, y, d) => walkable(x, y) && tileAt(x, y) >= 3 && clearOf(x, y, 34) && obstacles.every((o) => Math.hypot(o.x - x, o.y - y) > o.r + d) && Math.hypot(x - RING0.x, y - RING0.y) > 150 && Math.hypot(x - spawnPoint.x, y - spawnPoint.y) > 90; let n = 0; for (let i = 0; i < 900 && n < 9; i++) { const x = (12 + r() * 66) * TS, y = (11 + r() * 38) * TS, wall = n > 5; if (!free(x, y, 22)) continue; n++; for (let k = 0; k < (wall ? 3 : 2 + (n % 2)); k++) { const kind = wall ? 'ruin' : r() > .5 ? 'crate' : 'barrel', X = Math.round(x + (wall ? (k - 1) * 19 : [0, 15, -5][k])), Y = Math.round(y + (wall ? 0 : [0, 4, 13][k])); if (!free(X, Y, 8) && k) continue; const o = { x: X, y: Y, r: O[kind].r, kind, gone: 0, id: BREAKS.length }; BREAKS.push(o); obstacles.push(o); } } }
  // the ground and the thickets, painted once (dawn-art.js)
  const DAWN = DAWNART.paint({ w: MW, h: MH, tiles: map, camp: [31, 30], trail: [[14.5, 27.6], [15.6, 28], [15.4, 33], [16.4, 32]], still: [...props, ...obstacles, ...SPOTS, spawnPoint] }); let ground = DAWN.ground;

  // Dawn Island is the first place. It is built above exactly as it always was; here it only gets its name in the list
  { const D = { w: MW, h: MH, tiles: map, ground, art: DAWN.art, spawn: { ...spawnPoint }, obstacles: [...obstacles], props: props.filter((q) => q.kind !== 'chest'), breaks: [...BREAKS], loot: [], dummy: { x: props[2].x, y: props[2].y },
    foes: [['brute', 62 * TS, 30 * TS], ['scamp', 44 * TS, 46 * TS], ['scamp', 52 * TS, 45 * TS], ['marine', 70 * TS, 22 * TS], ['marine', 28 * TS, 44 * TS]] };
    PLACES.add({ id: 'dawn', name: 'Dawn Island', make: () => D }); }
  let PLACE = PLACES.get('dawn'); // where you are now
  props.length = 0; props.push(...PLACE.props); // with the chests of the register

  // =============== INVENTORY (saved per character) ===============
  const SAVE = 'mds.save.v1', OWNER = PC.created || PC.name;
  const CRIMSON_MAX = CFG.flasks;
  function starterInventory() {
    const inv = new ITEMS.Inventory();
    const w = PC.equipment.weapon !== 'unarmed' && DB[PC.equipment.weapon] ? inv.add(PC.equipment.weapon) : null;
    const body = inv.add(WEAR.START[PC.look.clothes] || 'shirt');
    const legs = inv.add('trousers');
    const skip = new Set([w && DB[w.id].name, DB[body.id].name, 'Striped Shirt', 'Open Vest', 'Short Jacket', 'Long Coat', 'Belted Tunic', 'Cloth Wraps', 'Ragged Clothes', 'Unarmed', byId(CC.WEAPONS, PC.equipment.weapon)?.name]);
    for (const n of PC.inventory || []) { if (skip.has(n)) continue; const m = /^(.*) x(\d+)$/.exec(n); const name = m ? m[1] : n, q = m ? +m[2] : 1; if (/Coin Purse/.test(name) || ITEMS.GONE.has(name)) continue; const id = ITEMS.NAME_TO_ID[name] || ITEMS.miscItem(name); inv.add(id, q); }
    if (PC.equipment.gift) { const gid = { medkit: 'medkit', compass: 'compass', repair: 'repairkit', needle: 'tideneedle', shell: 'shell', map: 'mapfrag' }[PC.equipment.gift]; if (gid) inv.add(gid, PC.equipment.gift === 'medkit' || PC.equipment.gift === 'repair' ? 3 : 1); }
    const cr = inv.add('crimson', CRIMSON_MAX);
    if (w) inv.equip.main = w.uid; inv.equip.body = body.uid; inv.equip.legs = legs.uid; inv.equip.q1 = cr.uid;
    const mk = inv.items.find((e) => e.id === 'medkit'); if (mk) inv.equip.q2 = mk.uid;
    if (PC.equipment.gift === 'shell' || PC.equipment.gift === 'compass') inv.equip.acc1 = inv.items.find((e) => e.id === (PC.equipment.gift === 'shell' ? 'shell' : 'compass')).uid;
    inv.coins = PC.coin || 0; ensureBlades(inv);
    return inv;
  }
  // styles with two or three swords need the swords: missing katanas are added and put in the free hands (and between the teeth)
  function ensureBlades(q) {
    const n = styleDef.blades || 1, main = q.def(q.get(q.equip.main)); if (n < 2 || !main || main.kind !== 'katana') return 0; let added = 0;
    for (const slot of n === 3 ? ['off', 'third'] : ['off']) { const cur = q.def(q.get(q.equip[slot])); if (cur && cur.kind === 'katana') continue; const used = Object.values(q.equip); let e = q.items.find((x) => DB[x.id].kind === 'katana' && !used.includes(x.uid)); if (!e) { e = q.add('katana'); added++; } q.equip[slot] = e.uid; }
    return added;
  }
  // one pirate is in SAVE at a time. Before another pirate's progress there is written over, it is put aside under their own name, and taken up again when they come back
  const KEPT = SAVE + ':' + OWNER, readSave = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const putAside = () => { const q = readSave(SAVE); if (q && q.owner !== OWNER) localStorage.setItem(SAVE + ':' + q.owner, localStorage.getItem(SAVE)); };
  const forgetSave = () => { try { if (window.STORY) STORY.forget(); if (window.QUEST2) QUEST2.forget(); localStorage.removeItem(KEPT); if ((readSave(SAVE) || {}).owner === OWNER) localStorage.removeItem(SAVE); } catch (e) {} };
  let saved = readSave(SAVE); if (!saved || saved.owner !== OWNER) saved = readSave(KEPT) || saved;
  const inv = (saved && saved.owner === OWNER && ITEMS.Inventory.from(saved.inv)) || starterInventory();
  if (saved && saved.owner === OWNER && !saved.blades && !inv.equip.off) ensureBlades(inv); // pirates made before the second sword existed get it once
  const MARKET = SHOPS.restore(saved && saved.owner === OWNER ? saved.shops : null); // the counters of the shops in this world (see SHOPS below). A save from before the shops gets its first seed here, and nothing else changes
  { const o = saved && saved.owner === OWNER ? saved : {}; CREWSHIP.begin({ pid: o.pid, name: PC.name }, o.ship); TREASURE.begin(CREWSHIP.me, o.tre, inv.picked, (o.places && o.places.flags) || {}, CREWSHIP.mem.gather); } // the ship of the crew, and what this pirate keeps aboard (ship.js) · everything this pirate has found (treasure.js)
  let saveT = null; let embarked = saved && saved.owner === OWNER && saved.embarked ? 1 : 0; // a new journey has been set out on (the lobby): it is never begun a second time
  const lobbyOn = () => !!(window.LOBBY && LOBBY.on), keptAt = saved && saved.owner === OWNER ? saved.at : undefined; // in front of the lobby nobody has gone anywhere yet: the save keeps the place it had
  const saveNow = () => { clearTimeout(saveT); saveT = null; try { putAside(); localStorage.setItem(SAVE, JSON.stringify({ owner: OWNER, t: Date.now(), embarked, pn: lobbyOn() ? undefined : PLACE.name, look: playerSprite.look, fruitName: player && player.fruit ? (COMBAT.FRUITS[player.fruit] || {}).name : undefined, inv: inv.toJSON(), quick: player ? player.quick : 0, haki, fruit: player ? player.fruit : null, mastery: player ? player.mastery : {}, wm: player ? player.wm : {}, forms: player ? player.forms : {}, tf: player ? player.tf : {}, gx: player ? player.gx : 0, nx: player ? player.nx : 0, g5: player ? player.g5 : 0, claw: player ? player.claw : null, form: player && ['hybrid', 'dragon', 'leopard'].includes(player.form) && player.state !== 'dead' ? player.form : null, mom: player ? Math.round(player.mom) : 0, qc: player ? Math.round(player.qc) : 0, rs: player ? Math.round(player.rs) : 0, nq: player ? player.nq : null, sx: player ? player.sx : 0, wq: player ? player.wq : null, mq: player ? player.mq : null, lastGear: player ? player.lastGear : null, fcd: player ? ((player.gear && player.gcds.base) || player.fcd).map((v) => Math.round(v * 10) / 10) : [0, 0, 0], bounty: player ? player.bounty : 0, blades: 1, prog, done: [...done], at: lobbyOn() ? keptAt : PLACE.dev ? { place: 'sab-tourist', door: 'tourist-shore' } : { place: PLACE.id, door: TRAVEL.door }, places: { seen: [...WORLD.seen].filter((id) => !(PLACES.has(id) && id === ARENA.ID && PLACES.get(id).dev)), flags: { ...WORLD.flags } }, shops: MARKET, pid: CREWSHIP.me.pid, ship: CREWSHIP.toJSON(), tre: TREASURE.toJSON(), meal: player && player.buffs.meal ? player.buffs.meal : null })); } catch (e) {} };
  const save = () => { clearTimeout(saveT); saveT = setTimeout(saveNow, 150); };
  addEventListener('pagehide', () => { if (saveT) saveNow(); }); // closing the page right after a find does not lose it

  // =============== STATS (attributes + equipment) ===============
  // progression: creation attributes (race/origin/background/style already inside, applied once at creation) + attributes bought with Doubloons
  const CREATION = PROG.creationBreakdown(PC);
  let prog = PROG.sanitize(saved && saved.owner === OWNER ? saved.prog : null, CREATION);
  const A0 = PROG.attrsOf(CREATION, prog);
  // the Haki skill tree (haki.js): what this pirate has learned, and the sum of what it gives
  let haki = HAKITREE.sanitize(saved && saved.owner === OWNER ? saved.haki : null, PROG.levelOf(prog)), HT = HAKITREE.stats(haki);
  PC.attributes = A0; // live object: weaponBuild and the menus read it
  const seiLv = () => { const F = COMBAT.FRUITS.seiryu, q = playerRef || (saved && saved.owner === OWNER ? saved : {}); return COMBAT.TEST_CHEST && q.tf && (q.tf.seiryu || q.tf.dragon || q.tf.azure || (q.tf.max && q.fruit === 'seiryu')) ? F.mast.xp.length : F.mast.xp.filter((x) => ((q.mastery || {}).seiryu || 0) >= x).length; };
  const inDragon = () => { const q = playerRef || (saved && saved.owner === OWNER ? saved : {}); return q.fruit === 'seiryu' ? q.form : null; };
  const seiHp = () => { if (player0() !== 'seiryu') return 1; const F = COMBAT.FRUITS.seiryu, lv = seiLv(), more = (inDragon() === 'dragon' ? F.full.body.hp : inDragon() === 'hybrid' ? F.hybrid.body.hp : F.hp) - 1 + (lv >= 2 ? F.body.hpLv : 0) + (lv >= 8 ? F.body.hpLv : 0); return 1 + more * (raceMul('hp') > 1.02 ? F.body.raceHp : 1); }; // Mythical Zoan Constitution
  const raceMul = (k) => ((PROG.CONFIG.raceMul[PC.race] || {})[k] || 1), styleAdd = (k) => ((PROG.CONFIG.styleAdd[PC.style] || {})[k] || 0);
  let playerRef = null; const player0 = () => (playerRef ? playerRef.fruit : saved && saved.fruit);
  function computeStats(eq = inv.equip, A = A0) {
    const get = (s) => inv.def(inv.get(eq[s]));
    const main = get('main') || DB.unarmed, off = get('off');
    const gear = ['head', 'body', 'legs', 'acc1', 'acc2'].map(get).filter(Boolean);
    const sum = (k) => gear.reduce((a, g) => a + (g[k] || 0), 0);
    const mul = (k) => gear.reduce((a, g) => a * (g[k] || 1), 1);
    const P = (n) => PROG.perk(n, A);
    const maxLoad = +(PROG.calc('maxLoad', A) + (BODY.load || 0)).toFixed(1);
    let load = 0; const seen = new Set();
    for (const s of ['main', 'off', 'third', 'head', 'body', 'legs', 'acc1', 'acc2']) { const u = eq[s]; if (u && !seen.has(u)) { seen.add(u); const d = get(s); if (d) load += d.weight || 0; } }
    load = +load.toFixed(1);
    const ratio = load / maxLoad, band = ITEMS.LOAD.find((b) => ratio <= b.max);
    const kat = (d) => !!d && d.kind === 'katana', third = get('third'), nb = styleDef.blades || 1, triple = nb === 3 && kat(main) && kat(off) && kat(third), dual = nb > 1 && kat(main) && kat(off);
    const mb = triple ? weaponBuild(main, A, 'katana3', [off, third]) : dual ? weaponBuild(main, A, 'katana2', [off]) : weaponBuild(main, A), ob = off ? weaponBuild(off, A) : null;
    return {
      level: PROG.levelOf(prog), attrs: { ...A },
      maxHp: Math.round(PROG.calc('hp', A) * raceMul('hp') * seiHp()) + sum('hpAdd'), maxSt: Math.round(PROG.calc('stamina', A) + HT.vigor), regen: Math.round(PROG.calc('regen', A) * (1 + P('regenTec'))),
      def: Math.round(PROG.calc('defense', A) + sum('def') + sum('defAdd')),
      poise: Math.round((PROG.calc('poise', A) + sum('poise') + sum('poiseAdd') + styleAdd('poise')) * raceMul('poise')),
      maxLoad, load, ratio, band, main, off, mb, ob,
      heavyMul: 1 + P('heavyDmg'), skillMul: 1 + P('skillDmg'), critMul: PROG.CONFIG.critBase + P('critDmg') + HT.riposte, lightStamMul: 1 - P('lightStam'),
      poisonRes: P('poisonRes'), staggerTh: PROG.CONFIG.staggerBase + P('staggerRes'),
      stagMul: 1 + P('stagDealt'), recMul: 1 - P('recover'), fruitCdMul: 1 - P('fruitCd'), kingMul: 1 + P('kingDmg'), hardAdd: P('hardTime'),
      speedMul: band.speed * mul('speedMul') * (BODY.speed || 1), sprintMul: mul('sprintMul'), dodgeMul: band.dodge * (BODY.dodge || 1), dodgeCostMul: band.dodgeCost * (BODY.dodgeCost || 1) * mul('dodgeCostMul') * (1 - P('dodgeStam')) * (1 - HT.dodgeStam),
      healMul: ((COMBAT.FRUITS[player0()] || {}).heal || 1) * (PC.profession === 'doc' ? 1.25 : 1) * mul('healMul'), blockMul: mul('blockMul') * (1 - P('composure')), coinMul: mul('coinMul'), lockMul: mul('lockMul'), lightMul: mul('lightMul'), wear: Object.fromEntries(['glow', 'bubbles', 'rattle'].map((k) => [k, Math.max(0, ...gear.map((g) => g[k] || 0))])),
      passives: [...gear, main, off].filter((g) => g && g.passive).map((g) => `${g.name}: ${g.passive}`),
    };
  }
  let ST = computeStats();

  // =============== ENTITIES ===============
  const player = {
    x: spawnPoint.x, y: spawnPoint.y, vx: 0, vy: 0, face: 0, r: BODY.r || 6, scale: BODY.scale || 1, state: 'move', t: 0, anyT: 0,
    maxHp: ST.maxHp, hp: ST.maxHp, maxSt: ST.maxSt, st: ST.maxSt, regen: ST.regen, def: ST.def, poise: ST.poise,
    stUsedT: 9, exhausted: false, combo: 0, comboT: 0, move: null, hitSet: null, invuln: 0, parryT: 0, parried: false, blockHeldStart: 0,
    wb: ST.mb, wear: ST.wear, buffer: null, lock: null, reload: 0, flash: 0, walkT: 0, stepT: 0,
    fruit: (saved && saved.owner === OWNER && COMBAT.FRUITS[saved.fruit]) ? saved.fruit : null, mastery: { ...((saved && saved.owner === OWNER && saved.mastery) || {}) }, wm: Object.fromEntries(Object.keys(FAMILIES.mastery.names).map((k) => [k, clamp(Math.floor(+(saved && saved.owner === OWNER && saved.wm && saved.wm[k]) || 0), 0, 1e6)]).filter(([, v]) => v)), fcd: [0, 1, 2].map((i) => Math.max(0, Math.min(60, +(saved && saved.owner === OWNER && saved.fcd && saved.fcd[i]) || 0))), buffs: ((m) => { const d = m && DB[m.item]; return d && d.use && d.use.kind === 'meal' && m.t > 0 ? { meal: { ...d.use.buff, id: 'meal', item: d.id, name: d.name, t: Math.min(d.use.dur, +m.t || 0) } } : {}; })(saved && saved.owner === OWNER ? saved.meal : null), form: null, ...(() => { const s = saved && saved.owner === OWNER ? saved : {}, n = (v, m) => clamp(Math.floor(+v || 0), 0, m), q = s.mq || {}; return { forms: Object.fromEntries(['bounceman', 'snakeman', 'gear5'].map((k) => [k, !!(s.forms && s.forms[k])])), tf: Object.fromEntries(['max', 'bounceman', 'snakeman', 'gear5', 'neko', 'hybrid', 'gura', 'seiryu', 'dragon', 'azure'].map((k) => [k, COMBAT.TEST_CHEST && !!(s.tf && s.tf[k])])), nx: n(s.nx, 1e6), g5: n(s.g5, 2), gig: 0, claw: [0, 1, 2].includes(s.claw) ? s.claw : null, rs: s.fruit === 'seiryu' ? n(s.rs, 100) : 0, rsT: 0, rsB: 0, rsH: 0, hm: 0, hmT: 0, fe: 100, feT: 9, form: s.form === 'dragon' && (COMBAT.FRUITS[s.fruit] || {}).full ? 'dragon' : s.form === 'leopard' && (COMBAT.FRUITS[s.fruit] || {}).leopard ? 'leopard' : s.form && (COMBAT.FRUITS[s.fruit] || {}).hybrid ? 'hybrid' : null, qc: n(s.qc, 100), qcT: 0, wardCd: 0, hf: s.form ? 1 : 0, formCd: 0, mom: n(s.mom, 100), momT: 0, missN: 0, nq: ((w) => ({ s: n(w.s, 6), k: n(w.k, 7) }))(s.nq || {}), gx: n(s.gx, 1e6), sx: n(s.sx, 1e6), wq: ((w) => ({ s: n(w.s, 5), d: n(w.d, 99), h: n(w.h, 99), a: n(w.a, 99), b: n(w.b, 99), c: n(w.c, 99) }))(s.wq || {}), mq: { s: n(q.s, 4), a: n(q.a, 99), b: n(q.b, 99), c: n(q.c, 99) }, lastGear: COMBAT.GEARS.some((G) => G.id === s.lastGear && G.ready) ? s.lastGear : null }; })(), z: 0, zv: 0, flame: 1, heat: 100, flameCd: 0, counterT: 0, calmT: 0, healing: null, haki: 0, hakiCd: 0, bounty: Math.max(0, Math.floor(+(saved && saved.owner === OWNER && saved.bounty) || 0)),
    quick: (saved && saved.owner === OWNER && saved.quick) || 0, use: null, poison: 0, poisonImm: 0, stamBuff: 0, hone: 0, cds: {},
  };
  const fruitName = () => (player.fruit ? COMBAT.FRUITS[player.fruit].name : 'None yet'), hakiName = () => HAKITREE.name(haki);
  playerRef = player;
  function applyStats() {
    const p = player, prevMax = p.maxHp; ST = computeStats();
    p.maxHp = ST.maxHp; p.hp = Math.min(p.maxHp, p.hp + Math.max(0, p.maxHp - prevMax)); p.maxSt = ST.maxSt; p.regen = ST.regen; p.def = ST.def; p.poise = ST.poise;
    if (!p.wb || p.wb.id !== ST.mb.id) { p.combo = 0; } p.wb = ST.mb; p.wear = ST.wear;
    updateLook(); renderEquip && renderEquip(); save();
  }
  inv.listeners.push((what) => { if (what === 'coins') save(); else if (typeof renderEquip === 'function') applyStats(); }); // money alone changes neither the body nor the equipment
  const ON = COMBAT.ONLINE, mates = new Map(), crewmates = new Map(); // id -> friend's pirate, shaped like `player` so the same renderer draws it. crewmates = everybody in the room, mates = only those who are in my place now
  const enemyScale = () => 1 + ON.hpPerPirate * mates.size;
  // how much stronger an ordinary enemy is (k = 'hp' or 'dmg'): it follows the average level of the pirates here
  function grow(kind, k) { if (!COMBAT.FOE.kinds.includes(kind)) return 1; const L = TESTER.foeLv ? [TESTER.foeLv] : [PROG.levelOf(prog), ...[...mates.values()].filter((q) => q.seen && !q.away).map((q) => q.lv || 1)]; return 1 + COMBAT.FOE[k] * (clamp(L.reduce((a, v) => a + v, 0) / L.length, 1, PROG.CONFIG.levelMax) - 1); }
  let eid = 0;
  const TESTER = { foeLv: 0, tick: null }; // set only by the developer menu (GAME.TEST, below)
  const enemies = [], projectiles = [], particles = [], floaters = [];
  const dummy = { kind: 'dummy', x: props[2].x, y: props[2].y, r: 7, hp: Infinity, maxHp: Infinity, alive: true, name: 'Training Dummy', flash: 0, shake: 0, dps: [], state: 'idle', poise: 1e9 };
  const MINDOF = (t) => (t && t.def.mind ? (t.def.mind === 'HAKUBA' ? HAKUBA : ENFORCER) : ADMIRAL); // the boss fights: the Admiral's, the Salvage Enforcer's (enforcer.js) and Hakuba's (hakuba.js)
  const QUESTBOSS = () => (HAKUBA.here ? HAKUBA : ENFORCER.here ? ENFORCER : ADMIRAL); // whose arena this is
  const BF = { get running() { return ADMIRAL.running || ENFORCER.running || HAKUBA.running; }, get frozen() { return ADMIRAL.frozen || ENFORCER.frozen || HAKUBA.frozen; }, respawnTime: () => QUESTBOSS().respawnTime(), skip: () => QUESTBOSS().skip() };
  // who thinks for an enemy that has a mind of its own
  function spawnEnemy(type, x, y) {
    const E = COMBAT.ENEMIES[type];
    const top = Math.round(E.hp * enemyScale() * grow(type, 'hp'));
    const e = { id: ++eid, n: 0, tg: 0, tgT: 0, kind: type, def: E, name: E.name, x, y, homeX: x, homeY: y, vx: 0, vy: 0, r: E.r || 8, hp: top, maxHp: top, poise: E.poise, poiseT: 0, face: Math.PI,
      state: 'idle', t: 0, cd: 0.6, alive: true, flash: 0, flinch: 0, slowT: 0, slowK: 1, iceT: 0, burnT: 0, burnD: 0, burnBy: 0, stunFor: 1, atk: null, hitDone: false, deadT: 0, wander: 0, blind: 0 };
    enemies.push(e); return e;
  }
  function spawnAll() { for (const e of enemies) e.alive = false; enemies.length = 0; for (const f of PLACE.foes) spawnEnemy(...f); }
  const spawnBrute = () => spawnEnemy('brute', 62 * TS, 30 * TS);
  spawnAll();
  const pickups = SPOTS.filter((s) => !inv.picked.includes(s.wid)).map((s) => ({ x: s.x, y: s.y, items: [{ id: s.id, qty: s.qty }], coins: 0, wid: s.wid }));
  const targets = (all) => { const L = TRIAL.q ? TRIAL.list.filter((e) => e.alive) : [...(PLACE.dummy ? [dummy] : []), ...enemies.filter((e) => e.alive)]; return PLACE.walls && !all ? L.filter((e) => PLACES.clear(PLACE, player.x, player.y, e.x, e.y)) : L; }; // inside the ring only its opponents count

  // quest log = test checklist
  const QUESTS = [
    { id: 'move', text: 'Sprint and roll around the island' }, { id: 'combo', text: 'Land a 3-hit light combo' }, { id: 'heavy', text: 'Land a heavy attack' },
    { id: 'block', text: 'Block an attack' }, { id: 'parry', text: 'Parry an attack, then riposte' }, { id: 'skill', text: 'Hit with your weapon skill' },
    { id: 'heal', text: 'Drink a tonic' }, { id: 'brute', text: 'Defeat the Marine Captain' }, { id: 'rest', text: 'Rest at the campfire' },
    { id: 'loot', text: 'Pick up loot from a defeated enemy' }, { id: 'chest', text: 'Open a chest' }, { id: 'armor', text: 'Equip a piece of armor' }, { id: 'quickset', text: 'Put an item in a quick slot' },
    { id: 'useitem', text: 'Use a consumable from a quick slot' }, { id: 'heavyload', text: 'Get to a Heavy equip load and feel the difference' }, { id: 'antidote', text: 'Cure poison with an Antidote' },
    { id: 'levelup', text: 'Spend Berry to level up at the Training Post' }, { id: 'fruit', text: 'Find and eat a Devil Fruit (north of the island)' }, { id: 'gear', text: 'Gomu Gomu no Mi: enter Gear 2 (mastery tier 1)' }, { id: 'gear3', text: 'Gomu Gomu no Mi: enter Gear 3 (mastery tier 2)' }, { id: 'bounceman', text: 'Gomu Gomu no Mi: enter Gear 4 Bounceman (Old Morrow knows how)' }, { id: 'snakeman', text: 'Gomu Gomu no Mi: enter Gear 4 Snakeman (Sister Wren knows how)' }, { id: 'gear5', text: 'Gomu Gomu no Mi: awaken Gear 5 (Mama Dunbo knows the rhythm)' }, { id: 'power', text: 'Hit with your Devil Fruit power' },
    { id: 'haki', text: 'Use Armament Haki (learn Hardening in the Haki tree)' }, { id: 'bounty', text: 'Reach a bounty of ฿10,000,000' },
    { id: 'admiral', text: 'Survive the Admiral of Light in grove 13 of Sabaody (Tourist District, southern bridge)' },
    { id: 'board', text: 'Go aboard the ship of your crew (Shipyard of Sabaody, berth 55)' }, { id: 'hold', text: 'Bring something to the crew hold' }, { id: 'build', text: 'Build something for the ship' }, { id: 'sail', text: 'Be on board when she sets sail' },
    { id: 'lock', text: 'Find a key, and the chest it belongs to' }, { id: 'map', text: 'Follow a treasure map to its end' }, { id: 'puzzle', text: 'Solve one of the puzzles of Sabaody' }, { id: 'secret', text: 'Find a place that is on no chart' }, { id: 'great', text: 'Open a Legendary or a Secret Chest' }, { id: 'chests25', text: 'Open 25 chests' },
  ];
  const done = new Set(saved && saved.owner === OWNER && Array.isArray(saved.done) ? saved.done.filter((id) => QUESTS.some((q) => q.id === id)) : []); let rolled = false, sprinted = false;
  const complete = (id) => { if (!done.has(id)) { done.add(id); renderQuest(); toast('Quest: ' + QUESTS.find((q) => q.id === id).text + ' ✓'); const r = inv.earn(PROG.CONFIG.questReward, 'quest:' + id); if (r) notify(`Quest reward: ${r} ${ITEMS.CURRENCY.name}`, '#d2a94e'); save(); } };

  // =============== FEEDBACK ===============
  let hitStop = 0, shake = 0, shakeOn = 1; try { shakeOn = localStorage.getItem('mds.shake') === '0' ? 0 : 1; } catch (e) {} // camera shake can be switched off in the menu
  const spark = (x, y, color, n = 8, sp = 70) => { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = sp * (0.4 + Math.random()); particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, life: 0.3 + Math.random() * 0.25, t: 0, c: color }); } };
  const floater = (x, y, text, c = '#fff', big) => floaters.push({ x, y: playerRef && x === playerRef.x && playerRef.form === 'dragon' ? y - playerRef.z - 22 : y, text: String(text), c, t: 0, big });
  let toastT; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); }
  let bannerT; const calm = (t) => (/[a-z]/.test(t) ? t : t.toLowerCase().replace(/(^|[\s:“(])([a-z])/g, (m, a, c) => a + c.toUpperCase()).replace(/ (The|Of|Has|Only|Them|One|Back|A)\b/g, (m) => m.toLowerCase())); // blackletter capitals cannot be read in a row
  function banner(text, cls, dur = 2200) { const b = $('#banner'); b.textContent = calm(text); b.className = 'on ' + cls; clearTimeout(bannerT); bannerT = setTimeout(() => (b.className = cls), dur); }

  const WHEEL = { open: false, down: false, sel: -1, at: 0, mx: null, key: '' }; // the Gear wheel (see wheelTick)
  // =============== PLACES (travelling) ===============
  // places.js knows what places, grounds and doors are. Here: the fade, the change of place, and what must not travel with you.
  // TRAVEL: to, at = where you are going, moved = the place has already changed, door = the door you came out of (saved) · WORLD: what you have seen, and the flags that open doors
  const sv = saved && saved.owner === OWNER ? saved : {}, WORLD = { seen: new Set(sv.places && Array.isArray(sv.places.seen) ? sv.places.seen.filter((v) => typeof v === 'string').slice(0, 200) : []), flags: { ...((sv.places && sv.places.flags) || {}) } }; if (PC.voyage !== 'new') WORLD.seen.add('dawn'); // pirates from before the new start began on Dawn Island; a new journey has never been there
  const TRAVEL = { on: false, to: null, at: null, t: 0, moved: false, door: null, armed: true, said: 0 };
  const KEYS = { quest: (id) => done.has(id), item: (id) => inv.count(id) > 0, flag: (id) => !!WORLD.flags[id], get level() { return PROG.levelOf(prog); } };
  const setFlag = (id, v = true) => { if (v) WORLD.flags[id] = 1; else delete WORLD.flags[id]; save(); };
  const doorProps = (id) => PLACES.doorsOf(id).filter((d) => (d.open || d.den) && !d.walk).map((d) => ({ kind: 'door', x: d.x, y: d.y, r: 0, get label() { return d.open ? d.label : null; }, door: d })); // a hidden door is there from the beginning, but nobody reads anything about it before it can be opened
  const PAINTED = new Set(), swapIn = (L, from) => { L.length = 0; for (const v of from) L.push(v); };
  // no loading: while you play, the places behind the open doors are built and painted a few milliseconds per frame. When you go through, they are there
  const PREP = { job: null, id: '', rest: 0 }, nextTo = (id) => [...new Set(PLACES.doorsOf(id).filter((d) => d.open && PLACES.has(d.to)).map((d) => d.to))].filter((q) => q !== id);
  // a section with many bridges gets ready the ones you are close to: at most AHEAD big maps wait in memory, and the farthest makes room for the next. Rooms are small: they are always ready
  const AHEAD = 3, roadTo = (id) => Math.min(...PLACES.doorsOf(PLACE.id).filter((d) => d.to === id).map((d) => Math.hypot(d.x - player.x, d.y - player.y))), byRoad = (a, b) => roadTo(a) - roadTo(b), forget = (P) => { P.ground = P.art = P.ready = null; PAINTED.delete(P); };
  const nearest = (id) => { const L = nextTo(id).sort(byRoad); let n = 0; return L.filter((q) => !SABAODY.SIZE[q] || n++ < AHEAD); };
  function paintPlace(P) { if (P.ground) return; let c = P.ready && P.ready.c; if (!c) { c = document.createElement('canvas'); c.width = P.w * TS; c.height = P.h * TS; } NEWLOOK.during(P.id, () => P.paint(c.getContext('2d'))); P.ground = c; PAINTED.add(P); }
  const prepSteps = (id) => NEWLOOK.steps(id, prepNow(id)); function* prepNow(id) { const P = yield* PLACES.raise(id); yield; if (!P.ground && P.paint) { if (P.steps && !P.ready) yield* P.steps(); yield; paintPlace(P); } }
  function prepare() {
    if (ADMIRAL.running || PREP.rest-- > 0) return; PREP.rest = 0; const t = performance.now(); if (!PREP.job) { const id = nearest(PLACE.id).find((q) => !PLACES.built(q) || (PLACES.get(q).paint && !PLACES.get(q).ground)); if (!id) { PREP.rest = 60; return; } if (SABAODY.SIZE[id]) { const L = nextTo(PLACE.id).filter((q) => SABAODY.SIZE[q]).sort(byRoad).slice(AHEAD + 1); for (const old of PAINTED) if (L.includes(old.id)) forget(old); } PREP.job = prepSteps(id); PREP.id = id; }
    do if (PREP.job.next().done) { PREP.job = null; break; } while (performance.now() - t < (roadTo(PREP.id) < 400 ? 6 : 3)); /* close to its bridge there is less time left */ const d = performance.now() - t; if (d > 7) PREP.rest = Math.min(12, Math.round(d / 3)); // after a longer piece it leaves some frames alone
  }
  // the change itself, in one moment. The arrays stay the same objects, so nothing in the game holds an old island
  function setPlace(id, at) {
    const P = PLACES.get(id), p = player, was = PLACE; if (!P) return false; if (TRIAL.q) ringEnd('The trial is over.');
    was.loot = pickups.filter((q) => !q.fromEnemy); if (PREP.job && PREP.id === id) for (const _ of PREP.job); /* it was half painted: only the rest is left to do */ PREP.job = null; const keep = new Set([P, was, ...nextTo(id).filter(PLACES.built).map(PLACES.get)]); for (const old of PAINTED) if (!keep.has(old)) forget(old); // in memory stay this place, the last one and those behind the open doors: the others are painted again when you come near
    if (isFull() && P.room) { setForm('hybrid'); toast('A dragon does not fit in here: you are back in the Hybrid Form.'); } AZURE.BL.length = BURN.length = 0; p.ride = null;
    PLACE = P; NEWLOOK.use(P.id); MW = P.w; MH = P.h; WW = MW * TS; WH = MH * TS; map = P.tiles;
    paintPlace(P); ground = P.ground;
    shClear(); shHome(P.breaks); swapIn(obstacles, P.obstacles.filter((o) => !o.gone)); swapIn(props, [...P.props, ...doorProps(id)]); swapIn(BREAKS, P.breaks); for (const o of BREAKS) if (o.gone) { o.gone = 0; obstacles.push(o); } swapIn(pickups, P.loot);
    spawnPoint.x = P.spawn.x; spawnPoint.y = P.spawn.y; if (P.dummy) { dummy.x = P.dummy.x; dummy.y = P.dummy.y; } dummy.dps = [];
    for (const L of [projectiles, particles, floaters, RING, EFX, ZONES, QUAKE.WAVES]) L.length = 0; STEAM.clear(); roomSet(false); roomsAgain(); BUBBLES.reset(); hitStop = shake = 0;
    for (const e of enemies) e.alive = false; enemies.length = 0; if (!NET.online) spawnAll(); /* in a room the book of the crew says who runs the enemies here: see arrived() */
    const A = PLACES.arrival(id, at), k = STAND != null ? STAND : NET.online ? NET.id % 5 : 0, s = k && PLACES.settle(P, A.x + [0, 22, -22, 4, -20][k], A.y + [0, 4, 4, 20, 20][k], 9), q = s && PLACES.reach(P, A.x, A.y, s.x, s.y) === 1 ? s : A; // friends do not land on top of each other
    p.x = q.x; p.y = q.y; p.face = A.face; p.vx = p.vy = 0; p.lock = null; p.buffer = null; p.safe = null; p.z = p.zv = 0; p.zPad = 0; p.ghost = false; p.blocking = false; p.sprinting = false; if (p.state !== 'dead') { p.state = 'move'; p.t = 0; p.move = null; p.use = null; }
    for (const m of mates.values()) m.seen = false; lastPos = null; ADMIRAL.leave(); ENCOUNTER.leave(); FOLK.reset(was); FOLK.reset(P); ALARM.length = 0; GROVE.at = null; GROVE.wait = 0; TRAVEL.door = A.door; TRAVEL.armed = false; WORLD.seen.add(id); snapCam(); renderQuest(); arrived(); if (P.ship && !lobbyOn()) complete('board'); return true;
  }
  const snapCam = () => { cam.x = player.x; cam.y = player.y - 12 * player.scale * player.scale; };
  let STAND = null; // which of the five places at the start of a journey is mine
  // start travelling. It is always one pirate who goes: nobody else is moved. told = the first arrival in a room, next to the host
  function travel(to, at, told) {
    if (!PLACES.has(to) || (TRAVEL.on && !told)) return false; roomSet(false); setOff();
    if (menu.open && !NET.online) closeMenu(); shut(); TRAVEL.on = true; TRAVEL.to = to; TRAVEL.at = at || null; TRAVEL.moved = false; noise(.3, .06, 500); return true;
  }
  // the place is nearly always ready before you get there (see prepare). When somebody is faster than that, it is finished here, with a few words on the screen instead of a frozen picture
  const LOAD = { on: 0 };
  function readyTo(id) {
    if (id === PLACE.id || (PLACES.built(id) && (PLACES.get(id).ground || !PLACES.get(id).paint))) return true; if (!PREP.job || PREP.id !== id) { PREP.job = prepSteps(id); PREP.id = id; } const t = performance.now(); LOAD.on = LOAD.on || t;
    do if (PREP.job.next().done) { PREP.job = null; return true; } while (performance.now() - t < 26); if (t - LOAD.on > 140) { const e = $('#load'); if (e.className !== 'on') { e.innerHTML = `<b>${esc((SABAODY.SECTIONS[id] || {}).name || '')}</b><i></i><i></i><i></i>`; e.className = 'on'; } } return false;
  }
  function travelTick() {
    if (!readyTo(TRAVEL.to)) return; if (LOAD.on) { LOAD.on = 0; $('#load').className = ''; }
    { const same = PLACE.id === TRAVEL.to; setPlace(TRAVEL.to, TRAVEL.at); saveNow(); if (!same) banner(PLACE.name, 'gold', 1800); }
    TRAVEL.on = false; TRAVEL.moved = false; player.invuln = Math.max(player.invuln, .6);
  }
  function useDoor(d) {
    const p = player, say = (t) => { if (performance.now() - TRAVEL.said > 2600) { TRAVEL.said = performance.now(); toast(t); tone(160, .12, 'square', .04, -40); } }; if (isFull() && !TRAVEL.on && p.state === 'move' && (p.z > 0 || (PLACES.get(d.to) || {}).room)) { if (p.z > 0) say('Land first.'); else { say('A dragon does not fit through this door: you fold back into the hybrid.'); fullKey(); } return false; } if (TRAVEL.on || p.state !== 'move' || p.z > 0) return false;
    if (TRIAL.q || TRIAL.loan) { say('Finish the trial first.'); return false; }
    if (d.den && TREASURE.knock(d.den)) return false; const why = PLACES.locked(d, KEYS); if (why) { say(why); return false; } return travel(d.to, d.at);
  }
  // the grove you are walking in: its name appears when you enter it, and stays under the name of the place
  const GROVE = { at: null, wait: 0, told: new Map() }, grovesOf = (P) => P.groves || (P.groves = (P.trunks || []).filter((t) => t.grove).map((t) => ({ n: t.grove, name: '', x: t.x * TS + 8, y: t.y * TS + 8, r: 15 * TS })));
  function groveTick(dt) { GROVE.wait -= dt; if (GROVE.wait > 0) return; GROVE.wait = .3; const L = PLACE.art && !PLACE.room ? grovesOf(PLACE) : []; let b = null, bd = 1e9; for (const g of L) { const d = Math.hypot(g.x - player.x, (g.y - player.y) * 1.2) - (g === GROVE.at ? 40 : 0); if (d < bd) { bd = d; b = g; } } if (b === GROVE.at) return; GROVE.at = b; renderQuest(); $('#grove').className = ''; if (!b || ADMIRAL.running) return; const t = performance.now(), k = PLACE.id + b.n; if (t - (GROVE.told.get(k) ?? -1e9) < 60000) return; GROVE.told.set(k, t); const e = $('#grove'); e.innerHTML = `<b>Grove ${b.n}</b>${b.name ? `<span>${esc(b.name)}</span>` : ''}`; e.className = 'on'; clearTimeout(GROVE.t); GROVE.t = setTimeout(() => (e.className = ''), 2600); }
  function doorTick() { const L = PLACES.doorsOf(PLACE.id).filter((d) => d.walk && d.open), d = L.find((q) => PLACES.inside(q, player.x, player.y)); if (!d) TRAVEL.armed = true; else if (TRAVEL.armed) useDoor(d); } // you must step off a road before it can take you again
  // Walls and levels hold for everything that moves a body, attacks and leaps included. On flat open ground (Dawn Island) this does nothing
  function keepIn(e) { if (!PLACE.rough) return; if (e === player && FK.of(player) && FK.of(player).floor && FK.of(player).floor(e.x, e.y, KW)) { e.safe = null; return; } const s = e.safe, w = e === player && !player.fruit; if (s && (s.x !== e.x || s.y !== e.y)) { const k = PLACES.reach(PLACE, s.x, s.y, e.x, e.y, w); if (k < 1) { e.x = s.x + (e.x - s.x) * k; e.y = s.y + (e.y - s.y) * k; e.vx = e.vy = 0; } } if (!s) e.safe = { x: e.x, y: e.y }; else { s.x = e.x; s.y = e.y; } }

  // =============== SHOPS ===============
  // shops.js knows what is sold; here are the purse, the save and the room. Alone, or as the host, this machine keeps the counters. A guest only sees what the host shows, and asks before taking
  const STALL = new Map(); let shopWait = 0; // STALL: what the host has shown to this guest, { w, L, until }
  const HERE = SHOPS.hash(MARKET.seed).toString(36), LORE = { flag: (id) => !!WORLD.flags[id], taken: (item, g) => inv.count(item) > 0 || !!WORLD.flags['sold.' + item] || !!(g && g.chest && inv.picked.includes(g.chest)) };
  const SHOP_UI = () => window.SHOPUI || STUB, CASINO_UI = () => window.CASINOUI || STUB, WINS = window.WINDOWS = [], shut = () => { for (const w of [SHOP_UI(), CASINO_UI(), ...WINS]) if (w.isOpen) w.close(); }; // the windows of the ship put themselves in WINS
  const showStock = (T, to) => { const m = { k: 'stock', s: T.id, w: T.w, L: T.L, left: Math.max(0, T.until - Date.now()), wd: HERE }; for (const id of to == null ? book.here(T.id) : [to]) if (id) NET.send(id, m); }; // only to whoever stands in that shop
  function shopNow(id) {
    if (NET.isGuest) { const q = STALL.get(id); if (q && Date.now() < q.until) return q; if (performance.now() - shopWait > 1500) { shopWait = performance.now(); NET.send(0, { k: 'shop', s: id }); } return null; }
    const T = SHOPS.fresh(MARKET, id, Date.now(), LORE); if (T && T.isNew) { saveNow(); if (NET.isHost) showStock(T); } return T;
  }
  // the last word on a purchase: money and thing change hands in the same moment, or not at all
  function settle(a) {
    const v = { id: a.i, price: a.p, qty: 1, legend: a.g }, why = SHOPS.refuse(inv, v); if (why) return { ok: false, why }; const d = DB[a.i];
    if (!inv.spend(a.p, 'shop: ' + a.i)) return { ok: false, why: 'Not enough Berry.' }; if (!inv.add(a.i, 1)) { inv.earn(a.p, 'refund'); return { ok: false, why: 'You cannot carry it.' }; }
    notify(`Bought: ${esc(d.name)}`, ITEMS.RARITY[d.rarity].color); tone(880, .08, 'triangle', .05); tone(1320, .14, 'triangle', .05, 0, .07); if (a.g) { banner(d.name, 'gold', 3000); tone(440, .9, 'triangle', .06, 0, .1); tone(660, .9, 'triangle', .05, 0, .2); }
    saveNow(); return { ok: true };
  }
  const sold = (a) => { if (a.ok && a.g) WORLD.flags['sold.' + SHOPS.LEGENDS[a.g].item] = 1; };
  function buy(id, item) {
    const T = shopNow(id), v = T && T.L.find((q) => q.id === item); if (!v) return { ok: false, why: 'This is not for sale any more.' }; const why = SHOPS.refuse(inv, v); if (why) return { ok: false, why }; if (MARKET.wait) return { ok: false, wait: true };
    const ask = { r: Date.now().toString(36) + Math.random().toString(36).slice(2, 10), s: id, i: item, p: v.price, w: T.w };
    if (NET.isGuest) { MARKET.wait = { ...ask, wd: T.wd }; saveNow(); NET.send(0, { k: 'buy', ...MARKET.wait, c: inv.coins }); return { ok: false, wait: true }; } // written down first: if the line drops, the same question is asked again and answered only once
    const a = SHOPS.take(MARKET, ask, Date.now(), LORE); if (!a.ok) return { ok: false, why: a.why }; const e = settle(a); if (!e.ok) SHOPS.giveBack(MARKET, ask.r); else sold(a); saveNow(); if (NET.isHost) showStock(SHOPS.fresh(MARKET, id, Date.now(), LORE)); return e;
  }
  // the host answers a guest. An old question gets its old answer, whatever happened in between
  function onBuy(from, m) {
    const ask = { r: cut(m.r, 40), s: cut(m.s, 40), i: cut(m.i, 40), p: num(m.p, 0, 1e8) | 0, w: num(m.w, -1e9, 1e9) | 0 }, no = (why) => NET.send(from, { k: 'sold', r: ask.r, ok: 0, why }); if (!ask.r) return; if (m.wd !== HERE) return no('');
    if (!MARKET.done.some((v) => v[0] === ask.r)) { if (book.at(from) !== ask.s) return no('You are not at the counter.'); if (num(m.c, 0, 1e12) < ask.p) return no('Not enough Berry.'); }
    const a = SHOPS.take(MARKET, ask, Date.now(), LORE); if (!a.again) { sold(a); saveNow(); } NET.send(from, { k: 'sold', r: ask.r, ...a }); const T = SHOPS.fresh(MARKET, ask.s, Date.now(), LORE); if (T) showStock(T);
  }
  function onSold(m) {
    const w = MARKET.wait; if (!w || w.r !== m.r) return; MARKET.wait = null; let e = { ok: false, why: cut(m.why, 120) }; if (m.ok && m.i === w.i && m.p === w.p) { e = settle({ i: w.i, p: w.p, g: SHOPS.LEGENDS[m.g] ? m.g : null }); if (!e.ok) NET.send(0, { k: 'unbuy', r: w.r }); } saveNow(); if (SHOP_UI().isOpen) SHOP_UI().said(e); else if (e.why) toast(e.why);
  }
  const askAgain = () => { if (NET.isGuest && MARKET.wait) NET.send(0, { k: 'buy', ...MARKET.wait, c: inv.coins }); };
  function onStock(m) {
    if (!SHOPS.get(m.s) || !Array.isArray(m.L)) return; const L = m.L.slice(0, 20).filter((v) => v && DB[v.id]).map((v) => ({ id: v.id, price: num(v.price, 1, 1e8) | 0, qty: num(v.qty, 0, 99) | 0, star: v.star ? 1 : 0, legend: SHOPS.LEGENDS[v.legend] ? v.legend : undefined }));
    STALL.set(m.s, { id: m.s, w: num(m.w, -1e9, 1e9) | 0, L, until: Date.now() + num(m.left, 0, 1e10), wd: cut(m.wd, 12) }); if (SHOP_UI().isOpen) SHOP_UI().render();
  }

  // =============== TOWNSFOLK ===============
  // what scares people: blows that are really being struck, a pirate who fights somebody, great techniques, things that break. folk.js decides what each one does about it
  const ALARM = [], alarm = (x, y, k = 1.2, t = .5) => { if (PLACE.folk) ALARM.push({ x, y, k, t }); };
  function folkTick(dt) {
    if (!PLACE.folk || !PLACE.folk.length) return; const D = []; for (let i = ALARM.length - 1; i >= 0; i--) { const a = ALARM[i]; a.t -= dt; if (a.t <= 0) ALARM.splice(i, 1); else D.push(a); }
    const live = enemies.filter((e) => e.alive && ['windup', 'attack', 'recover', 'parried', 'stagger', 'chase'].includes(e.state)); for (const e of live) if (e.state !== 'chase' && e.state !== 'recover') D.push({ x: e.x, y: e.y, k: e.def.scale > 1.2 ? 1.3 : 1 });
    for (const q of [player, ...mates.values()]) { if (q.away || q.state !== 'attack' || !q.move) continue; const big = String(q.move.clip || '').startsWith('cast:'), foe = live.some((e) => Math.hypot(e.x - q.x, e.y - q.y) < 170); if (foe || big) D.push({ x: q.x, y: q.y, k: big ? 1.5 : 1 }); }
    if (!PLACE.fronts) PLACE.fronts = (PLACE.blocks || []).filter((b) => b.door != null).map((b) => ({ x: (b.x + b.door) * TS + 8, y: (b.y + b.h) * TS + 8 })); FOLK.tick(PLACE, dt, D, PLACE.fronts);
  }

  // =============== MOVEMENT ===============
  // can the body of e stand there? swims = the shallows can be swum, unless you ate a Devil Fruit
  const wadable = (a, b) => { const t = TILE[tileAt(a, b)]; return t.walk || t.swim; };
  function fits(e, x, y, swims, floor) { const land = swims ? wadable : walkable, free = floor ? (a, b) => land(a, b) || floor(a, b) : land, r = e.r; return free(x - r, y) && free(x + r, y) && free(x, y - r * 0.6) && free(x, y + r * 0.4) && (!PLACE.rough || (floor && [[x, y], [e.x, e.y]].some(([a, b]) => floor(a - r, b) || floor(a + r, b) || floor(a, b - r * 0.6) || floor(a, b + r * 0.4))) || PLACES.body(PLACE, e.x, e.y, x, y, r, swims)); }
  // keep two bodies apart. In narrow streets enemies squeeze past each other
  function apart(e, b) { if (b === e) return; const dx = e.x - b.x, dy = e.y - b.y, min = e.r + b.r - 2; if (dx * dx + dy * dy > min * min + 1) return; const d = Math.hypot(dx, dy); if (d < min && d > 0.001) { const k = PLACE.rough && e.def && b.def ? .12 : 1; e.x += (b.x + (dx / d) * min - e.x) * k; e.y += (b.y + (dy / d) * min - e.y) * k; } }
  function collide(e, nx, ny) {
    const me = e === player, swims = me && !player.fruit && (player.state === 'move' || player.state === 'hurt' || player.state === 'stagger');
    const floor = me && FK.of(player) && FK.of(player).floor ? (x, y) => FK.of(player).floor(x, y, KW) : null; // a fruit may walk where others cannot
    if (me && !player.zPad && player.fruit && !fits(e, nx, ny, swims, floor) && tileAt(nx + Math.sign(e.vx) * e.r, ny + Math.sign(e.vy) * e.r) === 1 && performance.now() - (player.seaT || 0) > 6000) { player.seaT = performance.now(); floater(e.x, e.y - 60, 'The sea would drown you', '#8ac8f0'); }
    if (fits(e, nx, e.y, swims, floor)) e.x = nx; else e.vx = 0;
    if (fits(e, e.x, ny, swims, floor)) e.y = ny; else e.vy = 0;
    const over = (e.z || 0) > N5.air.over && (e.gear === 'gear5' || e.zPad || e.fruit === 'neko' || e.fruit === 'gura' || e.fruit === 'seiryu' || FK.has(e.fruit)); // high enough: over the rocks
    if (!over) for (const o of obstacles) { if (e.vault && o.r <= 18) continue; const dx = e.x - o.x, dy = (e.y - o.y) * 1.4, min = e.r + o.r; if (dx * dx + dy * dy > min * min + 1) continue; const d = Math.hypot(dx, dy); if (d < min && d > 0.001) { e.x = o.x + (dx / d) * min; e.y = o.y + ((dy / d) * min) / 1.4; } }
    // a friend steps out of an enemy on their own machine. Pushing the enemy away from their (late) copy here as well made the two keep shoving each other: a dash that ended on an enemy made the friend slide
    if (!e.ghost) { if (!me) { apart(e, player); if (e.def && e.def.figure) for (const b of mates.values()) apart(e, b); } for (const b of enemies) if (b.alive) apart(e, b); }
  }
  // Step 4 combat rules (COMBAT.RULES). Never while the Admiral's encounter runs: his fight keeps the player rules it was made with
  const RU = COMBAT.RULES, now4 = () => !ADMIRAL.running, winded = () => now4() && player.exhausted;
  const braced = (E) => RU.brace.on && now4() && !!E.weak; // an ordinary enemy that is not kept from fighting (RULES.brace)
  admiralFight = () => ADMIRAL.running;
  // an attack that light blows no longer stop: an ordinary enemy winding up, anybody's heavy or crushing blow, and whatever a captain or boss has started
  const committed = (t) => { if (!now4() || !t.atk || (t.state !== 'windup' && t.state !== 'attack')) return false; if (t.atk.name !== 'swing' || t.def.chief || t.def.boss) return true; return braced(t.def) && t.state === 'windup'; };
  // the most one blow of a weapon may take from a healthy ordinary enemy (RULES.cap): 1 = no limit. Ripostes and Devil Fruits have none. For a special move it is what gets through in full (see softened)
  const weaponBlow = (m) => !player.gear && !player.form && !(m.fruit || m.kit || m.claw || m.quake || m.sei || m.az);
  function blowCap(t, m) {
    const C = RU.cap; if (!RU.balance.on || !now4() || !t.def || !t.def.weak || t.def.figure || !weaponBlow(m)) return 1;
    const plain = ['light', 'heavy', 'dodgeAtk', 'counter'].includes(m.type); if (!plain && m.type !== 'skill' && m.type !== 'skill2') return 1;
    const L = PROG.levelOf(prog); return plain ? C.share + (C.top - C.share) * clamp((L - C.until) / (C.full - C.until), 0, 1) : L >= C.specialFull ? 1 : C.special;
  }
  // ----- weapon families and fighting styles (families.js) -----
  const FAM = () => (FAMILIES.on && now4() ? FAMILIES : null);
  const famKind = () => { const K = (FAM() && FAM().kinds[player.wb.kind]) || {}; return K.cls ? K.cls[player.wb.w.cls] || K.cls.other : K; }, famStyle = () => (FAM() && !armedForm() && (ANIMS.setId(PC.style, player.wb.kind) === PC.style || PC.style === 'guardd') && FAM().styles[PC.style]) || {}, famWeapon = () => (FAM() && FAM().weapons[player.wb.w.id]) || {};
  const armedForm = () => !!(player.gear || player.form || clawOn() || fistOn() || seiOn() || FK.armed(player, player)); // a fruit has taken over the way you fight
  // the technique of your style: your own, while what you hold is what the style is made for
  const techSkill = () => (player.wb.compat && COMBAT.STYLE_SKILLS[PC.style]) || SP.skill;
  const techWhy = () => (!FAM() ? 'Not in this fight' : armedForm() ? 'Not in this form' : !player.wb.compat || (ANIMS.setId(PC.style, player.wb.kind) !== PC.style && PC.style !== 'guardd') ? { twin: 'Needs two swords', santoryu: 'Needs three swords' }[PC.style] || `Needs a weapon of ${styleDef.name}` : '');
  // weapon mastery: kept by family (families.js), earned by landing blows
  const famId = () => (player.wb.kind === 'greatsword' ? (player.wb.w.cls === 'Sword' ? 'greatblade' : 'club') : player.wb.kind);
  const famXp = (id) => player.wm[id] || 0, famRank = (id = famId()) => 1 + FAMILIES.mastery.xp.filter((x) => famXp(id) >= x).length;
  const perk = (rank) => !!FAM() && famRank() >= rank, famSave = () => (perk(4) ? FAMILIES.mastery.stam : 1);
  function famTrain() {
    const M = FAMILIES.mastery, id = famId(), was = famRank(id); if (!M.names[id]) return; player.wm[id] = famXp(id) + 1; const rank = famRank(id);
    if (rank > was) { toast(`${M.names[id]} mastery ${rank}${': ' + famGives(id, rank)}`); SFX.felled(); renderEquip(); }
    save();
  }
  // a forged blade learns from a swordsman's hits with Armament Haki on; at last it turns black (forge.js)
  function bladeTrain() {
    const p = player; if (!(p.haki > 0) || styleGroup.id !== 'swords') return;
    for (const slot of ['main', 'off', 'third'].slice(0, WEAR.held(p.wb.kind))) { const e = inv.get(inv.equip[slot]); if (!e || !FORGE.parse(e.id)) continue; if (FORGE.train(e)) { inv.changed(); toast(`${DB[e.id].name}: your Haki has turned it black. It will never go back.`); banner('BLACK BLADE', 'gold'); SFX.felled(); } save(); }
  }
  // what a rank gives a family, in words: a rank nothing is built for yet says so
  const famGives = (id, rank) => { const M = FAMILIES.mastery; const s = M.says[rank]; return (typeof s === 'object' ? s[id] : s) || 'Nothing new yet.'; };
  const famList = () => Object.entries(FAMILIES.mastery.names).filter(([id]) => famXp(id) || id === famId()).map(([id, name]) => ({ id, name, rank: famRank(id), xp: famXp(id), next: FAMILIES.mastery.xp[famRank(id) - 1] || 0, gives: famRank(id) < 5 ? famGives(id, famRank(id) + 1) : '' }));
  const sharpen = (why) => { const K = famKind().keen; if (K) { player.keen = K.for; floater(player.x, player.y - 68, why, '#bfe8ff'); } };
  // what family, style and weapon add to one blow of a weapon or of your own hands
  function famEdge(t, m, riposte) {
    const E = { m: 1, stag: 1, pierce: 0, push: 1, st: null }, p = player; if (!FAM() || !weaponBlow(m) || m.type === 'king') return E;
    if (!m.wmd && t.kind !== 'dummy') { m.wmd = 1; famTrain(); bladeTrain(); }
    const W = famWeapon(), K = famKind().keen;
    if (K && !riposte && (m.keen || (p.keen > 0 && ['light', 'heavy', 'dodgeAtk', 'counter'].includes(m.type)))) { m.keen = 1; p.keen = 0; E.m *= K.m; E.pierce = K.pierce; }
    if (m.draw) E.m *= m.draw;
    const C = famKind().cleave; if (C && m.type === 'heavy') { if (m.struckLast !== t.id) { m.struckLast = t.id; m.struck = (m.struck || 0) + 1; } E.m *= 1 + Math.min(C.max, C.each * (m.struck - 1)); }
    const F = famKind().flow; if (F && m.type === 'light' && !m.flowed) { m.flowed = 1; if (p.flowFoe !== t) { p.flowFoe = t; p.flow = 0; } if ((p.flow || 0) < F.max && (p.flow = (p.flow || 0) + 1) === F.max) floater(p.x, p.y - 68, 'FLOWING', '#bfe8ff'); p.flowT = F.for; }
    E.m *= (W.dmg || 1) * (p.haki > 0 ? W.hakiDmg || 1 : 1); E.stag = (W.stag || 1) * (famKind().stag || 1); E.breaks = famKind().breaks;
    E.push = (m.type === 'heavy' ? famKind().push || 1 : 1) * (famStyle().push || 1);
    const tip = famKind().tip, near = famKind().close; if (tip && ['light', 'heavy', 'dodgeAtk', 'counter'].includes(m.type)) { const d = Math.hypot(t.x - p.x, t.y - p.y) / (m.range || p.wb.range); if (d >= tip.from) E.m *= tip.m * (famStyle().tip || 1); else if (d <= near.to) E.m *= near.m * (famStyle().close || 1); } E.pierce = Math.max(E.pierce, W.pierce || 0); if (W.slow && m.type === 'heavy') E.st = W.slow;
    const S = famStyle(), KD = famKind(), ang = Math.atan2(t.y - p.y, t.x - p.x), dist = Math.hypot(t.x - p.x, t.y - p.y), answer = m.type === 'counter' || m.type === 'dodgeAtk';
    E.m *= answer ? (KD.counter ? KD.counter.m : 1) * (S.counterM || 1) : S.m || 1;
    if (S.breaks) E.breaks = true; E.pierce = Math.max(E.pierce, S.pierce || 0);
    if (m.fin && S.finisher) { E.push *= S.finisher.push; E.stag *= S.finisher.stag; }
    if (KD.back && t.face != null && Math.cos(t.face - ang) > 0.5) E.m *= KD.back;
    const L = KD.launch; if (L && m.type === 'light') { if (!m.punched) { m.punched = 1; if ((p.fist = (p.fist || 0) + 1) >= L.every) { p.fist = 0; m.launch = 1; } } if (m.launch) { E.push *= L.push; E.stag *= L.stag; } }
    if (m.ranged && S.near && dist <= S.near.to) E.m *= S.near.m; if (m.ranged && S.far && dist >= S.far.from) E.m *= S.far.m;
    if (m.aimed) { E.m *= m.aimed.m || 1; E.pierce = Math.max(E.pierce, m.aimed.pierce || 0); }
    if (m.trick) E.st = t.def && t.def.weak ? { stun: m.trick.stun } : { burn: m.trick.burn, time: m.trick.time };
    return E;
  }
  // what a special move takes when all its hits together would take `raw`: in full up to the limit, and past it only a part that grows with the level
  const softened = (m, raw, limit) => { const C = RU.cap; if (raw <= limit) return raw; const k = m.type === 'skill' || m.type === 'skill2' ? clamp((PROG.levelOf(prog) - C.until) / (C.specialFull - C.until), 0, 1) ** C.curve : 0; return limit + (raw - limit) * k; };
  // one of the pirate's own ways of fighting: no fruit, form or Gear has taken over the body. Running attacks belong to these
  const plain = () => !player.gear && !clawOn() && !fistOn() && !seiOn() && !isFull() && !isDrg() && !isHyb() && !FK.armed(player, player) && !player.wb.prof.ranged;
  // a stagger leaves the body steady for a while, and an answered parry is over
  const steady = (t) => { const S = RU.steady; t.steady = (t.stunFor || 1) + (t.def.boss || t.def.chief ? S.chief : t.def.weak ? S.weak : S.strong); };
  const riposted = (t) => { if (!now4() || !t.alive || t.state !== 'parried' || !t.def || t.def.figure) return; t.state = 'stagger'; t.t = 0; t.stunFor = RU.riposteReel; t.atk = null; t.poise = t.def.poise; steady(t); };
  const spend = (n) => { player.st = Math.max(0, player.st - n * (SP.mods.stamina || 1) * gm('stamCost')); player.stUsedT = 0; if (player.st <= 0) player.exhausted = true; };
  const canAct = () => player.st > 0;

  // ----- the Full Dragon moves like nothing else: on the ground it is slow, in the air it has weight. It goes where its head goes, and the faster it flies the wider it turns -----
  function dragonSteer(dt, mul) {
    const p = player, X = FUL.fly, m = WHEEL.open ? { x: 0, y: 0, mag: 0 } : IN.move(), air = p.z > 1, sp = Math.hypot(p.vx, p.vy), fast = air && m.mag >= 1 && IN.down('sprint') && !p.feOut && p.fe > 0, top = (air ? (fast ? X.fastV : m.mag < 1 ? X.slow : X.v) : X.walk * (m.mag < 1 ? .6 : 1)) * mul * ST.speedMul * bm('speed'); p.ghost = p.z > 10; let tx = 0, ty = 0, turn = 0; p.brake = 0;
    if (m.mag) { const want = Math.atan2(m.y, m.x), d = Math.atan2(Math.sin(want - p.face), Math.cos(want - p.face)), r = (air ? X.turn + (X.turnFast - X.turn) * clamp(sp / X.fastV, 0, 1) : X.turnGround) * (air && hybLv() >= 3 ? 1.15 : 1); if (Math.abs(d) > 2 && sp > 46 && air) p.brake = 1; if (!p.lock) { const q = clamp(d, -r * dt * (p.brake ? 1.5 : 1), r * dt * (p.brake ? 1.5 : 1)); p.face += q; turn = q / dt / 4; } const a = p.lock ? want : p.face, k = p.brake ? 0 : Math.max(.35, Math.cos(p.lock ? 0 : Math.min(1.5, Math.abs(d)))); tx = Math.cos(a) * top * k; ty = Math.sin(a) * top * k; } if (p.lock && p.lock.alive !== false) p.face = Math.atan2(p.lock.y - p.y, p.lock.x - p.x);
    p.turn = (p.turn || 0) + (turn - (p.turn || 0)) * Math.min(1, dt * 9); const dx = tx - p.vx, dy = ty - p.vy, d = Math.hypot(dx, dy), rate = (air ? (m.mag && !p.brake ? X.acc : X.dec * (p.brake ? 1.7 : 1)) : X.ground) * dt; if (d > rate) { p.vx += dx / d * rate; p.vy += dy / d * rate; } else { p.vx = tx; p.vy = ty; } p.sprinting = fast; collide(p, p.x + p.vx * dt, p.y + p.vy * dt);
  }
  // height and flight energy. F climbs, Q comes down (the keys of skill and block: a dragon has no weapon and, up there, nothing to hide behind)
  const skyMax = () => (PLACE.room ? 0 : ADMIRAL.running ? FUL.fly.arena : FUL.fly.max);
  function flightTick(dt) {
    const p = player, X = FUL.fly; p.wide = isFull() ? FUL.body.reach : 0; if (!isFull()) { p.fe = Math.min(100, (p.fe ?? 100) + X.back * dt); p.feOut = 0; if (p.z <= 0) p.takeT = 9; return; }
    const m = p.state === 'attack' ? p.move : null, birth = m && m.clip === 'cast:azon', fold = m && m.clip === 'cast:azoff', free = ['move', 'attack', 'dodge', 'dodgeRec'].includes(p.state) && !birth && !fold && !menu.open, up = free && (IN.down('skill') || IN.down('jump')) && !p.feOut && p.fe > 0, dn = free && p.z > 0 && IN.down('block'), cap = skyMax(), was = p.z, lv = hybLv(); p.landT = (p.landT ?? 9) + dt; p.takeT = (p.takeT ?? 9) + dt;
    let want = up ? X.up : dn ? -X.down : 0; if (birth) want = cap && p.t > (m.wu + m.act + m.rec) * .7 ? clamp((Math.min(cap, X.start) - p.z) * 5, 0, 80) : 0; else if (fold) want = -X.down * 1.3; else if (p.state === 'dead') want = -70; else if (p.state === 'stagger') want = -46; else if (p.feOut) want = -X.fall; if (p.swim) want = -99;
    if (up && !cap && !(p.lowT > performance.now())) { p.lowT = performance.now() + 3000; floater(p.x, p.y - 40, 'No room to fly in here', '#8ad4ff'); }
    if (!(p.z > 0) && want <= 0) { p.z = p.zv = 0; } else { p.zv = (p.zv || 0) + clamp(want - (p.zv || 0), -X.vacc * dt * (want ? 1 : 1.6), X.vacc * dt * (want ? 1 : 1.6)); p.z += p.zv * dt; if (p.z > cap) { if (was <= cap + .5 && up && cap && !(p.lowT > performance.now())) { p.lowT = performance.now() + 5000; floater(p.x, p.y - 40, ADMIRAL.running ? 'The light closes the sky: you can only fly low' : 'You cannot go higher', '#8ad4ff'); } p.z = Math.max(cap, p.z - Math.max(60, (p.z - cap) * 4) * dt); p.zv = Math.min(0, p.zv); if (p.z - cap < 1) p.z = cap; } }
    if (!(was > 0) && p.z > 0) { p.takeT = 0; if (!birth) { AZURE.play('take'); STEAM.dust(p.x, p.y, 14, 1.3); szPuff(p.x, p.y, 116); } }
    if (was > 0 && p.z <= 0) { const hard = p.zv < -40; p.z = p.zv = 0; p.landT = 0; if (!fold) { AZURE.play('land'); STEAM.dust(p.x, p.y, 16, 1.4); GIANT.rocks(p.x, p.y, 4, .6); shake = Math.max(shake, hard ? 5 : 3); szPuff(p.x, p.y, 116); } }
    if (p.z > .5) { const sp = Math.hypot(p.vx, p.vy); p.feT = 0; if (!birth && !fold) p.fe = Math.max(0, p.fe - (X.hover + (sp > 24 ? X.move : 0) + (p.sprinting ? X.fast : 0) + (up ? X.rise : 0) + (p.z > X.high ? X.sky : 0)) * (lv >= 5 ? .85 : 1) * dt); if (p.fe < X.low && !p.feW) { p.feW = 1; floater(p.x, p.y - 40, 'The clouds are getting thin', '#ffd08a', true); AZURE.play('tired'); } if (p.fe <= 0 && !p.feOut) { p.feOut = 1; floater(p.x, p.y - 40, 'No flight energy: coming down', '#ff9a7a', true); AZURE.play('tired'); } p.flapT = (p.flapT || 0) + dt * (1 + sp / 120); if (p.flapT > 1.5) { p.flapT = 0; AZURE.play(p.sprinting ? 'fast' : 'flap'); } }
    else { p.feT += dt; if (p.feT > .5) p.fe = Math.min(100, p.fe + X.back * dt); if (p.fe > X.low + 10) p.feW = 0; if (p.feOut && p.fe >= X.again) p.feOut = 0; p.flapT = (p.flapT || 0) + dt; if (p.flapT > 3.4 && p.state === 'move') { p.flapT = 0; AZURE.play('breath'); } }
    p.ghost = p.z > 10; p.prT = Math.max(0, (p.prT || 0) - dt); if (!(p.prT > 0) && p.state !== 'dead' && !birth) presence();
  }
  // Dragon's Presence: the first moment in which small people understand what is above them
  function presence() { const p = player, Q = FUL.presence, L = enemies.filter((e) => e.alive && e.def.weak && !e.def.figure && ['chase', 'windup'].includes(e.state) && Math.hypot(e.x - p.x, e.y - p.y) < Q.r); if (!L.length) return; p.prT = Q.cd; AZURE.play('dread'); szPuff(p.x, p.y - 20, 117); for (const e of L) { floater(e.x, e.y - 64, '!?', '#8ad4ff', true); const st = { stun: Q.stun }; if (!keeps()) askKeeper({ k: 'hit', i: e.id, d: 0, s: 0, b: 0, a: 0, r: 0, st }); else applyStatus(e, st, 0); } }
  function steer(dt, speedMul, allowSprint) {
    if (isFull()) return dragonSteer(dt, speedMul);
    const m = WHEEL.open ? { x: 0, y: 0, mag: 0 } : IN.move(); const p = player; // while you choose a Gear the stick moves the choice
    let target = 0, sprinting = false;
    if (m.mag) {
      target = m.mag < 1 ? CFG.walkSpeed : CFG.runSpeed;
      if (allowSprint && IN.down('sprint') && !p.exhausted && p.st > 0 && m.mag >= 1) { target = CFG.sprintSpeed; sprinting = true; p.st = Math.max(0, p.st - CFG.sprintCost * ST.sprintMul * gm('stamCost') * dt); p.stUsedT = 0; if (p.st <= 0) p.exhausted = true; sprinted = true; }
      if (p.swim) target *= PC.race === 'tide' ? 0.95 : 0.55;
      target *= speedMul * (SP.mods.speed || 1) * ST.speedMul * bm('speed');
      if (!p.lock) p.face = Math.atan2(m.y, m.x);
    }
    if (p.gear === 'bounceman') { const B = GEARBY.bounceman.air; if (sprinting && p.airN > 0 && (p.z > 0 ? p.z < 7 && p.zv < 0 : p.landT > .1)) { p.zv = B.up; if (!(p.z > 0)) p.z = .1; airKick(B, 0); } if (p.z > 0) { target *= sprinting ? B.fly : 1; p.fall = p.zv < 0 && (!sprinting || p.airN <= 0); p.ghost = p.z > 11; } } // sprint = jet flight: it kicks the air until the rebounds are over
    const tvx = m.x * target, tvy = m.y * target, rate = (m.mag ? CFG.accel : CFG.decel) * gm('accel') * dt * (p.z > 1 ? (p.zPad ? (m.mag ? .3 : .012) : p.gear === 'gear5' ? .45 : isHyb() ? (hybLv() >= 9 ? CAT.hybrid.instinct.air9 : CAT.hybrid.instinct.air) : isCat() ? .5 : isQuake() || isSei() ? .3 : 1) : 1); // in the air you can only correct a little
    p.vx += clamp(tvx - p.vx, -rate, rate); p.vy += clamp(tvy - p.vy, -rate, rate);
    p.sprinting = sprinting;
    collide(p, p.x + p.vx * dt, p.y + p.vy * dt);
  }

  // one kick in the air (or off the ground): a rebound is spent, the legs unfold, the steam stays behind
  function airKick(B, dash) { const p = player; p.airN--; spend(B.cost); const c = Math.cos(p.face), s = Math.sin(p.face); STEAM.air(p.x - c * 8, p.y - s * 4, p.z + 6, Math.atan2(-s, -c), dash ? 8 : 5); PUFF(p.x - c * 6, p.y - p.z + 2, 15, p.face); noise(.16, .11, dash ? 1500 : 1000); tone(dash ? 170 : 130, .16, 'triangle', .09, dash ? 210 : 150); tell({ k: 'puff', x: Math.round(p.x - c * 6), y: Math.round(p.y - p.z + 2), b: 15, a: r3(p.face) }); }
  // Dodge in the air: the body folds and leaves in another direction
  function airDash() { const p = player, B = GEARBY.bounceman.air, m = IN.move(); if (p.airN <= 0) { floater(p.x, p.y - 74, 'No rebounds left', '#aaa'); return; } if (!canAct()) { floater(p.x, p.y - 54, 'No stamina', '#d88a3a'); return; } const a = m.mag ? Math.atan2(m.y, m.x) : p.face; if (!p.lock) p.face = a; p.vx = Math.cos(a) * B.dash; p.vy = Math.sin(a) * B.dash; p.zv = B.up * 1.1; p.fall = false; airKick(B, 1); }

  // =============== COMBAT ===============
  let blowSeq = 0; // every move started has a number of its own, which the copies made of it keep
  function startMove(kind, slot) {
    if (player.swim) { floater(player.x, player.y - 40, 'Not while swimming', '#aaa'); return false; }
    const run = kind === 'run'; if (run) kind = 'dodgeAtk';
    const tech = kind === 'tech'; if (tech) { const why = techWhy() || (player.tcd > 0 && SWORDS.of(player.wb.w.id) ? `${techSkill().name}: ${Math.ceil(player.tcd)}s` : ''); if (why) { floater(player.x, player.y - 54, why, '#aaa'); return false; } kind = 'skill'; }
    if (['heavy', 'skill', 'skill2'].includes(kind) && winded()) { floater(player.x, player.y - 50, 'Exhausted', '#d88a3a'); return false; }
    const p = player, wb = p.wb, prof = wb.prof, set = wb.set, able = canAct(); // able: out of breath the move does not start (see below), so nothing may be paid for it before
    let mvd, clip;
    if (kind === 'light') { const n = p.combo % set.light.length; clip = 'light' + n; mvd = { ...prof.light[n % prof.light.length], ...set.light[n].mv }; }
    else if (kind === 'heavy') { clip = 'heavy'; mvd = { ...prof.heavy, ...set.heavy.mv }; }
    else if (kind === 'dodgeAtk' || kind === 'counter') { clip = kind === 'counter' ? 'counter' : 'dodge'; mvd = { ...COMBAT.EXTRA[clip], ...set[clip].mv }; }
    else if (kind === 'fruit') { const F = COMBAT.FRUITS[p.fruit], a = pickMove(F, slot), room = a.room && p.buffs.room ? a.room : {}; mvd = { ...a, ...room, m: 1, lunge: a.lunge || 0, fruit: F.id, slot, atk: abilityDamage(F, { ...a, ...room }) }; if (F.feline && a.rough && hybLv() < 4 + slot) { mvd.rig = { ...a.rig, ...a.rough }; mvd.atk = Math.round(mvd.atk * .88); } clip = 'cast:' + a.cast; }
    else if (kind === 'flame') { mvd = { m: 0, wu: .16, act: .06, rec: .16, stam: 0, stag: 0, lunge: 0, none: true }; clip = 'cast:stance'; }
    else if (kind === 'gear') { mvd = { m: 0, stam: 0, stag: 0, lunge: 0, none: true, ...slot }; clip = slot.clip; }
    else { mvd = { ...set.skill.mv, ...(tech ? techSkill() : wb.skill) }; clip = 'skill'; }
    const hy = isHyb(), dash = hy && kind === 'skill' && clawOn() && hybLv() >= 8; if (dash && p.dashCd > 0) { floater(p.x, p.y - 54, `Predator Dash: ${Math.ceil(p.dashCd)}s`, '#aaa'); return false; } if (dash && able) p.dashCd = CAT.hybrid.dash.cd;
    const claw = clawOn() && (dash || ['light', 'heavy', 'dodgeAtk', 'counter'].includes(kind)); if (claw) { const KIT = hy ? HYB : NEKO, id = dash ? 'dash' : KIT.pick(kind, p, kind === 'heavy' && targets().some((t) => t.state === 'stagger' && Math.hypot(t.x - p.x, t.y - p.y) < 46)); mvd = { ...KIT.SET[id], atk: clawAtk() }; clip = (hy ? 'hyb:' : 'neko:') + id; if (p.z > 5 && able) p.airHit = (p.airHit || 0) + 1; if (mvd.fall && hybLv() >= 9) mvd.m *= CAT.hybrid.instinct.dive9; if (mvd.range) mvd.range = Math.round(mvd.range * (BODY.reach || 1)); }
    const ward = fistOn() && kind === 'skill'; if (ward && p.wardCd > 0) { floater(p.x, p.y - 54, `Tremor Guard: ${Math.ceil(p.wardCd)}s`, '#aaa'); return false; } if (ward && able) p.wardCd = GURA.resonance.guard.cd;
    const qk = fistOn() && (ward || ['light', 'heavy', 'dodgeAtk', 'counter'].includes(kind)); if (qk) { const id = ward ? 'guard' : QUAKE.pick(kind, p, kind === 'heavy' && targets().some((t) => t.state === 'stagger' && Math.hypot(t.x - p.x, t.y - p.y) < 46)); mvd = { ...QUAKE.SET[id], atk: quakeAtk() }; clip = 'quake:' + id; if (mvd.range) mvd.range = Math.round(mvd.range * Math.min(1.2, BODY.reach || 1)); if (masteryLv('gura') >= 9) mvd.rec *= .9; }
    const dz = isDrg(), surge = dz && seiOn() && kind === 'skill'; if (surge && p.dashCd > 0) { floater(p.x, p.y - 54, `Dragon Dash: ${Math.ceil(p.dashCd)}s`, '#aaa'); return false; } if (surge) { if (able) p.dashCd = DRG.dash.cd; const v = IN.move(); if (v.mag && !p.lock) p.face = Math.atan2(v.y, v.x); }
    const fz = isFull() && ['light', 'heavy', 'dodgeAtk', 'counter'].includes(kind); if (fz) { const id = AZURE.pick(kind, p); mvd = { ...AZURE.SET[id], atk: seiAtk() }; clip = 'az:' + id; if (hybLv() >= 10 && id === 'wrath') mvd.m *= 1.1; if (able && p.z > 1 && id === 'wrath') p.fe = Math.max(0, p.fe - FUL.fly.wrath); const v = IN.move(); if (v.mag && !p.lock) { const w = Math.atan2(v.y, v.x), d = Math.atan2(Math.sin(w - p.face), Math.cos(w - p.face)); p.face += clamp(d, -1.1, 1.1); } }
    if (able && isFull() && kind === 'fruit' && slot === 2 && p.z > 1) p.fe = Math.max(0, p.fe - FUL.fly.storm);
    const sz = !fz && seiOn() && (surge || ['light', 'heavy', 'dodgeAtk', 'counter'].includes(kind)); if (sz) { const KIT = dz ? DRAGON : SEIRYU, id = KIT.pick(kind, p); mvd = { ...KIT.SET[id], atk: seiAtk() }; clip = (dz ? 'drg:' : 'sei:') + id; if (dz && hybLv() >= 10 && (mvd.last || kind === 'heavy')) mvd.m *= 1.08; if (kind === 'light' && !(p.combo % 5)) p.dzHits = new Set(); if (dz && surge && able) DRAGON.play('dash'); if (mvd.range) mvd.range = Math.round(mvd.range * Math.min(1.25, BODY.reach || 1)); } if (isSei() && kind === 'heavy') mvd.stam *= seiBody().heavy;
    if (isFull()) { if (kind === 'fruit' && slot === 1 && hybLv() >= 6) mvd.atk = Math.round(mvd.atk * 1.1); if (kind === 'fruit' && slot === 0 && hybLv() >= 10) mvd.atk = Math.round(mvd.atk * 1.1); } else if (dz && kind === 'fruit') { if (slot === 0 && hybLv() >= 4) { mvd.stam *= .85; mvd.rec *= .88; } } else if (isSei() && kind === 'fruit' && slot === 0 && masteryLv('seiryu') >= 3) { mvd.stam *= .85; mvd.rec *= .88; } if (isSei() && !dz && !isFull() && kind === 'fruit' && slot === 1 && masteryLv('seiryu') >= 4) mvd.rec *= .85;
    const kk = ['light', 'heavy', 'dodgeAtk', 'counter', 'skill'].includes(kind) && FK.armed(p, p) && FK.ask(p, 'attack', kind, p, KW); if (kk) { mvd = { m: 1, stam: 0, stag: 0, lunge: 0, ...kk.mv, kit: 1, atk: kk.atk ?? KW.handAtk(1.24) }; clip = 'cast:' + kk.cast; }
    // a named sword has two moves of its own (swords.js): F and Y. A fruit's own way of fighting comes first
    const sw = !tech && (kind === 'skill' || kind === 'skill2') && !claw && !qk && !sz && !fz && !kk && SWORDS.of(p.wb.w.id), swid = sw ? sw[kind === 'skill' ? 0 : 1] : null;
    if (kind === 'skill2' && !swid) return false;
    // mastery rank 5: the family's master move, a heavy right after its second finisher
    const top = perk(5) && FAMILIES.mastery.master[famId()], third = kind === 'heavy' && !claw && !qk && !sz && !fz && !kk && !!top && p.mastT > 0;
    // mastery rank 3: the family's second finisher, a heavy right after the whole combo
    const fin = kind === 'heavy' && !claw && !qk && !sz && !fz && !kk && perk(3) && FAMILIES.mastery.finisher[famId()], second = !third && !!fin && p.finT > 0;
    if (second) { mvd = { ...SWORDS.move(p, fin.move), m: prof.heavy.m, stag: prof.heavy.stag, stam: prof.heavy.stam }; clip = 'cast:' + fin.move; }
    if (third) { mvd = { ...SWORDS.move(p, top.move), m: prof.heavy.m, stag: prof.heavy.stag, stam: prof.heavy.stam }; clip = 'cast:' + top.move; }
    if (swid) { const no = SWORDS.veto(p, swid); if (no) { floater(p.x, p.y - 54, no, '#aaa'); return false; } mvd = SWORDS.move(p, swid); clip = 'cast:' + swid; }
    const veto = FK.ask(p, 'veto', kind, mvd, p, KW); if (veto) { floater(p.x, p.y - 54, veto, '#aaa'); return false; }
    if (run) mvd = { ...mvd, ...RU.run, ...RU.run.by[p.wb.kind], by: undefined };
    if (run && perk(2)) mvd = { ...mvd, stag: mvd.stag * FAMILIES.mastery.run.stag, stam: mvd.stam * FAMILIES.mastery.run.stam };
    const short = famKind().short; if (short && ['light', 'heavy', 'dodgeAtk', 'counter'].includes(kind) && !claw && !qk && !sz && !fz && !kk) mvd = { ...mvd, range: (mvd.range || p.wb.range) - short };
    if (!claw && !qk && !sz && !fz && !kk) {
      const S = famStyle(), KD = famKind(), answer = kind === 'counter' || kind === 'dodgeAtk', time = (q) => { mvd = { ...mvd, wu: mvd.wu * q, act: mvd.act * q, rec: mvd.rec * q }; };
      if (answer && S.counterTime) time(S.counterTime);
      if (kind === 'counter' && KD.counter) mvd = { ...mvd, lunge: -KD.counter.back };
      if ((kind === 'light' || kind === 'heavy') && S.wu) mvd = { ...mvd, wu: mvd.wu * S.wu };
      if (kind === 'heavy' && (S.firm || S.heavyRec)) mvd = { ...mvd, armor: !!S.firm || mvd.armor, rec: mvd.rec * (S.heavyRec || 1) };
      if (kind === 'light' && S.finisher && p.combo % set.light.length === set.light.length - 1) mvd = { ...mvd, fin: true };
    }
    const firm = famKind().firm; if (firm && !claw && !qk && !sz && !fz && !kk && (kind === 'heavy' || (kind === 'light' && p.combo % set.light.length === firm.light))) mvd = { ...mvd, armor: true };
    if (kind !== 'fruit' && kind !== 'flame' && kind !== 'gear' && !swid && !second && !third) { const q = (claw || qk || sz || fz || kk ? 1 : (set.tempo || 1) * (famWeapon().tempo || 1) * (kind === 'light' && famKind().flow ? 1 - famKind().flow.step * Math.max(0, (p.flow || 0) - famKind().flow.from) : 1)) * gm('tempo'); mvd.wu *= q; mvd.act *= q; mvd.rec *= q; if (mvd.radius) mvd.radius = Math.round(mvd.radius * (BODY.reach || 1)); }
    if (!able) { floater(p.x, p.y - 50, 'No stamina', '#d88a3a'); return false; }
    if (now4() && ['light', 'heavy', 'dodgeAtk', 'counter'].includes(kind)) mvd.rec *= ST.recMul; // Dexterity: back in control sooner
    const ranged = !claw && !qk && !sz && !fz && !kk && !!prof.ranged && (kind === 'light' || (kind === 'dodgeAtk' && set.gun) || (kind === 'counter' && clip === 'counter' && set.counter.fx === 'shot'));
    if ((ranged || (kind === 'skill' && mvd.kind === 'shot')) && p.reload > 0) { floater(p.x, p.y - 50, 'Reloading…', '#aaa'); return false; }
    if (kind === 'skill' && mvd.kind === 'shot' && !prof.ranged && !mvd.wave) mvd = { ...mvd, kind: 'lunge', lunge: 40 };
    const paid = mvd.stam * (p.haki > 0 ? 1 - HT.flow : 1) * (kind === 'fruit' || claw || qk || sz || fz || kk ? 1 : p.wb.stamMul) * (kind === 'light' ? ST.lightStamMul : 1) * ((now4() && RU.balance.on && !claw && !qk && !sz && !fz && !kk && kind !== 'fruit' && RU.balance.stam[p.wb.kind]) || 1) * (kind === 'fruit' || claw || qk || sz || fz || kk ? 1 : famWeapon().stam || 1) * (kind === 'light' || kind === 'heavy' ? famStyle().stam || 1 : 1) * (kind === 'fruit' || claw || qk || sz || fz || kk ? 1 : famSave());
    if (mvd.stam) spend(paid);
    if (ranged && kind !== 'counter') { // what a shot carries: aim from standing still, a trick star every few shots
      const A = famStyle().aim || famKind().aim; if (A && (p.still || 0) >= A.still) { mvd = { ...mvd, aimed: A }; floater(p.x, p.y - 68, 'AIMED', '#ffd060'); }
      const T = famKind().trick; if (T && (p.shots = (p.shots || 0) + 1) >= (famStyle().trickEvery || T.every)) { p.shots = 0; mvd = { ...mvd, trick: T }; floater(p.x, p.y - 68, 'TRICK STAR', '#bfe8ff'); }
    }
    if (kind === 'heavy' && now4() && !claw && !qk && !sz && !fz && !kk && !second && !third) mvd = { ...mvd, charge: 0, paid };
    if (swid) SWORDS.used(p, swid);
    if (tech && SWORDS.of(p.wb.w.id)) p.tcd = FAMILIES.tech.cd;
    const D = famStyle().draw; if (D && set === ANIMS.SETS.katana && ['light', 'heavy'].includes(kind) && !claw && !qk && !sz && !fz && !kk && p.rest >= D.after) mvd = { ...mvd, draw: D.m };
    if (p.lock && p.lock.alive) p.face = Math.atan2(p.lock.y - p.y, p.lock.x - p.x);
    if (mvd.parts === 'escape') p.dodgedBy = null;
    p.state = 'attack'; p.t = 0; p.move = { ...mvd, uid: ++blowSeq, type: kind, clip, ranged: ranged || mvd.kind === 'shot', fired: false }; p.hitSet = new Set(); p.hitN = 0; p.buffer = null;
    if (kind === 'light' && !['neko:lunge', 'neko:air', 'hyb:leapclaw', 'hyb:air', 'hyb:airx', 'quake:ram', 'quake:drop'].includes(clip) && p.move.lunge) p.move.step = stepOf(p.move); // M1 only takes a small step
    const fam = perk(3) && FAMILIES.mastery.finisher[famId()], since = p.comboT;
    if (kind === 'light' && !['neko:lunge', 'hyb:leapclaw', 'hyb:air', 'hyb:airx', 'quake:ram', 'quake:drop'].includes(clip)) { p.combo++; p.comboT = 0; }
    // a gun has no combo to finish: it is shots fired one soon after another that are counted
    if (second || third) p.volley = 0; else if (kind === 'light') p.volley = since < ((fam && fam.gap) || 0) ? (p.volley || 0) + 1 : 1;
    // the second finisher stays open through the last cut of the combo and `within` seconds after it; anything else closes it
    p.finT = fam && kind === 'light' && (fam.after ? p.volley >= fam.after : p.combo > 0 && p.combo % set.light.length === 0) ? moveTotal(mvd) + fam.within : 0;
    p.mastT = second && top ? moveTotal(mvd) + top.within : 0;
    if (kind !== 'light') p.combo = 0;
    return true;
  }
  // the step of a light attack: a part of its lunge, and hardly anything when somebody already stands in front of you. It is walked softly, and it is over before the blow is
  function stepOf(m) {
    const p = player, S = CFG.lightStep, reach = (m.radius || m.range || p.wb.range) * (m.claw || m.quake || m.sei || m.kit ? 1 : gm('reach')), c = Math.cos(p.face), s = Math.sin(p.face); let gap = 1e9;
    for (const t of targets()) { const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy); if (dx * c + dy * s > d * .7) gap = Math.min(gap, d - t.r); }
    if (gap < reach * S.gap) return m.lunge * S.k * S.near; // already at arm's length: you stay where you are
    return clamp(gap < reach + m.lunge + 4 ? gap - reach * S.sure : 0, m.lunge * S.k, m.lunge * S.max); // just out of reach: only as far as the blow needs
  }
  const stepAt = (m, t) => { const a = m.wu * .4, k = clamp((t - a) / (m.wu + m.act * .75 - a), 0, 1); return m.step * k * k * (3 - 2 * k); };
  function moveTotal(m) { return m.wu + m.act + m.rec; }

  // the part of the arc the weapon has already crossed: hits can't land before the blade gets there
  function swept(m, k, face) { const half = ((m.arc || 100) / 2) * Math.PI / 180, dir = (m.sweep || 0) * (Math.cos(face) < -0.1 ? -1 : 1), w = Math.min(1, 0.3 + k * 0.85) * half * 2; return dir > 0 ? [-half, -half + w] : dir < 0 ? [half - w, half] : [-half, half]; }
  function attackHits(m) {
    const p = player, cx = p.x, cy = p.y - 8, k = (p.t - m.wu) / m.act, n = m.hits || 1, at = Math.min(n - 1, Math.floor(k * n)); if (at !== p.hitN) { p.hitN = at; p.hitSet = new Set(); }
    const reach = (m.radius || m.range || p.wb.range) * (m.fruit ? 1 : gm('reach')), full = !!m.radius || (m.arc || 0) >= 330, [lo, hi] = full ? [0, 0] : swept({ ...m, arc: m.arc || p.wb.prof.arc }, n > 1 ? 1 : k, p.face);
    if ((m.type === 'heavy' || m.quake) && !m.none && !m.envd) { m.envd = 1; shakeWorld(p.x + Math.cos(p.face) * reach * .5, p.y + Math.sin(p.face) * reach * .5, 0, reach * .75, m.quake && m.fx > 1 ? 1 + (qPower() ? 1 : 0) : 1); }
    for (const t of targets()) {
      if (p.hitSet.has(t)) continue;
      const dx = t.x - cx, dy = (t.y - 8) - cy, d = Math.hypot(dx, dy);
      if (d > reach + t.r) continue;
      if (!full) { let a = Math.atan2(dy, dx) - p.face; a = Math.atan2(Math.sin(a), Math.cos(a)); const pad = Math.atan2(t.r, Math.max(6, d)); if (a < lo - pad || a > hi + pad) continue; }
      p.hitSet.add(t); damageTarget(t, m, Math.atan2(dy, dx));
    }
  }
  function damageTarget(t, m, ang, fromProjectile) {
    if (t.evD > 0) { if (!(t.evN > performance.now() - 300)) floater(t.x, t.y - 60, 'dodged', '#9ad0ff'); t.evN = performance.now(); return; }
    const p = player, melee = !m.fruit && !m.ranged && !fromProjectile; let mul = m.m * bm('atk') / (m.fruit ? 1 : m.hits > 1 ? m.hits * 0.86 : 1); let riposte = false; if (ablaze()) mul *= SEI.full.flame.damage; if (melee) mul *= (BODY.melee || 1) * (isFull() ? FUL.body.melee : isDrg() ? DRG.body.melee : (COMBAT.FRUITS[p.fruit] || {}).melee || 1);
    mul *= FK.ask(p, 'deal', t, m, p, KW) ?? 1;
    if (now4() ? (t.ripMove ? t.ripMove === m : t.state === 'parried') : t.state === 'parried') { mul *= ST.critMul; riposte = true; t.ripMove = m; } // one parry, one blow that is critical
    if (m.type === 'king' && t.kinged) floater(t.x, t.y - 84, 'unshaken', '#ff93a4');
    const qke = m.quake || m.fruit === 'gura', before = t.state; if (qke && m.type === 'heavy') mul *= GURA.resonance.heavy; if (m.type === 'heavy') mul *= ST.heavyMul; if (m.type === 'skill') mul *= ST.skillMul;
    const edge = famEdge(t, m, riposte); mul *= edge.m;
    if (m.type === 'counter' && now4()) mul *= 1 + HT.counterDmg; // Observation: Opening
    let dmg = Math.round((m.atk || (m.fruit || m.kit || p.gear ? p.wb.old : p.wb.atk)) * mul * (p.hone > 0 ? 1.1 : 1) * (p.haki > 0 ? HK.dmg + HT.hardDmg : 1) * (1 + HT.dmg + (melee ? HT.coat : 0)) * (t.state === 'windup' ? 1 + HT.punish : 1));
    if (p.wb.w.lifeOnHit && p.hp > 0 && !m.fruit && m.type !== 'king') p.hp = Math.min(p.maxHp, p.hp + p.wb.w.lifeOnHit);
    if (t.def && !(p.haki > 0) && !m.pure) dmg = Math.max(1, Math.round(dmg * (100 / (100 + t.def.defense * (1 - Math.max(m.pierce || 0, edge.pierce))))));
    if (TRIAL.q && t.def && (t.def.still || t.def.lesson) && !lessonHit(t, m)) return;
    if (t.def && t.def.faces) { const n = Math.min(3, Math.floor((1 - t.hp / t.maxHp) * 4 + 1e-6)), want = t.def.faces[n]; if (p.gear !== want) { dmg = Math.max(1, Math.round(dmg * U5.faces)); if (!(t.sayT > performance.now())) { t.sayT = performance.now() + 700; floater(t.x, t.y - 84, 'only ' + GEARBY[want].short, GEARBY[want].color, true); } } dmg = Math.min(dmg, Math.max(1, Math.ceil(t.hp - t.maxHp * (1 - (n + 1) / 4)))); } // one face at a time
    if (t.def && t.def.seen && m.fruit) { const c = p.move && p.move.clip, mv = p.move; if (mv && t.sawM !== mv) { t.dull = t.saw === c; t.saw = c; t.sawM = mv; } if (t.dull) { dmg = Math.max(1, Math.round(dmg * U5.seen)); if (!(t.sayT > performance.now())) { t.sayT = performance.now() + 900; floater(t.x, t.y - 84, 'he has seen it already', '#9ab0c8'); } } } if (t.def && t.def.lesson && Object.keys(TRIAL.used || {}).length < 4) dmg = Math.min(dmg, Math.max(0, Math.floor(t.hp - 1)));
    if (t.def && t.def.guard && !['stagger', 'recover', 'parried'].includes(t.state) && !(HT.inner && p.haki > 0 && m.type === 'heavy')) { dmg = Math.max(1, Math.round(dmg * (m.breaks || edge.breaks ? Math.max(.7, t.def.guard) : t.def.guard))); floater(t.x, t.y - 78, m.breaks ? 'GUARD SMASHED' : 'on guard', m.breaks ? '#ff93a4' : '#9ab0c8'); } trialHit(t, m);
    const cap = riposte ? 1 : blowCap(t, m); if (cap < 1) { if (t.capM !== (m.uid || m)) { t.capM = m.uid || m; t.capD = t.capR = 0; } t.capR += dmg; dmg = Math.min(dmg, Math.max(1, Math.round(softened(m, t.capR, Math.round(t.maxHp * cap))) - t.capD)); t.capD += dmg; } // all the hits of one blow count together
    let stag = m.stag * edge.stag * (SP.mods.stagger || 1) * (p.haki > 0 ? 1 + HT.hardStag : 1) * (riposte ? 2 : 1) * (qke ? GURA.resonance.stagger * (masteryLv('gura') >= 7 ? 1.12 : 1) * (m.quake ? GURA.charge.stagger[qLv()] : 1) : 1);
    if (t.def && t.state === 'guard') [dmg, stag] = FOEAI.guarded(t, edge.breaks ? { ...m, breaks: true } : m, dmg, stag, riposte || !weaponBlow(m) || !!fromProjectile || m.type === 'king');
    if (now4()) stag *= ST.stagMul; // Strength
    if (t.def && committed(t) && !(t.atk && t.atk.tag === 'heal') && weaponBlow(m) && (m.type === 'light' || m.type === 'dodgeAtk')) stag = 0; // a light blow does not stop what an enemy has committed to: get out of the way, or break it with a heavy one. A treatment can always be broken
    if (t.def && t.def.figure) { const q = MINDOF(t).soften(t, m, dmg, stag, fromProjectile); if (!q) return; [dmg, stag] = q; } // a body of light: see admiral.js
    t.flash = 0.12; hitStop = Math.max(hitStop, CFG.hitStop * (m.type === 'heavy' || riposte ? 1.8 : 1)); shake = Math.max(shake, m.type === 'heavy' || riposte ? 3 : 1.5); // the greatest blow of this moment counts: a giant foot shakes the ground also when somebody is under it
    if (m.claw) { BG.clawHit(t, ang, m.fang ? 'bite' : m.big ? 'big' : ''); if (m.hyb && p2king() && m.big) kingSpark(t); addMom(m.type === 'light' && p.combo >= 4 ? CAT.momentum.combo : CAT.momentum.hit); if (t.kind !== 'dummy') train('neko', 1); }
    if (m.quake) quakeHit(t, ang, m); if (m.sei) seiHit(t, ang, m, stag);
    spark(t.x, t.y - 22, riposte ? '#ffd060' : '#fff4c8', riposte ? 16 : 9);
    floater(t.x + (Math.random() * 10 - 5), t.y - 52, dmg, riposte ? '#ffd060' : '#ffffff', riposte);
    SFX.hit();
    if (riposte) { floater(t.x, t.y - 66, 'RIPOSTE', '#ffd060', true); if (done.has('parry') === false && p.parryDone) complete('parry'); }
    if (m.type === 'light' && p.combo >= 3) complete('combo');
    if (m.type === 'heavy') complete('heavy');
    if (m.type === 'skill') complete('skill'); if (m.fruit) { complete('power'); if (t.kind !== 'dummy') train(m.fruit, m.hits > 3 || m.zone ? 1 : 3); if (m.drain) p.hp = Math.min(p.maxHp, p.hp + dmg * m.drain); }
    const own = FK.ask(p, 'hit', t, m, ang, dmg, KW); if (m.kit && t.kind !== 'dummy') train(p.fruit, 1);
    if (t.kind === 'dummy') { t.shake = 0.25; t.dps.push([performance.now(), dmg]); return; }
    let kb = (m.knock || p.wb.prof.knock || 20) * (m.type === 'heavy' ? 1.5 : 1) * edge.push;
    if (!keeps()) { const st = own || edge.st || statusOf(m); askKeeper({ k: 'hit', i: t.id, d: dmg, s: stag, b: kb, a: ang, r: riposte ? 1 : 0, st }); t.hp = Math.max(1, t.hp - dmg); if (riposte) riposted(t); return; }
    if (HT.coat && melee && m.type !== 'king' && !(t.ks > performance.now())) { t.ks = performance.now() + 250; kingSpark(t); }
    if (p.haki > 0 && m.type !== 'king') kb *= 1 + HT.push;
    tell({ k: 'hurt', i: t.id, d: dmg });
    applyHit(t, dmg, stag, kb, ang, 0, own || edge.st || statusOf(m)); if (riposte) riposted(t); if (qke && before === 'windup' && t.alive && t.state === 'stagger') { addCharge(GURA.charge.stop); floater(t.x, t.y - 78, 'INTERRUPTED', '#bfe0ff', true); }
  }
  // the enemy's side of a hit: only the machine that runs the enemies of this place (you alone, or its keeper) does this
  // what an ability leaves on an enemy (pull goes toward the point it was cast on)
  function statusOf(m) { const st = m.st ? { ...m.st } : null; if (st && st.pull) { st.px = Math.round(m.px ?? player.x); st.py = Math.round(m.py ?? player.y); } const f = flameState(), D = ablaze() && SEI.full.flame, out = D ? { ...st, burn: Math.max(D.burn, st && st.burn || 0), time: Math.max(D.burnTime, st && st.time || 0) } : !st && !m.fruit && f && f.burn && !m.ranged ? { burn: f.burn, time: 2 } : st; return m.type === 'king' ? { ...out, king: HT.shake ? 2 : 1, ...(HT.dread ? { slow: .55, time: 1 + HT.dread } : {}) } : out; }
  function applyStatus(t, st, by) {
    if (!st) return; const big = t.def.weak ? 1 : 0.55; // captains shake it off sooner
    if (st.burn) { t.burnD = Math.max(t.burnT > 0 ? t.burnD : 0, st.burn); t.burnT = Math.max(t.burnT, st.time || 2); t.burnBy = by; }
    if (st.slow) { t.slowT = Math.max(t.slowT, st.time || 1); t.slowK = st.slow; }
    if (st.pull) { const a = Math.atan2(st.py - t.y, st.px - t.x), d = Math.hypot(st.px - t.x, st.py - t.y); if (d > 8) { t.vx += Math.cos(a) * st.pull * 2; t.vy += Math.sin(a) * st.pull * 2; } }
    if (st.stun && t.state !== 'parried') { t.state = 'stagger'; t.t = 0; t.atk = null; t.stunFor = st.stun * big; if (st.ice) t.iceT = st.stun * big; }
    if (st.k && t.state !== 'parried') FK.mark(t, st, by);
  }
  function applyHit(t, dmg, stag, kb, ang, by, st) {
    if (t.sh && !t.sh.done) { stag = kb = 0; st = null; dmg = Math.min(dmg, Math.max(0, t.hp - 1)); if (!t.def.figure) { const T = t.tally = t.tally || {}; T[by] = (T[by] || 0) + dmg; t.hp -= dmg; return; } } // between two places nobody falls
    if (st && st.king && (t.def.boss || t.def.chief)) { if (t.kinged) stag = 0; else if (t.state !== 'stagger' && t.state !== 'parried') { t.kinged = true; t.reel = st.king > 1; } } // the Supreme King's shakes a boss once a fight
    if (t.def.figure) { if (st && FK.onLight(st.k)) FK.mark(t, st, by); return MINDOF(t).hit(t, dmg, stag, kb, ang, by, FK.forFigure(st)); } // a status with `light` (poison) stays on the body of light too
    const T = t.tally = t.tally || {}; T[by] = (T[by] || 0) + Math.min(dmg, Math.max(0, t.hp)); t.hp -= dmg; FOEAI.hurt(t, by, stag); t.flinch = 0.16; t.flinchA = ang; applyStatus(t, st, by);
    if (by !== t.tg && (t.state === 'idle' || Math.random() < COMBAT.ONLINE.aggroOnHit)) { t.tg = by; t.tgT = 0; } t.sore = t.def.detect ? MIND.sore : 0; // whoever was at peace turns to the one who hurt them (not who notices nobody at all, like the Hanging Drum)
    kb /= t.def.mass || 1; t.vx += Math.cos(ang) * kb * 3; t.vy += Math.sin(ang) * kb * 3;
    if (t.state !== 'parried' && !(t.steady > 0 && now4())) { t.poise -= stag; t.poiseT = 0; }
    if (t.hp <= 0) return killEnemy(t);
    if (t.poise <= 0 && t.state !== 'parried') { if (t.iceT <= 0 && !(t.holdT > 0)) { t.state = 'stagger'; t.t = 0; t.stunFor = t.reel ? 2.2 : braced(t.def) ? RU.brace.stun : 1; steady(t); } t.reel = false; t.poise = t.def.poise; t.atk = null; floater(t.x, t.y - 64, 'STAGGER', '#ffb060'); tell({ k: 'say', i: t.id, t: 'STAGGER', c: '#ffb060' }); }
    else if (t.state === 'idle' || t.state === 'chase') { t.state = 'chase'; }
  }
  // each pirate's own bounty for an enemy: all of it for whoever hurt it the most, for the others the part they earned next to that
  const bountyOf = (t) => { const T = t.tally || {}, top = Math.max(0, ...Object.values(T)); return top > 0 && t.def.bounty ? Object.entries(T).map(([id, v]) => [+id, Math.round(t.def.bounty * v / top / 1000) * 1000]) : []; };
  function killEnemy(t, mine) {
    const B = keeps() ? bountyOf(t) : null; if (B) mine = !NET.online && !B.length ? t.def.bounty || 0 : (B.find((q) => !q[0]) || [0, 0])[1];
    if (B) tell({ k: 'kill', i: t.id, x: Math.round(t.x), y: Math.round(t.y), b: B.map(([id, v]) => [wire(id), v]) });
    t.alive = false; t.state = 'dead'; t.deadT = 0; t.hp = 0; SFX.felled();
    if (t.kind === 'brute') { banner('VICTORY!', 'gold'); complete('brute'); } trialKill(t);
    countFor(t.kind);
    if (t.def.bounty && mine > 0) addBounty(mine);
    const loot = ITEMS.roll(t.def.loot); if (loot.coins || loot.items.length) pickups.push({ x: t.x, y: t.y + 2, items: loot.items, coins: Math.round(loot.coins * ST.coinMul), drop: true, fromEnemy: true });
    spark(t.x, t.y - 20, '#c8a060', 24, 110);
    if (player.lock === t) player.lock = null;
  }
  function fireProjectile(m) {
    const p = player, r = p.wb.prof.ranged || { speed: 420, dist: 240, reload: 1 }, a = p.face, tip = 12 * p.scale;
    const sx = p.x + Math.cos(a) * tip, sy = p.y - 22 * p.scale + Math.sin(a) * 6, look = m.wave ? 'crescent' : p.wb.w.kind;
    projectiles.push({ x: sx, y: sy, vx: Math.cos(a) * r.speed, vy: Math.sin(a) * r.speed, left: m.wave ? 170 : r.dist, m, pierce: m.kind === 'shot', hit: new Set(), kind: look, size: m.wave ? 10 : 0 });
    if (!m.wave) p.reload = r.reload * (famStyle().reload || 1) * (now4() ? ST.recMul : 1); if (m.wave) SFX.heavy(); else SFX.shot(); spark(sx + Math.cos(a) * 6, sy, '#ffd060', 6, 40); shake = 1.5; p.vx -= Math.cos(a) * 30; p.vy -= Math.sin(a) * 30; // recoil
    tell({ k: 'shot', x: Math.round(sx), y: Math.round(sy), a, v: r.speed, d: m.wave ? 170 : r.dist, w: look });
  }

  // player takes a hit from an enemy attack
  function hitPlayer(e, dmg, poiseDmg) {
    const p = player;
    const res = hitPlayerInner(e, dmg, poiseDmg);
    if (res === 'hit' && e.def && e.def.poison && p.poisonImm <= 0 && p.state !== 'dead') { if (p.poison <= 0) floater(p.x, p.y - 66, 'POISONED', '#8ae07a', true); p.poison = e.def.poison * (1 - ST.poisonRes) * lasting('venom'); }
    return res;
  }
  function hitPlayerInner(e, dmg, poiseDmg) {
    const p = player;
    if (p.state === 'dead') return 'none';
    if (p.state === 'dodge' && p.t >= CFG.iframeStart && p.t <= (CFG.iframeEnd + HT.iframes) * (ST.band.id === 'over' ? 0.5 : 1) * gm('iframes')) { if (p.dodgedBy !== e) { floater(p.x, p.y - 54, 'dodged', '#9ad0ff'); p.counterT = COMBAT.EXTRA.counterTime + HT.counter; sharpen('KEEN EDGE'); trialDodge(); if (p.gear === 'gear5') nPoint(1); addMom(CAT.momentum.dodge); addRes(SEI.resolve.dodge); } p.dodgedBy = e; return 'dodged'; }
    if (p.state === 'attack' && p.move && p.move.parts === 'escape' && p.t >= p.move.rig.i0 && p.t <= p.move.rig.i1) { if (p.dodgedBy !== e) { floater(p.x, p.y - 60, 'dodged', '#f0a060'); p.counterT = COMBAT.EXTRA.counterTime; } p.dodgedBy = e; return 'dodged'; }
    if (p.state === 'attack' && p.move && p.move.ward && p.t >= p.move.wu && p.t <= p.move.wu + p.move.act && p.invuln <= 0) { if (e.atk && (e.atk.name === 'slam' || e.atk.name === 'crush')) floater(p.x, p.y - 60, 'too heavy', '#c8a0a0'); else { wardHit(e); return 'dodged'; } }
    if (p.invuln > 0) return 'none';
    if (HT.future && !(p.futureCd > 0)) { p.futureCd = HT.future; p.invuln = .3; floater(p.x, p.y - 60, 'foreseen', '#9ad0ff'); return 'dodged'; }
    const kh = FK.ask(p, 'hurt', e, dmg, poiseDmg, p, KW); if (typeof kh === 'string') return kh; if (kh) { dmg = kh.dmg; poiseDmg = kh.poise; }
    const FR = COMBAT.FRUITS[p.fruit]; if (FR && FR.slip && Math.random() < FR.slip) { floater(p.x, p.y - 54, 'passes through', FR.color); spark(p.x, p.y - 22, FR.color, 14); p.invuln = 0.2; return 'none'; }
    const slip = bmax('slip'); if (slip && Math.random() < slip) { floater(p.x, p.y - 54, 'missed', FR ? FR.color : '#fff'); p.invuln = 0.15; return 'none'; }
    if (FR && FR.take) dmg *= FR.take; dmg *= bm('take') * (famWeapon().take || 1); if (isDrg() || isFull()) { const Q = (isFull() ? FUL : DRG).scales; if (poiseDmg <= p.poise * ST.staggerTh) dmg *= Q.take; poiseDmg *= Q.hold; } p.calmT = 0; // Dragon Scales
    if (p.haki > 0) dmg *= 1 - HT.tough;
    const facing = angDiff(Math.atan2(e.y - p.y, e.x - p.x), p.face) < (CFG.blockArc / 2) * Math.PI / 180;
    const open = !!e.atk && e.atk.name === 'crush'; // nothing stops this one: get out of the way
    if (p.parryT > 0 && facing && p.state !== 'attack' && !open && !(e.atk && e.atk.tag === 'shot')) {
      e.ripMove = null; p.parried = true; p.parryDone = true; sharpen('KEEN EDGE'); p.counterT = COMBAT.EXTRA.counterTime + HT.counter + 0.4; e.state = 'parried'; e.t = 0; e.atk = null; e.mine = 0.5; if (!keeps()) askKeeper({ k: 'parry', i: e.id }); SFX.parry(); hitStop = 0.12; shake = 2; addRes(SEI.resolve.parry);
      spark((p.x + e.x) / 2, p.y - 24, '#ffffff', 18, 120); floater(e.x, e.y - 64, 'PARRIED', '#ffffff', true); return 'parry';
    }
    if (p.blocking && facing && p.st > 0 && p.gear === 'gear5' && e.atk && e.atk.name === 'swing' && rubberAt(p.x, p.y)) { // on rubber ground a normal blow comes back to whoever sent it. Heavy ones do not
      p.st = Math.max(0, p.st - dmg * N5.env.back); p.stUsedT = 0; if (p.st <= 0) p.exhausted = true; e.ripMove = null; e.state = 'parried'; e.t = 0; e.atk = null; e.mine = .5; if (!keeps()) askKeeper({ k: 'parry', i: e.id }); BG.boing(p.x, p.y, 1); BG.toon(e, 'spring', 1); floater(e.x, e.y - 64, 'BOING!', '#e0c8ff', true); hitStop = .08; ripple(p.x, p.y); nPoint(2); return 'parry'; }
    if (p.blocking && facing && p.st > 0 && !open) {
      const taken = Math.round(dmg * (1 - CFG.blockReduce) * (100 / (100 + p.def)));
      const G = RU.guard, hard = now4() && e.atk && e.atk.name === 'slam'; p.hp -= taken; p.st -= dmg * CFG.blockStaminaPerDmg * ST.blockMul * gm('block') * (HT.wall && p.haki > 0 ? .5 : 1) * (now4() ? (G.stability[p.wb.kind] || 1) * (hard ? G.heavy : 1) * (famStyle().guard || 1) * (famKind().guard || 1) : 1); p.stUsedT = 0; SFX.block(); spark(p.x + Math.cos(p.face) * 10, p.y - 24, '#c8d8ff', 8, 60);
      floater(p.x, p.y - 54, taken, '#c8c8c8'); complete('block'); if (isSei() && !(performance.now() < p.rsH)) { p.rsH = performance.now() + 900; addRes(SEI.resolve.block); if (seiOn()) (isFull() ? AZURE : isDrg() ? DRAGON : SEIRYU).play(isFull() || isDrg() ? 'plate' : 'guard'); }
      const a = Math.atan2(p.y - e.y, p.x - e.x); p.vx += Math.cos(a) * 60; p.vy += Math.sin(a) * 60;
      if (p.st > 0 && p.st < p.maxSt * RU.guardLow && now4()) { floater(p.x, p.y - 68, 'guard failing', '#d88a3a'); tone(150, .14, 'sawtooth', .05, -40); }
      if (p.st <= 0) { p.st = 0; p.exhausted = true; p.state = 'stagger'; p.t = 0; p.stunFor = CFG.guardBreakStun; p.blocking = false; p.broken = now4(); floater(p.x, p.y - 66, 'GUARD BROKEN', '#d8644e', true); SFX.hurt(); }
      if (p.hp <= 0) die();
      return 'block';
    }
    const taken = Math.round(dmg * (100 / (100 + p.def)));
    p.hp -= taken; SFX.hurt(); shake = Math.max(shake, 3); hitStop = Math.max(hitStop, CFG.hitStop); p.flash = 0.15; p.invuln = CFG.invulnAfterHit;
    floater(p.x, p.y - 54, taken, '#ff7a6a', true); spark(p.x, p.y - 22, '#ff6a5a', 10);
    if (TRIAL.q === 'nika5' && !TRIAL.woke && p.hp <= p.maxHp * U5.wake) { p.hp = Math.max(1, p.hp); wakeUp(); return 'hit'; }
    if (p.hp <= 0) { die(); return 'hit'; }
    if (isCat() && taken >= p.maxHp * CAT.momentum.hurtAt) addMom(-CAT.momentum.hurt, 'momentum lost'); else if (isCat() && p.state === 'attack') addMom(-CAT.momentum.stop, 'interrupted');
    if (isQuake() && taken >= p.maxHp * GURA.charge.hurtAt) addCharge(-GURA.charge.hurt, 'charge lost');
    p.jolt = performance.now(); const armored = p.state === 'attack' && p.move && ((HT.fullbody && p.haki > 0 && poiseDmg < p.poise * 3) || (p.move.armor && poiseDmg < p.poise * 3) || (p.move.armorT && p.t >= p.move.armorT[0] && p.t <= p.move.armorT[1] && poiseDmg < armorOf(p)) || (p.gear === 'bounceman' && poiseDmg <= p.poise * gm('steady'))); // Bounceman: light hits bounce off while he attacks, heavy ones still stop him
    if (isSei()) seiHurt(taken, armored, e); if (isFull()) { AZURE.play('plate'); szPuff(p.x + (e.x > p.x ? 9 : -9), p.y - 22 - p.z, SZB.dscale, Math.atan2(e.y - p.y, e.x - p.x)); } else if (isDrg()) { DRAGON.play('plate'); szPuff(p.x + (e.x > p.x ? 5 : -5) * p.scale, p.y - 26 * p.scale, SZB.dscale, Math.atan2(e.y - p.y, e.x - p.x)); }
    if (!armored) {
      if (p.state === 'useItem' && !p.use.applied) floater(p.x, p.y - 66, 'interrupted', '#d8a060');
      p.flow = 0; p.fist = 0; p.nHard = poiseDmg >= 50; p.state = poiseDmg > p.poise * ST.staggerTh ? 'stagger' : 'hurt'; p.t = 0; if (p.gear === 'gear5') { tone(90, .3, 'triangle', .1, 300); } p.stunFor = (p.state === 'stagger' ? CFG.staggerTime : CFG.hurtTime) * gm('stun'); if (isSei()) seiFall(p.state); p.move = null; p.blocking = false;
      const a = Math.atan2(p.y - e.y, p.x - e.x); p.vx = Math.cos(a) * 110 * gm('push'); p.vy = Math.sin(a) * 110 * gm('push');
    }
    return 'hit';
  }
  function die() {
    const p = player; FK.ask(p, 'reset', p, KW); p.hp = 0; p.state = 'dead'; p.t = 0; p.lock = null; p.poison = 0; p.buffs = {}; if (!['hybrid', 'dragon'].includes(p.form)) p.form = null; p.healing = null; gearOff(); p.gear = null; p.rs = p.hm = 0; SFX.die(); ADMIRAL.fell(); ENFORCER.fell(); HAKUBA.fell();
    // equipment and items are always kept; currency loss is configurable for the future death penalty
    if (ITEMS.CURRENCY.deathLoss > 0) { inv.coins = Math.floor(inv.coins * (1 - ITEMS.CURRENCY.deathLoss)); save(); } banner('DEFEATED', 'red', CFG.respawnTime * 1000);
  }
  function toSpawn() { player.safe = null; if (BF.running) return pullIn(player); const k = NET.online ? NET.id % 5 : 0; player.x = spawnPoint.x + [0, 22, -4, 26, -22][k]; player.y = spawnPoint.y + [0, 6, 24, 28, 14][k]; } // friends do not land on top of each other
  const pullIn = (p) => { const k = NET.online ? NET.id % 5 : 0, s = PLACE.arena.players[k]; p.x = s.x; p.y = s.y; p.vx = p.vy = 0; p.safe = null; }; // to your place in the arena
  function respawn(rest) {
    const p = player; p.fe = 100; p.feOut = 0; if (!rest) p.fire = p.fireCd = p.kaenAt = 0; if (!rest && p.form) { p.form = null; p.formCd = 0; p.hf = 0; applyStats(); } p.hp = p.maxHp; p.st = p.maxSt; p.exhausted = false; if (rest) refillTonics(); p.poison = 0; p.state = 'move'; p.t = 0; p.vx = p.vy = 0; p.invuln = 1; p.heat = 100; p.gearCd = 0; if (!rest) { p.form = null; p.formCd = 0; p.hf = 0; } if (rest) p.fcd = [0, 0, 0];
    if (!rest) { toSpawn(); if (PLACE.ship) { toast('You wake up in the infirmary of the ship. Somebody has carried you down.'); travel('ship-mid', 'sickbed'); } }
    if (BF.running) return; // the fight goes on: only the third fall of the crew ends it (admiral.js)
    if (NET.online) { if (rest) askKeeper({ k: 'rest' }); return; } // friends may still be fighting: whoever runs the enemies here decides when they return
    for (const o of BREAKS) if (o.gone) o.gone = 1; if (ENCOUNTER.on) ENCOUNTER.reset(); spawnAll(); projectiles.length = 0; for (let i = pickups.length - 1; i >= 0; i--) if (pickups[i].fromEnemy) pickups.splice(i, 1);
  }

  // the technique key: a fruit with its own way of fighting puts the weapon in your hand and takes it back
  function kitKey() { const p = player, K = FK.of(p); if (!K || !K.attack || !IN.pressed('tech') || p.state === 'dead') return; p.claw = p.claw !== 0 ? 0 : 1; floater(p.x, p.y - 66, p.claw ? (K.style || COMBAT.FRUITS[p.fruit].name).toUpperCase() : p.wb.w.name, COMBAT.FRUITS[p.fruit].color, true); save(); renderPrompts(); }
  // =============== PLAYER UPDATE (state machine) ===============
  function updatePlayer(dt) {
    if (player.ride != null && rideTick(dt)) return;
    const p = player; p.t += dt; p.comboT += dt; p.finT = Math.max(0, (p.finT || 0) - dt); p.mastT = Math.max(0, (p.mastT || 0) - dt); p.stUsedT += dt; p.invuln = Math.max(0, p.invuln - dt); p.parryT = Math.max(0, p.parryT - dt); p.reload = Math.max(0, p.reload - dt); p.flash = Math.max(0, p.flash - dt);
    p.tcd = Math.max(0, (p.tcd || 0) - dt); { const w = IN.move(); p.still = w.x || w.y || p.state === 'dodge' ? 0 : (p.still || 0) + dt; } p.keen = Math.max(0, (p.keen || 0) - dt); if ((p.flowT = Math.max(0, (p.flowT || 0) - dt)) <= 0) p.flow = 0; p.rest = p.state === 'attack' ? 0 : (p.rest || 0) + dt; // rest = seconds since you last attacked
    if (p.haki > 0 && famWeapon().hakiDrain) p.haki = Math.max(0, p.haki - dt * (famWeapon().hakiDrain - 1));
    catTick(dt); quakeTick(dt); seiTick(dt); flightTick(dt); kitKey(); FK.ask(p, 'tick', p, dt, KW); if (FK.ask(p, 'air', p, dt, KW)) { /* the fruit looks after its own height */ } else if (isFull()) { /* height is in flightTick */ } else if (isSei() && !p.zPad) { BOUND.air(p, dt, true, seiBody().leap, { bounce: seiLand }); p.ghost = p.z > 10; } else if (isQuake() && !p.zPad) { BOUND.air(p, dt, true, GURA.resonance.leap, { bounce: quakeLand }); p.ghost = p.z > 10; } else if (isCat() && !p.zPad && !p.gear) { BOUND.air(p, dt, true, leapOf(), { bounce: catLand }); p.ghost = p.z > 10 || (p.state === 'attack' && p.ghost); } else if (p.gear === 'gear5' || p.zPad) BOUND.air(p, dt, true, { ...N5.air, bounces: nBounces() }, { bounce: nikaLand }); else BOUND.air(p, dt, p.gear === 'bounceman', GEARBY.bounceman.air, BG); nikaTick(dt); if (p.gear === 'bounceman') { const mv = p.state === 'move' && Math.hypot(p.vx, p.vy) > 8, per = mv ? (p.sprinting ? .5 : .46) : BOUND.BEAT, h0 = p.hopT || 0; p.hopT = h0 + dt; if (p.state === 'move' && !(p.z > 0) && Math.floor(p.hopT / per) !== Math.floor(h0 / per)) { tone(mv ? 74 : 60, .1, 'sine', mv ? .09 : .028, 34); if (mv) { noise(.07, .06, 170); STEAM.dust(p.x, p.y, 2, .5); } } }
    if (p.comboT > CFG.comboReset && p.state !== 'attack') p.combo = 0;
    // buffered inputs
    wheelTick();
    if (p.buffer && (p.buffer.age = (p.buffer.age || 0) + dt) > CFG.inputBuffer + 1e-6) p.buffer = null; // a button waits in the time of the game: the pause of a strong hit does not eat what was pressed just before it
    for (const a of ['light', 'heavy', 'skill', 'skill2', 'styletech', 'dodge', 'heal', 'fruit1', 'fruit2', 'fruit3', 'flame']) if (IN.pressed(a) && !(WHEEL.open && /fruit/.test(a))) { const i = a.startsWith('fruit') ? +a[5] - 1 : -1; if (i >= 0 && holdable(i)) { p.fcharge = { i, t: 0 }; continue; } if (i >= 0) p.fheld = p.fcharge = null; p.buffer = { a, t: performance.now() }; }
    if (p.fcharge) { const c = p.fcharge, a = 'fruit' + (c.i + 1); c.t += dt; if (c.t >= HOLD || !IN.down(a)) { p.fheld = c.t >= HOLD; p.fcharge = null; p.buffer = { a, t: performance.now() }; } } // a key with a second technique: a tap (on release) or a hold
    const take = (a) => { if (p.buffer && p.buffer.a === a) { p.buffer = null; return true; } return false; };
    // statuses
    p.poisonImm = Math.max(0, p.poisonImm - dt); p.stamBuff = Math.max(0, p.stamBuff - dt); p.hone = Math.max(0, p.hone - dt);
    for (const k in p.cds) p.cds[k] = Math.max(0, p.cds[k] - dt);
    if (p.poison > 0 && p.state !== 'dead') { p.poison -= dt; p.hp -= 4 * (1 - ST.poisonRes) * dt; if (p.hp <= 0) die(); }
    if (IN.pressed('quickNext')) { p.quick = (p.quick + 1) % 4; renderEquip(); save(); }
    for (let i = 0; i < 4; i++) if (IN.pressed('quick' + (i + 1))) { p.quick = i; renderEquip(); p.buffer = { a: 'heal', t: performance.now() }; }
    bodyTick(dt); p.hakiCd = Math.max(0, p.hakiCd - dt); p.kingCd = Math.max(0, (p.kingCd || 0) - dt); p.futureCd = Math.max(0, (p.futureCd || 0) - dt); p.haki = Math.max(0, p.haki - dt);
    if (p.haki > 0 && Math.random() < 0.2) particles.push({ x: p.x + Math.random() * 14 - 7, y: p.y - Math.random() * 40, vx: 0, vy: -25, life: 0.4, t: 0, c: '#2a1a4a' });
    if (IN.pressed('haki') && p.state !== 'dead') useHaki();
    // block / parry input
    if (IN.pressed('block') && ['move', 'attack'].includes(p.state)) { p.parryT = p.state === 'move' ? CFG.parryWindow + (SP.mods.parry || 0) + (famStyle().parry || 0) + HT.parry : 0; p.parried = false; p.blockHeldStart = performance.now(); }
    // lock-on
    if (IN.pressed('lock')) toggleLock();
    if (p.lock && (!p.lock.alive || Math.hypot(p.lock.x - p.x, p.lock.y - p.y) > CFG.lockBreak)) p.lock = null;
    if (p.lock) { if (IN.pressed('targetNext')) switchTarget(1); if (IN.pressed('targetPrev')) switchTarget(-1); }
    else if (p.state === 'move') { if (IN.pressed('cycleNext')) cycleWeapon(1); if (IN.pressed('cyclePrev')) cycleWeapon(-1); }
    if (p.lock && ['move'].includes(p.state)) p.face = Math.atan2(p.lock.y - p.y, p.lock.x - p.x);

    // stamina regen
    if (p.stUsedT > (winded() ? RU.exhaustedDelay : CFG.regenDelay) && !p.sprinting && p.state !== 'dodge' && p.state !== 'attack') { p.st = Math.min(p.maxSt, p.st + p.regen * gm('regen') * lasting('stRegen') * dt * (p.blocking ? 0.4 : 1) * (p.stamBuff > 0 ? 1.5 : 1)); }
    if (p.exhausted && p.st >= p.maxSt * CFG.exhaustedRecover) p.exhausted = false;

    if (p.state !== 'attack') p.ghost = p.vault = false; switch (p.state) {
      case 'move': {
        p.blocking = IN.down('block') && p.st > 0 && !p.swim && !(isFull() && p.z > 0);
        // tap-release with nothing to parry = whiff
        if (IN.released('block') && !p.parried && !(isFull() && (p.z > 0 || p.landT < .4)) && (performance.now() - p.blockHeldStart) / 1000 < CFG.tapTime) { p.state = 'parryWhiff'; p.t = 0; p.blocking = false; SFX.whiff(); break; }
        steer(dt, p.blocking ? CFG.blockSpeedMul : 1, !p.blocking);
        if (p.swim && (take('dodge') || take('heal'))) break;
        if (isFull()) { if (take('dodge')) { startDodge(); break; } take('skill'); }
        if (take('dodge')) { if (FK.ask(p, 'dodge', p, KW)) break; if (p.gear === 'bounceman' && p.z > 2) airDash(); else if (p.gear === 'gear5' && (p.sprinting || p.z > 2)) jump5(); else if (leaper() && p.sprinting) { if (!(p.z > 2)) catLeap(); } else if (!(leaper() && p.z > 2)) startDodge(); break; } if (IN.pressed('jump') && (p.gear === 'gear5' || leaper())) { if (leaper()) catLeap(); else jump5(); break; }
        if (take('light')) { if (startMove(p.counterT > 0 ? 'counter' : now4() && p.sprinting && plain() ? 'run' : 'light')) SFX.swing(); p.counterT = 0; break; }
        if (take('heavy')) { if (startMove('heavy')) SFX.heavy(); break; }
        if (take('skill')) { if (startMove('skill')) SFX.heavy(); break; }
        if (take('skill2')) { startMove('skill2'); break; }
        if (take('styletech')) { if (startMove('tech')) SFX.heavy(); break; }
        if (take('fruit1')) { useFruit(0); break; } if (take('fruit2')) { useFruit(1); break; } if (take('fruit3')) { useFruit(2); break; }
        if (p.buffer && p.buffer.a === 'gear') { const id = p.buffer.id; p.buffer = null; gearKey(id); break; }
        if (take('flame')) { switchFlame(); break; }
        if (take('heal')) { const u = inv.equip['q' + (p.quick + 1)]; if (u) startUse(u); else floater(p.x, p.y - 54, 'Quick slot ' + (p.quick + 1) + ' is empty', '#aaa'); break; }
        if (IN.pressed('interact')) interact();
        // footsteps
        const sp = Math.hypot(p.vx, p.vy); p.walkT += dt * sp; p.stepT += dt * sp; if (p.stepT > 22) { p.stepT = 0; if (p.gear === 'gear5') { if (!(p.z > 0)) { tone(p.heavy ? 210 : 260, .06, 'triangle', .035, 90); p.heavy = !p.heavy; } } else if (p.gear !== 'bounceman' && !isFull()) SFX.step(); if (isFull() && !(p.z > 0)) { DRAGON.play('foot'); if (p.walkT % 44 < 22) STEAM.dust(p.x, p.y, 2, .5); } if ((isDrg() || (seiOn() && p.sprinting)) && !(p.z > 0)) { (isDrg() ? DRAGON : SEIRYU).play('foot'); if (p.sprinting) STEAM.dust(p.x - Math.cos(p.face) * 6, p.y, 2, .4); } if (isQuake() && fistOn() && p.sprinting && !(p.z > 0)) { noise(.08, .08, 140); tone(62, .09, 'sine', .07, -14); STEAM.dust(p.x - Math.cos(p.face) * 6, p.y, 2, .45); } }
        break;
      }
      case 'attack': {
        const m = p.move, T = moveTotal(m); if (m.parts === 'sword') SWORDS.tick(p, m, dt, KW); else if (m.parts && FK.mover(m.clip)) FK.mover(m.clip).tick(p, m, dt, KW); else if (m.parts) (AZURE.MOVES[m.clip] || m.az ? AZURE : DRAGON.MOVES[m.clip] ? DRAGON : SEIRYU.MOVES[m.clip] ? SEIRYU : QUAKE.MOVES[m.clip] ? QUAKE : ROOM.MOVES[m.clip] ? ROOM : SHAMBLES.MOVES[m.clip] ? SHAMBLES : HYB.MOVES[m.clip] ? HYB : NEKO.MOVES[m.clip] ? NEKO : NIKA.MOVES[m.clip] ? NIKA : SNAKE.MOVES[m.clip] ? SNAKE : BOUND.MOVES[m.clip] ? BOUND : RUBBER.MOVES[m.clip] ? RUBBER : BARA).tick(p, m, dt, BG);
        if (m.parts === 'shambles' && p.t > SHAMBLES.CFG.swap + .07 && (IN.move().mag > .2 || p.buffer || IN.down('block'))) { p.state = 'move'; p.t = 0; p.move = null; break; } // you are there: go on
        if (m.charge != null && !m.loosed) { // the heavy blow waits at the top of its wind-up for as long as the button is held
          const C = { ...RU.charge, ...RU.charge.by[p.wb.kind] }, top = m.wu * C.at; if (p.t >= top) { if (IN.down('heavy') && m.charge < C.time) { m.charge = Math.min(C.time, m.charge + p.t - top); p.t = top; if (m.charge >= C.time) { tone(990, .12, 'square', .05, 200); spark(p.x, p.y - 34, '#fff4c8', 12, 70); } else if (Math.random() < .3) spark(p.x, p.y - 30, '#ffd060', 1, 40); }
            else { m.loosed = 1; const k = m.charge / C.time; if (k > 0) { m.m *= 1 + C.m * k; m.stag *= 1 + C.stag * k; spend(m.paid * C.stam * k); } } } }
        p.blocking = false; if (m.parts === 'room' && p.t > m.wu + .14 && (IN.move().mag > .2 || p.buffer || IN.down('block') || p.t > m.wu + m.act + .05)) { p.state = 'move'; p.t = 0; p.move = null; break; } // the space is open: whatever you want to do next, you can
        p.vx *= 0.8; p.vy *= 0.8; if (m.step) { const d = stepAt(m, p.t) - stepAt(m, p.t - dt); if (d > 0) collide(p, p.x + Math.cos(p.face) * d, p.y + Math.sin(p.face) * d); }
        if (p.t < m.wu) { // wind-up: slight turn toward lock target
          if (p.lock && m.parts !== 'shambles') p.face = Math.atan2(p.lock.y - p.y, p.lock.x - p.x);
        } else if (p.t < m.wu + m.act) {
          if (m.lunge && m.step == null) { if (!m.first && !m.ranged && !m.none && !m.parts && (!m.fruit || m.radius || m.range)) { m.first = 1; attackHits(m); } /* before the leap: who stands against you must not be jumped over */ const sp = m.lunge / m.act; if (m.safe) p.invuln = Math.max(p.invuln, 0.05); collide(p, p.x + Math.cos(p.face) * sp * dt, p.y + Math.sin(p.face) * sp * dt); }
          if (m.ranged) { if (!m.fired) { m.fired = true; fireProjectile(m); } }
          else { if (m.fruit && !m.fired) { m.fired = true; cast(m); } if (!m.none && !m.parts && (!m.fruit || m.radius || m.range)) attackHits(m); }
        } else {
          // recovery: chain light combos late, roll-cancel at the very end (not for heavies)
          const into = (p.t - m.wu - m.act) / m.rec;
          if (m.type === 'light' && into > (m.last ? .9 : m.claw && masteryLv('neko') >= 7 ? (m.hyb && hybLv() >= 3 ? .06 : .12) : .35) && p.buffer && p.buffer.a === 'light' && p.st > 0) { p.buffer = null; if (startMove('light')) SFX.swing(); break; }
          if (m.claw && ['light', 'dodgeAtk', 'counter'].includes(m.type) && into > .3 && p.st > 0 && p.buffer && ['heavy', 'fruit1', 'fruit2', 'fruit3'].includes(p.buffer.a)) { const a = p.buffer.a; p.buffer = null; if (a === 'heavy') { if (startMove('heavy')) SFX.heavy(); } else useFruit(+a[5] - 1); break; } // the combo can end with a kick or an ability
          if (m.hyb && into > (m.none ? .1 : m.type === 'light' ? .2 : .6) && p.buffer && p.buffer.a === 'dodge' && (m.none || (p.hitSet && p.hitSet.size))) { p.buffer = null; startDodge(); break; } // Claw Recovery: a claw that landed can turn into a dodge
          if (m.clip === 'drg:dash' && into > .25 && p.buffer && ['light', 'heavy'].includes(p.buffer.a)) { const a = p.buffer.a; p.buffer = null; if (startMove(a === 'light' ? 'dodgeAtk' : 'heavy')) SFX.swing(); break; } // Dragon Dash runs into a blow
          if (m.clip === 'hyb:dash' && p.buffer && ['light', 'heavy'].includes(p.buffer.a)) { const a = p.buffer.a; p.buffer = null; if (startMove(a === 'light' ? 'dodgeAtk' : 'heavy')) SFX.swing(); break; }
          if ((m.parts === 'npounce' || m.parts === 'hpounce') && m.n > 0 && into > .35 && p.buffer && p.buffer.a === 'light') { p.buffer = null; if (startMove('light')) SFX.swing(); break; }
          if (m.parts === 'escape' && into > 0.8 && p.buffer && p.buffer.a === 'light') { p.buffer = null; const c = p.counterT > 0; p.counterT = 0; if (startMove(c ? 'counter' : 'light')) SFX.swing(); break; }
          if ((m.quake || m.sei || m.kit) && ['light', 'dodgeAtk', 'counter'].includes(m.type) && into > (m.last ? .75 : .45) && p.st > 0 && p.buffer && ['heavy', 'fruit1', 'fruit2', 'fruit3'].includes(p.buffer.a)) { const a = p.buffer.a; p.buffer = null; if (a === 'heavy') { if (startMove('heavy')) SFX.heavy(); } else useFruit(+a[5] - 1); break; }
          if (into > (m.sei ? (m.last ? .8 : m.type === 'light' ? .55 : .9) : m.fruit === 'seiryu' ? .88 : m.quake ? (m.type === 'light' ? .7 : .92) : m.fruit === 'gura' ? .92 : m.type === 'light' ? 0.55 : 0.85) && p.buffer && p.buffer.a === 'dodge') { p.buffer = null; startDodge(); break; }
        }
        collide(p, p.x + p.vx * dt, p.y + p.vy * dt);
        if (p.t >= T) { p.state = 'move'; p.t = 0; p.move = null; }
        break;
      }
      case 'dodge': {
        const k = p.t / p.dodgeTime, sp = (p.dodgeDist / p.dodgeTime) * (1.5 - k);
        collide(p, p.x + p.dodgeX * sp * dt, p.y + p.dodgeY * sp * dt);
        if (k > 0.55 && take('light')) { if (startMove('dodgeAtk')) SFX.swing(); break; } // attack out of the roll
        if (p.t >= p.dodgeTime) { p.state = 'dodgeRec'; p.t = 0; p.vx = p.dodgeX * 58; p.vy = p.dodgeY * 58; }
        break;
      }
      case 'dodgeRec': steer(dt, 0.3, false); if (take('light')) { if (startMove(p.counterT > 0 ? 'counter' : 'dodgeAtk')) SFX.swing(); p.counterT = 0; break; } if (p.t >= CFG.dodgeRecovery * gm('recover')) { p.state = 'move'; p.t = 0; } break;
      case 'parryWhiff': p.vx *= 0.85; p.vy *= 0.85; collide(p, p.x + p.vx * dt, p.y + p.vy * dt); if (p.t >= CFG.parryWhiffLag) { p.state = 'move'; p.t = 0; } break;
      case 'hurt': case 'stagger': p.blocking = false; p.vx *= 0.88; p.vy *= 0.88; collide(p, p.x + p.vx * dt, p.y + p.vy * dt); if (p.t >= p.stunFor) { p.state = 'move'; p.t = 0; if (p.broken) { p.broken = false; p.st = Math.max(p.st, p.maxSt * RU.guard.recover); p.exhausted = false; } } break;
      case 'useItem': {
        const u = p.use, d = DB[u.id];
        steer(dt, CFG.healSpeedMul, false);
        if (!u.applied && p.t >= d.use.time * 0.7) { u.applied = true; applyItem(u.uid, d); }
        if (p.t >= d.use.time) { p.state = 'move'; p.t = 0; p.use = null; }
        break;
      }
      case 'dead': if (!BF.frozen && p.t >= (BF.running ? BF.respawnTime() : CFG.respawnTime)) respawn(false); break;
    }
    if (rolled && sprinted) complete('move');
  }
  // =============== DEVIL FRUIT AND HAKI ===============
  const RING = []; // expanding circles
  const KW = {}; // what a fruit of its own file (fruits.js) can reach: filled below, next to BG
  const EFX = [], ZONES = [], LATER = []; // drawings, areas that keep working, delayed casts
  const later = (t, f) => LATER.push({ t, f });
  // buffs: multipliers from abilities and from the racial flame
  const flameState = () => { const F = COMBAT.RACE_FLAME[PC.race]; return F ? (player.flame ? F.on : F.off) : null; };
  // ----- Gears: gearOf() = the one that is on, gm(k) = its multiplier for k (1 when no Gear is on), movesOf() = the abilities on Z X C right now -----
  const GEARBY = Object.fromEntries(COMBAT.GEARS.map((G) => [G.id, G])), gearOf = (p = player) => GEARBY[p.gear] || null, gm = (k) => gm0(k) * (playerRef ? FK.stat(k, playerRef) : 1), gm0 = (k) => { const G = playerRef && gearOf(playerRef); if (!G && playerRef && playerRef.fruit === 'neko') return catMod(k); if (!G && playerRef && playerRef.fruit === 'gura') return quakeMod(k); if (!G && playerRef && playerRef.fruit === 'seiryu') return seiMod(k); let v = (G && G.mods && G.mods[k]) || 1; if (G && G.id === 'gear5') { if (k === 'stamCost' && nRank() >= 4) v *= .9; if (playerRef.gig > 0) v *= (['speed', 'atk', 'take'].includes(k) && G.gigant[k]) || (k === 'reach' && G.gigant.reach) || 1; } return v; };
  const movesOf = (F, p = player) => { const G = F.gears && gearOf(p); if (F.awake && p.awake > 0) return F.awake; if (F.full && p.form === 'dragon') return F.full.moves; if (F.hybrid && p.form === 'leopard' && F.leopard) return F.hybrid.moves.map((m, i) => F.leopard.moves[i] || m); if (F.hybrid && p.form === 'hybrid') return F.hybrid.moves; return G && G.sets ? G.moves.slice((p.g5 || 0) * 3, (p.g5 || 0) * 3 + 3) : (G && G.moves) || F.moves; };
  const HOLD = .25, holdable = (i) => { const F = COMBAT.FRUITS[player.fruit], a = F && movesOf(F)[i]; return !!(a && a.hold); }, pickMove = (F, i) => { const a = movesOf(F)[i]; return a && a.hold && player.fheld ? a.hold : a; }; // seconds the key must stay down
  const N5 = GEARBY.gear5, nRank = () => (player.tf.gear5 || (player.tf.max && player.fruit === 'gomu') ? 5 : TRIAL.loan === 'gear5' ? 1 : player.forms.gear5 ? N5.ranks.filter((n) => player.nx >= n).length : 0), cdKey = (p = player) => (p.gear === 'gear5' && p.g5 ? 'gear5.' + p.g5 : p.gear || 'base'); // each set of techniques has its own cooldowns
  const gearWhy = (G) => (TRIAL.q === 'nika4' ? 'here only your own body counts' : !G.ready ? 'in development' : player.tf.max && player.fruit === 'gomu' ? '' : G.quest && player.tf[G.quest] ? '' : G.quest && !player.forms[G.quest] ? (TRIAL.loan === G.id ? '' : { snakeman: 'quest: The Uncatchable', gear5: 'quest: The Rhythm of Liberation' }[G.quest] || 'quest: The Weight of Haki') : masteryLv('gomu') < G.tier ? `needs mastery tier ${G.tier}` : G.haki && !HT.arm ? 'needs Armament Haki (Hardening)' : ''); // '' = you can use it
  const cdsFor = (k) => { const p = player; p.gcds = p.gcds || {}; return p.gcds[k] || (p.gcds[k] = [0, 0, 0]); };
  function gearKey(id) { if ((COMBAT.FRUITS[player.fruit] || {}).room) return roomKey(); if (COMBAT.FRUITS[player.fruit] && COMBAT.FRUITS[player.fruit].full && (id === 'dragon' || player.form === 'dragon')) return fullKey(); if (COMBAT.FRUITS[player.fruit] && COMBAT.FRUITS[player.fruit].leopard && (id === 'leopard' || player.form === 'leopard')) return leoKey(); // id = Gear wanted, null = back to the base form
    const p = player, F = COMBAT.FRUITS[p.fruit]; if (F && F.hybrid) return hybKey(); if (!F || !F.gears) { floater(p.x, p.y - 54, 'Your fruit does not change your body', '#aaa'); return; } if (p.state !== 'move' || p.swim) { p.buffer = { a: 'gear', t: performance.now(), id }; return; }
    if (p.gear && (!id || id === p.gear)) { const o = GEARBY[p.gear].off; if (startMove('gear', { ...o, parts: 'gear', clip: 'cast:' + p.gear + 'off' })) tone(260, .3, 'triangle', .05, -120); return; } if (!id) return;
    const G = GEARBY[id], why = gearWhy(G); if (why) { floater(p.x, p.y - 54, `${G.name}: ${why}`, '#c8a0a0'); return; } if (p.gearCd > 0) { floater(p.x, p.y - 54, `${G.name}: ${Math.ceil(p.gearCd)}s`, '#aaa'); return; } if (p.exhausted || p.st < G.cost) { floater(p.x, p.y - 54, `${G.name} needs ${G.cost} stamina`, '#d88a3a'); return; }
    startMove('gear', { ...G.on, parts: 'gear', clip: 'cast:' + id + 'on', on: id });
  }
  // ----- ROOM, the space of the Ope Ope no Mi (pictures and sounds in room.js) -----
  // rm = it is open, or on its way. It is one yes or no for each pirate, so there can never be two; p.room is only what is seen of it. In a room of friends the host keeps the yes or no of everybody:
  // a guest asks, the gesture begins at once, and the sphere comes out of the hand when the host has said yes. It stays where it was opened: ra = [place, x, y]. Nothing closes it but its owner, a fall, another fruit, or going to another place
  let roomAsked = 0, roomWait = 0; // the number of my last question, and whether its answer is still missing
  function roomKey() {
    const p = player, q = p.room; if (p.state === 'dead') return;
    if (p.rm) { if (q && (q.k === 'wait' || !ROOM.whole(p))) return; roomSet(false); return; } if (q) return; // while it opens or folds away the key does nothing: it can never start twice
    if (p.state !== 'move' || p.z > .5) { p.buffer = { a: 'gear', t: performance.now(), id: 'room' }; return; } const [wu, act, rec] = ROOM.CFG.on;
    p.blocking = false; if (startMove('gear', { wu, act, rec, parts: 'room', clip: 'cast:roomon' })) roomSet(true);
  }
  function roomSet(on) {
    const p = player; if (!!p.rm === on) return; p.rm = on; if (on) { p.ra = [PLACE.id, Math.round(p.x + p.vx / 15), Math.round(p.y + p.vy / 15)]; ROOM.begin(p, p.ra[1], p.ra[2], ROOM.CFG.on[0], !NET.isGuest); } else ROOM.end(p); // the middle is where the last step ends
    if (NET.isHost) NET.all(on ? { k: 'rm', id: 0, on: 1, w: 1, at: p.ra } : { k: 'rm', id: 0, on: 0 }); else if (NET.isGuest) { if (on && !TRAVEL.on) NET.send(0, { k: 'p', ...packMe(performance.now()), ...(ZONE.n > 1 && keeps() ? { e: enemies.map(packEnemy) } : {}) }); NET.send(0, on ? { k: 'rm', on: 1, n: ++roomAsked, x: p.ra[1], y: p.ra[2] } : { k: 'rm', on: 0, n: ++roomAsked }); roomWait = 1; } // the host looks at my last picture before it says yes
  }
  // the host said how it stands with the ROOM of somebody. fresh = it is opening in this moment, so wait for the hand
  function roomIs(q, on, fresh, at) { if (!!q.rm === on) return; q.rm = on; if (!on) { ROOM.end(q); return; } q.ra = at; if (at[0] !== PLACE.id || TRAVEL.on) return; if (fresh) ROOM.begin(q, at[1], at[2], ROOM.CFG.on[0]); else ROOM.stand(q, at[1], at[2]); }
  const spotOf = (a, pl) => [cut(Array.isArray(a) ? a[0] : pl, 40), num(Array.isArray(a) ? a[1] : 0, -1e5, 1e5), num(Array.isArray(a) ? a[2] : 0, -1e5, 1e5)];
  // The spheres belong to the ground, not to the pirates: these are the ones of this place, also of a friend who has just gone (LEFT: they fold away and that is all)
  const LEFT = [], roomsHere = () => [player, ...crewmates.values(), ...LEFT].filter((q) => q.room);
  function roomsAgain() { for (const q of [player, ...crewmates.values(), ...LEFT]) ROOM.drop(q); LEFT.length = 0; for (const q of crewmates.values()) if (q.rm && q.ra[0] === PLACE.id) ROOM.stand(q, q.ra[1], q.ra[2]); } // I have come to a place: what stands here
  // the host's side: may this friend open it? Only with the fruit, on their feet, in a place. Closing is always allowed. The answer goes to everybody, also to who asked
  function roomRule(q, m) {
    const on = !!m.on, r = q.raw, now = performance.now(), n = num(m.n, 0, 1e9) | 0, may = !on || (r && r.fr === 6 && r.s !== 'dead' && (r.h || 0) > 0 && book.at(q.id) != null && now - (q.rmAt ?? -1e9) > 200);
    if (!may || on === !!q.rm) { NET.send(q.id, q.rm ? { k: 'rm', id: q.id, on: 1, n, at: q.ra } : { k: 'rm', id: q.id, on: 0, n }); return; } if (!on) { q.rmAt = now; roomIs(q, false); NET.all({ k: 'rm', id: q.id, on: 0, n }); return; }
    const X = num(r.x, 0, 1e5), Y = num(r.y, 0, 1e5); let x = num(m.x, 0, 1e5, X), y = num(m.y, 0, 1e5, Y); if (Math.hypot(x - X, y - Y) > 24) { x = X; y = Y; } /* it opens where they stand, not where they would like */ roomIs(q, true, true, [book.at(q.id), Math.round(x), Math.round(y)]); NET.all({ k: 'rm', id: q.id, on: 1, w: 1, n, at: q.ra });
  }
  const roomLost = (q) => { if (q.rm) { roomIs(q, false); q.rmAt = performance.now(); NET.all({ k: 'rm', id: q.id, on: 0 }); } }; // they have fallen, they have gone somewhere else, or the fruit is gone: the host closes it without being asked
  function roomHeard(m) {
    const id = loc(num(m.id, 0, 1e6) | 0), on = !!m.on, p = player; if (id) { const q = crewmates.get(id); if (q) roomIs(q, on, !!m.w, spotOf(m.at)); return; }
    if (m.n != null && (m.n | 0) !== roomAsked) return; roomWait = 0; if (on) { if (p.room && p.rm) { p.ra = spotOf(m.at, PLACE.id); p.room.x = p.ra[1]; p.room.y = p.ra[2]; p.room.ok = true; } else if (!p.rm) NET.send(0, { k: 'rm', on: 0, n: ++roomAsked }); return; } // it said yes to something I no longer want
    if (p.rm) { p.rm = false; ROOM.end(p); floater(p.x, p.y - 60, 'The ROOM closes', '#9ad8ff'); }
  }
  const roomEar = (q) => { const v = clamp(1 - ROOM.away(q.room, player.x, player.y) / 300, 0, 1); return q === player ? [q, Math.max(.45, v), v] : [q, .8 * v, .7 * v]; }; // whole inside, less and less outside. My own I always hear a little when it opens and closes
  function roomTick(dt) {
    const p = player; if (p.rm && (p.fruit !== 'ope' || p.state === 'dead')) roomSet(false); if (p.room && p.room.k === 'wait' && p.room.t < 0 && !(p.state === 'attack' && p.move && p.move.clip === 'cast:roomon')) roomSet(false); // hit before the hand had opened: nothing comes out
    for (const q of mates.values()) if (q.room && q.state === 'dead') ROOM.end(q);
    const L = roomsHere(); if (L.length || ROOM.SOUND.humming) ROOM.step(L.map(roomEar), dt); for (let i = LEFT.length - 1; i >= 0; i--) if (!LEFT[i].room) LEFT.splice(i, 1);
    if (!ROOM.ready && (p.fruit === 'ope' || [...mates.values()].some((q) => q.fruit === 'ope'))) ROOM.warm(3);
  }
  // the short gesture that folds it away: one arm, while the legs go on with what they were doing. Everybody works it out from the sphere, so nothing is sent for it
  function roomHold(p, kind) {
    const q = p.room; if (!q || q.k !== 'close' || q.t > .44 || p.state !== 'move' || p.blocking || p.swim) return null; const t = q.t, bare = kind === 'unarmed' || kind === 'knuckles', out = clamp(t / .07, 0, 1), k = clamp((t - .15) / .12, 0, 1), e = k * k * (3 - 2 * k), w = Math.min(out, clamp((.44 - t) / .13, 0, 1));
    return { arm: bare ? 'r' : 'l', to: [12 - 9 * e, 2 + 3 * e], open: t < .22 ? 1 : 0, w, lean: 1 - 2 * e, crouch: 2 };
  }
  // ----- Shambles, the exchange of the Ope Ope no Mi (pictures, times and sounds in shambles.js, numbers in COMBAT.SHAMBLES) -----
  // The pirate asks, whoever runs the enemies of the place answers (shRule: ROOM, cooldown, who it is, and whether both of them fit where the other one stands) and says to everybody from where to where and in how long.
  // Every machine then does the exchange by itself, both of them in the same step: SHX = the exchanges that are going on. q.sh / e.sh / o.sh = this body is in one. Nothing is spent before it has really happened
  const SN = COMBAT.SHAMBLES, SHX = [], SHCD = new Map(); let shAsk = null, shSee = null, shSeeT = 0;
  const shIs = (p) => p.state === 'attack' && p.move && p.move.clip === 'cast:shambles', shRoom = (q, x, y) => !!q.rm && !!q.ra && q.ra[0] === PLACE.id && Math.hypot(x - q.ra[1], y - q.ra[2]) <= ROOM.CFG.R;
  const shThing = (o) => !!o && SN.things.includes(o.kind) && !o.gone && o.id != null && BREAKS[o.id] === o, shTall = (t) => (t.def ? (t.def.figure ? 62 : 46 * (t.def.sprite && t.def.sprite.race === 'titan' ? 1.4 : 1)) : 24);
  // can this one be moved at all? null = yes, otherwise why not
  function shWhy(t) { if (shThing(t)) return t.sh ? 'Somebody is moving that already' : null; if (!t.def || !t.alive) return 'Nothing to change places with'; if (t.sh) return 'Somebody is moving them already'; if (t.def.still || (t.def.figure && !t.def.boss)) return 'That does not move'; if (t.def.figure && !MINDOF(t).movable(t)) return 'Not now'; return null; }
  // the spot nearest to (x, y) where a body of radius r fits, on the same ground. without = a thing that is about to leave
  function shSpot(x, y, r, slack, without) { const s = PLACES.settle({ ...PLACE, obstacles: without ? obstacles.filter((o) => o !== without) : obstacles }, x, y, r); return s && Math.hypot(s.x - x, s.y - y) <= slack && PLACES.reach(PLACE, x, y, s.x, s.y) === 1 ? s : null; }
  // where both of them would end up: { p, t }, or why it cannot be. (x, y) = where the pirate stands
  function shEnds(q, x, y, t) {
    if (!shRoom(q, x, y)) return 'You are outside your ROOM'; if (!shRoom(q, t.x, t.y)) return 'Outside your ROOM'; if (!PLACES.clear(PLACE, x, y, t.x, t.y)) return 'A wall is in the way'; const thing = !t.def, P = shSpot(t.x, t.y, player.r, 16, thing ? t : null), T = shSpot(x, y, t.r, SN.slack); if (!P || !T) return 'There is no room for it';
    const B = PLACE.arena && PLACE.arena.box, inB = (s, m) => s.x > B.x0 + m && s.x < B.x1 - m && s.y > B.y0 + m && s.y < B.y1 - m; if (B && (inB(P, 0) !== inB({ x, y }, 0) || inB(T, 0) !== inB(t, 0) || (t.def && t.def.boss && !inB(T, 22)))) return 'It cannot leave this place';
    if (thing && (props.some((o) => Math.hypot(o.x - T.x, o.y - T.y) < (o.r || 6) + t.r + 12) || PLACES.settle(PLACE, T.x, T.y, t.r) === null)) return 'Not in front of that'; return { p: [Math.round(P.x), Math.round(P.y)], t: [Math.round(T.x), Math.round(T.y)] };
  }
  // the one you would take: who you have locked on, otherwise the nearest in front of you, never behind. Enemies come before things
  function shPick() {
    const p = player, L = p.lock && p.lock.alive ? p.lock : null; if (L) return L; let best = null, bd = 1e9; const look = (t, cone, more) => { if (!shRoom(p, t.x, t.y)) return; const d = Math.hypot(t.x - p.x, t.y - p.y), a = angDiff(Math.atan2(t.y - p.y, t.x - p.x), p.face); if (d < 8 || a > cone) return; const v = d * (1 + a * 1.5) + more; if (v < bd) { bd = v; best = t; } };
    for (const e of targets()) if (e.def && !shWhy(e)) look(e, SN.cone, 0); for (const o of BREAKS) if (shThing(o)) look(o, SN.coneThing, 70); return best;
  }
  const shKey = (q) => q.pid || q.u, shFull = () => { const F = COMBAT.FRUITS.ope; return F.moves[0].cd; };
  function useShambles(a) {
    const p = player, no = (t) => { floater(p.x, p.y - 58, t, '#8ab8e8'); SHAMBLES.SOUND.no(1); return false; }; if (shAsk || p.sh) return; if (!p.rm || !p.room || !ROOM.whole(p)) return no('Open your ROOM first'); if (p.fcd[0] > 0) return floater(p.x, p.y - 54, `${a.name}: ${Math.ceil(p.fcd[0])}s`, '#aaa');
    const t = shPick(), why = t ? shWhy(t) : 'Nobody in front of you'; if (why) return no(why); const E = shEnds(p, p.x, p.y, t); if (typeof E === 'string') return no(E); if (!canAct()) return floater(p.x, p.y - 50, 'No stamina', '#d88a3a');
    const lock = p.lock; p.lock = null; p.face = Math.atan2(t.y - p.y, t.x - p.x); const [wu, act, rec] = SHAMBLES.CFG.on; p.blocking = false; const ok = startMove('gear', { wu, act, rec, parts: 'shambles', clip: 'cast:shambles' }); p.lock = lock; if (!ok) return; p.vx = p.vy = 0; p.invuln = Math.max(p.invuln, SHAMBLES.CFG.swap + SN.safe); shSee = null;
    shAsk = { t: 0, x: Math.round(p.x), y: Math.round(p.y) }; const m = t.def ? { i: t.id } : { o: t.id }; if (keeps()) { const r = shRule(0, { ...m, x: shAsk.x, y: shAsk.y }); if (r) { shNo(r); no(r); } } else askKeeper({ k: 'shb', ...m, x: shAsk.x, y: shAsk.y });
  }
  // it does not happen: the hand goes down and nothing is spent
  function shNo() { shAsk = null; const p = player; if (shIs(p) && !p.sh) { p.state = 'move'; p.t = 0; p.move = null; p.invuln = 0; } }
  // the one who runs this place decides. from = who asks (0 = me). Returns why not, or null
  function shRule(from, m) {
    const q = from ? mates.get(from) : player, t = m.o != null ? BREAKS[m.o | 0] : enemies.find((e) => e.id === m.i && e.alive); if (!q || !t) return 'Nothing to change places with'; if (q.state === 'dead' || q.fruit !== 'ope' || !q.rm) return 'Open your ROOM first'; if (SHX.some((s) => s.by === from && !s.done)) return 'Not yet';
    if (from && performance.now() < (SHCD.get(shKey(q)) || 0)) return 'Not yet'; const why = shWhy(t); if (why) return why; let x = num(m.x, 0, WW, q.x), y = num(m.y, 0, WH, q.y); if (from && Math.hypot(x - q.tx, y - q.ty) > SN.lag) { x = q.tx; y = q.ty; } const E = shEnds(q, x, y, t); if (typeof E === 'string') return E;
    const go = { ...(m.o != null ? { o: t.id } : { i: t.id }), a: [Math.round(x), Math.round(y)], b: [Math.round(t.x), Math.round(t.y)], p: E.p, q: E.t, d: from ? SHAMBLES.CFG.far : SHAMBLES.CFG.swap }; tell({ k: 'shgo', by: wire(from), ...go }); shGo(from, go); return null;
  }
  const shRest = (q) => { if (q && q !== player) SHCD.set(shKey(q), performance.now() + shFull() * 800); }; // a little less than the real one: mastery makes it shorter, and clocks are never quite the same
  // it begins, on every machine. a, b = where they stand · p, q = where the pirate and the other one will stand
  function shGo(by, m) {
    const c = by ? mates.get(by) : player, t = m.o != null ? BREAKS[m.o | 0] : enemies.find((e) => e.id === m.i), pt = (v) => [num(v && v[0], 0, WW), num(v && v[1], 0, WH)], d = num(m.d, .05, .6, .16); if (by) shRest(c); if (!c || !t || (!by && !shAsk)) return; // I have given up, or I do not see who it is about
    const s = { by, c, o: t, a: pt(m.a), b: pt(m.b), p: pt(m.p), q: pt(m.q), t: 0, swap: d, ha: 46 * (c.scale || (c.sprite && c.sprite.race === 'titan' ? 1.4 : 1)), hb: shTall(t), word: 1, seed: (m.a[0] + m.b[1]) | 0, done: false }; SHX.push(s); c.sh = t.sh = s; if (t.def) { t.vx = t.vy = 0; if (t.def.figure && keeps()) MINDOF(t).hold(t); } SHAMBLES.SOUND.press(shEar(s), d); if (!by) shAsk = null;
  }
  const shEar = (s) => clamp(1.15 - Math.min(Math.hypot(s.a[0] - player.x, s.a[1] - player.y), Math.hypot(s.b[0] - player.x, s.b[1] - player.y)) / 380, 0, 1);
  function shPut(b, [x, y], from) { b.x = x; b.y = y; if (b.tx != null) { b.tx = x; b.ty = y; } b.vx = b.vy = 0; b.safe = b.way = null; b.wasX = x; b.wasY = y; b.shWas = { from, to: [x, y], until: performance.now() + 700 }; }
  // a picture that was sent before the exchange: it still speaks of the old spot
  const shOld = (b, x, y) => { if (b.sh && !b.sh.done) return true; const w = b.shWas; if (!w) return false; if (performance.now() > w.until) { b.shWas = null; return false; } return Math.hypot(x - w.from[0], y - w.from[1]) < Math.hypot(x - w.to[0], y - w.to[1]); };
  // the moment itself. Both of them, or nobody
  function shTurn(s) {
    s.done = true; const { c, o: t, by } = s, thing = !t.def, run = keeps(), gone = thing ? !!t.gone : !t.alive, there = by ? mates.get(by) === c && c.state !== 'dead' : c.state !== 'dead'; if (gone || !there) { s.off = 1; if (!by) shNo(); return; }
    shPut(c, s.p, s.a); if (thing) { if (t.hx == null) { t.hx = t.x; t.hy = t.y; } t.x = s.q[0]; t.y = s.q[1]; NAV.forget(); } else { shPut(t, s.q, s.b); if (t.def.figure) { if (run) MINDOF(t).moved(t); } else { t.state = 'stagger'; t.t = 0; t.stunFor = SN.stun; t.atk = null; t.face = Math.atan2(c.y - t.y, c.x - t.x); if (run) { t.tg = by; t.tgT = 0; t.sore = t.def.detect ? MIND.sore : 0; } } }
    s.a = s.p.slice(); s.b = s.q.slice(); SHAMBLES.SOUND.turn(shEar(s)); shake = Math.max(shake, 2.4 * shEar(s));
    if (!by) { const p = player, F = COMBAT.FRUITS.ope, a = F.moves[0]; lastPos = null; spend(a.stam); p.fcd[0] = cooldownOf(F, a); p.t = Math.max(p.t, SHAMBLES.CFG.swap); p.face = Math.atan2(t.y - p.y, t.x - p.x); p.invuln = Math.max(p.invuln, SN.safe); train('ope', 2); complete('power'); save(); }
  }
  function shTick(dt) {
    const p = player; if (shAsk) { shAsk.t += dt; if (!shIs(p) || shAsk.t > 1) { const late = shAsk.t > 1; shNo(); if (late) floater(p.x, p.y - 58, 'No answer', '#8ab8e8'); } else p.t = Math.min(p.t, SHAMBLES.CFG.swap - .02); } // the hand waits for the answer of a friend's machine
    if (p.sh && !p.sh.done && shIs(p)) { p.t = Math.min(p.t, SHAMBLES.CFG.swap - .005); p.vx = p.vy = 0; }
    for (let i = SHX.length - 1; i >= 0; i--) { const s = SHX[i]; s.t += dt; if (!s.done && s.t >= s.swap - 1e-6) shTurn(s); if (s.off || s.t > s.swap + .66) { SHX.splice(i, 1); if (s.c.sh === s) s.c.sh = null; if (s.o.sh === s) s.o.sh = null; } }
    if ((shSeeT -= dt) <= 0) { shSeeT = .1; shSee = null; if (p.fruit === 'ope' && p.rm && p.state === 'move' && !(p.fcd[0] > 0) && !shAsk && ROOM.whole(p) && shRoom(p, p.x, p.y)) { const t = shPick(); if (t && !shWhy(t) && typeof shEnds(p, p.x, p.y, t) !== 'string') shSee = t; } }
  }
  function shClear() { for (const s of SHX) { s.c.sh = null; s.o.sh = null; } SHX.length = 0; shAsk = shSee = null; }
  const shHome = (L) => { for (const o of L) if (o.hx != null) { o.x = o.hx; o.y = o.hy; o.hx = o.hy = null; } }; // things go back where they belong when nobody looks
  const shApart = (b) => (b.sh && !b.sh.off ? SHAMBLES.broken(b.sh) : 0);
  // ----- the two quests of Gear 4 (numbers in COMBAT.UNLOCK): The Weight of Haki (Old Morrow, Bounceman) and The Uncatchable (Sister Wren, Snakeman) -----
  // TRIAL = what is going on in the ring: q = whose trial, list = the opponents, loan = a form lent for the training, until = the clock of Muscle control
  const UQ = COMBAT.UNLOCK.bounceman, UW = COMBAT.UNLOCK.snakeman, TRIAL = { until: 0, q: null, list: [], loan: null }, gRank = () => UQ.gear3.filter((n) => player.gx >= n).length, sRank = () => GEARBY.snakeman.ranks.filter((n) => player.sx >= n).length;
  const mastered = (U) => { const top = COMBAT.MASTERY.xp[COMBAT.MASTERY.xp.length - 1]; return [`Gomu Gomu no Mi mastery ${U.mastery * 100}% (now ${Math.min(100, Math.floor(masteryXp('gomu') / top * 100))}%)`, masteryXp('gomu') >= top * U.mastery]; }, leveled = (U) => [`Level ${U.level} (now ${PROG.levelOf(prog)})`, PROG.levelOf(prog) >= U.level], ranked = () => [`Gear 3 rank ${UQ.gear3.length}: hit enemies in Gear 3 (now rank ${gRank()}, ${player.gx} hits)`, gRank() >= UQ.gear3.length];
  const needs = () => [leveled(UQ), mastered(UQ), ranked(), ['Armament Haki: learn Long Coating or Heavy Coat', !!(haki.long || haki.crush)]];
  const needsW = () => [leveled(UW), mastered(UW), ranked(), ['Gear 4 Bounceman unlocked (The Weight of Haki)', player.forms.bounceman], ['Observation Haki: learn Read the Flurry or Read the Blade', !!(haki.flurry || haki.edge)]];
  const trials = () => { const T = UQ.trial, q = player.mq, left = Math.ceil(TRIAL.until); return [[`Haki control: defeat ${T.armed} enemies while Armament Haki is on (${Math.min(q.a, T.armed)}/${T.armed})`, q.a >= T.armed], [`Muscle control: ${T.hits} hits in Gear 3 within ${T.time}s (${Math.min(q.b, T.hits)}/${T.hits}${left > 0 ? ', ' + left + 's left' : ''})`, q.b >= T.hits], [`Elastic timing: ${T.timing} heavy Gomu blows on an enemy that is winding up its attack (${Math.min(q.c, T.timing)}/${T.timing})`, q.c >= T.timing]]; };
  const trialsW = () => { const q = player.wq, W = UW.watch, Y = UW.python; return q.s === 1 ? [[`Observation: dodge ${W.dodges} attacks at the right moment (${Math.min(q.d, W.dodges)}/${W.dodges})`, q.d >= W.dodges], [`Prediction: hit enemies on the move ${W.hits} times (${Math.min(q.h, W.hits)}/${W.hits})`, q.h >= W.hits]] : [[`Direction: hit after 2 or more corners (${Math.min(q.a, Y.redirect)}/${Y.redirect})`, q.a >= Y.redirect], [`Acceleration: hit at 60% of the top speed or more (${Math.min(q.b, Y.fast)}/${Y.fast})`, q.b >= Y.fast], [`Precision: ${Y.clean} Jet Culverins in a row without a miss (${Math.min(q.c, Y.clean)}/${Y.clean})`, q.c >= Y.clean]]; };
  function trialStep() { const q = player.mq, w = player.wq; if (q.s === 1 && trials().every((t) => t[1])) { q.s = 2; banner('TRIALS COMPLETE', 'gold'); toast('Go back to Old Morrow.'); SFX.felled(); }
    if (w.s === 1 && trialsW().every((t) => t[1])) { w.s = 2; banner('YOU SEE THEM MOVE', 'gold'); toast('Go back to Sister Wren.'); SFX.felled(); } else if (w.s === 2 && TRIAL.loan && trialsW().every((t) => t[1])) { w.s = 3; ringEnd('Python obeys you. Talk to Sister Wren.'); banner('PYTHON LEARNED', 'gold'); SFX.felled(); } renderQuest(); save(); }
  function trialHit(t, m) { const p = player, q = p.mq, w = p.wq, T = UQ.trial; if (t.kind === 'dummy') return; let ch = 0; if (w.s === 1 && t.state === 'chase' && w.h < UW.watch.hits && (m.hits || 1) < 4) { w.h++; ch = 1; }
    if (m.fruit === 'gomu') { if (p.gear === 'gear3') { const was = gRank(); p.gx++; if (gRank() > was) toast(`Gear 3: rank ${gRank()}`); } if (p.gear === 'gear5' && p.move && p.move.type === 'fruit') { const M = p.move; M.nh = (M.nh || 0) + 1; if (M.nh === 1) nPoint(p.nPrev === M.clip ? 1 : 3); else if (M.nh === 3 && (m.hits || 1) < 4) nPoint(2); if (M.nh === 1) p.nPrev = M.clip; } if (p.gear === 'snakeman' && !TRIAL.loan) { const was = sRank(); p.sx++; if (sRank() > was) toast(`Snakeman mastery: rank ${sRank()}. ${['The fists obey you.', 'They turn more often.', 'They read movement better.', 'More speed at every corner.', 'King Cobra corrects its strike once more.'][sRank() - 1]}`); }
      if (TRIAL.loan && w.s === 2 && m.python) { if (m.turns >= 2 && w.a < UW.python.redirect) { w.a++; ch = 1; } if (m.fast >= .6 && w.b < UW.python.fast) { w.b++; ch = 1; } if (m.parts === 'culverin' && w.c < UW.python.clean) { w.c++; ch = 1; } }
      if (q.s === 1) { if (p.gear === 'gear3' && TRIAL.until > 0 && q.b < T.hits) { q.b++; ch = 1; if (q.b >= T.hits) TRIAL.until = 0; } if (t.state === 'windup' && m.stag >= 100 && q.c < T.timing) { q.c++; ch = 1; floater(t.x, t.y - 90, 'PERFECT TIMING', '#ffd060', true); } } } if (ch) trialStep(); }
  function trialMiss(m) { const w = player.wq; if (TRIAL.loan && w.s === 2 && m.parts === 'culverin' && w.c && w.c < UW.python.clean) { w.c = 0; floater(player.x, player.y - 74, 'missed: start again', '#aaa'); renderQuest(); } }
  function trialDodge() { const w = player.wq; if (w.s === 1 && w.d < UW.watch.dodges) { w.d++; trialStep(); } }
  function trialKill(t) { const p = player, q = p.mq; if (p.gear === 'gear5' && !t.def.weak) nPoint(4); if (q.s === 1 && p.haki > 0 && q.a < UQ.trial.armed) { q.a++; trialStep(); } if (!TRIAL.list.includes(t)) return;
    if (t.def.faces || t.kind === 'varga' || t.kind === 'tumbler') { nikaKill(t); return; } if (t.kind === 'gorm') { TRIAL.list = []; TRIAL.q = null; q.s = 3; banner('THE ANCHOR HAS FALLEN', 'gold', 3000); toast('Old Morrow is waiting for you.'); } if (t.kind === 'sable') { TRIAL.list = []; TRIAL.q = null; p.wq.s = 4; banner('CAUGHT', 'gold', 3000); toast('Sister Wren is waiting for you.'); } renderQuest(); saveNow(); }
  // the ring closes: opponents leave, a lent form goes back
  function ringEnd(msg) { const p = player; for (const e of TRIAL.list) { const i = enemies.indexOf(e); if (i >= 0) { e.alive = false; enemies.splice(i, 1); } if (p.lock === e) p.lock = null; } TRIAL.list = []; TRIAL.q = null; TRIAL.c = 0; TRIAL.hold = 0; TRIAL.woke = 0; TRIAL.stars = null; for (const z of ZONES) if (z.pad) z.dur = z.t + .1; p.zPad = 0; if (TRIAL.loan === 'gear5') { TRIAL.loan = null; if (p.gear === 'gear5' && gearWhy(N5)) { if (p.state === 'attack') { p.state = 'move'; p.t = 0; p.move = null; } gearOff(); delete p.buffs.spent; p.gearCd = 0; } } if (TRIAL.loan) { TRIAL.loan = null; if (p.gear === 'snakeman' && gearWhy(GEARBY.snakeman)) { if (p.state === 'attack') { p.state = 'move'; p.t = 0; p.move = null; } gearOff(); delete p.buffs.spent; p.gearCd = 0; } } if (msg) toast(msg); }
  function trialTick(dt) { const p = player; if (TRIAL.until > 0) { const w = Math.ceil(TRIAL.until); TRIAL.until -= dt; if (TRIAL.until <= 0) { TRIAL.until = 0; p.mq.b = 0; toast('Time is up. Talk to Old Morrow to try again.'); renderQuest(); } else if (Math.ceil(TRIAL.until) !== w) renderQuest(); }
    if (!TRIAL.q) return; if (/^nika/.test(TRIAL.q)) nikaTrial(dt); if (!TRIAL.q) return; const far = Math.hypot(p.x - RING0.x, p.y - RING0.y) > UQ.ring + 14; if (p.state === 'dead' || far || TRIAL.list.some((e) => !enemies.includes(e))) ringEnd(far ? 'You left the ring. The trial is over.' : 'The trial is over. Rest, and try again.'); else if (TRIAL.loan === 'snakeman') { p.gearT = Math.max(p.gearT, 20); p.st = Math.max(p.st, p.maxSt * .35); p.exhausted = false; for (const e of TRIAL.list) { e.hp = Math.max(e.hp, e.maxHp * .5); if (Math.hypot(e.x - RING0.x, e.y - RING0.y) > UQ.ring - 8) { const a = Math.atan2(RING0.y - e.y, RING0.x - e.x); e.vx += Math.cos(a) * 60; e.vy += Math.sin(a) * 60; } } if (p.gear !== 'snakeman' && p.state === 'move') lend(); } }
  function lend() { const p = player; if (p.gear) gearOff(); p.gearCd = 0; gearOn('snakeman'); p.st = p.maxSt; p.fcd[0] = p.fcd[1] = p.fcd[2] = 0; }
  function ringStart(q, kinds, title, text) { if (NET.online) { toast('This trial is for one pirate alone: leave the room first.'); return false; } menu.stack = []; if (menu.open) closeMenu(); const p = player; p.x = RING0.x - 70; p.y = RING0.y; p.face = 0; p.state = 'move'; p.lock = null; for (const e of enemies) if (e.alive && Math.hypot(e.x - RING0.x, e.y - RING0.y) < UQ.ring + 30) { e.x = e.homeX; e.y = e.homeY; } TRIAL.q = q; if (kinds.some((k) => COMBAT.ENEMIES[k].chief)) giveFlasks(COMBAT.BOSS_FLASKS); TRIAL.list = kinds.map((k, i) => { const e = spawnEnemy(k, RING0.x + 60 - i * 18, RING0.y - 36 * i + 18 * (kinds.length - 1)); e.state = 'chase'; e.cd = 1.4; return e; }); banner(title, 'red', 2600); toast(text); tone(60, .9, 'sawtooth', .1, -12); return true; }
  const startTrial = () => ringStart('bounceman', ['gorm'], 'GORM, THE ANCHOR', 'He takes little damage while on guard. Strike when he recovers or staggers, and do not leave the ring.');
  const startPython = () => { const w = player.wq; w.a = w.b = w.c = 0; if (ringStart('snakeman', ['swift', 'swift'], 'PYTHON', 'You borrow the form for this lesson. Jet Culverin is the key: let it turn, let it run.')) { TRIAL.loan = 'snakeman'; lend(); renderQuest(); } };
  const startSable = () => ringStart('snakeman', ['sable'], 'SABLE, THE UNCATCHABLE', 'She dodges what she sees coming and answers at once. Strike right after her dodge.');
  function awaken() { const p = player; closeMenu(); p.forms.bounceman = true; p.mq.s = 4; p.lastGear = 'bounceman'; p.gearCd = 0; p.exhausted = false; p.st = p.maxSt; saveNow(); renderQuest(); banner('GEAR 4: BOUNCEMAN UNLOCKED', 'gold', 2300); toast('Kong Gun, Kong Organ, King Kong Gun. Hold the Gear key to choose it.'); SFX.felled(); later(2.5, () => { if (p.fruit === 'gomu' && p.state === 'move') { if (p.gear) gearOff(); p.gearCd = 0; delete p.buffs.spent; gearKey('bounceman'); } }); }
  function awakenSnake() { const p = player; closeMenu(); p.forms.snakeman = true; p.wq.s = 5; p.lastGear = 'snakeman'; p.gearCd = 0; p.exhausted = false; p.st = p.maxSt; saveNow(); renderQuest(); banner('GEAR 4: SNAKEMAN UNLOCKED', 'gold', 2300); toast('Python, Jet Culverin, Black Mamba, King Cobra. Hold the Gear key to choose it.'); SFX.felled(); later(2.5, () => { if (p.fruit === 'gomu' && p.state === 'move') { if (p.gear) gearOff(); p.gearCd = 0; delete p.buffs.spent; gearKey('snakeman'); } }); }
  // ----- the quest of Gear 5, The Rhythm of Liberation (Mama Dunbo). nq.s: 1 the stones, 2 the four faces, 3 Varga, 4 the trial with bare rubber, 5 the last fight, 6 awake -----
  const U5 = COMBAT.UNLOCK.gear5, RING5 = (i, n, r, o = 0) => [RING0.x + Math.cos(i / n * 6.2832 + o) * r, RING0.y + Math.sin(i / n * 6.2832 + o) * r * .82];
  const needsN = () => [leveled(U5), mastered(U5), ['Gear 2 and Gear 3 mastered (Gomu Gomu mastery tier 2)', masteryLv('gomu') >= 2], ['Gear 4 Bounceman unlocked', player.forms.bounceman], ['Gear 4 Snakeman unlocked', player.forms.snakeman], ['Observation Haki: learn Read the Flurry or Read the Blade', !!(haki.flurry || haki.edge)], [`Advanced Armament Haki: ${U5.wil} Willpower (now ${A0.wil})`, A0.wil >= U5.wil]];
  const LESSON = () => { const T = U5.trial, c = TRIAL.c || 0; return [`Reach: hit the hanging drums from far away (${TRIAL.list.filter((e) => e.kind === 'drum').length} left)`, `Ground: ${T.bounces} rebounds in a row without touching the grass (${TRIAL.n || 0}/${T.bounces})`, `Freedom: catch ${T.stars} stars, they are too high for someone who stands (${T.stars - (TRIAL.stars || []).length}/${T.stars}, ${Math.max(0, Math.ceil(TRIAL.clock || 0))}s)`, `Imagination: hit Pip with all three abilities, and once from the air (${Object.keys(TRIAL.used || {}).length}/4)`][c]; };
  function pads(n, r, o = 0) { for (let i = 0; i < n; i++) { const [x, y] = RING5(i, n, r, o), [x2, y2] = RING5(i + 1, n, r, o); ZONES.push({ x, y, vx: 0, vy: 0, r: 29, t: 0, dur: 1e6, every: 1e6, next: 1e6, look: 'rubber', c: '#fff', d: '#000', m: { m: 0 }, pad: { a: Math.atan2(y2 - y, x2 - x), d: Math.hypot(x2 - x, y2 - y) } }); } }
  const startFaces = () => { if (ringStart('nika2', ['quadra'], 'QUADRA OF THE FOUR FACES', 'Every face fears only one Gear. Its colour tells you which. In this ring your Gears come back quickly.')) player.gearCd = 0; };
  const startVarga = () => ringStart('nika3', ['varga'], 'VARGA, WHO BROKE THE DRUM', 'He remembers your last ability: never use the same one twice in a row.');
  const startFinal = () => { if (ringStart('nika5', ['varga'], 'THE LAST BEAT', 'He is not holding back any more.')) { const e = TRIAL.list[0]; e.maxHp = e.hp = Math.round(e.maxHp * 1.2); } };
  function startBare() { if (!ringStart('nika4', [], 'ONLY RUBBER', 'No Gears. Only the body you have always had.')) return; const p = player; if (p.gear) { gearOff(); delete p.buffs.spent; } p.gearCd = 0; TRIAL.c = -1; nextLesson(); }
  function nextLesson() { const p = player, T = U5.trial; TRIAL.c++; TRIAL.n = 0; TRIAL.used = {}; TRIAL.stars = null; for (const z of ZONES) if (z.pad) z.dur = z.t + .3; const add = (k, x, y) => { const e = spawnEnemy(k, x, y); e.state = k === 'drum' ? 'idle' : 'chase'; TRIAL.list.push(e); return e; };
    if (TRIAL.c === 0) for (let i = 0; i < 3; i++) add('drum', ...RING5(i, 3, 108, -.6)); if (TRIAL.c === 1) pads(4, 74, .4); if (TRIAL.c === 2) { pads(4, 80, .4); TRIAL.clock = T.time; TRIAL.stars = Array.from({ length: T.stars }, (_, i) => RING5(i, T.stars, i % 2 ? 96 : 56, .9)); } if (TRIAL.c === 3) { pads(3, 84, 1.2); add('tumbler', RING0.x + 60, RING0.y); }
    if (TRIAL.c > 3) { TRIAL.q = null; TRIAL.list = []; p.zPad = 0; p.nq.s = 5; banner('THE BODY REMEMBERS', 'gold', 3000); toast('Go back to Mama Dunbo.'); SFX.felled(); saveNow(); } else { if (TRIAL.c) { banner('GOOD', 'gold', 1000); SFX.felled(); } toast(LESSON()); } renderQuest(); }
  function nikaTrial(dt) { const p = player, T = U5.trial; if (TRIAL.hold > 0) { TRIAL.hold -= dt; if (p.gear === 'gear5' && p.state !== 'attack') TRIAL.hold = Math.min(TRIAL.hold, .4); }
    if (TRIAL.q === 'nika2') { p.gearCd = Math.max(0, p.gearCd - dt * 9); if (p.gear) p.gearT = Math.max(p.gearT, 8); delete p.buffs.spent; if (p.state === 'move') p.st = Math.min(p.maxSt, p.st + p.regen * .7 * dt); }
    for (const e of TRIAL.list) { const E = e.def, a = Math.atan2(RING0.y - e.y, RING0.x - e.x); if (Math.hypot(e.x - RING0.x, e.y - RING0.y) > UQ.ring - 6 && !E.still) { e.vx += Math.cos(a) * 60; e.vy += Math.sin(a) * 60; } if (E.phases) { const n = E.phases.filter((f) => e.hp / e.maxHp <= f.at).length; if (n > (e.ph || 0)) { e.ph = n; giveFlasks(COMBAT.BOSS_FLASKS); const f = E.phases[n - 1]; e.fast = f.fast; e.quick = f.quick; e.poise = E.poise; e.state = 'chase'; e.cd = .5; RING.push({ x: e.x, y: e.y - 10, r: 70, t: 0, c: '#c02744' }); shake = 6; noise(.6, .18, 150); tone(48, .8, 'sawtooth', .12, 24); banner(n > 1 ? 'VARGA STOPS PLAYING' : 'VARGA IS ANGRY', 'red', 1600); } } }
    if (TRIAL.q === 'nika5' && TRIAL.loan === 'gear5') { p.gearT = Math.max(p.gearT, 12); p.st = Math.max(p.st, p.maxSt * .3); p.exhausted = false; } if (TRIAL.q === 'nika5' && !TRIAL.woke && TRIAL.list[0] && TRIAL.list[0].hp < TRIAL.list[0].maxHp * .5 && ['move', 'dodgeRec'].includes(p.state)) { p.hp = Math.min(p.hp, Math.ceil(p.maxHp * .2)); shake = 14; noise(.6, .25, 120); floater(p.x, p.y - 60, 'CRUSHED', '#ff5a5a', true); wakeUp(); }
    if (TRIAL.q !== 'nika4') return; if (TRIAL.clock > 0 && TRIAL.c === 2) { const w = Math.ceil(TRIAL.clock); TRIAL.clock -= dt; if (Math.ceil(TRIAL.clock) !== w) renderQuest(); if (TRIAL.clock <= 0) { toast('Too slow. Once more.'); TRIAL.c--; nextLesson(); } }
    if (!(p.z > 0) && ['move', 'dodge', 'dodgeRec'].includes(p.state)) { const z = ZONES.find((q) => q.pad && q.t < q.dur - .3 && Math.hypot(p.x - q.x, (p.y - q.y) / .72) < q.r); if (z) { const v = z.pad.d / .8; p.zPad = 1; p.z = .1; p.zv = 188; p.vx = Math.cos(z.pad.a) * v; p.vy = Math.sin(z.pad.a) * v; p.state = 'move'; p.landT = 0; z.hit = performance.now(); z.hx = p.x; z.hy = p.y; BG.boing(p.x, p.y, 1); TRIAL.n = (TRIAL.n || 0) + 1; TRIAL.air = 1; if (TRIAL.c === 1) { if (TRIAL.n >= T.bounces) nextLesson(); else renderQuest(); } } else if (TRIAL.air && TRIAL.c === 1 && p.landT > .05) { TRIAL.air = 0; if (TRIAL.n) { TRIAL.n = 0; floater(p.x, p.y - 60, 'grass!', '#aaa'); renderQuest(); } } }
    if (TRIAL.stars && p.z > 12) { const i = TRIAL.stars.findIndex(([x, y]) => Math.hypot(p.x - x, p.y - y) < 20); if (i >= 0) { TRIAL.stars.splice(i, 1); tone(880, .1, 'triangle', .07); tone(1320, .16, 'triangle', .06, 0, .07); if (!TRIAL.stars.length) nextLesson(); else renderQuest(); } } }
  // hits that count in the lessons. false = this blow does nothing
  function lessonHit(t, m) { const p = player; if (t.kind === 'drum') { if (m.fruit !== 'gomu' || Math.hypot(t.x - p.x, t.y - p.y) < U5.trial.far) { floater(t.x, t.y - 60, m.fruit === 'gomu' ? 'from further away' : 'with your rubber', '#aaa'); return false; } tone(98, .5, 'sine', .25, -18); const i = enemies.indexOf(t); if (i >= 0) enemies.splice(i, 1); t.alive = false; TRIAL.list = TRIAL.list.filter((e) => e !== t); spark(t.x, t.y - 26, '#ffd060', 24, 110); if (p.lock === t) p.lock = null; if (!TRIAL.list.length) nextLesson(); else renderQuest(); return false; }
    if (t.kind === 'tumbler') { const k = m.fruit === 'gomu' ? m.parts : null, n = Object.keys(TRIAL.used).length; if (k) TRIAL.used[k] = 1; if (p.z > 4) TRIAL.used.air = 1; if (Object.keys(TRIAL.used).length > n) { floater(t.x, t.y - 80, `${Object.keys(TRIAL.used).length} / 4`, '#ffd060', true); renderQuest(); } } return true; }
  function nikaKill(t) { const p = player; TRIAL.list = TRIAL.list.filter((e) => e !== t); if (t.def.faces) { TRIAL.q = null; p.nq.s = 3; banner('FOUR FACES, ONE FRUIT', 'gold', 3000); toast('Go back to Mama Dunbo.'); } else if (t.kind === 'tumbler') { nextLesson(); return; } else if (TRIAL.q === 'nika3') { TRIAL.q = null; p.nq.s = 4; banner('HE ONLY STEPPED BACK', 'gold', 3000); toast('Go back to Mama Dunbo.'); } else if (TRIAL.q === 'nika5') { TRIAL.q = null; TRIAL.loan = null; TRIAL.woke = 0; p.nq.s = 6; p.forms.gear5 = true; p.lastGear = 'gear5'; p.gearT = Math.min(p.gearT, 14); banner('GEAR 5 AWAKENED', 'gold', 4200); toast('Dawn Rocket, Dawn Gatling, Bajrang Gun are yours for ever. The other techniques come with mastery.'); SFX.felled(); [0, .3, .42, .8, 1.1, 1.22].forEach((d, i) => tone(i % 3 ? 88 : 62, .2, 'sine', .25, -18, d)); } renderQuest(); saveNow(); }
  // the moment: the fight stops, the heart starts
  function wakeUp() { const p = player; TRIAL.woke = 1; TRIAL.loan = 'gear5'; TRIAL.hold = 6; p.buffer = null; p.gearCd = 0; p.exhausted = false; delete p.buffs.spent; if (p.gear) { gearOff(); delete p.buffs.spent; p.gearCd = 0; } for (const e of TRIAL.list) { e.state = 'idle'; e.atk = null; e.vx = e.vy = 0; } p.hp = Math.max(1, p.hp); p.st = p.maxSt; p.poison = 0; p.z = p.zv = 0; p.vx = p.vy = 0; p.state = 'move'; p.move = null; p.lock = null; p.blocking = false; p.g5 = 0; p.invuln = 6; $('#banner').className = ''; toast('…dum. Dum-dum.'); const o = N5.on; startMove('gear', { ...o, wu: 3.6, parts: 'gear', clip: 'cast:gear5on', on: 'gear5' }); }
  function dunboMenu() {
    const q = player.nq, li = (L) => `<div style="margin:8px 0">${L.map(([t, ok]) => `<div style="font-size:18px;padding:2px 0;color:${ok ? 'var(--good)' : 'var(--txt)'}">${ok ? '◆' : '◇'} ${esc(t)}</div>`).join('')}</div>`, say = (t) => `<p style="font-size:19px;line-height:1.35;margin:0 0 8px">${t}</p>`, bye = MI('Leave', () => closeMenu()), title = 'Mama Dunbo <small style="font-size:18px;color:var(--dim)">The Rhythm of Liberation</small>';
    if (player.fruit !== 'gomu') return { title, html: say('“Sit, sit. Put your ear on the drum. Hear it? No? Then it is only a drum, and I am only an old woman with a drum.”') + say('“My grandmother said one day someone would sit there and hear it answer. I have been playing for sixty-one years.”'), items: [bye] };
    if (q.s === 0) { const L = needsN(), ok = L.every((n) => n[1]); return { title, html: say('“Put your ear here. …There. Did you feel that? It skipped. It never skips.”') + say('“You think you ate a fruit that makes people stretch. Hm. And you are a captain with a ship to chase and no time for old songs. Fine. Come back when nothing you have is enough any more.”') + say(ok ? '“…Oh. That is already today, is it?”' : '“You are still learning to use what they told you it was:”') + li(L), items: [MI('Ask about the song', () => { if (!ok) { toast('You do not meet every requirement yet.'); return; } q.s = 1; q.k = 0; saveNow(); renderQuest(); renderMenu(); }, ok ? '' : 'dis'), bye] }; }
    if (q.s === 1) { const n = [0, 1, 2].filter((i) => q.k & (1 << i)).length; return { title, html: say('“I only know the rhythm. The words are on three stones: one to the east beyond the palms, one in the west where the sun sets, one to the south. I cannot walk that far. You can. Read them slowly.”') + li(STELES.map((s, i) => [s.name, !!(q.k & (1 << i))])) + (n === 3 ? say('“So. A fruit with a borrowed name. Now you know why nobody ever told you. They were not hiding it from you, child. They were afraid of it.”') : ''), items: [...(n === 3 ? [MI('“What do I have to do?”', () => { q.s = 2; saveNow(); renderQuest(); renderMenu(); })] : []), bye] }; }
    if (q.s === 2) return { title, html: say('“Quick, big, strong, clever. Four ways to ask the same body for something. Show me you can ask in all four, without stopping to think.”') + say('“Quadra wears a face for each. Red for the fast blood, orange for the big bones, crimson for the iron balloon, violet for the snake. The wrong question gets no answer.”'), items: [MI('Challenge Quadra', startFaces), bye] };
    if (q.s === 3) return { title, html: say('“That was the easy one. There is a man, Varga. He cut the third stone. He says a song like this gets people killed, and he is not completely wrong.”') + say('“He never forgets a blow he has seen. If you hit him twice with the same thing, he smiles.”'), items: [MI('Face Varga', startVarga), bye] };
    if (q.s === 4) return { title, html: say('“You won and nothing happened. Good. If winning were enough, the strong would all be free.”') + say('“Take off the Gears. All of them. You have been wearing them like armour. Go and play with my drums: reach, bounce, catch, invent. Like when you were small and nobody was looking.”'), items: [MI('Enter the ring with nothing', startBare), bye] };
    if (q.s === 5) return { title, html: say('“He is coming back. This time he will not step aside, and you will lose, I think. I am sorry. I would tell you to run, but you have that face.”') + say('“When it gets very quiet, listen. That is all I know.”'), items: [MI('Go out and meet him', startFinal), bye] };
    return { title, html: say('“Sixty-one years! Sixty-one! I nearly burned this thing for firewood twice.”') + say('“Do not try to be strong with it. Be silly with it. It hates being bored.”') + li([[`Mastery of Gear 5: rank ${Math.max(1, N5.ranks.filter((v) => player.nx >= v).length)} of 5 (${player.nx} points). New tricks count more than repeated ones`, player.nx >= N5.ranks[4]]]), items: [bye] };
  }
  function wrenMenu() {
    const q = player.wq, li = (L) => `<div style="margin:8px 0">${L.map(([t, ok]) => `<div style="font-size:18px;padding:2px 0;color:${ok ? 'var(--good)' : 'var(--txt)'}">${ok ? '◆' : '◇'} ${esc(t)}</div>`).join('')}</div>`, say = (t) => `<p style="font-size:19px;line-height:1.35;margin:0 0 8px">${t}</p>`, bye = MI('Leave', () => closeMenu()), title = 'Sister Wren <small style="font-size:18px;color:var(--dim)">The Uncatchable</small>';
    if (player.fruit !== 'gomu') return { title, html: say('“Shh. I am listening to that gull. In a moment it will turn left… There.”') + say('“What I teach needs an arm that can change its mind halfway. Yours cannot. No offence.”'), items: [bye] };
    if (q.s === 0) { const L = needsW(), ok = L.every((n) => n[1]); return { title, html: say('“I heard you from the beach: big steps, bigger fists. And how many of your punches hit the place where somebody <i>was</i>?”') + say('“Look at this target. Empty, yes? Everyone looks at the target. Look at where it is going to be.”') + say(ok ? '“You hear better than you walk. We can begin.”' : '“You are not ready to listen yet:”') + li(L), items: [MI('Begin: Observation', () => { if (!ok) { toast('You do not meet every requirement yet.'); return; } q.s = 1; q.d = q.h = 0; saveNow(); renderQuest(); renderMenu(); }, ok ? '' : 'dis'), bye] }; }
    if (q.s === 1) return { title, html: say('“First lesson, out there with the Marines. Let them swing, and be somewhere else. Then hit them while they walk, not while they wait. Single blows, please: a storm of fists teaches nothing.”') + li(trialsW()), items: [bye] };
    if (q.s === 2) return { title, html: say('“Now the strange part. Keep the body thin. Put the strength in the arm, and let it turn. Every corner pushes it: an angry rope, a snake in tall grass. I call it Python.”') + say('“My two students will run and dodge. Bend my lesson around them. I will lend you the shape for as long as you stay in the ring.”') + li(trialsW()), items: [MI('Enter the ring', startPython), bye] };
    if (q.s === 3) return { title, html: say('“Sable has not been touched in four years. She sees a fist leave the shoulder and she is gone, and then she is behind you.”') + say('“She must land somewhere, though. Everybody does.”'), items: [MI('Challenge Sable', startSable), bye] };
    if (q.s === 4) return { title, html: say('“You did not chase her. You waited where she was going. Even I did not hear that one coming.”') + say('“Breathe out this time, not in. Everything thin, everything fast.”'), items: [MI('Breathe out and let the hair rise', awakenSnake), bye] };
    return { title, html: say('“Walk softly. And when you fight something slow and heavy, go back to being a balloon: snakes do not break walls.”') + li([[`Mastery of the form: rank ${sRank()} of 5 (${player.sx} hits)`, sRank() >= 5]]), items: [bye] };
  }
  function hermitMenu() {
    const q = player.mq, li = (L) => `<div style="margin:8px 0">${L.map(([t, ok]) => `<div style="font-size:18px;padding:2px 0;color:${ok ? 'var(--good)' : 'var(--txt)'}">${ok ? '◆' : '◇'} ${esc(t)}</div>`).join('')}</div>`, say = (t) => `<p style="font-size:19px;line-height:1.35;margin:0 0 8px">${t}</p>`, bye = MI('Leave', () => closeMenu()), title = 'Old Morrow <small style="font-size:18px;color:var(--dim)">The Weight of Haki</small>';
    if (player.fruit !== 'gomu') return { title, html: say('“I spent forty years learning how to make skin harder than iron. What I know is useless to you: my last lesson needs a body that stretches. Come back if you ever eat such a fruit.”'), items: [bye] };
    if (q.s === 0) { const L = needs(), ok = L.every((n) => n[1]); return { title, html: say('“Rubber, are you? Then read this. My teacher wrote it the year her ship went down.”') + say('<i>“Stretching is a habit. Filling a limb with air is a trick. But harden the skin first, and only then fill the muscle: now the air cannot get out. It pushes. Such a body never stands still, and what it lets go of, nobody stops.”</i>') + say(ok ? '“You are ready to try. Three trials, in any order.”' : '“Do not try it yet. You would burst. First become strong enough:”') + li(L), items: [MI('Begin the trials', () => { q.s = 1; TRIAL.until = 0; saveNow(); renderQuest(); renderMenu(); }, ok ? '' : 'dis'), bye].map((x) => (x.cls === 'dis' ? { ...x, fn: () => toast('You do not meet every requirement yet.') } : x)) }; }
    if (q.s === 1) return { title, html: say('“Hard skin. Big muscles. And the patience to let go at the right moment. Show me all three.”') + li(trials()), items: [...(q.b < UQ.trial.hits ? [MI(`Start the clock for Muscle control (${UQ.trial.time}s)`, () => { q.b = 0; TRIAL.until = UQ.trial.time; closeMenu(); renderQuest(); toast('Go! Gear 3, and do not miss.'); })] : []), bye] };
    if (q.s === 2) return { title, html: say('“Good. Now somebody who does not fall over when you touch him. Gorm carried anchors for a living. He keeps his guard up, he hits like a falling mast, and he is slow to stand up again after a blow. That is your moment.”') + say('Stay inside the ring. If you leave it or fall, you can try again.'), items: [MI('Enter the ring', startTrial), bye] };
    if (q.s === 3) return { title, html: say('“You waited. You did not waste a single blow. That is all there is to learn: harden, fill, hold, let go.”') + say('“Bite your arm. Breathe in. I will stand a little further back.”'), items: [MI('Harden your arm and breathe in', awaken), bye] };
    return { title, html: say('“Look at you, bouncing about like a cork. Remember: when the air is gone, you are only tired. Keep your guard up and wait for it to come back.”') + say('“There is another way to use that body, thin and quick, with fists that turn corners. But for that one you must learn to see before you learn to hit.”'), items: [bye] };
  }
  const tapGear = () => { const id = player.lastGear; return id && !gearWhy(GEARBY[id]) ? id : 'gear2'; }; // a tap brings back the last Gear you used
  function gearOn(id) { const p = player, G = GEARBY[id]; if (p.gear === id) return; cdsFor(cdKey()); p.gcds[cdKey()] = p.fcd; spend(G.cost); p.gear = p.lastGear = id; p.gearT = G.dur; p.fcd = cdsFor(cdKey()); if (id === 'gear5') { if (TRIAL.loan === 'gear5') p.hp = Math.max(p.hp, Math.round(p.maxHp * .7)); p.airN = nBounces(); p.landT = 9; p.bz = 0; for (let i = 0; i < 6; i++) later(1 + i * .3, () => NIKA.warm(i)); /* the giant fist is painted ahead of time, one size at a time */ STEAM.whiff(p.x, p.y, 30 * p.scale, 26, 1.5); SHOCK.t = .3; shake = 8; hitStop = .1; complete('gear5'); } delete p.buffs.spent; if (id === 'gear2') { shake = 6; hitStop = 0.07; } if (id === 'gear3') p.gz = 1; if (id === 'bounceman') { p.airN = G.air.bounces; p.landT = 9; p.hopT = 0; STEAM.whiff(p.x, p.y, 30 * p.scale, 24, 1.3); shake = 7; hitStop = 0.08; complete('bounceman'); } if (id === 'snakeman') { STEAM.whiff(p.x, p.y, 34 * p.scale, 16, 1.2); shake = 5; hitStop = 0.06; complete('snakeman'); } floater(p.x, p.y - 66 * p.scale, G.name.toUpperCase() + '!', G.color, true); noise(.55, .16, 1100); tone(70, .4, 'sawtooth', .1, -25); tone(150, .35, 'triangle', .08, 330); tell({ k: 'cry', t: G.name + '!', c: G.color }); if (id === 'gear2') tell({ k: 'puff', x: Math.round(p.x), y: Math.round(p.y), b: 6 }); complete('gear'); if (id === 'gear3') complete('gear3'); }
  // whatever ends a Gear passes here: every bonus lives in gm(), so nothing can stay behind
  function gearOff(hot) { const p = player, G = gearOf(p); if (!G) return; if (p.gear === 'gear3' && p.state === 'dead') { const c = Math.cos(p.face), h = p.g3h || { x: -c * 20, y: 0, z: 14 }; for (let i = 0; i < 4; i++) STEAM.air(p.x + h.x * (1 - i * .22), p.y + h.y, h.z + i * 4, i * 1.6, 5); noise(.45, .1, 900); tone(420, .5, 'triangle', .05, -330); } p.gcds[cdKey()] = p.fcd; p.gearT0 = p.gearT; if (p.gear === 'gear5') { ungiant(); for (const z of ZONES) if (z.look === 'rubber' && z.own) z.dur = Math.min(z.dur, z.t + .9); for (const o of obstacles) if (o.rub) o.rub = Math.min(o.rub, performance.now() + 900); } p.gear = null; p.gearT = 0; p.fcd = cdsFor('base'); p.gearCd = hot ? G.heat.cd : G.cd; p.fall = false; if (p.state === 'dead') { if (G.gear === 4 || G.id === 'gear5') { STEAM.whiff(p.x, p.y, 24, 16, .9); noise(.6, .1, 800); } return; } if (G.spent) p.buffs.spent = { id: 'spent', t: hot || p.gearT0 <= .1 ? G.spent.full : G.spent.early, speed: G.spent.speed, atk: G.spent.atk, stRegen: G.spent.stRegen }; if (G.id !== 'gear2' || hot) (G.gear === 4 || G.id === 'gear5' ? STEAM.whiff : STEAM.burst)(p.x, p.y, 26 * p.scale, hot ? 16 : 8, .7); noise(.4, .08, 600); tell({ k: 'puff', x: Math.round(p.x), y: Math.round(p.y), b: 6 });
    if (hot) { p.state = 'stagger'; p.t = 0; p.stunFor = G.heat.stun; p.move = null; p.blocking = false; floater(p.x, p.y - 66, 'OUT OF BREATH', '#ff9a8a', true); } }
  const bm = (k) => { let v = gm(k); for (const b of Object.values(player.buffs)) v *= b[k] || 1; const f = flameState(); return v * ((f && f[k]) || 1); };
  const lasting = (k) => Object.values(player.buffs).reduce((v, b) => v * (b[k] || 1), 1); // only what lasts for a while (a meal, tiredness), without gears and flames
  const bmax = (k) => Math.max(0, ...Object.values(player.buffs).map((b) => b[k] || 0));
  // forms: every fruit with `hybrid` in its data has one. isHyb = the leopard, isDrg = the dragon
  // hybOf = the data of the form you are in (as a human: of the first one), lvOf = its level, isFull = the Full Dragon
  const hybOf = (p = player) => { const F = COMBAT.FRUITS[p.fruit] || {}; return (p.form === 'dragon' && F.full) || F.hybrid || null; }, lvOf = (X) => { const p = player, F = COMBAT.FRUITS[p.fruit]; if (!X) return 0; if (p.tf.max || p.tf[X.tf]) return X.mast.xp.length; return (X.after ? lvOf(F[X.after]) : masteryLv(p.fruit)) < X.need ? 0 : X.mast.xp.filter((x) => (p.mastery[X.key] || 0) >= x).length; }, hybLv = () => lvOf(hybOf()), isFull = (p = player) => p.fruit === 'seiryu' && p.form === 'dragon', isHyb = (p = player) => p.fruit === 'neko' && (p.form === 'hybrid' || p.form === 'leopard'), isLeo = (p = player) => p.fruit === 'neko' && p.form === 'leopard', isDrg = (p = player) => p.fruit === 'seiryu' && p.form === 'hybrid';
  function trainHyb(n) { const p = player, X = hybOf(), was = hybLv(); p.mastery[X.key] = (p.mastery[X.key] || 0) + n; const lv = hybLv(); if (lv > was) { toast(`${X.after ? 'Dragon' : 'Hybrid'} mastery ${lv}: ${X.mast.says[lv - 1]}`); const up = (COMBAT.FRUITS[p.fruit] || {}).full; const leo = (COMBAT.FRUITS[p.fruit] || {}).leopard; if (!X.after && leo && lv === leo.need && was < leo.need) { banner('FULL LEOPARD', 'gold', 2600); later(1.5, () => toast(`Hold ${keyOf('gear')} in the Hybrid Form: four legs and black fire`)); } if (!X.after && up && lv === up.need && was < up.need) { banner('FULL DRAGON', 'gold', 2600); later(1.5, () => toast(`Hold ${keyOf('gear')} in the Hybrid Form: the sky is yours`)); } SFX.felled(); } save(); }
  const mastOf = (id) => (COMBAT.FRUITS[id] || {}).mast || COMBAT.MASTERY, masteryXp = (id) => player.mastery[id] || 0, masteryLv = (id) => (player.tf.max && id === player.fruit ? mastOf(id).xp.length : (id === 'gura' || id === 'seiryu') && (player.tf[id] || (id === 'seiryu' && (player.tf.dragon || player.tf.azure))) ? mastOf(id).xp.length : id === 'neko' && (player.tf.neko || player.tf.hybrid) ? mastOf(id).xp.length : mastOf(id).xp.filter((x) => masteryXp(id) >= x).length);
  function train(id, n) { if (id === player.fruit && ['hybrid', 'dragon', 'leopard'].includes(player.form) && hybOf()) return trainHyb(n); const was = masteryLv(id), h0 = id === player.fruit && hybOf() ? hybLv() : 1; player.mastery[id] = masteryXp(id) + n; const lv = masteryLv(id); if (lv > was) { toast(mastOf(id).says ? `${mastOf(id).title || 'Leopard'} mastery ${lv}: ${mastOf(id).says[lv - 1]}` : `${COMBAT.FRUITS[id].name}: mastery level ${lv}. More damage, shorter cooldowns.`); SFX.felled(); if (id === 'seiryu') applyStats(); if (!h0 && hybLv()) { banner('HYBRID FORM', 'gold', 2600); later(1.5, () => toast(`The ${id === 'neko' ? 'leopard' : 'dragon'} wants to come out: ${keyOf('gear')} to transform`)); } } save(); }
  const formOf = (F, a) => (F.full && F.full.moves.some((m) => m.cast === a.cast) ? F.full : F.hybrid);
  function abilityDamage(F, a) { const R = COMBAT.RACE_FLAME[PC.race]; return Math.round(a.dmg * fruitPower(A0.wil, PROG.levelOf(prog)) * (1 + mastOf(F.id).dmg * masteryLv(F.id)) * (a.hlv ? 1 + formOf(F, a).mast.dmg * lvOf(formOf(F, a)) : 1) * (a.parts === 'szcrush' && masteryLv('seiryu') >= 10 ? 1.08 : 1) * (R && R.fire && F.id === 'mera' ? R.fire : 1) * (F.id === 'neko' && isLeo() ? F.leopard.damage : 1) * (now4() && F.special || 1)); } // special: this fruit's Z, X and C, balanced by itself (not in the Admiral's fight)
  const cooldownOf = (F, a) => +(a.cd * (1 - mastOf(F.id).cd * masteryLv(F.id)) * (a.hlv ? 1 - formOf(F, a).mast.cd * lvOf(formOf(F, a)) : 1) * (now4() ? ST.fruitCdMul : 1)).toFixed(1);
  // ----- Gear 5: rubber ground (areas in ZONES), rubber rocks (o.rub = until when), jump, rebounds, giant, mastery. Settings: GEARS.gear5 -----
  const SHOCK = { t: 0, big: 0 }, nEnv = { wall: 0, pad: 0 }, nBounces = () => N5.air.bounces + (nRank() >= 2 ? 1 : 0);
  function nPoint(n) { const p = player; if (p.gear !== 'gear5' || !p.forms.gear5 || TRIAL.q) return; const was = N5.ranks.filter((v) => p.nx >= v).length; p.nx += n; const now = N5.ranks.filter((v) => p.nx >= v).length; if (now > was) { toast(`Gear 5 mastery: rank ${now}. ${['', 'One more rebound. New: Dawn Whip and Dawn Stamp.', 'Rubber lasts longer. New: Dawn Cymbal and Mole Pistol.', 'Everything costs less. New: Lightning.', 'New: Gigant. You are free.'][now - 1]}`); SFX.felled(); } save(); }
  const rubberAt = (x, y) => ZONES.find((z) => z.look === 'rubber' && z.t < z.dur - .15 && Math.hypot(x - z.x, (y - z.y) / .72) < z.r) || null;
  const ripple = (x, y) => { const z = rubberAt(x, y); if (z) { z.hit = performance.now(); z.hx = x; z.hy = y; } return z; };
  function addPatch(x, y, r, own, dur) { ZONES.push({ x, y, vx: 0, vy: 0, r, t: 0, dur, every: 99, next: 99, look: 'rubber', c: '#fff', d: '#000', own, m: { m: 0 } }); softRocks(x, y, r, dur); }
  const softRocks = (x, y, r, dur) => { for (const o of obstacles) if (o.kind === 'rock' && Math.hypot(o.x - x, (o.y - y) / .72) < r + o.r * .5) rubRock(o, dur); };
  function wakeGround(x, y, r) { if (!walkable(x, y)) return; const E = N5.env, dur = E.dur * (nRank() >= 3 ? 1.4 : 1), old = ZONES.find((z) => z.look === 'rubber' && z.own && Math.hypot(z.x - x, z.y - y) < Math.max(z.r, r) * .5); if (old) { old.dur = Math.max(old.dur, old.t + dur); old.r = Math.max(old.r, r); old.hit = performance.now(); old.hx = x; old.hy = y; softRocks(old.x, old.y, old.r, dur); tell({ k: 'puff', x: Math.round(old.x), y: Math.round(old.y), b: 21, a: r3(old.r / 40) }); return; } const L = ZONES.filter((z) => z.look === 'rubber' && z.own && z.dur - z.t > .5); if (L.length >= E.max) L[0].dur = L[0].t + .4; addPatch(x, y, r, 1, dur); tone(150, .35, 'triangle', .09, 260); tone(90, .3, 'sine', .1, 60, .05); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: 21, a: r3(r / 40) }); }
  function rubRock(o, dur) { const now = performance.now(), L = obstacles.filter((q) => q.rub > now); if (!(o.rub > now) && L.length >= N5.env.rocks) return; o.rub = now + dur * 1000; o.rubHit = now; }
  function jump5() { const p = player, B = N5.air; if (p.z > 2) return; if (!canAct()) { floater(p.x, p.y - 54, 'No stamina', '#d88a3a'); return; } p.leap = 1; startDodge(); p.leap = 0; spend(B.jump * .4); p.zv = B.up; p.z = .1; p.ghost = true; tone(140, .3, 'triangle', .11, 420); noise(.12, .07, 900); STEAM.dust(p.x, p.y, 7, .8); ripple(p.x, p.y); }
  // back on the ground: on rubber you go up again while you keep running, on top of a rubber rock always
  // and the island gets ready where you are going to land next
  function nikaLand(x, y) { const p = player, B = N5.air, z = ripple(x, y), rock = obstacles.find((o) => o.rub > performance.now() && Math.hypot(o.x - x, o.y - y) < o.r + p.r); if (rock) BG.bounceRock(rock); if (p.gear === 'gear5' && p.airN > 0 && (rock || (z && IN.down('sprint'))) && ['move', 'dodge', 'dodgeRec'].includes(p.state) && p.st > 0) { p.airN--; spend(B.cost); p.zv = B.up * (rock ? 1.15 : 1); p.z = .1; p.landT = 0; BG.boing(x, y, 1); const v = Math.hypot(p.vx, p.vy); if (v > 20) { p.vx *= 1.25; p.vy *= 1.25; const u = 104 / v; if (p.airN > 0 && !rubberAt(x + p.vx / 1.25 * u, y + p.vy / 1.25 * u)) { spend(N5.env.cost); wakeGround(x + p.vx / 1.25 * u, y + p.vy / 1.25 * u, N5.env.r); } } return; } if (z && z.pad && p.airN > 0 && p.fruit === 'gomu') { /* pads fling by themselves */ } p.zPad = 0; BG.boing(x, y, 0); STEAM.dust(x, y, 6, .7); }
  function ungiant() { const p = player; if (!(p.gig > 0)) return; p.gig = 0; p.r = BODY.r || 6; STEAM.whiff(p.x, p.y, 40, 20, 1.3); noise(.6, .1, 700); tone(300, .5, 'triangle', .08, -200); }
  function nikaTick(dt) { const p = player, now = performance.now(); SHOCK.t = Math.max(0, SHOCK.t - dt); if (IN.pressed('tech') && p.gear === 'gear5' && p.state !== 'dead' && !WHEEL.open) { p.gcds[cdKey()] = p.fcd; p.g5 = (p.g5 + 1) % 3; p.fcd = cdsFor(cdKey()); tone(440 + p.g5 * 110, .08, 'triangle', .07, 120); save(); }
    if (p.gig > 0) { p.gig -= dt; p.gearT -= dt * N5.gigant.drain; p.stUsedT = 0; if (p.gig <= 0 || p.state === 'dead') { p.gig = .001; ungiant(); } }
    if (p.gig > 0 && p.state === 'move' && !(p.z > 4) && Math.hypot(p.vx, p.vy) > 30 && now > (p.gstep || 0)) { p.gstep = now + 380; shake = Math.max(shake, 2.5); noise(.2, .14, 130); tone(52, .22, 'sine', .15, -16); PUFF(p.x, p.y, 131); tell({ k: 'puff', x: Math.round(p.x), y: Math.round(p.y), b: 131 }); if (!ADMIRAL.running) for (const e of BG.targets()) if (Math.hypot(e.x - p.x, (e.y - p.y) * 1.3) < 100) BG.toon(e, 'spring', .35); } // the ground shakes under him
    if (p.gear === 'gear5') { p.ghost = p.z > 11 || (p.state === 'attack' && p.ghost); const v = Math.hypot(p.vx, p.vy); if (v > 90 && !(p.z > 6) && now > (p.rbT || 0)) for (const o of obstacles) if (o.rub > now && Math.hypot(o.x - p.x, (o.y - p.y) * 1.4) < o.r + p.r + 3) { p.rbT = now + 350; const n = Math.atan2((p.y - o.y) * 1.4, p.x - o.x); p.vx = Math.cos(n) * 300; p.vy = Math.sin(n) * 300; p.zv = 110; p.z = .1; BG.bounceRock(o); nPoint(1); break; } } }
  // ----- Neko Neko no Mi, human form (neko.js). Instinct = the passive, momentum = p.mom, claws = the fruit's own combo instead of your weapon -----
  const CAT = COMBAT.FRUITS.neko, isCat = (p = player) => p.fruit === 'neko', momLv = (p = player) => (p === player ? (masteryLv('neko') >= 5 ? CAT.momentum.at.filter((v) => p.mom >= v).length : 0) : p.ml || 0), bareHands = () => ['unarmed', 'knuckles'].includes(player.wb.kind), clawOn = (p = player) => isCat(p) && (p.form === 'leopard' || (p !== player ? !!p.claws : p.claw !== 0));
  const clawAtk = () => Math.round(Math.max(bareHands() ? player.wb.old : 0, weaponBuild(DB.unarmed, A0).old) * CAT.instinct.atk * (1 + CAT.mast.dmg * masteryLv('neko')) * (masteryLv('neko') >= 10 ? 1.05 : 1) * (isHyb() ? CAT.hybrid.instinct.atk / CAT.instinct.atk * (1 + CAT.hybrid.mast.dmg * hybLv()) * (hybLv() >= 10 ? 1.05 : 1) : 1) * (isLeo() ? CAT.leopard.damage : 1));
  function apexMod(k) { const I = CAT.hybrid.instinct, lv = hybLv(), L = momLv(), M = CAT.hybrid.momentum, part = lv >= 7 ? 1 : I.early, soft = (v) => 1 + (v - 1) * part; if (k === 'accel') return soft(I.accel) + M.accel * L; if (k === 'tempo') return soft(I.tempo) * (lv >= 3 ? I.quickTempo : 1) - M.tempo * L; if (k === 'atk') return clawOn() ? 1 : I.weapon; if (k === 'regen') return I.regen; if (k === 'stamCost') return .95; return ['speed', 'dodge', 'dodgeTime', 'recover'].includes(k) ? soft(I[k]) : 1; }
  function catMod(k) { if (isHyb()) return apexMod(k) * (isLeo() ? (k === 'speed' ? CAT.leopard.speed : k === 'stamCost' ? CAT.leopard.stamina : 1) : 1); const I = CAT.instinct, lv = masteryLv('neko'), L = momLv(), M = CAT.momentum; if (k === 'speed') return I.speed * (lv >= 6 ? I.m6.speed : 1); if (k === 'accel') return I.accel + M.accel * L; if (k === 'tempo') return (clawOn() ? I.tempo * (lv >= 7 ? I.m7.tempo : 1) : I.tempo) - M.tempo * L; if (k === 'dodge') return I.dodge * (lv >= 6 ? I.m6.dodge : 1); if (k === 'stamCost') return lv >= 8 ? .9 : 1; return I[k] && ['dodgeTime', 'recover'].includes(k) ? I[k] : 1; }
  function addMom(n, why) { const p = player; if (!isCat() || masteryLv('neko') < 5) return; const was = momLv(); p.mom = clamp(p.mom + n, 0, 100); if (n > 0) p.momT = 0; const now = momLv(); if (now > was) { floater(p.x, p.y - 74, CAT.momentum.names[now].toUpperCase(), now > 2 ? '#ff9a1a' : '#ffc83a', true); tone(260 + now * 90, .12, 'triangle', .07, 160); } else if (now < was && why) floater(p.x, p.y - 74, why, '#a89a80'); }
  function catTick(dt) { const p = player; if (!isCat()) { p.mom = 0; return; } const M = CAT.momentum; p.momT += dt; if (p.momT > M.idle && p.mom > 0) p.mom = Math.max(0, p.mom - M.fall * dt); const L = momLv(); for (let i = 0; i < 3; i++) p.fcd[i] = Math.max(0, p.fcd[i] - dt * (isHyb() ? CAT.hybrid.momentum.cd : M.cd) * L); p.formCd = Math.max(0, (p.formCd || 0) - dt); p.leoCd = Math.max(0, (p.leoCd || 0) - dt); if (p.form === 'leopard' && hybLv() < CAT.leopard.need) p.form = 'hybrid'; p.dashCd = Math.max(0, (p.dashCd || 0) - dt); if (!(p.z > 0)) p.airHit = 0; if (isHyb() && !hybLv()) p.form = null;
    if (IN.pressed('tech') && p.state !== 'dead' && !isLeo()) { p.claw = clawOn() ? 0 : 1; floater(p.x, p.y - 66, p.claw ? 'CLAWS' : bareHands() ? 'FISTS' : p.wb.w.name, '#ffc83a', true); tone(p.claw ? 520 : 300, .09, 'triangle', .07, p.claw ? 180 : -80); if (!bareHands()) STEAM.dust(p.x, p.y, 3, .4); save(); lastPow = ''; renderPrompts(); }
    const m = p.state === 'attack' ? p.move : null, w = p.catM; if (w && w.m !== m) { p.catM = null; const hit = w.m.parts ? w.m.n > 0 : w.set.size > 0; if (!hit && w.done) { if (++p.missN >= 3) { p.missN = 0; addMom(-M.miss, 'too many misses'); } } else if (hit) p.missN = 0; } if (m && (m.claw || (m.fruit === 'neko'))) { if (!p.catM) p.catM = { m, set: p.hitSet }; if (p.t > m.wu + m.act) p.catM.done = 1; if (m.claw && p.hitSet) p.catM.set = p.hitSet.size ? p.hitSet : p.catM.set;
      if (m.claw && masteryLv('neko') >= 9 && p.t > m.wu * .4 && p.t < m.wu + m.act && !p.lock) { const v = BG.stick(); if (v != null) { const d = Math.atan2(Math.sin(v - p.face), Math.cos(v - p.face)); p.face += clamp(d, -CAT.instinct.turn * dt, CAT.instinct.turn * dt); } } if (m.claw && p.t >= m.wu && !m.sw) { m.sw = 1; noise(.09, m.big ? .14 : .09, m.big ? 1100 : 2100); tone(m.big ? 210 : 340, .07, 'triangle', .045, 240); if (m.big || m.clip === 'neko:lunge' || m.clip === 'hyb:dash') STEAM.dust(p.x, p.y, 4, .5); if (m.clip === 'hyb:dash') { noise(.16, .14, 1500); tone(180, .16, 'triangle', .07, 260); } if (m.fall) p.zv = Math.min(p.zv, -330); if (m.slam) later(m.fall ? .1 : m.act * .3, () => { if (p.move !== m) return; const f = m.fall ? 6 : 24; BG.crack(p.x + Math.cos(p.face) * f, p.y + Math.sin(p.face) * f * .8, 1); shake = Math.max(shake, 5); noise(.26, .17, 200); }); if (m.clip === 'neko:finish') { later(m.act * .4, () => { if (p.move === m) { PUFF(p.x + Math.cos(p.face) * 20, p.y + Math.sin(p.face) * 14, 32, p.face); shake = Math.max(shake, 6); noise(.3, .18, 190); tell({ k: 'puff', x: Math.round(p.x + Math.cos(p.face) * 20), y: Math.round(p.y + Math.sin(p.face) * 14), b: 32, a: r3(p.face) }); } }); } } } }
  // a leap: dodge while you sprint, or the jump key
  const leapOf = () => (isSei() ? seiBody().leap : isQuake() ? GURA.resonance.leap : isHyb() ? CAT.hybrid.instinct.leap : CAT.instinct.leap);
  function catLeap() { const p = player, B = leapOf(); if (p.z > 2) return; if (!canAct()) { floater(p.x, p.y - 54, 'No stamina', '#d88a3a'); return; } const vx = p.vx, vy = p.vy, m = IN.move(); spend(B.cost); if (m.mag && !p.lock) p.face = Math.atan2(m.y, m.x); p.zv = !B.up6 || masteryLv('neko') < 6 ? B.up : B.up6; p.z = .1; p.vx = vx * (B.push || 1.18); p.vy = vy * (B.push || 1.18); p.airHit = 0; p.landT = 0; p.leapT = performance.now(); noise(.12, .09, 1300); tone(200, .12, 'triangle', .06, 240); STEAM.dust(p.x, p.y, 6, .7); }
  // ----- the Hybrid Form (leopard.js) -----
  const hybWhy = () => (hybLv() ? '' : `needs ${hybOf().needs} mastery ${hybOf().need} (now ${masteryLv(player.fruit)})`);
  function hybKey() { const p = player, X = hybOf(); if (p.state !== 'move' || p.z > 0) { if (p.state !== 'attack' || !X.clip.includes(p.move.clip)) p.buffer = { a: 'gear', t: performance.now(), id: 'hybrid' }; return; } const why = hybWhy(), k = hybLv() >= 2 ? X.fast : 1, on = p.form !== 'hybrid', cost = hybCost(X), T = (on ? X.on : X.off).map((v) => v * k);
    if (why) { floater(p.x, p.y - 54, `Hybrid Form: ${why}`, '#c8a0a0'); return; } if (on && p.formCd > 0) { floater(p.x, p.y - 54, `Hybrid Form: ${Math.ceil(p.formCd)}s`, '#aaa'); return; } if (on && (p.exhausted || p.st < cost)) { floater(p.x, p.y - 54, `Hybrid Form needs ${cost} stamina`, '#d88a3a'); return; } p.blocking = false; startMove('gear', { wu: T[0], act: T[1], rec: T[2], parts: X.parts[on ? 0 : 1], clip: X.clip[on ? 0 : 1] }); }
  // Full Dragon: only out of the hybrid, only under the open sky
  function fullKey() { const p = player, X = COMBAT.FRUITS[p.fruit].full, on = p.form !== 'dragon'; if (p.state !== 'move' || (on && p.z > 0)) { if (p.state !== 'attack' || !X.clip.includes(p.move.clip)) p.buffer = { a: 'gear', t: performance.now(), id: 'dragon' }; return; } const lv = lvOf(X), k = lv >= 2 ? X.fast : 1, T = (on ? X.on : X.off).map((v) => v * k), cost = hybCost(X); if (on) { const no = !lv ? `${X.name}: needs ${X.needs} mastery ${X.need} (now ${lvOf(COMBAT.FRUITS[p.fruit][X.after])})` : PLACE.room ? 'A dragon does not fit in here' : p.formCd > 0 ? `${X.name}: ${Math.ceil(p.formCd)}s` : p.exhausted || p.st < cost ? `${X.name} needs ${cost} stamina` : ''; if (no) { floater(p.x, p.y - 54 * p.scale, no, '#c8a0a0'); return; } } p.blocking = false; startMove('gear', { wu: T[0], act: T[1], rec: T[2], parts: X.parts[on ? 0 : 1], clip: X.clip[on ? 0 : 1] }); }
  // Full Leopard: only out of the Hybrid Form, and a tap takes you back to it
  function leoKey() { const p = player, X = COMBAT.FRUITS[p.fruit].leopard, on = p.form !== 'leopard'; if (p.state !== 'move' || p.z > 0) { if (p.state !== 'attack' || !X.clip.includes(p.move.clip)) p.buffer = { a: 'gear', t: performance.now(), id: 'leopard' }; return; }
    if (on) { const no = p.form !== 'hybrid' ? '' : hybLv() < X.need ? `${X.name}: needs ${X.needs} mastery ${X.need} (now ${hybLv()})` : p.leoCd > 0 ? `${X.name}: ${Math.ceil(p.leoCd)}s` : p.exhausted || p.st < X.cost ? `${X.name} needs ${X.cost} stamina` : ''; if (no) floater(p.x, p.y - 54, no, '#c8a0a0'); if (no || p.form !== 'hybrid') return; } p.blocking = false; const T = on ? X.on : X.off; startMove('gear', { wu: T[0], act: T[1], rec: T[2], parts: X.parts[on ? 0 : 1], clip: X.clip[on ? 0 : 1] }); }
  const hybCost = (X) => Math.round(X.cost * (lvOf(X) >= 2 ? X.lvCost : 1));
  // Flame Dragon: the Full Dragon catches fire for a while, hits harder and leaves enemies burning
  const ablaze = () => player.fire > 0 && isFull();
  function flameKey() { const p = player, X = SEI.full, F = X.flame; if (p.fire > 0) return; const why = lvOf(X) < F.need ? `needs Full Dragon mastery ${F.need} (now ${lvOf(X)})` : p.fireCd > 0 ? `${Math.ceil(p.fireCd)}s` : ''; if (why) { floater(p.x, p.y - 54, `${F.name}: ${why}`, '#c8a0a0'); return; } p.fire = F.time; banner('FLAME DRAGON', 'gold', 1400); AZURE.play('roar'); FG.fx('azroar', p.x, p.y - 30, 0); shake = Math.max(shake, 8); STEAM.dust(p.x, p.y, 10, 1); lastPow = ''; }
  function setForm(f) { const p = player, from = p.form, F0 = COMBAT.FRUITS[p.fruit] || {};
    if (f === 'leopard' || (from === 'leopard' && f === 'hybrid')) { const L = F0.leopard; if (!L || from === f) return; p.form = f; p.combo = 0; if (f === 'leopard') spend(L.cost); else { p.leoCd = L.cd; p.hf = 1; } lastPow = ''; renderPrompts(); saveNow(); return; }
    const X = f === 'dragon' || from === 'dragon' ? F0.full : F0.hybrid; if (from === f || !X) return; const part = p.hp / p.maxHp; p.form = f; p.formCd = X.cd * (lvOf(X) >= 2 ? X.lvCd : 1); if (f === 'dragon') { p.fe = Math.max(p.fe || 0, 70); p.feOut = p.feW = 0; p.prT = 1.2; } if (from === 'dragon') p.hf = 1; p.combo = 0; if (f && from !== 'dragon') spend(hybCost(X)); if (isSei()) { p.hm = 0; applyStats(); p.hp = Math.max(1, Math.min(p.maxHp, Math.round(p.maxHp * part))); } /* the same share of health, more or less of it */ lastPow = ''; renderPrompts(); saveNow(); }
  function catLand(x, y) { const p = player; p.landT = 0; STEAM.dust(x, y, 6, .7); noise(.1, .1, 260); tone(90, .1, 'sine', .1, -20); shake = Math.max(shake, 1.2); }
  // ----- Uo Uo no Mi, Model: Seiryu, normal form (seiryu.js). p.rs = Mythical Resolve (saved), p.hm = Predator's Momentum. The dragon's fists come out by themselves when your hands are empty; with a weapon only if you ask (claw 2) -----
  const SEI = COMBAT.FRUITS.seiryu, isSei = (p = player) => p.fruit === 'seiryu', seiOn = (p = player) => isSei(p) && (p.form === 'dragon' || (p !== player ? !!p.claws : p.claw === 2 || (bareHands() && !p.swim))), stepsOf = (at, v) => at.filter((q) => v >= q).length, resLv = (p = player) => (p !== player ? Math.min(2, p.ml || 0) : isSei() ? stepsOf(SEI.resolve.at, p.rs) : 0), huntLv = () => (isSei() ? stepsOf(huntOf().at, player.hm) : 0), leaper = () => isCat() || isQuake() || isSei();
  const seiAtk = () => Math.round(Math.max(bareHands() ? player.wb.old : 0, weaponBuild(DB.unarmed, A0).old) * seiBody().atk * (1 + SEI.mast.dmg * masteryLv('seiryu')) * (isFull() ? (1 + FUL.mast.dmg * hybLv()) * (hybLv() >= 4 ? 1.05 : 1) : isDrg() ? (1 + DRG.mast.dmg * hybLv()) * (hybLv() >= 3 ? 1.04 : 1) : 1) * (1 + huntOf().atk * huntLv()));
  // the numbers of the body and of the pursuit: one set for each form, never both
  const DRG = SEI.hybrid, FUL = SEI.full, seiBody = () => (isFull() ? FUL.body : isDrg() ? DRG.body : SEI.body), huntOf = () => (isDrg() ? DRG.ferocity : SEI.hunt);
  function seiMod(k) { const B = seiBody(); if (k === 'tempo') return seiOn() ? 1 - huntOf().tempo * huntLv() : 1; if (isDrg() || isFull()) { if (isFull() && k === 'tempo') return 1; if (k === 'take') return B.take / SEI.take * (masteryLv('seiryu') >= 8 ? SEI.body.takeLv : 1); if (k === 'speed' || k === 'regen') return B[k]; } if (k === 'accel') return seiOn() ? B.accel : 1; if (k === 'take') return masteryLv('seiryu') >= 8 ? B.takeLv : 1; return ['push', 'stun', 'dodge', 'dodgeTime', 'recover'].includes(k) ? B[k] : 1; }
  // the hardest blow a Stable Stance can take. For everybody else the rule is the one it always was
  const armorOf = (p) => { if (!isSei()) return Math.max(50, p.poise * 1.6); const [a, b] = (isFull() ? FUL.body : isDrg() ? DRG.body : SEI.resolve).armor[resLv()]; return Math.max(a, p.poise * b); };
  function addRes(n, why) { const p = player, R = SEI.resolve; if (!isSei() || p.state === 'dead') return; const was = resLv(); p.rs = clamp(p.rs + (n > 0 && masteryLv('seiryu') >= 6 ? n * 1.2 : n), 0, 100); if (n > 0) p.rsT = 0; const now = resLv(); if (now > was) { floater(p.x, p.y - 74, R.names[now].toUpperCase(), '#8accff', true); SEIRYU.play('up', now); szPuff(p.x, p.y, 57, 0); } else if (now < was && why) floater(p.x, p.y - 74, why, '#8aa4c0'); }
  // what a blow gives: from a pool that fills slowly, so hitting faster or hitting ten enemies does not fill the meter faster. Nothing from what cannot be hurt
  function hitRes(t, n) { const p = player, d = t.def; if (!d || d.still || d.lesson || (d.figure && !d.clone && t.b && t.b.lit !== false && !(p.haki > 0))) return; const k = Math.min(n, p.rsB); p.rsB -= k; if (k > 0) addRes(k); }
  function addHunt(n) { const p = player; if (!isSei() || isFull()) return; const was = huntLv(); p.hm = clamp(p.hm + n, 0, 100); if (n > 0) p.hmT = 0; if (huntLv() > was && huntLv() > 2) floater(p.x, p.y - 66 * p.scale, huntOf().full || 'RELENTLESS', '#cfe9ff', true); }
  function seiHurt(taken, held, e) { const p = player, R = SEI.resolve, pc = taken / p.maxHp * 100, now = performance.now(); if (pc >= R.hurtMin && now > (p.rsG || 0)) { p.rsG = now + R.hurtGap * 1000; addRes(Math.min(R.hurtMax, pc * R.hurt)); } if (held && p.move && p.move.armorT) { addRes(-R.armorCost); SEIRYU.play('hold'); szPuff(p.x + Math.cos(p.face) * 4, p.y - 22, 56, Math.atan2(e.y - p.y, e.x - p.x)); } }
  function seiFall(s) { const R = SEI.resolve, H = huntOf(); if (s === 'stagger') { addRes(-R.fall, 'resolve broken'); addHunt(-H.fall); } else addHunt(-H.hurt); }
  const szPuff = (x, y, b, a = 0) => { PUFF(x, y, b, a); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b, a: r3(a) }); };
  function seiTick(dt) { const p = player; if (!isSei()) { p.rs = p.hm = 0; return; } const R = SEI.resolve, H = huntOf(), dz = isDrg(); p.formCd = Math.max(0, (p.formCd || 0) - dt); if (p.fire > 0) { p.fire -= dt; if (p.fire <= 0 || !isFull()) { p.fire = 0; p.fireCd = SEI.full.flame.cd; } } else p.fireCd = Math.max(0, (p.fireCd || 0) - dt); p.dashCd = Math.max(0, (p.dashCd || 0) - dt); p.rsT += dt; p.hmT += dt; p.rsB = Math.min(R.pool, p.rsB + R.rate * (isFull() ? FUL.resolve.rate : dz ? DRG.resolve.rate : 1) * dt); if (p.rsT > R.idle) p.rs = Math.max(0, p.rs - R.fade * dt); if (p.hmT > H.idle + ((dz ? hybLv() >= 6 : masteryLv('seiryu') >= 7) ? H.late : 0)) p.hm = Math.max(0, p.hm - H.fade * dt);
    if (IN.pressed('tech') && p.state !== 'dead' && !isFull()) { if (bareHands()) floater(p.x, p.y - 66, 'Your hands are already free', '#8accff'); else { p.claw = p.claw === 2 ? 1 : 2; p.combo = 0; floater(p.x, p.y - 66, p.claw === 2 ? 'DRAGON FISTS' : p.wb.w.name, '#8accff', true); SEIRYU.play('swing', 1); save(); lastPow = ''; renderPrompts(); } }
    const m = p.state === 'attack' ? p.move : null; if (m && m.sei && p.t >= m.wu * .72 && !m.sw) { m.sw = 1; if (m.drg) { if (!m.none) DRAGON.play(m.tail ? 'sweep' : 'swing', m.last || m.type === 'heavy'); } else SEIRYU.play('swing', m.last || m.type === 'heavy'); } if (m && m.sei && (m.last || m.low) && p.t >= m.wu && !m.ft) { m.ft = 1; if (m.drg) STEAM.dust(p.x, p.y, 4, .6); if (m.low) shake = Math.max(shake, 4); }
    if (m && m.sei && m.low && p.t >= m.wu + m.act * .6 && !m.gr) { m.gr = 1; if (!p.hitSet.size) { if (m.drg) { DRAGON.play('ground'); szPuff(p.x + Math.cos(p.face) * 26 * p.scale, p.y + Math.sin(p.face) * 21 * p.scale - 14, SZB[m.fx === 'dgreat' ? 'dgreat' : 'dmaul'], p.face); } else SEIRYU.play('breaker'); } } } // nobody there: the ground takes it
  function seiLand(x, y) { player.landT = 0; const dz = isDrg(); STEAM.dust(x, y, dz ? 13 : 9, dz ? 1.2 : .9); if (dz) GIANT.rocks(x, y, 3, .5); (dz ? DRAGON : SEIRYU).play('land'); shake = Math.max(shake, dz ? 3.4 : 2.2); } // Heavy Landing: only a picture
  const SZB = { knuckle: 46, cross: 47, elbow: 48, thunder: 49, breaker: 50, bagua: 52, crush: 53, dclaw: 71, dfang: 72, dtail: 73, dmaul: 74, dend: 75, dgreat: 76, dbagua: 77, dpass: 78, dlast: 79, dfire: 80, dwall: 81, dburst: 82, dscale: 83, azclaw: 104, aztail: 105, azbite: 106, azcoil: 107, azwrath: 108, azbeam: 109, azblade: 110, azgust: 111, azroar: 112 }; /* azure.js: 104-117 */ // the last thirteen belong to dragon.js
  function seiBlow(t, look, a) { const x = t.x - Math.cos(a) * (look === 'elbow' ? 4 : 1), y = t.y - 23 - (Math.sin(a) > .5 ? 4 : 0); szPuff(x, y, SZB[look] + (SZB[look] > 103 ? 0 : SZB[look] > 70 ? (huntLv() > 1 ? 20 : 0) : ['bagua', 'crush'].includes(look) ? 0 : huntLv() > 1 ? 20 : 0), a); }
  function stopped(t, stag) { return !!t.def && !t.def.clone && (t.state === 'windup' || (t.def.figure && t.b && t.b.cast)) && t.poise <= stag; }
  function seiHit(t, a, m, stag) { const R = SEI.resolve, big = m.last || m.type === 'heavy'; if (m.az) return fullHit(t, a, m, stag); if (m.drg) return drgHit(t, a, m, stag); if (!/^(knuckle|cross|elbow|thunder|breaker)$/.test(m.fx)) seiBlow(t, m.fx, a); /* the claw cuts of the left click and the rocks of the right are the whole of their effect */ SEIRYU.play(m.fx, huntLv() / 3); hitStop = Math.max(hitStop, m.type === 'heavy' ? .15 : m.last ? .13 : m.fx === 'elbow' ? .075 : .055); shake = Math.max(shake, m.type === 'heavy' ? 6 : m.last ? 5 : 1.8); if (t.kind !== 'dummy') train('seiryu', 1); hitRes(t, m.type === 'heavy' ? R.heavy : m.last ? R.last : R.hit); if (m.type === 'light') addHunt(m.last ? SEI.hunt.last : SEI.hunt.hit); if (stopped(t, stag)) { addRes(R.stop); floater(t.x, t.y - 78, 'INTERRUPTED', '#8accff', true); } if (big && p2king()) kingSpark(t); }
  // the claws and the tail of the Hybrid Form reach somebody
  const alive = (t) => { const d = t.def; return !!d && !d.still && !d.lesson && !(d.figure && !d.clone && t.b && t.b.lit !== false && !(player.haki > 0)); }; // somebody who can really be hurt
  function drgHit(t, a, m, stag) { const p = player, R = SEI.resolve, big = m.last || m.type === 'heavy', X = DRG.ferocity; seiBlow(t, m.fx, a); DRAGON.play(m.fx, huntLv() / 3); hitStop = Math.max(hitStop, m.type === 'heavy' ? .17 : m.last ? .16 : m.fx === 'dmaul' ? .1 : m.tail ? .08 : .055); shake = Math.max(shake, m.type === 'heavy' ? 7 : m.last ? 7 : m.fx === 'dmaul' ? 4 : 2); if (t.kind !== 'dummy') train('seiryu', 1); hitRes(t, m.type === 'heavy' ? R.heavy : m.last ? R.last : R.hit); if (alive(t)) { addHunt(big ? X.last : X.hit);
      if (m.type === 'light' && p.dzHits && p.dzHits.at !== m.clip) { p.dzHits.at = m.clip; p.dzHits.add(p.move ? p.move.clip : m.clip); if (m.last && p.dzHits.size === 5) { p.dzHits = null; const n = Math.round(DRG.recover.stam * (hybLv() >= 8 ? 1.5 : 1)); p.st = Math.min(p.maxSt, p.st + n); floater(p.x, p.y - 70 * p.scale, `+${n} stamina`, '#9ae0a0'); } } } // Predatory Recovery: all five, once
    if (stopped(t, stag)) { addRes(R.stop); floater(t.x, t.y - 78, 'INTERRUPTED', '#8accff', true); } if (big && p2king()) kingSpark(t); }
  // what dragon.js needs from the world
  const DG = { targets, open: (t) => SG.open(t), walk: (p, x, y) => SG.walk(p, x, y), stick: () => BG.stick(), things: (x, y, r, n) => shakeWorld(x, y, 0, r, n), shake: (n) => { shake = Math.max(shake, n); }, dust: (x, y, n) => STEAM.dust(x, y, n, 1), form: (f) => setForm(f),
    fx: (k, x, y, a) => { if (k === 'launch') { STEAM.dust(x, y, 12, 1.2); GIANT.rocks(x, y, 7, .7); shake = Math.max(shake, 4); szPuff(x, y, 51, a); } else if (k === 'wall') { STEAM.dust(x, y, 9, 1); GIANT.rocks(x, y, 4, .6); shake = Math.max(shake, 5); } else szPuff(x, y, SZB[k], a); },
    spend: (slot) => { const L = resLv(), n = DRG.resolve.spend[slot]; if (!n || !L) return 0; if (player.move) player.move.fed = 1; addRes(-n * (hybLv() >= 9 ? DRG.resolve.save : 1)); return L; },
    // how far a stream goes from here before it meets a wall or a rock
    reach: (x, y, a, far) => { const c = Math.cos(a), s = Math.sin(a); for (let d = 14; d < far; d += 6) { const t = { x: x + c * d, y: y + s * d, r: 0 }; if (!PLACES.clear(PLACE, x, y, t.x, t.y) || obstacles.some((o) => (o.kind === 'rock' || o.kind === 'ruin') && Math.hypot(o.x - t.x, o.y - t.y) < o.r * .8)) return d; } return far; },
    more: () => (hybLv() >= 7 ? 20 : 0),
    // the one great blow of the Bagua
    hit: (t, m, look, lv, a) => { const weak = !t.def || t.def.weak, st = stopped(t, m.stag); damageTarget(t, { ...m, m: DRG.resolve.power[lv], knock: m.knock * (weak ? 1 : .26) }, a); seiBlow(t, look, a); DRAGON.play(look); if (st) { addRes(SEI.resolve.stop); floater(t.x, t.y - 88, 'INTERRUPTED', '#8accff', true); } hitStop = Math.max(hitStop, .19); shake = Math.max(shake, 9); hitRes(t, m.fed ? 2 : SEI.resolve.skill); if (alive(t)) addHunt(DRG.ferocity.skill); if (p2king()) kingSpark(t); },
    // one of many small ones. q = { m, stag, knock, pull, burn, big, a }
    touch: (t, m, q, look, lv) => { const p = player, weak = !!t.def && !!t.def.weak, a = q.a ?? Math.atan2(t.y - p.y, t.x - p.x), st = {}, pull = q.pull * (hybLv() >= 5 ? 1.35 : 1), h0 = hitStop, s0 = shake; if (q.pull && weak) st.pull = pull; if (q.burn) { st.burn = Math.round(m.rig.burn * (1 + DRG.mast.dmg * hybLv())); st.time = m.rig.time; } damageTarget(t, { ...m, m: q.m * DRG.resolve.power[lv], stag: q.stag, knock: Math.max(1, (q.knock || 1) * (weak ? 1 : .22)), st: q.pull && weak || q.burn ? st : null }, a); hitStop = Math.max(h0, q.big ? .12 : .02); shake = Math.max(s0, q.big ? 6 : 1.4); seiBlow(t, look, a); DRAGON.play(look); hitRes(t, m.fed ? .4 : q.big ? 4 : 1.2); if (alive(t)) addHunt(q.big ? DRG.ferocity.hit : 2); if (q.big && p2king()) kingSpark(t); } };
  DRAGON.init({ tone, noise, world: DG });
  // claws, tail, jaws and coils of the Full Dragon reach somebody
  function fullHit(t, a, m, stag) { const R = SEI.resolve; seiBlow(t, m.fx, a); AZURE.play(m.fx); hitStop = Math.max(hitStop, m.fx === 'azwrath' ? .2 : m.last ? .15 : m.one ? .13 : .07); shake = Math.max(shake, m.fx === 'azwrath' ? 10 : m.last ? 7 : 3); if (t.kind !== 'dummy') train('seiryu', 1); hitRes(t, m.type === 'heavy' ? R.heavy : m.last ? R.last : R.hit); if (stopped(t, stag)) { addRes(R.stop); floater(t.x, t.y - 78, 'INTERRUPTED', '#8accff', true); } if ((m.last || m.one) && p2king()) kingSpark(t); }
  const lvSave = () => (hybLv() >= 9 ? FUL.resolve.save : 1), FG = { targets, open: (t) => SG.open(t), walk: (p, x, y) => SG.walk(p, x, y), stick: () => BG.stick(), things: (x, y, r, n) => shakeWorld(x, y, 0, r, n), shake: (n) => { shake = Math.max(shake, n); }, dust: (x, y, n) => STEAM.dust(x, y, n, 1.2), form: (f) => setForm(f), reach: DG.reach, more: () => (hybLv() >= 7 ? 30 : 0),
    fx: (k, x, y, a) => szPuff(x, y, SZB[k], a), spend: (slot) => { const L = resLv(), n = FUL.resolve.spend[slot]; if (!n || !L || player.rs < n * lvSave()) return 0; if (player.move) player.move.fed = 1; addRes(-n * lvSave()); return L; },
    hit: (t, m, a) => { const weak = !t.def || t.def.weak, seen = player.hitSet; damageTarget(t, { ...m, stag: m.stag * (t.def && t.def.boss ? .55 : 1), knock: m.knock * (weak ? 1 : .24) }, a); player.hitSet = seen; },
    touch: (t, m, q, look, lv) => { const p = player, weak = !!t.def && !!t.def.weak, a = q.a ?? Math.atan2(t.y - p.y, t.x - p.x), st = {}, h0 = hitStop, s0 = shake; if (q.pull && weak) st.pull = q.pull * (hybLv() >= 8 ? 1.35 : 1); if (q.burn) { st.burn = Math.round(m.rig.burn * (1 + FUL.mast.dmg * hybLv())); st.time = m.rig.time; } damageTarget(t, { ...m, m: q.m * FUL.resolve.power[lv], stag: q.stag * (t.def && t.def.boss ? .55 : 1), knock: Math.max(1, (q.knock || 1) * (weak ? 1 : .1)), st: st.pull || st.burn ? st : null }, a); hitStop = Math.max(h0, q.big ? .12 : .015); shake = Math.max(s0, q.big ? 7 : 1.6); seiBlow(t, look, a); AZURE.play(look === 'azbeam' || look === 'azkaen' ? 'scorch' : look); hitRes(t, m.fed ? .3 : q.big ? 4 : 1); if (q.big && p2king()) kingSpark(t); },
    blade: (t, b) => { const q = b.own; FG.touch(t, q.m, { m: 1, stag: q.m.stag, knock: q.m.knock, a: b.a }, 'azblade', q.lv); }, tellBlades: (x, y, a) => tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: 113, a: r3(a) }),
    free: (x0, y0, x, y) => PLACES.clear(PLACE, x0, y0, x, y) && !obstacles.some((o) => (o.kind === 'rock' || o.kind === 'ruin') && Math.hypot(o.x - x, o.y - y) < o.r * .8), crumb: (x, y, a) => { PUFF(x, y, SZB.dpass, a); STEAM.dust(x, y + 10, 4, .7); },
    scorch: (x, y) => { if (walkable(x, y)) szPuff(x, y, 115, 0); }, smash: (x, y, a) => { if (walkable(x, y)) szPuff(x, y, 114, a); }, burn: (x, y) => { if (walkable(x, y)) szPuff(x, y, 115); } };
  AZURE.init({ tone, noise, world: FG });
  // what seiryu.js needs from the world
  const SG = { targets, open: (t) => !WG.behind({ look: 'air', x: player.x, y: player.y }, t), walk: (p, x, y) => collide(p, p.x + x, p.y + y), stick: () => BG.stick(), snd: (k) => SEIRYU.play(k), things: (x, y, r, n) => shakeWorld(x, y, 0, r, n), far: (lv) => SEI.resolve.far[lv] + (masteryLv('seiryu') >= 5 ? 12 : 0),
    fx: (k, x, y, a) => { if (k === 'launch') { STEAM.dust(x, y, 9, 1); GIANT.rocks(x, y, 4, .6); shake = Math.max(shake, 3); szPuff(x, y, 51, a); } else if (k === 'wall') { STEAM.dust(x, y, 7, .9); shake = Math.max(shake, 4); } else szPuff(x, y, SZB[k], a); },
    spend: (slot) => { const p = player, L = resLv(), n = SEI.resolve.spend[slot]; if (!n || !L) return 0; if (p.move) p.move.fed = 1; addRes(-n * (masteryLv('seiryu') >= 10 ? .67 : 1)); return L; },
    hit: (t, m, look, lv, a) => { const R = SEI.resolve, weak = !t.def || t.def.weak, off = look === 'crush' && (['stagger', 'recover'].includes(t.state) || (t.def && t.def.figure && t.b && t.b.lit === false)), st = stopped(t, m.stag); damageTarget(t, { ...m, m: R.power[lv] * (off ? m.rig.weak : 1), knock: m.knock * (weak ? 1 : .3) }, a); if (look !== 'bagua' && look !== 'crush') seiBlow(t, look, a); SEIRYU.play(look); if (off) floater(t.x, t.y - 78, 'OFF BALANCE', '#cfe9ff', true); if (st) { addRes(R.stop); floater(t.x, t.y - 88, 'INTERRUPTED', '#8accff', true); } hitStop = Math.max(hitStop, look === 'crush' ? .2 : .15); shake = Math.max(shake, look === 'crush' ? 9 : 7); hitRes(t, m.fed ? 2 : R.skill); if (p2king()) kingSpark(t); },
    wave: (x, y, r, m, lv) => { QUAKE.wave({ look: 'sei', x, y, r0: 14, r1: r, v: m.rig.speed, band: 20, m: { ...m, wave: 1 }, lv, env: 1, hak: player.haki > 0 }); shake = Math.max(shake, 6); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: 55, a: r1(r / 40) }); } };
  SEIRYU.init({ tone, noise, world: SG });
  // the wall of pressure reaches somebody. Weak enemies freeze; captains and bosses only lose their balance a little
  function seiWave(t, w) { const m = w.m, p = player, R = SEI.resolve, d = t.def, weak = !d || d.weak, far = masteryLv('seiryu') >= 9 ? 1.3 : 1, a = Math.atan2(t.y - w.y, t.x - w.x), k = R.power[w.lv], full = (weak ? m.rig.weakStag : m.stag * far) * k, stag = weak || d.figure ? full : Math.min(full, d.poise * m.rig.most), st = !!d && !d.clone && !d.figure ? t.state === 'windup' : stopped(t, stag), seen = p.hitSet; damageTarget(t, { ...m, m: k, stag, knock: m.knock * (weak ? 1 : .3), st: { stun: weak ? m.rig.stun * far : m.rig.shake * far } }, a); p.hitSet = seen; if (st) { addRes(R.stop); floater(t.x, t.y - 78, 'INTERRUPTED', '#8accff', true); } hitRes(t, m.fed ? 1 : 3); hitStop = Math.max(hitStop, .04); }
  // ----- Gura Gura no Mi, normal form (quake.js). Resonance = the passive, p.qc = Quake Charge, fists = its own way of fighting instead of your weapon -----
  const GURA = COMBAT.FRUITS.gura, isQuake = (p = player) => p.fruit === 'gura', fistOn = (p = player) => isQuake(p) && (p !== player ? !!p.claws : p.claw !== 0), qLv = (p = player) => (p !== player ? p.ml || 0 : isQuake() && masteryLv('gura') >= 5 ? GURA.charge.at.filter((v) => p.qc >= v).length : 0), qPower = () => masteryLv('gura') >= 8 || qLv() > 1;
  const quakeAtk = () => Math.round(Math.max(bareHands() ? player.wb.old : 0, weaponBuild(DB.unarmed, A0).old) * GURA.resonance.atk * (1 + GURA.mast.dmg * masteryLv('gura')));
  function quakeMod(k) { const R = GURA.resonance; if (k === 'speed') return fistOn() ? R.speed : 1; if (k === 'accel') return fistOn() ? R.accel : 1; if (k === 'stamCost') return masteryLv('gura') >= 9 ? .88 : 1; return 1; }
  function addCharge(n, why) { const p = player; if (!isQuake() || masteryLv('gura') < 5) return; const was = qLv(); p.qc = clamp(p.qc + (n > 0 && masteryLv('gura') >= 9 ? n * 1.25 : n), 0, 100); if (n > 0) p.qcT = 0; const now = qLv(); if (now > was) { floater(p.x, p.y - 74, GURA.charge.names[now].toUpperCase() + (now > 1 ? ' RESONANCE' : ''), '#bfe0ff', true); tone(70 + now * 26, .5, 'sine', .12, 30); tone(280 + now * 180, .35, 'triangle', .05, 90, .05); if (now > 1) { noise(.4, .08, 900); shake = Math.max(shake, 2.5); PUFF(p.x, p.y, 44); } } else if (now < was && why) floater(p.x, p.y - 74, why, '#9ab0c8'); }
  function quakeTick(dt) { const p = player; QUAKE.tickWaves(dt, WG); for (const o of BREAKS) if (o.gone && performance.now() > o.gone && [p, ...mates.values(), ...enemies].every((e) => Math.hypot(e.x - o.x, e.y - o.y) > 40)) { o.gone = 0; obstacles.push(o); }
    if (!isQuake()) { p.qc = 0; return; } const C = GURA.charge; p.wardCd = Math.max(0, p.wardCd - dt); p.qcT += dt; if (p.qcT > C.idle && p.qc > 0) p.qc = Math.max(0, p.qc - C.fall * dt);
    if (IN.pressed('tech') && p.state !== 'dead') { p.claw = fistOn() ? 0 : 1; floater(p.x, p.y - 66, p.claw ? 'TREMOR FISTS' : bareHands() ? 'FISTS' : p.wb.w.name, '#bfe0ff', true); tone(p.claw ? 96 : 220, .16, 'sine', .1, p.claw ? -20 : -40); save(); lastPow = ''; renderPrompts(); }
    const m = p.state === 'attack' ? p.move : null; if (m && m.quake && p.t >= m.wu && !m.sw) { m.sw = 1; if (m.ward) { noise(.3, .13, 700); tone(74, .4, 'sine', .14, 40); PUFF(p.x, p.y, 44); tell({ k: 'puff', x: Math.round(p.x), y: Math.round(p.y), b: 44, a: 0 }); } else { noise(m.fx > 1 ? .2 : .1, m.fx > 1 ? .13 : .08, m.fx > 1 ? 420 : 800); tone(m.fx > 1 ? 92 : 130, .14, 'triangle', .07, -40); } if (m.web && !m.fall) webAt(p.x + Math.cos(p.face) * (m.low ? 17 : 24), p.y + Math.sin(p.face) * (m.low ? 14 : 20), m.web); if (m.fx > 1) STEAM.dust(p.x, p.y, 5, .7); } if (m && m.fall && p.t >= m.wu) p.zv = Math.min(p.zv, -330); if (m && m.fall && !(p.z > 0) && p.t > m.wu && !m.dn) { m.dn = 1; webAt(p.x + Math.cos(p.face) * 12, p.y + Math.sin(p.face) * 10, m.web); } }
  // a small web of cracks where a great blow meets the ground, for everybody
  function webAt(x, y, r) { if (!walkable(x, y)) return; const b = r > 30 ? 43 : 45; PUFF(x, y, b); shake = Math.max(shake, r > 30 ? 5 : 3); noise(.3, .16, 170); tone(56, .28, 'sine', .15, -16); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b, a: 0 }); }
  // Impact Landing: only a picture
  function quakeLand(x, y) { const p = player; p.landT = 0; STEAM.dust(x, y, 9, .9); noise(.18, .16, 190); tone(58, .2, 'sine', .16, -18); shake = Math.max(shake, 3); if (!(p.state === 'attack')) { PUFF(x, y, 45); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: 45, a: 0 }); } }
  function quakeHit(t, a, m) { const x = t.x - Math.cos(a) * 5, y = t.y - 22, big = m.fx > 1, b = big ? (qLv() > 1 ? 41 : 40) : 42; PUFF(x, y, b, a); t.qk = performance.now(); if (m.hop && t.def && t.def.weak) t.qh = { t: performance.now(), h: m.hop }; if (big) { noise(.3, .2, 200); noise(.1, .16, 2600); tone(52, .4, 'sine', .18, -14); shake = Math.max(shake, 6); hitStop = Math.max(hitStop, .12); } else { noise(.12, .12, 420); tone(84, .16, 'sine', .11, -24); hitStop = Math.max(hitStop, .06); shake = Math.max(shake, 2.2); } addCharge(m.type === 'heavy' || m.type === 'counter' ? GURA.charge.heavy : GURA.charge.hit); if (t.kind !== 'dummy') train('gura', 1); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b, a: r3(a) }); if (big && p2king()) kingSpark(t); }
  const p2king = () => player.haki > 0 && !!HT.king;
  function wardHit(e) { const p = player, G = GURA.resonance.guard, a = Math.atan2(e.y - p.y, e.x - p.x); if (p.dodgedBy === p.move) return; p.dodgedBy = p.move; setTimeout(() => { if (p.dodgedBy && p.dodgedBy.ward) p.dodgedBy = null; }, 500); p.counterT = COMBAT.EXTRA.counterTime; floater(p.x, p.y - 62, 'DISRUPTED', '#bfe0ff', true); if (e.def) { e.qk = performance.now(); damageTarget(e, { m: G.m, atk: quakeAtk(), stag: G.stag, knock: G.knock, type: 'ward', pierce: .35, quake: 1, fx: 1 }, a); } hitStop = .1; shake = Math.max(shake, 4); }
  // a wave or a blow reaches the things of the island. Only what is in COMBAT.OBJECTS reacts
  function shakeWorld(x, y, r0, r1, need, a = 0, half = 7, ys = .8) { let n = 0; for (const o of [...obstacles]) { const O = COMBAT.OBJECTS[o.kind]; if (!O) continue; const d = Math.hypot(o.x - x, (o.y - y) / ys); if (d + o.r < r0 || d - o.r > r1) continue; if (half < 3 && d > o.r + 8 && Math.abs(Math.atan2(Math.sin(Math.atan2(o.y - y, o.x - x) - a), Math.cos(Math.atan2(o.y - y, o.x - x) - a))) > half + .15) continue; if (O.react) { if (isQuake()) { if (!(performance.now() - (o.qs || -1e9) < 300) && O.react === 'crack' && qPower()) GIANT.rocks(o.x, o.y - 6, 4, .6); o.qs = performance.now(); } } else if (need >= O.need) { breakObj(o, a || Math.atan2(o.y - y, o.x - x)); n++; } else o.qs = performance.now(); } if (n) addCharge(GURA.charge.thing * Math.min(3, n) * (player.move && player.move.fed ? .3 : 1)); return n; }
  function breakObj(o, a, far) { if (o.gone || (o.sh && !o.sh.done && !far)) return; const O = COMBAT.OBJECTS[o.kind], i = obstacles.indexOf(o); if (i >= 0) obstacles.splice(i, 1); o.gone = performance.now() + O.back * 1000; EFX.push({ look: 'q_bits', x: o.x, y: o.y, a: a || 0, t: 0, dur: .9, r: 30, wood: o.kind !== 'ruin' && !O.stone, sd: o.id, c: '#fff', d: '#000' }); STEAM.dust(o.x, o.y, 6, .7); alarm(o.x, o.y); if (o.kind === 'ruin' || O.stone) GIANT.rocks(o.x, o.y, 9, .9, a); noise(.22, .17, o.kind === 'ruin' ? 260 : 900); tone(o.kind === 'ruin' ? 70 : 150, .14, 'square', .07, -50); if (far) return; tell({ k: 'brk', i: o.id, a: r3(a || 0) }); if (!o.lootAt || performance.now() > o.lootAt) { o.lootAt = performance.now() + 240000; if (O.coins[1] > 0) pickups.push({ x: o.x, y: o.y + 2, items: [], coins: O.coins[0] + Math.floor(Math.random() * (O.coins[1] - O.coins[0] + 1)), drop: true, fromEnemy: true }); } }
  // what the waves of quake.js need from the world
  const WG = { targets: () => targets(1), waveHit: (t, w, f, a) => { if (w.look === 'sei') return seiWave(t, w); const m = w.m, p = player, weak = !t.def || t.def.weak, lv = w.lv || 0, C = GURA.charge, seen = p.hitSet; damageTarget(t, { ...m, m: f * C.power[lv], stag: m.stag * C.stagger[lv], knock: m.knock * (weak ? 1 : .42) * f }, a); p.hitSet = seen; t.qk = performance.now(); if (weak && t.def) t.qh = { t: performance.now(), h: w.big ? 26 : w.look === 'ground' ? 18 : 10 }; const big = w.big, now = performance.now(); if (!big) { PUFF(t.x - Math.cos(a) * 5, t.y - 22, 42, a); tell({ k: 'puff', x: Math.round(t.x), y: Math.round(t.y - 22), b: 42, a: r3(a) }); if (now - (WG.at || 0) > 70) { WG.at = now; noise(.2, .16, 260); tone(60, .25, 'sine', .14, -14); } } hitStop = Math.max(hitStop, big ? .2 : .07); if (p2king()) kingSpark(t); addCharge((big ? C.punch : w.look === 'air' ? (w.n < 2 ? C.air : 3) : C.slam) * (lv ? .3 : 1)); },
    behind: (w, t) => { if (w.look === 'sei') return !PLACES.clear(PLACE, w.x, w.y, t.x, t.y); /* the pressure goes around rocks, not through walls */ if (w.look !== 'air') return false; if (!PLACES.clear(PLACE, w.x, w.y, t.x, t.y)) return true; const dx = t.x - w.x, dy = t.y - w.y, L = Math.hypot(dx, dy) || 1; return obstacles.some((o) => { if (o.kind !== 'rock' && o.kind !== 'ruin') return false; const u = ((o.x - w.x) * dx + (o.y - w.y) * dy) / L; return u > 8 && u < L - t.r && Math.abs((o.x - w.x) * dy - (o.y - w.y) * dx) / L < o.r * .7; }); },
    shake: (w, a, b) => { if (w.m || w.own) shakeWorld(w.x, w.y, a, b, w.env + (qPower() ? 1 : 0), w.a, w.half, w.ys); }, trace: (w, dt) => { w.tr = (w.tr || 0) + dt; if (w.look === 'air') { if (w.tr > .07) { w.tr = 0; const b = w.a + (Math.random() - .5) * w.half * 1.5; EFX.push({ look: 'q_pane', x: w.x + Math.cos(b) * w.r, y: w.y - 20 + Math.sin(b) * w.r * .85, a: w.a, t: 0, dur: .34, r: 11 + Math.random() * 6, sd: Math.floor(Math.random() * 40), c: '#fff', d: '#000' }); STEAM.puff(w.x + Math.cos(b) * w.r, w.y + Math.sin(b) * w.r * .8, 3, { vx: Math.cos(b) * 60, vy: Math.sin(b) * 40, vz: 10, size: 9, dust: 1, life: .4 }); } } else if (w.look === 'sei') { if (w.tr > .06) { w.tr = 0; const b = Math.random() * 6.28; STEAM.puff(w.x + Math.cos(b) * w.r, w.y + Math.sin(b) * w.r * .8, 3, { vx: Math.cos(b) * 50, vy: Math.sin(b) * 34, vz: 14, size: 9, dust: 1, life: .4 }); } } else if (w.tr > .035) { w.tr = 0; for (let i = 0; i < 2; i++) { const b = Math.random() * 6.28; STEAM.puff(w.x + Math.cos(b) * w.r, w.y + Math.sin(b) * w.r * .8, 4, { vx: Math.cos(b) * 50, vy: Math.sin(b) * 34, vz: 26, size: 13, dust: 1, front: Math.sin(b) > .2, life: .55 }); } } } };
  function useFruit(i) {
    const p = player, F = COMBAT.FRUITS[p.fruit]; if (!F) { floater(p.x, p.y - 54, 'You have no Devil Fruit', '#aaa'); return; }
    const a = pickMove(F, i); if (!a) { floater(p.x, p.y - 54, 'No technique on this key yet', '#aaa'); return; } if (a.hlv && a.hlv > hybLv()) { floater(p.x, p.y - 54, `${a.short}: Hybrid mastery ${a.hlv}`, '#c8a0a0'); return; } if (a.lv && a.lv > masteryLv(F.id)) { floater(p.x, p.y - 54, `${a.short}: ${mastOf(F.id).title || 'Leopard'} mastery ${a.lv}`, '#c8a0a0'); return; } if (a.rank && a.rank > nRank()) { floater(p.x, p.y - 54, `${a.short}: Gear 5 mastery rank ${a.rank}`, '#c8a0a0'); return; } if (a.parts === 'gigant' && p.gig > 0) return;
    if (a.swap) return useShambles(a); if (FK.ask(p, 'use', i, a, KW)) return; if (p.fcd[i] > 0) { floater(p.x, p.y - 54, `${a.name}: ${Math.ceil(p.fcd[i])}s`, '#aaa'); return; } if (a.parts === 'bajrang' && p.gig > 0 && canAct()) ungiant(); // only when it really starts
    if (startMove('fruit', i)) { p.fcd[i] = cooldownOf(F, a); save(); if (!a.cry) BG.cry(a.name + '!'); tone(200 + i * 60, 0.2, 'triangle', 0.05, 160); }
  }
  // the moment an ability goes off
  function cast(m) {
    const p = player, F = COMBAT.FRUITS[m.fruit], x0 = p.x, y0 = p.y; let tx = p.x, ty = p.y;
    if (m.blink) {
      const L = p.lock && p.lock.alive ? p.lock : null, ld = L ? Math.hypot(L.x - p.x, L.y - p.y) : 1e9; let a = p.face, d = m.blink;
      if (m.behind && ld < m.blink + 20) { a = Math.atan2(L.y - p.y, L.x - p.x); d = ld + L.r + 14; } else if (IN.move().mag) { const v = IN.move(); a = Math.atan2(v.y, v.x); }
      for (; d > 0; d -= 6) if (walkable(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d)) break; // never into the sea
      p.x += Math.cos(a) * Math.max(0, d); p.y += Math.sin(a) * Math.max(0, d); collide(p, p.x, p.y); p.invuln = Math.max(p.invuln, 0.18); tx = p.x; ty = p.y; if (m.behind && L) p.face = Math.atan2(L.y - p.y, L.x - p.x);
    }
    const aim = m.zone && m.zone.aim && p.lock && p.lock.alive && Math.hypot(p.lock.x - p.x, p.lock.y - p.y) < 190 ? p.lock : null; if (aim) { tx = aim.x; ty = aim.y; }
    if (m.from) for (const t of targets()) if (Math.hypot(t.x - x0, t.y - y0) < m.radius + t.r + 14) { p.hitSet.add(t); damageTarget(t, m, Math.atan2(t.y - y0, t.x - x0)); } // the air explodes where you were
    const list = m.chain ? chain(m) : null;
    const c = { x: Math.round(x0), y: Math.round(y0), a: p.face, tx: Math.round(tx), ty: Math.round(ty), aim: !!aim, room: !!p.buffs.room, s: Math.floor(Math.random() * 1e6), l: list };
    castFx(F, m, c, true); tell({ k: 'ab', f: F.id, i: m.slot, c, aw: p.awake > 0 ? 1 : 0 });
    if (m.buff) { p.buffs[m.buff.id] = { ...m.buff, t: m.buff.dur }; if (m.form) p.form = m.form; }
    if (m.heal) { p.healing = { left: m.heal.frac * p.maxHp * ST.healMul, rate: (m.heal.frac * p.maxHp * ST.healMul) / m.heal.dur }; tell({ k: 'heal', x: Math.round(p.x), y: Math.round(p.y), r: m.heal.r, f: m.heal.frac * 0.7, d: m.heal.dur }); train(F.id, 3); }
    if (!m.dmg) train(F.id, 2);
  }
  function chain(m) { // lightning that jumps
    const p = player, out = [[Math.round(p.x), Math.round(p.y - 22)]], seen = new Set(); let from = p, reach = m.chain.first;
    for (let i = 0; i < m.chain.n; i++) { let b = null, bd = reach; for (const t of targets()) { if (seen.has(t)) continue; const d = Math.hypot(t.x - from.x, t.y - from.y) * (t === p.lock ? 0.5 : 1); if (d < bd && (i || t === p.lock || angDiff(Math.atan2(t.y - p.y, t.x - p.x), p.face) < 1.3)) { bd = d; b = t; } } if (!b) break; seen.add(b); out.push([Math.round(b.x), Math.round(b.y - 20)]); const q = b, a = Math.atan2(b.y - from.y, b.x - from.x), k = i; later(i * 0.07, () => q.alive !== false && damageTarget(q, { ...m, m: 1 - k * 0.15 }, a)); from = b; reach = m.chain.next; }
    if (out.length === 1) out.push([Math.round(p.x + Math.cos(p.face) * 90), Math.round(p.y - 20 + Math.sin(p.face) * 90)]); return out;
  }
  // the effects of Gear 5: 19, 20 comic stars · 21 rubber ground (a = size) · 22 a rock bounces · 23 lightning · 24 the Bajrang Gun lands · 25 footprint · 26 clap · 27 mole
  function puff5(x, y, b, a) { const fx = (look, dur, r, q = {}) => EFX.push({ look, x, y, a, t: 0, dur, r, c: '#fff', d: '#000', ...q }), scar = (look, r, dur) => ZONES.push({ x, y, vx: 0, vy: 0, r, t: 0, dur, every: 99, next: 99, look, c: '#fff', d: '#000', m: { m: 0 }, sd: Math.random() * 99 }); const say = (w, up = 0, c = '#ffd84a', dur = .75) => { for (const q of EFX) if (q.look === 'n_word') q.t = q.dur; /* one word at a time */ fx('n_word', dur, 30, { w, c, y: y - up }); }; /* the words of a comic book */ if (b === 19) return fx('n_pow', .24, 15); if (b === 20) { say(['BONK!', 'POW!', 'WHAM!', 'SPLAT!'][Math.abs(Math.round(x * 3 + y)) % 4]); return fx('n_pow', .4, 33); } if (b === 21) { const z = ZONES.find((v) => v.look === 'rubber' && !v.own && Math.hypot(v.x - x, v.y - y) < 4); if (z) { z.r = Math.max(z.r, clamp(a * 40, 10, 130)); z.dur = z.t + N5.env.dur; return; } } if (b === 21) return addPatch(x, y, clamp(a * 40, 10, 130), 0, N5.env.dur); if (b === 22) { const o = obstacles.find((q) => Math.hypot(q.x - x, q.y - y) < 3); if (o) { o.rub = performance.now() + N5.env.dur * 1000; o.rubHit = performance.now(); } return; }
    if (b === 23) { SHOCK.t = Math.max(SHOCK.t, .12); say('ZAP!', 6, '#8fd8ff'); return fx('n_bolt', .34, 40); } if (b === 24) { say('KABOOM!', 20, '#ff8a3a', 1.2); SHOCK.t = .5; SHOCK.big = 1; SHOCK.x = x; SHOCK.y = y; GIANT.rocks(x, y, 12, 1.7); STEAM.dust(x, y, 24, 3); scar('cracks', 150, 5); scar('n_fist', 76, 6); return fx('n_quake', .8, 230); } if (b === 25) { say('SPLAT!', 8); GIANT.rocks(x, y, 10, 1); STEAM.dust(x, y, 16, 1.6); scar('n_foot', 34, 4); return fx('n_ring', .5, 84); } if (b === 26) { say('CLANG!', 10); STEAM.whiff(x, y + 26, 26, 14, 1.4); return fx('n_clap', .5, 62); } if (b === 27) { say('POP!', 34); STEAM.dust(x, y, 10, 1.1); return fx('n_ring', .4, 40); } if (b === 130) { say('DOOOM!', 20, '#fff0c0', .9); STEAM.dust(x, y, 8, 1.4); scar('cracks', 90, 3); return fx('n_ring', .55, 120); } }
  // what the Bara Bara no Mi needs from the world (its rules are in bara.js)
  function kingSpark(t) { PUFF(t.x, t.y - 20, 35, 0); tell({ k: 'puff', x: Math.round(t.x), y: Math.round(t.y - 20), b: 35, a: 0 }); noise(.2, .14, 160); tone(52, .3, 'sawtooth', .1, -16); } // the Haki of the Supreme King, only for who already has it, runs along the great claws
  // the pictures of the Gura Gura no Mi: 36, 37 air that breaks · 38 a wave runs that way · 39 the earth rises (a = size) · 40, 41 great blow · 42 small blow · 43, 45 cracks in the ground · 44 Tremor Guard
  function puffQ(x, y, b, a) { const fx = (look, dur, r, q = {}) => EFX.push({ look, x, y, a, t: 0, dur, r, sd: Math.floor(Math.random() * 40), c: '#fff', d: '#000', ...q }), web = (r, dur) => ZONES.push({ x, y, vx: 0, vy: 0, r, t: 0, dur, every: 99, next: 99, look: 'q_web', c: '#fff', d: '#000', m: { m: 0 }, sd: Math.random() * 99 }); if (b === 36) return fx('q_pane', .58, 40); if (b === 37) return fx('q_pane', .68, 52); if (b === 38) return b38(x, y, a); if (b === 39) { const r = clamp(a * 40, 40, 220); web(r, 5); GIANT.rocks(x, y, 12, 1.1); STEAM.dust(x, y, 12, 1.4); return QUAKE.wave({ look: 'ground', x, y, r0: 12, r1: r, v: GURA.moves[2].rig.speed, m: null, env: 0 }); } if (b === 40) return fx('q_burst', .5, 30); if (b === 41) return fx('q_burst', .6, 42); if (b === 42) { fx('q_pane', .3, 13); return fx('q_burst', .26, 11); } if (b === 44) return fx('q_ward', .42, 40); web(b === 43 ? 36 : 24, b === 43 ? 3.4 : 2.4); GIANT.rocks(x, y, b === 43 ? 6 : 3, .7); STEAM.dust(x, y, b === 43 ? 7 : 4, .8); }
  const b38 = (x, y, a) => { const R = GURA.moves[0].rig; return QUAKE.wave({ look: 'air', x, y, a, half: R.half, r0: R.pane, r1: R.range, v: R.speed, m: null, env: 0 }); };
  // the pictures of the Seiryu: 46-50 the blows (66-70 with Momentum) · 51 the start of the dash · 52 Thunder Bagua · 53 Demolition Fist · 55 the wall of pressure (a = size) · 56 Stable Stance held · 57 Resolve rises
  function puffS(x, y, b, a) { const big = b > 60 ? 1 : 0, c = b - big * 20, q = { 46: ['knuckle', .2, 13], 47: ['cross', .24, 16], 48: ['elbow', .28, 17], 49: ['thunder', .42, 24], 50: ['breaker', .5, 34], 52: ['bagua', .48, 32], 53: ['crush', .62, 34], 56: ['hold', .34, 17], 57: ['rise', .6, 17] }[c]; if (c === 51) { STEAM.dust(x, y, 6, .9); return; } if (c === 55) return QUAKE.wave({ look: 'sei', x, y, r0: 14, r1: clamp(a * 40, 30, 180), v: SEI.moves[2].rig.speed, m: null, env: 0 }); if (c === 50) { STEAM.dust(x, y + 14, 5, .8); GIANT.rocks(x, y + 14, 3, .6); } if (c === 52 || c === 53) GIANT.rocks(x, y + 20, c === 53 ? 6 : 4, .7, a); if (q) EFX.push({ look: 'sz_' + q[0], x, y, a, t: 0, dur: q[1], r: q[2], bg: big, hak: player.haki > 0 && isSei(), c: '#fff', d: '#000' }); }
  // the pictures of the Hybrid Form: 71-83 (91-103 with Ferocity), see SZB
  function puffD(x, y, b, a) { const big = b > 90 ? 1 : 0, c = b - big * 20, q = { 71: ['dclaw', .2, 14], 72: ['dfang', .26, 16], 73: ['dtail', .34, 22], 74: ['dmaul', .42, 26], 75: ['dend', .56, 27], 76: ['dgreat', .6, 38], 77: ['dbagua', .54, 36], 78: ['dpass', .18, 15], 79: ['dlast', .4, 26], 80: ['dfire', .34, 15], 81: ['dwall', .5, 26], 82: ['dburst', .6, 46], 83: ['hold', .3, 20] }[c]; if (!q) return; if (c === 74) { STEAM.dust(x, y + 14, 5, .9); GIANT.rocks(x, y + 14, 3, .7); } if (c === 75) GIANT.rocks(x, y + 20, 5, .8, a); EFX.push({ look: (c === 83 ? 'sz_' : 'dz_') + q[0], x, y, a, t: 0, dur: q[1], r: q[2], bg: big, hak: player.haki > 0 && isSei(), c: '#fff', d: '#000' }); }
  // the pictures of the Full Dragon: 104-112 see SZB, 113 = five blades of somebody else, 115 = ground that burns, 116 = clouds on the ground, 117 = the presence
  // the Full Dragon's right click meets the ground: a broken crater, rocks and dust, one ring. For everybody
  function azCrash(x, y, a) { GIANT.rocks(x, y, 32, 2); STEAM.dust(x, y, 22, 2.2); ZONES.push({ x, y, vx: 0, vy: 0, r: 140, big: 44, t: 0, dur: 3, every: 99, next: 99, look: 'cracks', c: '#fff', d: '#000', m: { m: 0 }, sd: Math.random() * 99 }); EFX.push({ look: 'azland', x, y, a, t: 0, dur: .55, r: 120, hak: false, c: '#fff', d: '#000' }); }
  const BURN = []; function puffF(x, y, b, a) { if (b === 113) return AZURE.blades(x, y, a, 1, null, [...mates.values()].find((q) => q.form === 'dragon' && Math.hypot(q.x + Math.cos(a) * 84 - x, q.y + Math.sin(a) * 70 - y) < 80)); if (b === 114) return azCrash(x, y, a); if (b === 115) { if (BURN.length > 70) BURN.shift(); BURN.push({ x, y, t: 0, s: Math.random() * 9 }); return; } const q = { 104: ['azclaw', .24, 23], 105: ['aztail', .42, 36], 106: ['azbite', .34, 30], 107: ['azcoil', .48, 40], 108: ['azwrath', .72, 44], 109: ['azbeam', .3, 24], 110: ['azblade', .24, 20], 111: ['azgust', .8, 112], 112: ['azroar', .9, 104], 116: ['azland', .5, 46], 117: ['azroar', .7, 80] }[b]; if (!q) return; if (b === 108) GIANT.rocks(x, y + 20, 9, 1, a); EFX.push({ look: q[0], x, y, a, t: 0, dur: q[1], r: q[2], hak: player.haki > 0 && isSei(), c: '#fff', d: '#000' }); }
  // Red Roc lands: rocks and dust thrown forward, cracks, ground that burns. If it has hit somebody, whoever can see it also sees the frames of the impact (IMPACT, drawn in render)
  let INKED = false; const IMPACT = { t: -1e9, x: 0, y: 0, a: 0, n: 0 }, inked2 = (now) => (now - IMPACT.t < 400 && IMPACT.x > camX - 60 && IMPACT.x < camX + VW + 60 && IMPACT.y > camY - 60 && IMPACT.y < camY + VH + 60 ? GRAND.frameAt(now - IMPACT.t) : -1);
  function fireBlow(x, y, a, hit) { const c = Math.cos(a), s = Math.sin(a); if (hit && shakeOn) Object.assign(IMPACT, { t: performance.now(), x, y: y - 34, a, n: IMPACT.n + 1 });
    later(.02, () => { GIANT.rocks(x + c * 26, y + s * 26, 24, 1.8, a); STEAM.dust(x + c * 60, y + s * 60, 9, 1.2, s < -.5); }); for (let i = 0; i < 13; i++) { const b = i * 2.4, d = 22 + 66 * ((i * .618) % 1); if (walkable(x + Math.cos(b) * d + c * 24, y + Math.sin(b) * d * .62 + s * 20)) puffF(x + Math.cos(b) * d + c * 24, y + Math.sin(b) * d * .62 + s * 20, 115, 0); }
    ZONES.push({ x: x + c * 18, y: y + s * 18, vx: 0, vy: 0, r: 66, t: 0, dur: 3.6, every: 99, next: 99, look: 'cracks', c: '#fff', d: '#000', m: { m: 0 }, sd: Math.random() * 99 }); }
  // Kong Gun: 121 = the shot on somebody, 122 = in the air, 123 = he takes off, 124 = the shot against a wall. Kong Organ: 125, 126 = one of the last six, on somebody or in the air
  const cannonFx = (x, y, big, a) => { const c = Math.cos(a), s = Math.sin(a); if (big === 123) { STEAM.dust(x - c * 12, y - s * 9, 12, 1.2, s > -.3); STEAM.dust(x - c * 34, y - s * 24, 8, .9, s > -.3); return ZONES.push({ x, y, vx: 0, vy: 0, r: 30, t: 0, dur: .34, every: 99, next: 99, look: 'klaunch', c: '#fff', d: '#000', m: { m: 0 }, a }); } if (big > 124) { EFX.push({ look: 'korgan', x, y: y - 26, a, t: 0, dur: big === 125 ? .6 : .46, r: big === 125 ? 2 : 1, c: '#fff', d: '#000' }); STEAM.dust(x, y, 5, 1, s < -.3); if (big === 125) GIANT.rocks(x + c * 8, y + s * 8, 7, 1.2, a); return; } const hit = big !== 122; EFX.push({ look: 'kblast', x, y: y - 26, a, t: 0, dur: hit ? .62 : .46, r: hit ? 2 : 1, c: '#fff', d: '#000' }); STEAM.dust(x, y, hit ? 12 : 6, hit ? 1.4 : .9, s < -.3); if (hit) { GIANT.rocks(x + c * 10, y + s * 10, 18, 1.5, a); later(.05, () => { STEAM.dust(x + c * 46, y + s * 46, 9, 1.2, s < -.3); GIANT.rocks(x + c * 40, y + s * 40, 8, 1.1, a); }); ZONES.push({ x: x + c * 26, y: y + s * 26, vx: 0, vy: 0, r: 46, t: 0, dur: 3, every: 99, next: 99, look: 'cracks', c: '#fff', d: '#000', m: { m: 0 }, sd: Math.random() * 99 }); } };
  const PUFF = (x, y, big, a = 0) => { if (big === 130) return puff5(x, y, big, a); if (big === 131) return STEAM.dust(x, y, 4, .8); /* the Gigant: its landing, its step */ if (big === 129) { GIANT.rocks(x, y, 26, 1.6, a); STEAM.dust(x, y, 16, 1.8); later(.04, () => { for (let i = 1; i < 4; i++) STEAM.dust(x + Math.cos(a) * i * 32, y + Math.sin(a) * i * 28, 8, 1.6); GIANT.rocks(x + Math.cos(a) * 50, y + Math.sin(a) * 44, 14, 1.3, a); }); ZONES.push({ x, y, vx: 0, vy: 0, r: 104, big: 36, t: 0, dur: 4, every: 99, next: 99, look: 'cracks', c: '#fff', d: '#000', m: { m: 0 }, sd: Math.random() * 99 }); return EFX.push({ look: 'scrush', x, y, a, t: 0, dur: .75, r: 80, c: '#e0405c', d: '#2a0a14' }); } if (big === 128) return EFX.push({ look: 'srain', x, y, a, t: 0, dur: .2, r: 60, c: '#e0405c', d: '#2a0a14' }); if (big === 127) { GIANT.rocks(x, y + 20, 7, .8, a); STEAM.dust(x, y + 20, 6, .9); return EFX.push({ look: 'sjet', x, y, a, t: 0, dur: .44, r: 24, c: '#e0405c', d: '#2a0a14' }); } if (big > 120 && big < 127) return cannonFx(x, y, big, a); if (big === 119 || big === 120) return fireBlow(x, y, a, big === 119); if (big === 118) { const c = Math.cos(a), s = Math.sin(a); later(.02, () => { GIANT.rocks(x + c * 26, y + s * 26, 20, 1.6, a); STEAM.dust(x + c * 30, y + s * 30, 12, 1.6, s < -.5); STEAM.dust(x + c * 74, y + s * 74, 7, 1, s < -.5); }); return ZONES.push({ x: x + c * 18, y: y + s * 18, vx: 0, vy: 0, r: 58, t: 0, dur: 3.4, every: 99, next: 99, look: 'cracks', c: '#fff', d: '#000', m: { m: 0 }, sd: Math.random() * 99 }); } if (big > 103) return puffF(x, y, big, a); if (big > 70) return puffD(x, y, big, a); if (big > 45) return puffS(x, y, big, a); if (big > 35) return puffQ(x, y, big, a); if (big > 32) { if (big === 33) { STEAM.dust(x, y, 9, 1.1); GIANT.rocks(x, y, 7, .9); return; } if (big === 35) return EFX.push({ look: 'nk_king', x, y, a, t: 0, dur: .4, r: 34, c: '#fff', d: '#000' }); STEAM.dust(x, y, 7, .9); GIANT.rocks(x, y, 5, .8); ZONES.push({ x, y, vx: 0, vy: 0, r: 21, t: 0, dur: 2.6, every: 99, next: 99, look: 'nk_gash', c: '#fff', d: '#000', a, m: { m: 0 } }); return; } if (big > 27) { if (big === 32) { STEAM.dust(x, y, 8, .9); GIANT.rocks(x, y, 6, .7); ZONES.push({ x, y, vx: 0, vy: 0, r: 20, t: 0, dur: 3, every: 99, next: 99, look: 'nk_gash', c: '#fff', d: '#000', a, m: { m: 0 } }); return; } return EFX.push({ look: 'nk_' + ['hit', 'hit', 'cross', 'bite'][big - 28], x, y, a, t: 0, dur: [.3, .42, .55, .42][big - 28], r: [15, 22, 30, 28][big - 28], c: '#fff', d: '#000' }); } if (big > 18) return puff5(x, y, big, a); if (big === 13 || big === 14) { const K = big === 14; GIANT.rocks(x, y + 20, K ? 20 : 8, K ? 1.35 : .9, a); STEAM.dust(x, y + 20, K ? 18 : 8, K ? 1.6 : 1); if (K) { later(.06, () => { const c = Math.cos(a), s = Math.sin(a); for (let i = 1; i < 5; i++) STEAM.dust(x + c * i * 34, y + 20 + s * i * 32, 9, 1.7, s < -.5); GIANT.rocks(x + c * 60, y + 20 + s * 56, 18, 1.7, a); GIANT.rocks(x + c * 120, y + 20 + s * 110, 12, 1.4, a); }); ZONES.push({ x, y: y + 20, vx: 0, vy: 0, r: 170, a, t: 0, dur: 4.2, every: 99, next: 99, look: 'ktrench', c: '#fff', d: '#000', m: { m: 0 } }); } if (K) ZONES.push({ x, y: y + 22, vx: 0, vy: 0, r: 96, t: 0, dur: 3.6, every: 99, next: 99, look: 'cracks', c: '#fff', d: '#000', m: { m: 0 }, sd: Math.random() * 99 }); if (K) return EFX.push({ look: 'king', draw: KINGGUN.blast, still: shakeOn, t0: performance.now(), x, y, a, t: 0, dur: 1, r: 110, c: '#fff', d: '#000' }); return EFX.push({ look: 'bpow', x, y, a, t: 0, dur: K ? .75 : .42, r: K ? 62 : 32, c: '#e0405c', d: '#2a0a14' }); } if (big >= 16) { if (big === 18) { GIANT.rocks(x, y + 20, 14, 1.1, a); STEAM.dust(x, y + 20, 12, 1.2); } return EFX.push({ look: big === 16 ? 'scorner' : big === 17 ? 'sbite' : 'scobra', x, y, a, t: 0, dur: big === 16 ? .2 : big === 17 ? .3 : .7, r: big === 16 ? 9 : big === 17 ? 22 : 54, c: '#e0405c', d: '#2a0a14' }); } if (big === 15) return EFX.push({ look: 'bring', x, y, a, t: 0, dur: .32, r: 15, c: '#ffffff', d: '#8a97b4' }); if (big === 10 || big === 11) { const r = big === 11 ? 108 : 46; if (big === 11) later(.02, () => { GIANT.rocks(x, y, 26, 1.35, null); STEAM.dust(x, y, 24, 1.9, Math.sin(a) < -.5); }); else { GIANT.rocks(x, y + 20, 10, 1, a); STEAM.dust(x, y + 20, 9, 1.1); } if (big === 11) ZONES.push({ x, y, vx: 0, vy: 0, r, t: 0, dur: 3.2, every: 99, next: 99, look: 'cracks', c: '#fff', d: '#000', m: { m: 0 }, sd: Math.random() * 99 }); if (big === 11) return; return EFX.push({ look: 'gpow', x, y, a, t: 0, dur: .5, r, c: '#ffffff', d: '#8a7448' }); } if (big === 12) return EFX.push({ look: 'gpow', x, y, a, t: 0, dur: .26, r: 20, c: '#ffffff', d: '#8a7448' }); if (big === 6) return STEAM.burst(x, y, 16, 10, .8); if (big > 6) return EFX.push({ look: big === 9 ? 'jboom' : 'jhit', x, y, a, t: 0, dur: big === 9 ? .52 : big === 7 ? .3 : .15, r: big === 9 ? 46 : big === 7 ? 18 : 8, c: '#ff6a58', d: '#b02a20' }); if (big > 2) return EFX.push({ look: ['ghit', 'ghit', 'gboom'][big - 3], x, y, a, t: 0, dur: big === 5 ? 0.5 : big === 4 ? 0.3 : 0.18, r: big === 5 ? 46 : big === 4 ? 17 : 9, c: '#ffd060', d: '#e0503a' }); EFX.push({ look: big === 2 ? 'bboom' : big ? 'bhit' : 'bpop', x, y, a: 0, t: 0, dur: big === 2 ? 0.42 : 0.26, r: big === 2 ? 40 : 12, c: '#f07a3a', d: '#a8301a' }); };
  const BG = {
    targets, hit: (t, m, a) => { const h0 = hitStop; hitStop = 0; damageTarget(t, m, a); hitStop = Math.max(h0, m.knock < 4 ? 0 : m.knock < 6 ? 0.012 : Math.max(hitStop, m.knock > 80 ? 0.09 : 0.05)); }, walk: (p, dx, dy) => collide(p, p.x + dx, p.y + dy),
    solid: (x, y, big = 0) => obstacles.some((o) => o.r > big && Math.hypot(o.x - x, (o.y - y) * 1.3) < o.r + 3),
    dir: () => { const p = player, v = IN.move(); return v.mag ? Math.atan2(v.y, v.x) : p.face + Math.PI; },
    pop: (x, y, z) => { PUFF(x, y - z, 0); tone(620, .06, 'square', .05, 260); tone(300, .05, 'square', .04, 0, .03); tell({ k: 'puff', x: Math.round(x), y: Math.round(y - z), b: 0 }); },
    clack: () => { tone(240, .04, 'square', .06); tone(480, .05, 'square', .05, 0, .04); tone(720, .05, 'square', .04, 0, .08); },
    impact: (x, y, big) => { PUFF(x, y, big || 1); if (big === 2) { shake = 7; noise(.35, .15, 240); tone(70, .3, 'sawtooth', .08, -20); } else if (!big) noise(.08, .1, 900); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: big || 1 }); },
    swish: () => noise(.13, .08, 1700),
    // rubber: stretch (creak while the arm is pulled), fling (0 quick, 1 punch, 2 both arms), snap (back home), punch and boom (hits)
    stretch: (s) => tone(120, s, 'triangle', .06, 170), snap: () => { tone(300, .07, 'triangle', .09, -170); tone(190, .12, 'triangle', .07, 60, .05); },
    // Gear 2: pump = the heart before the transformation, sigh = letting it go
    pump: (d) => { for (let i = 0; i < 3; i++) { tone(62, .11, 'sine', .16, -14, i * d / 3); tone(48, .1, 'sine', .12, -10, i * d / 3 + .09); } }, gearOn, gearOff: () => gearOff(), steam: (p, dt, n) => STEAM.emit(p, p.scale, dt, n),
    burst: (x, y, z, n, k) => { STEAM.burst(x, y, z, n, k); }, land: (x, y) => { noise(.14, .12, 260); shake = Math.max(shake, 2); for (let i = 0; i < 9; i++) particles.push({ x: x + (i - 4) * 3, y, vx: (i - 4) * 12, vy: -8 - Math.random() * 12, life: .4, t: 0, c: i % 2 ? '#d8cca8' : '#b8a880' }); },
    boomJet: () => { shake = Math.max(shake, 10); hitStop = Math.max(hitStop, .07); noise(.4, .2, 260); tone(58, .4, 'sawtooth', .12, -24); }, // both palms of the Jet Bazooka
    jetStar: (hit) => { if (!hit) { noise(.08, .1, 900); return; } shake = Math.max(shake, 6); noise(.13, .16, 1700); tone(96, .18, 'square', .1, -58); }, // Jet Pistol: what you see is drawn by jet.js
    jetHit: (x, y, big) => { PUFF(x, y, big ? 7 : 8, player.face); if (big) { shake = Math.max(shake, 5); noise(.1, .12, 1500); tone(110, .14, 'square', .09, -60); } tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: big ? 7 : 8, a: r3(player.face) }); },
    // Gear 3: breath and gulps of air, the arm hitting the ground, giant blows
    breath: () => { noise(.3, .09, 1800); tone(90, .25, 'sine', .06, 60); }, gulp: (i, p) => { tone(110 + i * 45, .2, 'triangle', .11, 130); noise(.12, .07, 700 + i * 200); if (p) STEAM.air(p.x + Math.cos(p.face) * 10, p.y, 30 * p.scale, p.face, 3); }, sigh: (p) => { noise(.5, .09, 900); if (p && p.gear === 'gear3') { STEAM.air(p.x - Math.cos(p.face) * 18, p.y, 14, Math.PI - p.face, 9); tone(420, .45, 'triangle', .05, -330); } },
    dust: (x, y, n, behind) => STEAM.dust(x, y, n, 1, behind), thud: (x, y) => { STEAM.dust(x, y, 7, .7); noise(.18, .14, 150); tone(58, .2, 'sine', .14, -18); shake = Math.max(shake, 3); },
    steel: () => { tone(1250, .2, 'triangle', .045, -520); tone(210, .26, 'square', .035, 70); noise(.12, .05, 4200); }, // Haki covers the fist
// Elephant Gun: the air that runs through the arm, the light of Haki, a rope being pulled, and the blow. What you see is drawn by grand.js
    cry: (t, low = 0) => { const p = player, c = COMBAT.FRUITS[p.fruit].color; floater(p.x, p.y - (p.gear === 'bounceman' ? 90 : 58) * p.scale - 12 + low, t.toUpperCase(), c, true); tell({ k: 'cry', t, c, d: low }); }, // the name of an ability, over his head. low = a second line under the first
    heavy: (x, y) => { STEAM.dust(x, y, 4, .5); noise(.16, .12, 150); tone(52, .22, 'sine', .14, -16); shake = Math.max(shake, 2.5); }, airUp: (d) => { tone(95, d, 'triangle', .12, 330); noise(d, .05, 620); }, shine: (d) => { tone(700, d, 'triangle', .035, 1500); tone(1050, d, 'sine', .025, 1900); noise(d, .025, 6200); }, creak: (d) => { tone(58, d, 'sawtooth', .05, 46); tone(150, d, 'triangle', .035, -60); },
    elephantHit: (x, y, hit) => { const a = r3(player.face); PUFF(x, y, 118, a); shake = Math.max(shake, hit ? 19 : 13); if (hit) hitStop = Math.max(hitStop, .24); noise(1.2, .3, 85); noise(.22, .2, 1300); tone(30, 1.25, 'sawtooth', .2, -6); tone(52, .6, 'square', .11, -24); tone(560, .16, 'triangle', .06, -400); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: 118, a }); },
    giantWall: (x, y, a) => { PUFF(x, y, 12, a); GIANT.rocks(x, y + 20, 9, .8, a + Math.PI); STEAM.dust(x, y + 20, 8); shake = 6; noise(.3, .16, 240); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: 12, a: r3(a) }); },
    // Red Roc: the fist catches fire, the lightning cracks around it, the blow
    ignite: (d) => { noise(d + .5, .2, 420); noise(.12, .22, 1500); tone(80, d + .2, 'sawtooth', .06, 90); shake = Math.max(shake, 3); }, crackle: (i) => { noise(.05, .16, 4600); noise(.12, .1, 2100, .04); tone(1500 - i * 160, .09, 'square', .035, -1200); tone(70, .12, 'sawtooth', .06, -20); shake = Math.max(shake, 1.6); }, burning: (x, y) => { if (!walkable(x, y)) return; PUFF(x, y, 115, 0); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: 115 }); },
    rocHit: (x, y, hit) => { const a = r3(player.face), b = hit ? 119 : 120; PUFF(x, y, b, a); shake = Math.max(shake, hit ? 22 : 14); if (hit) hitStop = Math.max(hitStop, .27); noise(1.7, .32, 95); noise(.9, .16, 620, .05); noise(.24, .24, 1500); tone(28, 1.5, 'sawtooth', .22, -6); tone(50, .7, 'square', .12, -24); tone(1700, .2, 'square', .05, -1500); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b, a }); },
    grizzlyHit: (x, y, hit) => { const a = r3(player.face); PUFF(x, y, 11, a); shake = Math.max(shake, hit ? 17 : 12); if (hit) hitStop = Math.max(hitStop, .16); noise(1, .26, 105); noise(.2, .16, 1500); tone(34, .95, 'sawtooth', .17, -8); tone(60, .5, 'square', .1, -28); tone(640, .18, 'triangle', .06, -420); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: 11, a }); }, // both fists of the Grizzly Magnum: the star and the rings are drawn by grand.js
    // Bounceman: skin turning to iron, a spring being pressed, landings, the two great blows
    harden: () => { tone(880, .3, 'triangle', .05, -500); tone(140, .35, 'square', .05, 40); noise(.3, .06, 3200); }, squeeze: (d, K) => { tone(K ? 60 : 90, d, 'sawtooth', .07, K ? 130 : 160); tone(K ? 120 : 200, d, 'triangle', .08, 260); }, whiff: (x, y, z, n) => STEAM.whiff(x, y, z, n),
    bounce: (x, y, big) => { STEAM.dust(x, y, big ? 9 : 4, big ? 1 : .6); noise(.14, big ? .13 : .07, 150); tone(66, .2, 'sine', big ? .15 : .08, 40); if (big) shake = Math.max(shake, 3); },
    // Snakeman: the click of a corner (higher at every turn), bites. Black Mamba plays only some of its sounds, so they never pile up
    rank: () => (TRIAL.loan ? 1 : player.tf.max ? GEARBY.snakeman.ranks.length : sRank()), corner: (f) => { PUFF(f.x, f.y - f.z, 16, f.a); const now = performance.now(); if (now - (BG.ct || 0) > 38) { BG.ct = now; tone(260 + f.n * 95, .06, 'triangle', .07, 180); noise(.05, .05, 1500 + f.n * 420); } if (f.P.mode !== 'assisted') tell({ k: 'puff', x: Math.round(f.x), y: Math.round(f.y - f.z), b: 16, a: r3(f.a) }); },
    missed: (f) => { trialMiss({ parts: f.P.mode === 'predictive' ? 'culverin' : '' }); }, bite: (f, m, t) => { const x = t.x - Math.cos(f.a) * 5, y = t.y - 22, K = f.hood, big = K || f.mul > 1 || m.parts === 'culverin', now = performance.now(); const b = K ? 18 : f.jet ? 127 : big ? 17 : 8; PUFF(x, y, b, f.a); if (f.jet) { shake = Math.max(shake, 9); hitStop = Math.max(hitStop, .11); noise(.09, .24, 2800); noise(.42, .22, 240); tone(70, .4, 'sawtooth', .14, -30); tone(180, .16, 'square', .1, -120); tone(900, .1, 'triangle', .06, -700); } else if (K) { shake = 12; hitStop = Math.max(hitStop, .17); noise(.7, .22, 170); noise(.2, .16, 2400); tone(48, .7, 'sawtooth', .15, -14); tone(520, .25, 'square', .06, -420); } else if (big) { shake = Math.max(shake, 5); hitStop = Math.max(hitStop, .06); noise(.16, .16, 900); tone(105, .2, 'square', .1, -60); } else if (now - (BG.bt || 0) > 55) { BG.bt = now; noise(.06, .09, 1300); tone(140, .07, 'square', .06, -50); } tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b, a: r3(f.a) }); },
    rain: (x, y, a, k) => { PUFF(x, y, 128, a); shake = Math.max(shake, 2); noise(.06, .11, 1500 + (k % 5) * 260); tone(120 + k * 9, .08, 'square', .06, -50); if (k % 2) tone(420 + k * 40, .05, 'triangle', .05, 260); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: 128, a: r3(a) }); },
    // King Cobra: 1 the fist grows (a hiss), 2 it leaves
    coil: (n) => { if (n === 0) { noise(.36, .12, 700); tone(160, .36, 'sawtooth', .06, 190); } else if (n === 1) { noise(.3, .15, 5200); noise(.24, .1, 3000); tone(90, .3, 'triangle', .1, 160); } else { noise(.1, .2, 2600); tone(330, .14, 'square', .07, 220); shake = Math.max(shake, 3); } },
    crush: (x, y, a) => { PUFF(x, y, 129, a); shake = Math.max(shake, 14); hitStop = Math.max(hitStop, .17); noise(.8, .26, 150); noise(.22, .2, 2600); tone(44, .8, 'sawtooth', .17, -14); tone(130, .3, 'square', .12, -90); tone(620, .2, 'square', .06, -520); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: 129, a: r3(a) }); },
    vanish: (x, y, a) => { PUFF(x, y, 6); STEAM.dust(x, y, 7, .9); noise(.16, .16, 1900); tone(300, .1, 'triangle', .07, 420); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: 6 }); }, // gone, like the dash of Gear 2
    // Kong Gun: he leaves the ground, plants his feet, the shot, what it does
    takeoff: (x, y, a) => { PUFF(x, y, 123, a); noise(.35, .24, 420); noise(.16, .18, 1900); tone(74, .34, 'sawtooth', .13, 150); tone(210, .22, 'triangle', .1, 330); shake = Math.max(shake, 5); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: 123, a: r3(a) }); }, brake: (x, y) => { STEAM.dust(x, y, 8, .9, 1); noise(.12, .16, 260); tone(90, .1, 'square', .07, -40); },
    cannon: () => { noise(.5, .34, 130); noise(.1, .3, 2600); tone(44, .5, 'sawtooth', .22, -18); tone(150, .09, 'square', .14, -100); shake = Math.max(shake, 8); },
    cannonHit: (x, y, hit, wall) => { const a = r3(player.face), b = hit ? 121 : wall ? 124 : 122; PUFF(x, y, b, a); if (hit || wall) { shake = Math.max(shake, hit ? 18 : 11); if (hit) hitStop = Math.max(hitStop, .2); noise(1.1, .32, 90); noise(.2, .24, 1500); tone(32, 1, 'sawtooth', .22, -8); tone(62, .5, 'square', .13, -28); tone(900, .12, 'square', .05, -760); } tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b, a }); },
    // Kong Organ: one shot (every arm has its own note, like the pipes of an organ), and the last six together
    pipe: (j, hit) => { noise(.05, hit ? .17 : .1, hit ? 760 : 460); tone([98, 117, 147, 110, 131, 165][j], .1, 'square', hit ? .075 : .045, -34); if (hit) noise(.07, .1, 1700); shake = Math.max(shake, hit ? 3.5 : 1.6); },
    organHit: (L, hit) => { const a = r3(player.face), b = hit ? 125 : 126; for (const [x, y] of L) { PUFF(x, y, b, a); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b, a }); } if (hit) { shake = Math.max(shake, 17); hitStop = Math.max(hitStop, .2); noise(1.1, .32, 90); noise(.2, .22, 1500); tone(33, 1, 'sawtooth', .2, -8); for (const f of [98, 147, 196]) tone(f, .55, 'square', .05, -26); } else shake = Math.max(shake, 7); },
    kongHit: (x, y, a) => { PUFF(x, y, 13, a); shake = Math.max(shake, 9); hitStop = Math.max(hitStop, .11); noise(.4, .2, 220); tone(56, .45, 'sawtooth', .13, -16); tone(130, .14, 'square', .1, -70); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: 13, a: r3(a) }); },
    kingHit: (x, y, a) => { PUFF(x, y, 14, a); shake = 15; hitStop = Math.max(hitStop, .2); noise(1, .24, 100); noise(.3, .2, 900); tone(34, 1, 'sawtooth', .17, -8); tone(68, .5, 'square', .1, -30); tone(180, .2, 'square', .08, -120); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: 14, a: r3(a) }); },
    jetBoom: (x, y, a) => { PUFF(x, y, 9, a); STEAM.burst(x, y + 20, 18, 12, 1.1); shake = 8; noise(.45, .18, 260); tone(58, .4, 'sawtooth', .1, -18); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: 9, a: r3(a) }); },
    // Neko Neko no Mi: a low growl, the leap, air cut by a claw, blows
    rokuogan: (x, y) => { const a = player.face; ZONES.push({ x: x + Math.cos(a) * 40, y: y + Math.sin(a) * 32, vx: 0, vy: 0, r: 96, t: 0, dur: 5, every: 99, next: 99, look: 'cracks', c: '#fff', d: '#000', m: { m: 0 }, sd: Math.random() * 99 }); GIANT.rocks(x + Math.cos(a) * 40, y + Math.sin(a) * 30, 16, 1.4, a); for (let i = 1; i < 5; i++) later(i * .07, () => STEAM.dust(x + Math.cos(a) * i * 34, y + Math.sin(a) * i * 26, 9, 1.7)); shake = Math.max(shake, 18); hitStop = Math.max(hitStop, .22); noise(.6, .26, 160); noise(.25, .2, 900); tone(36, .8, 'sawtooth', .17, -10); tone(72, .4, 'square', .1, -30); shakeWorld(x, y, 0, 80, 1); },
    gaicho: (p, m, R) => { const a = p.face, x = p.x + Math.cos(a) * 26, y = p.y - 22 * p.scale + Math.sin(a) * 20; projectiles.push({ x, y, vx: Math.cos(a) * R.speed, vy: Math.sin(a) * R.speed, left: R.dist, m, pierce: true, hit: new Set(), size: R.size, born: performance.now(), gone: 0, draw: NEKO.bird, then: (t, b) => BG.clawHit(t, b, 'big') }); tell({ k: 'shot', x: Math.round(x), y: Math.round(y), a: r3(a), v: R.speed, d: R.dist, w: 'gaicho' }); shake = Math.max(shake, 5); },
    blink: (p, a, d) => { for (; d > 0; d -= 6) if (walkable(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d)) break; p.x += Math.cos(a) * Math.max(0, d); p.y += Math.sin(a) * Math.max(0, d); collide(p, p.x, p.y); p.invuln = Math.max(p.invuln, .18); }, // never into the sea
    form: (f) => setForm(f), hot: (v) => 1 - v * momLv(), canHold: (t) => !NET.online && !!t.def && !!t.def.weak && t.state !== 'dead' && !TRIAL.q, hold: (t, x, y) => { if (!t.alive) return; t.state = 'stagger'; t.t = 0; t.stunFor = .5; t.atk = null; t.vx = t.vy = 0; collide(t, t.x + clamp(x - t.x, -6, 6), t.y + clamp(y - t.y, -6, 6)); },
    crack: (x, y, k) => { if (k) { PUFF(x, y, 34, player.face); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: 34, a: r3(player.face) }); } else GIANT.rocks(x, y, 5, .6); },
    pulse: (k) => { const p = player; if (k === 0) { tone(120, .3, 'sawtooth', .08, -50); noise(.2, .1, 500); shake = Math.max(shake, 2); } else if (k === 1) { noise(.5, .24, 420); noise(.25, .16, 2400); tone(96, .7, 'sawtooth', .16, 70); tone(190, .5, 'square', .05, -90); shake = Math.max(shake, 7); PUFF(p.x, p.y, 33, 0); tell({ k: 'puff', x: Math.round(p.x), y: Math.round(p.y), b: 33, a: 0 }); } else if (k === 2) { BG.crack(p.x, p.y + 2, 1); shake = Math.max(shake, 5); noise(.25, .18, 220); tone(70, .25, 'sine', .16, -24); } else { noise(.3, .1, 900); tone(240, .3, 'triangle', .07, -120); STEAM.dust(p.x, p.y, 8, .8); } },
    hum: (k) => { tone(k === 1 ? 44 : 38, k === 2 ? .8 : .55, 'sine', .13, k === 2 ? 40 : 24); tone(k === 1 ? 88 : 66, .5, 'sawtooth', .025, 30); noise(k === 2 ? .7 : .4, .05, k === 1 ? 180 : 120); if (k === 2) shake = Math.max(shake, 1.6); }, charge: (slot) => { const p = player, L = qLv(), C = GURA.charge; if (L && p.move) p.move.fed = 1; if (L) addCharge(-C.spend[slot] * (masteryLv('gura') >= 10 ? .5 : 1)); return L; }, far: () => (masteryLv('gura') >= 6 ? 28 : 0), wave: (o) => { QUAKE.wave({ ...o, hak: player.haki > 0 }); tell({ k: 'puff', x: Math.round(o.x), y: Math.round(o.y), b: o.look === 'air' ? 38 : 39, a: o.look === 'air' ? r3(o.a) : r1(o.r1 / 40) }); },
    pane: (x, y, a, k) => { PUFF(x, y, k > 1 ? 37 : 36, a); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: k > 1 ? 37 : 36, a: r3(a) }); noise(.09, .26, 5200); noise(.3, .2, 3000); tone(1900, .06, 'square', .05, -1300); tone(2600, .1, 'triangle', .04, -900, .04); noise(.7, .2, 150); tone(46, .7, 'sine', .2, -16, .03); shake = Math.max(shake, k > 1 ? 9 : 6); hitStop = Math.max(hitStop, .07); },
    step: (x, y) => { STEAM.dust(x, y, 7, .9); noise(.16, .15, 170); tone(66, .16, 'sine', .14, -20); shake = Math.max(shake, 2); }, fist: (x, y, a, k, lv) => { const b = k > 1 ? (lv > 1 ? 41 : 40) : 36; PUFF(x, y, b, a); if (k > 1) PUFF(x + Math.cos(a) * 12, y + Math.sin(a) * 9, lv > 1 ? 37 : 36, a); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b, a: r3(a) }); if (k > 1) { noise(.12, .3, 900); noise(.6, .24, 110); tone(40, .8, 'sine', .24, -12); tone(120, .2, 'square', .1, -70); shake = Math.max(shake, 11); hitStop = Math.max(hitStop, .2); } else { noise(.2, .16, 2600); tone(60, .3, 'sine', .14, -18); shake = Math.max(shake, 4); } }, shakeAt: (x, y, r, need) => shakeWorld(x, y, 0, r, need + (qPower() ? 1 : 0)),
    quakeSlam: (x, y, r, lv) => { ZONES.push({ x, y, vx: 0, vy: 0, r, t: 0, dur: 5, every: 99, next: 99, look: 'q_web', c: '#fff', d: '#000', m: { m: 0 }, sd: Math.random() * 99 }); GIANT.rocks(x, y, 14 + lv * 4, 1.2); STEAM.dust(x, y, 14, 1.5); noise(.2, .3, 700); noise(1.3, .26, 90); noise(.8, .1, 2200); tone(36, 1.2, 'sine', .26, -10); tone(74, .4, 'square', .1, -40); for (let i = 0; i < 4; i++) tone(180 - i * 22, .07, 'square', .03, -60, .35 + i * .13); shake = Math.max(shake, 13); hitStop = Math.max(hitStop, .12); if (p2king()) kingFx(x, y); },
    waveHit: (t, w, f, a) => WG.waveHit(t, { ...w, look: w.look || 'fist' }, f, a),
    growl: (k) => { tone(k > 1 ? 62 : 84, k > 1 ? .4 : .26, 'sawtooth', .05, k > 1 ? 26 : 34); noise(.18, .035, 320); }, leapSnd: () => { noise(.14, .13, 1500); tone(170, .16, 'triangle', .08, 280); }, whoosh: (big, i = 0) => { noise(big ? .16 : .06, big ? .15 : .07, big ? 1000 : 1900 + (i % 3) * 380); if (big) tone(190, .13, 'triangle', .07, 260); }, thump: () => { noise(.1, .16, 280); tone(84, .16, 'square', .09, -34); shake = Math.max(shake, 3); },
    snapJaw: () => { noise(.07, .24, 3000); noise(.3, .18, 260); tone(70, .35, 'sawtooth', .13, -22); tone(1300, .07, 'square', .05, -900); shake = Math.max(shake, 7); }, landing: (x, y, n) => { STEAM.dust(x, y, 9, .9); shake = Math.max(shake, n ? 5 : 2.5); if (n) hitStop = Math.max(hitStop, .09); noise(.16, .14, 240); tone(80, .16, 'sine', .13, -24); }, momentum: (n) => addMom(n), say: (t, s) => floater(t.x, t.y - 84, s, '#ff9a1a', true),
    clawHit: (t, a, k) => { const big = k === 'bite' ? 31 : k === 'cross' ? 30 : k === 'big' || k === 'body' ? 29 : 28, x = t.x + Math.cos(a) * (k === 'bite' ? 3 : -4), y = t.y - 22 + (k === 'l' ? -5 : k === 'r' ? 4 : 0); PUFF(x, y, big, a + (k === 'l' ? .9 : k === 'r' ? -.9 : .5)); const now = performance.now(); if (big > 28) { noise(.14, .15, 900); tone(130, .14, 'square', .08, -60); } else if (now - (BG.kt || 0) > 50) { BG.kt = now; noise(.05, .1, 2600); tone(420, .05, 'square', .035, -200); } if (big === 29) shake = Math.max(shake, 4); if (big > 29) { shake = Math.max(shake, big === 31 ? 9 : 6); hitStop = Math.max(hitStop, big === 31 ? .15 : .09); } tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: big, a: r3(a) }); },
    // Gear 5. heart = the rhythm of the awakening, boing = everything that bounces, pow = comic explosions, toon = how an enemy is deformed
    heart: (i, n) => { const big = [0, 1, 3, 5].includes(i); tone(big ? 58 : 82, .16, 'sine', big ? .3 : .2, big ? -18 : -22); tone(big ? 116 : 150, .07, 'triangle', .12, -50); noise(.05, .1, big ? 160 : 260); shake = Math.max(shake, 1 + i * .35); STEAM.whiff(player.x, player.y, 24, 3 + i, .5 + i * .1); }, laugh: () => { [0, .11, .22, .33, .44].forEach((d, i) => { tone(500 - (i % 2) * 90 + i * 14, .08, 'square', .035, 120, d); tone(760 - (i % 2) * 120, .07, 'triangle', .05, 90, d); }); },
    stick: () => { const v = IN.move(); return v.mag ? Math.atan2(v.y, v.x) : null; }, dry: (x, y) => walkable(x, y), rubber: (x, y, r) => wakeGround(x, y, r), rock: (x, y) => obstacles.find((o) => Math.hypot(o.x - x, (o.y - y) * 1.3) < o.r + 8) || null,
    boing: (x, y, big) => { tone(big ? 110 : 170, big ? .32 : .2, 'triangle', big ? .14 : .08, big ? 380 : 260); tone(big ? 220 : 330, .16, 'sine', .07, -120, .1); if (big) { STEAM.dust(x, y, 8, .9); shake = Math.max(shake, 2.5); } ripple(x, y); },
    bounceRock: (o) => { rubRock(o, N5.env.dur); o.rubHit = performance.now(); BG.boing(o.x, o.y, 1); tell({ k: 'puff', x: Math.round(o.x), y: Math.round(o.y), b: 22 }); },
    toon: (t, k, w = 1) => { if (t.kind === 'dummy' || !t.def) return; const Q = N5.toon; t.toon = { k: k === 'hop' && !t.def.weak ? 'spring' : k, t0: performance.now(), w: w * (t.def.weak ? Q.weak : t.def.scale || TRIAL.list.includes(t) ? Q.boss : Q.strong), s: Math.random() < .5 ? 1 : -1 }; tell({ k: 'toon', i: t.id, q: t.toon.k, w: r3(t.toon.w) }); },
    pow: (x, y, big, a, i = 0) => { PUFF(x, y, big ? 20 : 19, a); const now = performance.now(); if (big) { shake = Math.max(shake, 8); hitStop = Math.max(hitStop, .13); noise(.35, .2, 420); tone(78, .4, 'square', .12, -30); tone(620, .22, 'triangle', .1, -380); } else if (now - (BG.pt || 0) > 45) { BG.pt = now; noise(.06, .09, 1100 + (i % 4) * 200); tone(240 + (i % 5) * 60, .08, 'triangle', .08, 160); } tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: big ? 20 : 19, a: r3(a) }); },
    mill: (d) => { for (let i = 0; i < 7; i++) { noise(.06, .06, 700 + i * 260); tone(120 + i * 40, .09, 'triangle', .06, 90, i * d / 7); } }, pump5: (i) => { tone(70 + i * 26, .34, 'triangle', .16, 170 + i * 30); tone(140 + i * 52, .3, 'sine', .1, 200); noise(.25, .1 + i * .02, 500 + i * 160); shake = Math.max(shake, 2 + i * 1.3); },
    thunder: () => { noise(1.1, .2, 130); noise(.3, .16, 3000); tone(44, 1.1, 'sawtooth', .13, -10); shake = Math.max(shake, 5); }, fallen: () => { noise(.3, .22, 2200); tone(520, .26, 'sawtooth', .1, -440); }, deflate: () => { for (let i = 0; i < 8; i++) tone(520 - i * 30 + (i % 2) * 130, .13, 'sawtooth', .035, (i % 2 ? 1 : -1) * 160, i * .11); noise(.9, .1, 1300); },
    bajrang: (x, y) => { PUFF(x, y, 24); shake = 24; hitStop = Math.max(hitStop, .28); noise(1.6, .3, 90); noise(.5, .28, 700); tone(30, 1.5, 'sawtooth', .22, -6); tone(60, .8, 'square', .14, -30); tone(200, .25, 'square', .1, -150); wakeGround(x, y, 120); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: 24 }); },
    stampHit: (x, y) => { PUFF(x, y, 25); shake = 11; hitStop = Math.max(hitStop, .1); noise(.6, .22, 140); tone(50, .6, 'sawtooth', .14, -14); tone(160, .4, 'triangle', .12, 260, .05); wakeGround(x, y, 62); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: 25 }); }, clap: (x, y) => { PUFF(x, y, 26); shake = 9; hitStop = Math.max(hitStop, .12); noise(.18, .26, 2600); [523, 831, 1244, 1661].forEach((f) => tone(f, 1.1, 'triangle', .05, -12)); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: 26 }); },
    quake: (x, y) => { PUFF(x, y, 130); shake = 14; hitStop = Math.max(hitStop, .1); noise(.8, .24, 120); tone(42, .8, 'sawtooth', .16, -12); wakeGround(x, y, 90); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: 130 }); if (!ADMIRAL.running) for (const e of BG.targets()) if (Math.hypot(e.x - x, (e.y - y) * 1.3) < 150) BG.toon(e, 'hop', 1); },
    burrow: (x, y) => { const now = performance.now(); if (now - (BG.mt || 0) > 70) { BG.mt = now; noise(.09, .09, 200); tone(90, .08, 'triangle', .07, 60); } }, moleUp: (x, y) => { PUFF(x, y, 27); shake = Math.max(shake, 7); noise(.3, .18, 300); tone(120, .35, 'triangle', .15, 420); wakeGround(x, y, 40); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: 27 }); },
    strike: (x, y) => { PUFF(x, y, 23); shake = Math.max(shake, 8); noise(.5, .24, 3600); noise(.8, .16, 160); tone(60, .5, 'sawtooth', .12, -20); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: 23 }); }, throwBolt: () => { noise(.2, .2, 4200); tone(900, .2, 'sawtooth', .07, -700); }, gigant: (d) => { const p = player; p.gig = d; p.r = (BODY.r || 6) * N5.gigant.r; STEAM.whiff(p.x, p.y, 60, 26, 1.8); shake = 8; noise(.6, .18, 160); tone(60, .6, 'triangle', .16, 120); floater(p.x, p.y - 130, 'GIGANT!', '#fff0c0', true); },
    fling: (k, i = 0) => { if (k === 9) { noise(.42, .2, 260); noise(.2, .12, 900, .2); tone(48, .4, 'triangle', .14, 170); return; } if (k === 8) { if (i % 2) { noise(.06, .07, 1700 + (i % 5) * 260); } return; } if (k === 6 || k === 7) { noise(k === 7 ? .5 : .22, .18, k === 7 ? 380 : 900); tone(k === 7 ? 60 : 110, k === 7 ? .5 : .22, 'triangle', .12, k === 7 ? 190 : 420); return; } if (k === 4) { noise(.4, .17, 420); tone(75, .35, 'triangle', .1, 120); return; } if (k === 3) { noise(.11, .15, 2600); tone(420, .09, 'triangle', .09, 700); return; } if (!k) { noise(.05, .05, 1500 + (i % 4) * 300); return; } noise(k > 1 ? .28 : .16, k > 1 ? .14 : .1, k > 1 ? 700 : 1300); tone(k > 1 ? 160 : 240, k > 1 ? .22 : .14, 'triangle', .08, k > 1 ? 260 : 420); },
    punch: (x, y, big) => { PUFF(x, y, big ? 4 : 3, player.face); if (big) { shake = Math.max(shake, 4); tone(90, .16, 'square', .08, -40); } tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: big ? 4 : 3, a: r3(player.face) }); },
    boom: (x, y, a) => { PUFF(x, y, 5, a); shake = 7; noise(.4, .16, 200); tone(65, .35, 'sawtooth', .09, -20); tell({ k: 'puff', x: Math.round(x), y: Math.round(y), b: 5, a: r3(a) }); },
  };
  // a fruit of its own file asks these things of the game. It also has everything BG has (KW.hit, KW.walk, KW.swish, KW.cry…)
  Object.setPrototypeOf(KW, BG); Object.assign(KW, {
    player, mates, num: (v, a, b, d) => num(v, a, b, d), keeps: () => keeps(), enemies: () => enemies, crew: () => [[0, player], ...[...mates].filter(([, q]) => q.seen && !q.away)],
    drain: (e, d, by, color) => { if (!keeps() || !e.alive || !e.def || e.kind === 'dummy' || (e.sh && !e.sh.done)) return; d = Math.max(1, Math.round(d)); if (e.def.figure) { const was = e.hp; MINDOF(e).hit(e, d, 0, 0, 0, by || 0, null); if (e.hp < was) { floater(e.x + 6, e.y - 60, Math.round(was - e.hp), color || '#c867e6'); tell({ k: 'hurt', i: e.id, d: Math.round(was - e.hp) }); } return; } const T = e.tally = e.tally || {}; T[by || 0] = (T[by || 0] || 0) + Math.min(d, Math.max(0, e.hp)); e.hp -= d; floater(e.x + 6, e.y - 48, d, color || '#c867e6'); tell({ k: 'hurt', i: e.id, d }); if (e.hp <= 0) killEnemy(e); }, // poison of a fruit: damage with no blow (the Admiral takes it through his own rules)
    damage: damageTarget, abilityDamage, cooldownOf, spend, canAct, startMove, save, input: IN,
    handAtk: (mul) => Math.round(Math.max(bareHands() ? player.wb.old : 0, weaponBuild(DB.unarmed, A0).old) * mul * (1 + mastOf(player.fruit).dmg * masteryLv(player.fruit))), mastery: () => masteryLv(player.fruit),
    strong: (t) => !!t.def && !t.def.weak, movable: (t) => !!t.def && t.alive && !t.def.still && (!t.def.figure || MINDOF(t).movable(t)),
    heal: (share) => { const p = player, h = Math.round(p.maxHp * share * ST.healMul); p.hp = Math.min(p.maxHp, p.hp + h); floater(p.x, p.y - 56, '+' + h, '#8ae07a', true); },
    place: () => PLACE, walkable, clear: (x0, y0, x1, y1) => PLACES.clear(PLACE, x0, y0, x1, y1), settle: (x, y, r) => PLACES.settle({ ...PLACE, obstacles }, x, y, r), obstacles: () => obstacles, smash,
    wall: (o) => { obstacles.push(o); NAV.forget(); }, unwall: (o) => { const i = obstacles.indexOf(o); if (i >= 0) { obstacles.splice(i, 1); NAV.forget(); } },
    send: (f, e, d) => tell({ k: 'fk', f, e, d }), request: (f, e, d) => askKeeper({ k: 'fk', f, e, d }), answer: (id, f, e, d) => whisper(id, { k: 'fk', f, e, d }),
    later, EFX, ZONES, projectiles, particles, floater, toast, tone, noise, spark, calm: () => !shakeOn, camera: () => [camX, camY], view: () => ({ x: camX, y: camY, w: VW, h: VH }), shake: (v) => { shake = Math.max(shake, v); }, freeze: (v) => { hitStop = Math.max(hitStop, v); },
  });
  FK.status(NIKA.STATUS); // what Gear 5 leaves on an enemy (Dawn Whip's coil)
  // everything you see of an ability, and (only for its owner: mine) the parts that hit by themselves
  function castFx(F, m, c, mine) {
    const near = Math.hypot(c.x - player.x, c.y - player.y) < 340; if (near) { if (!m.parts) shake = Math.max(shake, m.dmg > 200 ? 6 : 2.5); if (!FK.ask({ fruit: F.id }, 'sound', m.slot, KW) && SOUND[F.id]) SOUND[F.id](m.slot); } // moves with parts of their own shake the camera when they land
    if (FK.ask({ fruit: F.id }, 'cast', F, m, c, mine, KW)) return;
    let sd = c.s || 1; const rnd2 = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const fx = (look, x, y, q = {}) => EFX.push({ look, x, y, a: c.a, t: 0, dur: 0.45, c: F.color, d: F.dark, r: m.radius || m.range || 30, ...q });
    if (m.shot) { const S = m.shot, n = S.n || 1; for (let i = 0; i < n; i++) later(i * (S.gap || 0), () => { const o = mine ? player : null, a = c.a + (n > 1 ? ((i % 2 ? 1 : -1) * Math.ceil(i / 2) / Math.max(1, (n - 1) / 2)) * (S.spread || 0) * Math.PI / 360 : 0), x = (o ? o.x : c.x) + Math.cos(a) * 12, y = (o ? o.y : c.y) - 22 + Math.sin(a) * 6; projectiles.push({ x, y, x0: x, y0: y, vx: Math.cos(a) * S.speed, vy: Math.sin(a) * S.speed, sp: S.speed, left: S.dist, back: S.back ? 1 : 0, owner: o, m: mine ? { ...m, zone: null } : m, ghost: !mine, pierce: !!S.pierce, hit: new Set(), kind: m.look, look: m.look, c: F.color, d: F.dark, size: S.size }); }); }
    if (m.zone) { const Z = m.zone, n = Z.n || 1; for (let i = 0; i < n; i++) { const ba = rnd2() * 6.28, bd = i ? rnd2() * (Z.scatter || 0) : 0, x = (c.aim ? c.tx : c.x + Math.cos(c.a) * (Z.ahead || 0)) + Math.cos(ba) * bd, y = (c.aim ? c.ty : c.y + Math.sin(c.a) * (Z.ahead || 0)) + Math.sin(ba) * bd; ZONES.push({ x, y, vx: Math.cos(c.a) * (Z.v || 0), vy: Math.sin(c.a) * (Z.v || 0), r: Z.r, t: -i * (Z.gap || 0), dur: Z.dur, every: Z.every, next: 0, look: m.look, c: F.color, d: F.dark, mine, m: { ...m, m: Z.m ?? 1 }, slow: Z.slow }); } }
    if (m.look === 'arm') fx('arm', c.x, c.y - 20, { dur: 0.3 });
    else if (m.look === 'fists') fx('fists', c.x, c.y - 20, { dur: m.act, own: mine });
    else if (m.look === 'chain') fx('chain', 0, 0, { l: c.l, dur: 0.4 });
    else if (['flash', 'swap'].includes(m.look)) { fx(m.look, c.x, c.y, { tx: c.tx, ty: c.ty, r: 34 }); fx(m.look, c.tx, c.ty, { tx: c.x, ty: c.y, r: 26 }); }
    else if (['tornado', 'quicksand', 'storm', 'dome', 'hand', 'fire', 'ice', 'sandblade', 'crescent', 'parts2'].includes(m.look)) { /* drawn by their shot or area */ }
    else fx(m.look, c.x, c.y, { dur: { bluetrail: 0.35, icefield: 0.6, quake: 0.8, crack: 0.5, bluefire: 1.2 }[m.look] || 0.5 });
  }
  const SOUND = { bara: () => {}, gomu: () => {}, suna: () => noise(.5, .1, 500), hie: () => { tone(1500, .12, 'triangle', .05); tone(2100, .2, 'triangle', .04, 0, .05); noise(.2, .06, 3500); }, mera: () => { noise(.45, .13, 650); tone(110, .3, 'sawtooth', .04, -40); }, goro: () => { noise(.12, .16, 4200); tone(70, .35, 'sawtooth', .07, -20); }, gura: () => { noise(.7, .16, 110); tone(48, .8, 'sawtooth', .1, -12); }, ope: () => { tone(880, .3, 'sine', .06, 300); tone(440, .35, 'sine', .05, 200); }, tori: () => [660, 880, 1180].forEach((f, i) => tone(f, .2, 'sine', .05, 60, i * .06)), neko: () => {}, seiryu: () => {} };
  function zoneTick(dt) {
    for (const z of ZONES) {
      z.t += dt; if (z.t < 0) continue; z.x += z.vx * dt; z.y += z.vy * dt; if (z.look === 'dome' && z.mine && !player.buffs.room) z.t = z.dur;
      if (z.look === 'storm' && !z.boom) { z.boom = 1; shake = Math.max(shake, 4); EFX.push({ look: 'bolt', x: z.x, y: z.y, t: 0, dur: 0.35, r: z.r, c: z.c, d: z.d, a: 0 }); if (Math.hypot(z.x - player.x, z.y - player.y) < 340) SOUND.goro(); }
      if (z.mine && z.t >= z.next && z.m.m > 0) { z.next += z.every; for (const t of targets()) if (Math.hypot(t.x - z.x, t.y - z.y) < z.r + t.r) damageTarget(t, { ...z.m, px: z.x, py: z.y }, Math.atan2(t.y - z.y, t.x - z.x)); }
    }
    for (let i = ZONES.length - 1; i >= 0; i--) if (ZONES[i].t >= ZONES[i].dur) ZONES.splice(i, 1);
    for (const q of [...LATER]) { q.t -= dt; if (q.t <= 0) { LATER.splice(LATER.indexOf(q), 1); q.f(); } }
    for (const q of EFX) q.t += dt; for (let i = EFX.length - 1; i >= 0; i--) if (EFX[i].t >= EFX[i].dur) EFX.splice(i, 1);
  }
  // cooldowns, buffs, healing and the racial flame, every step
  function bodyTick(dt) {
    player.swim = player.state !== 'dead' && !player.fruit && tileAt(player.x, player.y) === 1;
    if (player.swim && PC.race !== 'tide') { player.stUsedT = 0; player.st = Math.max(0, player.st - 7 * dt); if (player.st <= 0) { player.exhausted = true; player.hp = Math.max(1, player.hp - 12 * dt); } }
    const p = player, FR = COMBAT.FRUITS[p.fruit]; for (let i = 0; i < 3; i++) p.fcd[i] = Math.max(0, p.fcd[i] - dt); p.counterT = Math.max(0, p.counterT - dt); p.calmT += dt; if (p.gcds) for (const k in p.gcds) if (p.gcds[k] !== p.fcd && k !== cdKey()) for (let i = 0; i < 3; i++) p.gcds[k][i] = Math.max(0, p.gcds[k][i] - dt);
    p.gearCd = Math.max(0, (p.gearCd || 0) - dt); if (p.gear && p.state !== 'dead') { p.gearT -= dt; if (!FR || !FR.gears) gearOff(); else if (p.exhausted && ['move', 'dodgeRec'].includes(p.state)) gearOff(true); else if (p.gearT <= 0 && p.state !== 'attack') { const G = gearOf(p); if (G.spent && p.state === 'move' && !(p.z > 0) && startMove('gear', { ...G.off, parts: 'gear', clip: 'cast:' + p.gear + 'off' })) floater(p.x, p.y - 74, p.gear === 'gear5' ? 'THE RHYTHM FADES' : 'THE AIR IS GONE', '#ff9aa8', true); else if (!G.spent || p.gearT < -3) gearOff(); } }
    if (p.state === 'dead') return;
    for (const k of Object.keys(p.buffs)) { const b = p.buffs[k]; b.t -= dt; if (b.regen) p.hp = Math.min(p.maxHp, p.hp + b.regen * dt); if (b.t <= 0) { delete p.buffs[k]; if (p.form === k) { p.form = null; spark(p.x, p.y - 20, FR ? FR.color : '#fff', 16); } } }
    if (p.healing) { const h = Math.min(p.healing.left, p.healing.rate * dt); p.hp = Math.min(p.maxHp, p.hp + h); p.healing.left -= h; if (p.healing.left <= 0) p.healing = null; if (Math.random() < 0.4) particles.push({ x: p.x + Math.random() * 18 - 9, y: p.y - Math.random() * 36, vx: 0, vy: -26, life: 0.5, t: 0, c: Math.random() < 0.5 ? '#3ac8f0' : '#ffd84a' }); }
    if (FR && FR.calm && p.calmT > 6) p.hp = Math.min(p.maxHp, p.hp + FR.calm * dt);
    const F = COMBAT.RACE_FLAME[PC.race]; if (F) { p.flameCd = Math.max(0, p.flameCd - dt); p.heat = clamp(p.heat + (p.flame ? (enemies.some((e) => e.alive && e.state !== 'idle' && Math.hypot(e.x - p.x, e.y - p.y) < 260) ? -F.drain : F.rest) : F.rest) * dt, 0, 100); if (p.flame && p.heat <= 0) { p.flame = 0; p.flameCd = F.cd; floater(p.x, p.y - 66, 'The flame went out', '#c8b0a0', true); } }
  }
  function switchFlame() {
    const p = player, F = COMBAT.RACE_FLAME[PC.race]; if (!F) { floater(p.x, p.y - 54, 'Your race has no flame', '#aaa'); return; }
    if (p.flameCd > 0) { floater(p.x, p.y - 54, `Flame: ${Math.ceil(p.flameCd)}s`, '#aaa'); return; }
    if (!p.flame && p.heat < 20) { floater(p.x, p.y - 54, 'The flame is too weak', '#aaa'); return; }
    if (!startMove('flame')) return; p.flame = p.flame ? 0 : 1; p.flameCd = F.cd; const sera = PC.race === 'seraphim', col = sera ? '#ff3a4a' : '#ff9a2a';
    if (!p.flame && F.burst) p.buffs.burst = { id: 'burst', t: F.burst.dur, ...F.burst };
    floater(p.x, p.y - 66, p.flame ? 'FLAME' : sera ? 'BURST' : 'SWIFT', col, true); RING.push({ x: p.x, y: p.y - 10, r: 34, t: 0, c: col }); spark(p.x, p.y - 26, col, 22, 90); noise(0.3, 0.1, p.flame ? 500 : 1600); tone(p.flame ? 130 : 300, 0.25, 'triangle', 0.06, p.flame ? 80 : 200); tell({ k: 'burst', x: Math.round(p.x), y: Math.round(p.y), c: col });
  }
  const HK = COMBAT.HAKI, sees = () => !!HT.sense;
  // V hardens. V again (or V alone, for who never learned Hardening) releases the Haki of the Supreme King
  function useHaki() {
    const p = player, no = (txt) => floater(p.x, p.y - 54, txt, '#aaa');
    if (!HT.arm && !HT.king) return no('Learn Hardening or Supreme King in the Haki tree');
    if (HT.arm && !(p.haki > 0) && !(p.hakiCd > 0)) {
      p.haki = HK.dur + HT.long + (now4() ? ST.hardAdd : 0); p.hakiCd = HK.cd - HT.rest; floater(p.x, p.y - 70, 'BUSOSHOKU HAKI', '#b49aff', true); tone(110, 0.4, 'square', 0.06, 60); complete('haki'); return;
    }
    if (!HT.king) return no(p.haki > 0 ? 'Supreme King: not learned' : `Haki: ${Math.ceil(p.hakiCd)}s`);
    if (p.kingCd > 0) return no(`Supreme King: ${Math.ceil(p.kingCd)}s`);
    p.kingCd = HK.cd - HT.kingRest; if (!HT.keep) p.haki = 0;
    const radius = HK.kingRadius + HT.radius;
    kingFx(p.x, p.y, radius); tell({ k: 'king', x: Math.round(p.x), y: Math.round(p.y), r: radius }); floater(p.x, p.y - 72, 'HAOSHOKU HAKI', '#ff4a6a', true); p.hitSet = new Set();
    for (const e of enemies) if (e.alive && Math.hypot(e.x - p.x, e.y - p.y) < radius) damageTarget(e, { m: 1, atk: e.def.weak ? Math.round(e.maxHp * (HT.over ? 1.5 : 0.6)) : Math.round(HK.kingDmg * (1 + HT.power) * (now4() ? ST.kingMul * (1 + HK.kingLv * (PROG.levelOf(prog) - 1)) : 1)), stag: 999, type: 'king', knock: 50, pure: !!HT.over && !!e.def.weak }, Math.atan2(e.y - p.y, e.x - p.x));
  }
  // learning (the Haki screen, haki-ui.js). Taking points back is free
  function hakiLearn(id) { const why = HAKITREE.learn(haki, PROG.levelOf(prog), id); if (!why) hakiChanged(); return { ok: !why, why }; }
  function hakiReset() { haki = {}; player.haki = 0; hakiChanged(); }
  function hakiChanged() { HT = HAKITREE.stats(haki); applyStats(); saveNow(); }
  // ---- counters that open locked races (kept for the whole browser, not for one pirate) ----
  function countFor(kind) {
    let u = {}; try { u = JSON.parse(localStorage.getItem('mds.unlocks')) || {}; } catch (e) {} u.counts = u.counts || {}; u.open = u.open || {};
    if (kind) u.counts[kind] = (u.counts[kind] || 0) + 1; else if (done.has('brute') && !u.counts.brute) u.counts.brute = 1;
    for (const [race, U] of Object.entries(CC.UNLOCKS)) if (!u.open[race] && (u.counts[U.counter] || 0) >= U.need) { u.open[race] = true; const n = byId(CC.RACES, race).name; setTimeout(() => { banner(n.toUpperCase() + ' UNLOCKED', 'gold', 3200); toast(`You can now create a ${n} in character creation.`); }, kind ? 4600 : 1200); }
    try { localStorage.setItem('mds.unlocks', JSON.stringify(u)); } catch (e) {}
  }
  function kingFx(x, y, r = HK.kingRadius) { shake = 8; for (let i = 0; i < 3; i++) RING.push({ x, y: y - 8, r, t: -i * 0.09, c: i ? '#1a0a1a' : '#ff3a5a' }); noise(0.6, 0.14, 90); tone(55, 0.9, 'sawtooth', 0.09, 30); }
  function eatFruit(id) {
    const p = player, F = COMBAT.FRUITS[id]; if (!F || p.fruit) return;
    FK.ask(p, 'reset', p, KW); gearOff(); p.gcds = {}; p.gearCd = 0; p.fruit = id; p.tf.max = false; p.fcd = [0, 0, 0]; applyStats(); banner(F.name, 'gold', 2600); toast(`It tastes disgusting. You gained ${[...(F.room ? [F.room.title + ' (' + keyOf('gear') + ')'] : []), ...F.moves.map((m, q) => m.name + ' (' + IN.name(IN.binds['fruit' + (q + 1)].kb) + ')')].join(', ') || 'its power'}. You will never swim again.`); spark(p.x, p.y - 24, F.color, 40, 130); SFX.felled(); complete('fruit'); saveNow();
  }
  // the test chest: any fruit, as often as you like, and it comes fully mastered (p.tf.max; the real mastery is not touched). The one-fruit rule still holds for fruits found in the world
  function testFruit(id) {
    const p = player; FK.ask(p, 'reset', p, KW); gearOff(); p.gcds = {}; p.gearCd = 0; p.fruit = id; p.tf.max = !!id; p.fcd = [0, 0, 0]; p.buffs = {}; p.form = null; p.hf = 0; p.healing = null; p.bp = null; p.st = p.maxSt; applyStats(); saveNow(); closeMenu();
    if (!id) { toast('The fruit is gone. You can swim again.'); return; } const F = COMBAT.FRUITS[id]; banner(F.name, 'gold', 1800); spark(p.x, p.y - 24, F.color, 30, 110); SFX.felled(); complete('fruit');
  }
  function unmax() { const p = player; p.tf.max = false; if (p.form && ['hybrid', 'dragon', 'leopard'].includes(p.form) && !hybLv()) p.form = null; if (p.gear && gearWhy(gearOf(p))) gearOff(); if (p.lastGear && GEARBY[p.lastGear] && gearWhy(GEARBY[p.lastGear])) p.lastGear = null; applyStats(); }
  // test chest: the ticks that open the Gear 4 forms at once. They are kept apart from the real progress, so taking it off loses nothing
  function testForm(id) { const p = player; p.tf[id] = !p.tf[id]; if (p.tf[id]) { if (p.fruit !== 'gomu') { const t = menu.cur; testFruit('gomu'); openMenu('fruits'); menu.cur = t; } p.lastGear = id; p.gearCd = 0; toast(`${GEARBY[id].short} unlocked for testing. Tap or hold ${keyOf('gear')}.`); } else { if (p.gear && gearWhy(gearOf(p))) gearOff(); if (p.lastGear === id && gearWhy(GEARBY[id])) p.lastGear = null; } if (!p.tf[id]) unmax(); saveNow(); tone(p.tf[id] ? 620 : 330, .12, 'triangle', .07, p.tf[id] ? 240 : -90); renderMenu(); }
  function testCat(k = 'neko') { const p = player; p.tf[k] = !p.tf[k]; const fr = k === 'gura' || k === 'seiryu' ? k : k === 'dragon' || k === 'azure' ? 'seiryu' : 'neko'; if (p.tf[k] && p.fruit !== fr) { const t = menu.cur; testFruit(fr); openMenu('fruits'); menu.cur = t; } if (p.form && ['hybrid', 'dragon', 'leopard'].includes(p.form) && !hybLv()) p.form = null; if (!p.tf[k]) unmax(); applyStats(); saveNow(); tone(p.tf[k] ? 620 : 330, .12, 'triangle', .07, p.tf[k] ? 240 : -90); renderMenu(); }
  // test chest: move the mastery of the active fruit up or down one tier (Gears will need it)
  function testTier(d) {
    const p = player, F = COMBAT.FRUITS[p.fruit]; if (!F) return; const X = mastOf(F.id).xp; if (F.id === 'neko') p.tf.neko = p.tf.hybrid = false; if (F.id === 'gura' || F.id === 'seiryu') p.tf[F.id] = false; if (F.id === 'seiryu') p.tf.dragon = p.tf.azure = false; const n = clamp(masteryLv(F.id) + d, X[0] ? 0 : 1, X.length); p.mastery[F.id] = n ? X[n - 1] : 0; p.tf.max = false; if (['hybrid', 'dragon', 'leopard'].includes(p.form) && !hybLv()) p.form = null; applyStats(); if (p.gear && gearWhy(gearOf(p))) gearOff(); p.fcd = [0, 0, 0]; p.gearCd = 0; saveNow(); tone(d > 0 ? 520 : 330, .12, 'triangle', .07, d > 0 ? 200 : -90); renderMenu();
  }
  // =============== BOUNTY ===============
  const berry = (n) => '฿' + Math.floor(n).toLocaleString('en');
  function addBounty(n) {
    const p = player, was = p.bounty; p.bounty = Math.min(5.6e9, p.bounty + n); floater(p.x, p.y - 84, 'Bounty +' + berry(n), '#f0c84a');
    if (COMBAT.POSTERS.some((x) => was < x && p.bounty >= x)) setTimeout(() => { banner('NEW BOUNTY: ' + berry(p.bounty), 'gold', 3000); toast('A new wanted poster of you is out. See it in the menu.'); }, 2300);
    if (p.bounty >= 1e7) complete('bounty'); save();
  }
  function drawPoster() { // your own wanted poster
    const c = $('#poster'); if (!c) return; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; const W = c.width, H = c.height;
    x.fillStyle = '#e8d3a0'; x.fillRect(0, 0, W, H); for (let i = 0; i < 300; i++) { x.fillStyle = i % 2 ? '#dcc48e' : '#f2e2b8'; x.fillRect((i * 97) % W >> 2 << 2, (i * 57 + (i * i) % 31) % H >> 2 << 2, i % 3 ? 8 : 4, 4); }
    x.strokeStyle = '#6a4a26'; x.lineWidth = 6; x.strokeRect(12, 12, W - 24, H - 24); x.textAlign = 'center'; x.fillStyle = '#4a2e16';
    x.font = "700 62px 'Pixelify Sans'"; x.fillText('WANTED', W / 2, 88);
    x.fillStyle = '#9fc4d8'; x.fillRect(48, 108, W - 96, 214); x.fillStyle = '#7fae6a'; x.fillRect(48, 268, W - 96, 54); x.strokeStyle = '#4a2e16'; x.lineWidth = 4; x.strokeRect(48, 108, W - 96, 214);
    const th = PX.thumb({ ...playerSprite, weapon: 'unarmed', anim: 'punch' }, 'body', 208); x.drawImage(th, W / 2 - 104, 114);
    x.fillStyle = '#4a2e16'; x.font = "700 25px 'Pixelify Sans'"; x.fillText('DEAD OR ALIVE', W / 2, 358);
    let fs = 48; const nm = ((PC.epithet ? '“' + PC.epithet + '” ' : '') + PC.name).toUpperCase(); do { x.font = `700 ${fs}px 'Pixelify Sans'`; fs -= 2; } while (x.measureText(nm).width > W - 90 && fs > 16); x.fillText(nm, W / 2, 416);
    x.font = "700 38px 'Pixelify Sans'"; x.fillText(berry(player.bounty) + ' -', W / 2, 468);
  }
  function startDodge() {
    const p = player; if (!canAct() || winded()) { floater(p.x, p.y - 54, winded() ? 'Exhausted' : 'No stamina', '#d88a3a'); return; }
    spend(CFG.dodgeCost * ST.dodgeCostMul); const m = IN.move();
    p.dodgeDist = CFG.dodgeDist * ST.dodgeMul; p.dodgeTime = CFG.dodgeTime * (ST.band.id === 'over' ? 1.3 : 1); if (ST.band.id === 'heavy' || ST.band.id === 'over') complete('heavyload');
    const a = m.mag ? Math.atan2(m.y, m.x) : p.face; p.dodgeX = Math.cos(a); p.dodgeY = Math.sin(a); if (!p.lock) p.face = a;
    p.state = 'dodge'; p.t = 0; p.dodgedBy = null; if (famKind().rollShot) p.reload = 0; p.blocking = false; p.move = null; SFX.roll(); rolled = true; if (isSei()) { (isFull() ? AZURE : isDrg() ? DRAGON : SEIRYU).play(isFull() ? 'slip' : isDrg() ? 'dash' : 'step'); if (isFull() && p.z > 1) p.fe = Math.max(0, p.fe - FUL.fly.dodge); STEAM.dust(p.x, p.y, 4, .5); } if (p.gear || isCat() || isSei()) { p.dodgeDist *= gm('dodge'); p.dodgeTime *= gm('dodgeTime'); } if (p.gear === 'gear5') { p.nDir = p.dodgeX; tone(180, .22, 'triangle', .09, 240); if (p.st > 0) { spend(N5.env.cost); const d = p.leap ? 104 : p.dodgeDist * .85; wakeGround(p.x + p.dodgeX * d, p.y + p.dodgeY * d, N5.env.r); } } if (p.gear === 'snakeman') { STEAM.whiff(p.x, p.y, 16, 5, .7); noise(.13, .12, 2300); tone(300, .1, 'triangle', .06, 340); } if (p.gear === 'gear2') { noise(.16, .12, 1900); tell({ k: 'puff', x: Math.round(p.x), y: Math.round(p.y), b: 6 }); }
    for (let i = 0; i < 6; i++) particles.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 40, vy: -Math.random() * 15, life: 0.35, t: 0, c: 'rgba(220,200,160,.8)' });
  }
  function toggleLock() {
    const p = player; if (p.lock) { p.lock = null; return; }
    let best = null, bd = CFG.lockRange * ST.lockMul; for (const t of targets()) { const d = Math.hypot(t.x - p.x, t.y - p.y); if (d < bd) { bd = d; best = t; } }
    p.lock = best; if (!best) floater(p.x, p.y - 54, 'No target', '#aaa');
  }
  function switchTarget(dir) {
    const p = player, list = targets().filter((t) => Math.hypot(t.x - p.x, t.y - p.y) < CFG.lockRange).sort((a, b) => Math.atan2(a.y - p.y, a.x - p.x) - Math.atan2(b.y - p.y, b.x - p.x));
    if (list.length < 2) return; const i = list.indexOf(p.lock); p.lock = list[(i + dir + list.length) % list.length];
  }
  function cycleWeapon(dir) {
    const p = player; if (!inv.equip.off) { floater(p.x, p.y - 54, 'No off-hand weapon (Equipment ' + IN.name(IN.binds.equipment.kb) + ')', '#aaa'); return; }
    const m = inv.equip.main; inv.equip.main = inv.equip.off; inv.equip.off = m; inv.changed(); floater(p.x, p.y - 54, player.wb.w.name, '#e2cf9f');
  }
  // equip by item id (finds or adds an inventory copy) — used by tests
  function equip(id) { let e = inv.items.find((x) => x.id === id); if (!e && id !== 'unarmed') e = inv.add(id); equipSlot('main', e ? e.uid : null); floater(player.x, player.y - 54, player.wb.w.name, '#e2cf9f'); }
  // a piece from the clothing chest: on, or off if it is on already. An accessory takes a free place, else the second one
  const isCoat = (id) => !!(WEAR.LOOKS[id] && WEAR.LOOKS[id].coat), coatSlot = () => ['acc1', 'acc2'].find((s) => isCoat((inv.get(inv.equip[s]) || {}).id));
  function wardrobe(id) { const d = DB[id], on = Object.keys(inv.equip).find((s) => inv.equip[s] && (inv.get(inv.equip[s]) || {}).id === id); if (on) equipSlot(on, null); else { const e = inv.items.find((x) => x.id === id) || inv.add(id), slot = d.cat === 'accessory' ? (isCoat(id) && coatSlot() || (inv.equip.acc1 ? 'acc2' : 'acc1')) : d.part; if (e) equipSlot(slot, e.uid); } openMenu('clothingchest'); }
  // a whole set of one character: every piece that carries its name, each in its place
  function wearSet(name) { let acc = 0; const all = Object.values(DB).filter((q) => q.set === name); for (const s of ['head', 'body', 'legs', 'acc1', 'acc2']) equipSlot(s, null); for (const d of all) { const e = inv.items.find((x) => x.id === d.id) || inv.add(d.id); if (e) equipSlot(d.cat === 'accessory' ? (acc++ ? 'acc2' : 'acc1') : d.part, e.uid); } openMenu('clothingchest'); }
  function equipSlot(slot, uid) {
    const e = inv.get(uid), d = inv.def(e);
    if (uid && !inv.setSlot(slot, uid)) return false; if (!uid) inv.setSlot(slot, null);
    if (d && slot.startsWith('acc') && isCoat(d.id)) { const other = slot === 'acc1' ? 'acc2' : 'acc1'; if (isCoat((inv.get(inv.equip[other]) || {}).id)) inv.setSlot(other, null); } // one coat on the shoulders
    if (d && d.cat === 'armor') complete('armor');
    if (slot.startsWith('q') && uid) complete('quickset');
    if (d && d.cat === 'weapon' && !styleCompat(d)) toast(`${d.name} doesn't suit ${styleDef.name}: −15% damage, +20% stamina per attack.`);
    return true;
  }
  // some flasks back, never above what a pirate can carry and never fewer than you had
  function giveFlasks(n) { const e = inv.items.find((x) => x.id === 'crimson'), had = e ? e.qty : 0, now = Math.max(had, Math.min(CRIMSON_MAX, had + n)); if (now > had) { if (e) e.qty = now; else { const q = inv.add('crimson', now); if (!inv.equip.q1) inv.equip.q1 = q.uid; } inv.changed(); SFX.heal(); } floater(player.x, player.y - 70, now > had ? `+${now - had} healing flask${now - had > 1 ? 's' : ''}` : 'Healing flasks full', '#ff9a8a', true); }
  function refillTonics() { const e = inv.items.find((x) => x.id === 'crimson'); if (e) e.qty = Math.max(e.qty, CRIMSON_MAX); else { const n = inv.add('crimson', CRIMSON_MAX); if (!inv.equip.q1) inv.equip.q1 = n.uid; } inv.changed(); }
  // ---- consumables ----
  function canUseNow() { return player.state === 'move'; }
  function startUse(uid) {
    const p = player, e = inv.get(uid), d = inv.def(e);
    if (!d || d.cat !== 'consumable') return false;
    if (!canUseNow()) { floater(p.x, p.y - 54, 'Not now', '#aaa'); return false; }
    if (p.cds[d.id] > 0) { floater(p.x, p.y - 54, `${d.name}: wait ${p.cds[d.id].toFixed(1)}s`, '#aaa'); return false; }
    if (d.use.kind === 'heal' && p.hp >= p.maxHp) { floater(p.x, p.y - 54, 'Already at full health', '#aaa'); return false; }
    if (d.use.kind === 'fruit' && p.fruit) { floater(p.x, p.y - 54, 'A second fruit would kill you', '#ff7a6a'); toast('Nobody can eat two Devil Fruits. The body would not survive it.'); return false; }
    p.state = 'useItem'; p.t = 0; p.use = { uid, id: d.id, applied: false }; p.blocking = false; return true;
  }
  function applyItem(uid, d) {
    const p = player, e = inv.get(uid); if (!e) return;
    const u = d.use;
    if (u.kind === 'heal') { const h = Math.round(p.maxHp * u.frac * ST.healMul); p.hp = Math.min(p.maxHp, p.hp + h); floater(p.x, p.y - 56, '+' + h, '#8ae07a', true); SFX.heal(); complete('heal'); for (let i = 0; i < 10; i++) particles.push({ x: p.x + Math.random() * 16 - 8, y: p.y - Math.random() * 30, vx: 0, vy: -30, life: 0.6, t: 0, c: '#8ae07a' }); }
    if (u.kind === 'stamina') { p.st = p.maxSt; p.exhausted = false; p.stamBuff = u.dur; floater(p.x, p.y - 56, 'STAMINA', '#8ac86a', true); SFX.heal(); }
    if (u.kind === 'antidote') { if (p.poison > 0) complete('antidote'); p.poison = 0; p.poisonImm = u.dur; floater(p.x, p.y - 56, 'CURED', '#8ad0ff', true); SFX.heal(); }
    if (u.kind === 'hone') { p.hone = u.dur; floater(p.x, p.y - 56, 'HONED +10%', '#e2cf9f', true); tone(1200, 0.2, 'triangle', 0.05); }
    if (u.kind === 'smoke') { if (!keeps()) askKeeper({ k: 'smoke', x: p.x, y: p.y, r: u.radius, u: u.dur }); else blindAround(p.x, p.y, u.radius, u.dur); if (p.lock && p.lock.kind !== 'dummy') p.lock = null; for (let i = 0; i < 40; i++) particles.push({ x: p.x + (Math.random() - 0.5) * 40, y: p.y - Math.random() * 30, vx: (Math.random() - 0.5) * 40, vy: -10 - Math.random() * 20, life: 1.6, t: 0, c: 'rgba(170,170,180,.8)', smoke: true }); noise(0.5, 0.08, 500); }
    if (u.kind === 'meal') { p.buffs.meal = { ...u.buff, id: 'meal', item: d.id, name: d.name, t: u.dur }; if (u.heal) { const h = Math.round(p.maxHp * u.heal * ST.healMul); p.hp = Math.min(p.maxHp, p.hp + h); } floater(p.x, p.y - 56, d.name.toUpperCase(), '#ffd98a', true); toast(d.effect); SFX.heal(); }
    if (u.kind === 'fruit') eatFruit(u.fruit);
    if (u.cooldown) p.cds[d.id] = u.cooldown;
    if (u.kind !== 'fruit') complete('useitem');
    inv.remove(uid, 1);
  }
  function blindAround(x, y, r, dur) { for (const en of enemies) if (en.alive && !en.def.figure && Math.hypot(en.x - x, en.y - y) < r) { en.blind = dur; en.state = 'idle'; en.atk = null; } } // the Admiral has his own mind: the smoke only used to wake her up when she was staggered
  function useFromMenu(uid) { const ok = startUse(uid); return ok; }
  function dropItem(uid, qty = 1) {
    const e = inv.get(uid), d = inv.def(e); if (!d) return false;
    if (d.noDrop) { toast(`${d.name} can't be dropped.`); return false; }
    if (inv.slotOf(uid) && !(inv.slotOf(uid) || '').startsWith('q')) { toast('Unequip it first.'); return false; }
    const q = Math.min(qty, e.qty); inv.remove(uid, q);
    pickups.push({ x: player.x + Math.cos(player.face) * 14, y: player.y + Math.sin(player.face) * 8 + 4, items: [{ id: d.id, qty: q, ...(e.up ? { up: e.up } : {}), ...(e.xp ? { xp: e.xp } : {}) }], coins: 0, drop: true });
    return true;
  }
  // ---- pickups ----
  function notify(text, color) { const f = $('#feed'); const d = el('div', 'pr', text); if (color) d.style.borderColor = color; f.appendChild(d); setTimeout(() => d.remove(), 3200); while (f.children.length > 6) f.firstChild.remove(); }
  function takePickup(pk) {
    for (const it of pk.items) { const d = DB[it.id]; if (!d) continue; { const got = inv.add(it.id, it.qty); if (got && it.up) got.up = it.up; if (got && it.xp) got.xp = it.xp; } notify(`Obtained: ${esc(d.name)}${it.qty > 1 ? ' ×' + it.qty : ''}`, ITEMS.RARITY[d.rarity].color); }
    if (pk.coins) { inv.earn(pk.coins, pk.fromEnemy ? 'enemy' : 'treasure'); notify(`Obtained: ${pk.coins} ${ITEMS.CURRENCY.name}`, '#d2a94e'); }
    if (pk.wid) inv.picked.push(pk.wid);
    if (pk.fromEnemy) complete('loot');
    if (pickups.includes(pk)) pickups.splice(pickups.indexOf(pk), 1); tone(880, 0.08, 'triangle', 0.05); tone(1320, 0.12, 'triangle', 0.04, 0, 0.06); save();
  }
  function pickupLabel(pk) { const names = pk.items.map((i) => DB[i.id] ? DB[i.id].name + (i.qty > 1 ? ' ×' + i.qty : '') : '?'); if (pk.coins) names.push(pk.coins + ' ' + ITEMS.CURRENCY.name); return 'Pick up: ' + (names.length > 2 ? names.slice(0, 2).join(', ') + '…' : names.join(', ')); }
  function nearestProp() {
    let best = null, bd = 99; // something to read stands back when there is something to take right next to it
    for (const pr of props) { if (!pr.label) continue; const d = Math.hypot(pr.x - player.x, pr.y - player.y), w = d + (pr.kind === 'look' ? 12 : 0); if (d < 30 && w < bd) { bd = w; best = pr; } }
    for (const pk of pickups) { const d = Math.hypot(pk.x - player.x, pk.y - player.y); if (d < Math.min(bd, 24)) { bd = d; best = { kind: 'pickup', pk, label: pickupLabel(pk) }; } }
    return best;
  }
  // a friend who is a dragon can carry you. You are exactly where they are, so you can never end up inside a wall
  const nearDragon = () => { const p = player; if (isFull() || p.state !== 'move' || p.swim || p.z > 1 || ADMIRAL.running) return null; for (const [id, q] of mates) if (q.seen && !q.away && q.form === 'dragon' && q.state !== 'dead' && (q.z || 0) < 20 && Math.hypot(q.x - p.x, q.y - p.y) < 48 && ![...mates.values()].some((v) => v !== q && v.ride === id)) return [id, q]; return null; };
  function rideOff() { const p = player; if (p.ride == null) return; p.ride = null; p.vx = p.vy = p.zv = 0; p.invuln = Math.max(p.invuln, .4); STEAM.dust(p.x, p.y, 4, .6); }
  function rideTick(dt) { const p = player, q = mates.get(p.ride); if (!q || q.away || !q.seen || q.state === 'dead' || q.form !== 'dragon' || p.state !== 'move' || ADMIRAL.running) { rideOff(); return false; } p.x = q.x; p.y = q.y; p.z = (q.z || 0) + 18; p.vx = p.vy = p.zv = 0; p.face = q.face; p.sprinting = p.blocking = false; p.ghost = true; p.invuln = Math.max(0, p.invuln - dt); p.flash = Math.max(0, p.flash - dt); p.t += dt; p.st = Math.min(p.maxSt, p.st + p.regen * dt); if (p.safe) { p.safe.x = p.x; p.safe.y = p.y; } if (IN.pressed('interact') || IN.pressed('dodge')) rideOff(); p.buffer = null; return true; }
  function interact() {
    if (TREASUREUI.hush()) return; if (player.ride != null) return rideOff(); const lift = nearDragon(); if (lift) { player.ride = lift[0]; player.lock = null; player.blocking = false; AZURE.play('flap'); toast(`You climb on ${lift[1].name}’s neck. ${keyOf('interact')} to get off.`); return; } const pr = nearestProp(); if (!pr) return; if (pr.story) return STORY.use(pr); if (pr.story2) return QUEST2.use(pr);
    if (pr.kind === 'beacon' || pr.kind === 'rest') { respawn(true); banner('REST', 'gold', 1400); toast(NET.online ? 'HP and tonics restored.' : 'HP and tonics restored. The Marines are back.'); SFX.heal(); complete('rest'); }
    if (pr.kind === 'ship') return useShip(pr); if (pr.npc === 'coater') return SHIPUI.open('coat'); if (pr.tre) return TREASURE.use(pr); if (pr.kind === 'gather') return TREASURE.fill(pr); if (pr.kind === 'find') return findOnce(pr);
    if (pr.kind === 'door') { useDoor(pr.door); return; } if (pr.kind === 'counter') { SHOP_UI().open(pr.shop); return; } if (pr.kind === 'play') { CASINO_UI().open(pr.table); return; }
    if (pr.alarm) { tone(660, 1, 'triangle', .07); tone(990, .9, 'triangle', .05, 0, .02); if (!WORLD.flags.admiral) toast(PLACE.id === GROVE13.ID ? 'The bell rings. Nobody comes. Something in the square is listening.' : 'The bell rings. Nobody comes: every Marine has been called to grove 13.'); else if (!keeps()) askKeeper({ k: 'alarm' }); else if (!ADMIRAL.start(true)) toast('Not now.'); return; }
    if (pr.lines) { const n = pr.n = ((pr.n ?? -1) + 1) % pr.lines.length; toast(`${pr.name[0].toUpperCase() + pr.name.slice(1)}: ${pr.lines[n]}`); pr.turn = { a: Math.atan2(player.y - pr.y, player.x - pr.x), t: performance.now() + 5000 }; tone(300, .07, 'triangle', .04, 50); tone(250, .09, 'triangle', .035, 30, .09); return; } // everybody hears only what they asked themselves
    if (pr.say) { toast(pr.say); SFX.block(); return; }
    if (pr.kind === 'pickup') return pr.pk.wid ? TREASURE.pick(pr.pk.wid).then((a) => { if (!a.ok) return toast(a.why); const i = pickups.indexOf(pr.pk); if (i >= 0) pickups.splice(i, 1); }) : takePickup(pr.pk);
    if (pr.kind === 'bell') { if (!enemies.some((e) => e.alive)) { if (NET.online) askKeeper({ k: 'bell' }); else spawnAll(); toast('The bell tolls. The Marines and the agents are back.'); } else toast('Enemies are still out there.'); tone(330, 0.8, 'triangle', 0.06); tone(495, 0.8, 'triangle', 0.04, 0, 0.02); }
    if (pr.kind === 'fruitchest') { SFX.block(); openMenu('fruits'); }
    if (pr.kind === 'weaponchest') { SFX.block(); openMenu('weaponchest'); }
    if (pr.kind === 'clothingchest') { SFX.block(); openMenu('clothingchest'); }
    if (pr.kind === 'hermit') openMenu('hermit'); if (pr.kind === 'wren') openMenu('wren'); if (pr.kind === 'dunbo') openMenu('dunbo'); if (pr.kind === 'stele') { TRIAL.stone = pr.st; openMenu('stele'); if (player.nq.s === 1 && !(player.nq.k & (1 << pr.st.i))) { player.nq.k |= 1 << pr.st.i; [0, .24, .36].forEach((d, i) => tone(i ? 90 : 66, .2, 'sine', .22, -20, d)); if (player.nq.k === 7) toast('You have read all three. Go back to Mama Dunbo.'); renderQuest(); saveNow(); } }
    if (pr.kind === 'sign') openMenu('quests');
    if (pr.kind === 'trainer') { LV().open('level', true); }
  }

  // =============== THE SHIP OF THE CREW ===============
  // rules, record and windows are in the ship-*.js files. Here is only what they do to this pirate and to the ground under their feet
  const PAGES = { desk: ['book', 'ship'], crew: ['book', 'crew'], chart: ['chart', 'map'], helm: ['chart', 'sail'], chest: ['store', 'chest'], hold: ['store', 'hold'], supply: ['store', 'quay'], stove: ['craft', 'stove'], work: ['craft', 'work'], meds: ['craft', 'meds'], engine: ['engine'], gear: ['sets'], contracts: ['contracts'] };
  function useShip(pr) {
    const u = pr.use; if (u === 'chest' && pr.own && pr.own !== CREWSHIP.me.pid) return toast(`Locked. It belongs to ${(CREWSHIP.doc.crew[pr.own] || { name: 'somebody' }).name}.`); if (PAGES[u]) return SHIPUI.open(...PAGES[u]); if (u === 'design') return SHIPBUILDER.open(); if (u === 'heal') return shipRest(); if (u === 'nook') return SHIPUI.open('nook', pr.n); if (u === 'corner') return pr.pid === CREWSHIP.me.pid ? SHIPDECOR.open('nook:' + pr.pid) : toast(`${(CREWSHIP.doc.crew[pr.pid] || { name: 'Somebody' }).name} sleeps here. Everything in it is exactly where they want it.`); if (u === 'harpoon') return toast(pr.say); return SHIPFX.use(u, pr);
  }
  // the infirmary: only here, only when somebody asks for it, and never in the middle of a fight
  function shipRest() {
    const p = player, g = CREWSHIP.stats; if (enemies.some((e) => e.alive)) return toast('Not while something is trying to eat the ship.'); p.hp = p.maxHp; p.st = p.maxSt; p.exhausted = false; p.poison = 0; p.fe = 100; p.feOut = 0; p.heat = 100; p.fcd = [0, 0, 0]; p.formCd = p.gearCd = 0; delete p.buffs.spent; delete p.buffs.dazzle;
    { const n = CRIMSON_MAX + g.flasks, e = inv.items.find((x) => x.id === 'crimson'); if (e) e.qty = Math.max(e.qty, n); else refillTonics(); const f = inv.items.find((x) => x.id === 'crimson'); if (f) f.qty = Math.max(f.qty, n); inv.changed(); } if (g.care) p.buffs.care = { id: 'care', t: 1200, take: .95 }; banner('REST', 'gold', 1400); toast(`Health, stamina and ${g.flasks ? 'more healing flasks than usual' : 'healing flasks'}: all full again.${g.care ? ' Good hands: you take 5% less damage for 20 minutes.' : ''}`); SFX.heal(); complete('rest'); saveNow();
  }
  // things that can be found only once
  function findOnce(pr) { const F = pr.find; TREASURE.pick(F.id).then((a) => { if (!a.ok) return toast(a.why); if (!a.fresh) return; toast(F.say); banner(Object.keys(F.give).map((k) => DB[k].name).join(' · '), 'gold', 2600); for (const [k, n] of a.items) notify(`Obtained: ${esc(DB[k].name)}${n > 1 ? ' ×' + n : ''}`, ITEMS.RARITY[DB[k].rarity].color); [523, 659, 784, 1047].forEach((f, i) => tone(f, .24, 'triangle', .05, 0, i * .1)); }); }
  // reading in the library
  const readBook = () => { player.buffs.read = { id: 'read', t: 600, gather: .4 }; toast('You read about birds, currents and three ways to lose a leg. For ten minutes your eyes are sharper: you often find one piece more.'); tone(392, .3, 'triangle', .03); saveNow(); };
  // the record has changed: rooms, deck and berth take the new shape, also under the feet of whoever stands there
  function reshape(parts, first) {
    const eyes = [PLACE.id, SHIPDECOR.place], L = [...SHIPROOMS.renew(parts, eyes), ...(SHIPDECK.renew(eyes) ? [SHIPDECK.ID] : []), ...Object.keys(SHIPBERTH.SPOT).filter((pl) => SHIPBERTH.renew(pl))]; if (!L.includes(PLACE.id) || TRAVEL.on) return; if (PLACE.ship) swapIn(obstacles, PLACE.obstacles.filter((o) => !o.gone)); swapIn(props, [...PLACE.props, ...doorProps(PLACE.id)]); if (PLACE.dummy) { dummy.x = PLACE.dummy.x; dummy.y = PLACE.dummy.y; }
    const p = player, s = PLACES.settle(PLACE, p.x, p.y, 6); if (s && (s.x !== p.x || s.y !== p.y)) { p.x = s.x; p.y = s.y; p.vx = p.vy = 0; } p.safe = null; void first;
  }
  CREWSHIP.on((what, more = {}) => {
    if (what === 'did') { const q = { put: 'hold', give: 'hold', build: 'build' }[more]; if (q) complete(q); }
    if (what === 'ship') { reshape(more.parts || [], more.first); if (PC.voyage === 'new') renderQuest(); if (more.say && !more.quiet && more.by && more.by !== PC.name) notify(`${esc(more.by)}: ${esc(more.say)}`); if (more.built && !more.first) { banner(more.built, 'gold', 2600); toast(`Built: ${more.built}.`); [392, 523, 659, 784].forEach((f, i) => tone(f, .22, 'triangle', .05, 0, i * .1)); } }
  });

  // =============== ENEMY AI ===============
  // ----- finding the way (nav.js). Only where there are walls, roots, water or levels: on open ground like Dawn Island enemies walk straight, as always -----
  // hunt = seconds they keep following somebody they no longer see · look = seconds they look around where they lost you · giveUp = seconds without a road before they leave · calm = seconds before they fall for it again
  // sore = seconds they come for you after a blow, from however far it came: without it a rifle could kill a Marine who just stood there
  const MIND = { hunt: 1.1, look: 2.2, giveUp: 2.2, calm: 3, think: .2, stuck: .7, sore: 4 };
  const canSee = (e, p) => PLACES.clear(PLACE, e.x, e.y, p.x, p.y);
  // where to walk to reach (gx, gy). The answer is kept for a fifth of a second. null = no road
  function route(e, gx, gy, dt) {
    const W = e.way || (e.way = { t: 0, p: null, x: 0, y: 0, still: 0, plain: 0, ox: e.x, oy: e.y }); W.t -= dt; W.plain -= dt; W.still += dt;
    if (W.still > MIND.stuck) { if (Math.hypot(e.x - W.ox, e.y - W.oy) < 5) { W.plain = .9; W.t = 0; } W.still = 0; W.ox = e.x; W.oy = e.y; } // it wants to move and does not: one tile at a time for a moment
    if (W.t <= 0 || Math.hypot(gx - W.x, gy - W.y) > 24 || (W.p && Math.hypot(W.p.x - e.x, W.p.y - e.y) < 3)) { W.t = MIND.think * (.8 + (e.id % 5) * .1); W.x = gx; W.y = gy; NAV.use(PLACE, obstacles, e.r); W.p = NAV.next(e.x, e.y, gx, gy, e.r, W.plain > 0); }
    return W.p;
  }
  const hasRoad = (e, p) => { NAV.use(PLACE, obstacles, e.r); return NAV.road(e.x, e.y, p.x, p.y) < e.def.detect * 3; };
  function goHome(e) { e.state = 'idle'; e.back = true; e.way = null; e.look = e.lost = e.noRoad = 0; e.seen = null; }
  // chasing among obstacles. Returns where to go: [x, y], or null to stay where it is. calm = true when it only searches
  function hunt(e, p, d, dt) {
    const eye = canSee(e, p); if (eye) { e.lost = e.look = 0; e.seen = { x: p.x, y: p.y }; } else e.lost = (e.lost || 0) + dt; e.eye = eye; if (!e.seen) e.seen = { x: p.x, y: p.y };
    const G = e.lost < MIND.hunt ? p : e.seen; // for a moment it still knows where you went, then only where you were
    if (!eye && G === e.seen && Math.hypot(e.x - G.x, e.y - G.y) < (e.look > 0 || (e.way && e.way.plain > 0) ? 80 : 14)) { // when others already stand there, close enough is enough
      e.look = (e.look || 0) + dt; e.face += Math.cos(e.look * 3.2) * dt * 2.4; if (e.look > MIND.look) goHome(e); return null; }
    if (eye && d <= e.def.attackRange) { e.noRoad = 0; return null; }
    const w = route(e, G.x, G.y, dt); if (!w) { e.noRoad = (e.noRoad || 0) + dt; if (e.noRoad > MIND.giveUp) { goHome(e); e.calm = MIND.calm; } return null; } e.noRoad = 0; const q = Math.hypot(w.x - e.x, w.y - e.y) || 1; if (!w.straight) e.face = Math.atan2(w.y - e.y, w.x - e.x); return [(w.x - e.x) / q, (w.y - e.y) / q];
  }
  function walkHome(e, dt) { if (Math.hypot(e.x - e.homeX, e.y - e.homeY) < 14) { e.back = false; e.wm = false; e.wander = 1; return null; } const w = route(e, e.homeX, e.homeY, dt); if (!w) { e.back = false; e.homeX = e.x; e.homeY = e.y; return null; } e.wm = true; e.face = Math.atan2(w.y - e.y, w.x - e.x); return [Math.cos(e.face), Math.sin(e.face)]; }
  // the ordinary blow of an enemy (swing, heavy slam, or the crushing blow of the big ones), and how one is begun
  function blow(e, p) { const E = e.def; const X = RU.crush, big = now4() && !E.noHeavy && p.state !== 'stagger' && p.state !== 'hurt', /* no crushing blow is started on somebody who cannot move */ crush = big && p.blocking && Math.random() < X.onGuard * .5; let heavy = !E.noHeavy && Math.random() < 0.32; e.atk = crush || (heavy && big && Math.random() < X.share) ? { name: 'crush', wu: E.windup * X.wu * (e.quick || 1), act: E.active, rec: E.recover * 1.35, dmg: E.dmg * X.dmg, stag: X.stag, reach: E.reach + X.reach, lunge: X.lunge } : heavy ? { name: 'slam', wu: E.windup * 1.55 * (e.quick || 1), act: E.active, rec: E.recover * 1.2, dmg: E.dmg * 1.6, stag: 60, reach: E.reach + 6, lunge: 26 } : { name: 'swing', wu: E.windup * (e.quick || 1) * (braced(E) ? RU.brace.windup : 1), act: E.active, rec: E.recover, dmg: E.dmg, stag: 30, reach: E.reach, lunge: 14 }; return e.atk; }
  function swingNow(e, atk) { e.atk = atk; e.state = 'windup'; e.t = 0; e.hitDone = false; e.n++; if (atk.name === 'crush') SFX.crush(); else SFX.telegraph(); }
  function updateEnemy(e, dt) {
    if (e.sh && !e.sh.done && e.alive) { e.vx = e.vy = 0; e.flash = Math.max(0, e.flash - dt); return; } // the ROOM holds them still for a moment
    if (e.def.figure) { FK.marksTick(e, dt, true, KW); return MINDOF(e).think(e, dt); } // the Admiral (admiral.js) has a mind of his own
    const E = e.def; FK.marksTick(e, dt, true, KW); if (e.state !== 'windup' && e.state !== 'attack') pickTarget(e, dt); const p = actor(e.tg);
    e.t += dt; e.flash = Math.max(0, e.flash - dt); e.cd -= dt; e.poiseT += dt; if (e.sore > 0) e.sore -= dt;
    if (e.steady > 0) e.steady -= dt; e.flinch = Math.max(0, e.flinch - dt); e.iceT = Math.max(0, e.iceT - dt); if (e.slowT > 0) { e.slowT -= dt; if (e.slowT <= 0) e.slowK = 1; }
    if (e.burnT > 0 && e.alive) { e.burnT -= dt; e.burnAcc = (e.burnAcc || 0) + dt; if (e.burnAcc >= 0.5) { e.burnAcc -= 0.5; const d = Math.max(1, Math.round(e.burnD / 2)), T = e.tally = e.tally || {}; T[e.burnBy || 0] = (T[e.burnBy || 0] || 0) + Math.min(d, Math.max(0, e.hp)); e.hp -= d; floater(e.x + 6, e.y - 48, d, '#ff9a3a'); tell({ k: 'hurt', i: e.id, d }); if (e.hp <= 0) return killEnemy(e); } }
    if (e.poiseT > E.poiseRegen) e.poise = Math.min(E.poise, e.poise + 30 * dt);
    if (!e.alive) { e.deadT += dt; return; }
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy), toP = Math.atan2(dy, dx); if (TRIAL.q && !TRIAL.list.includes(e)) { e.state = 'idle'; e.atk = null; e.vx = e.vy = 0; return; } if (E.still) return; if (TRIAL.hold > 0) { e.atk = null; e.state = 'chase'; e.face = toP; e.vx *= .8; e.vy *= .8; e.cd = Math.max(e.cd, .8); return; } if (E.evade && (!E.phases || (e.ph && E.phases[e.ph - 1].evade))) evade(e, E.evade, dt);
    let mvx = 0, mvy = 0, sp = E.speed;
    switch (e.state) {
      case 'idle':
        e.wander -= dt; if (e.wander < 0) { e.wander = 2 + Math.random() * 2; e.wa = Math.random() * Math.PI * 2; e.wm = Math.random() < 0.5; }
        if (PLACE.rough) { e.calm = Math.max(0, (e.calm || 0) - dt); if (!e.back && Math.hypot(e.x - e.homeX, e.y - e.homeY) >= 60) e.back = true; if (e.back) { const w = walkHome(e, dt); if (w) { mvx = w[0]; mvy = w[1]; sp *= .55; } } }
        if (!e.back && e.wm && Math.hypot(e.x - e.homeX, e.y - e.homeY) < 60) { mvx = Math.cos(e.wa); mvy = Math.sin(e.wa); sp *= 0.4; e.face = e.wa; }
        if (e.blind > 0) { e.blind -= dt; break; }
        if (d < E.detect && p.state !== 'dead' && (!PLACE.rough || (!(e.calm > 0) && canSee(e, p) && hasRoad(e, p)))) { e.state = 'chase'; e.back = false; e.seen = null; e.lost = e.look = e.noRoad = 0; floater(e.x, e.y - 64, '!', '#ff5a4a', true); FOEAI.spotted(e, p); }
        break;
      case 'chase':
        if (p.state === 'dead' || (d > E.detect * 1.8 && !(e.sore > 0))) { e.state = 'idle'; if (PLACE.rough) goHome(e); break; }
        let go = PLACE.rough && !E.keep ? hunt(e, p, d, dt) : 0; if (e.state !== 'chase') break; if (go && !(e.eye && e.way.p && e.way.p.straight && FOEAI.has(e))) { mvx = go[0]; mvy = go[1]; if (e.way.p && e.way.p.straight && e.eye) e.face = toP; break; } if (go === null && !(e.eye && d <= E.attackRange)) { if (e.eye) e.face = toP; break; }
        if (FOEAI.has(e)) { const w = FOEAI.chase(e, p, d, dt); mvx = w[0]; mvy = w[1]; sp *= w[2]; break; }
        e.face = toP; if (E.keep) { const s = Math.sin(e.id * 9 + performance.now() / 1300) > 0 ? 1 : -1, r = clamp((E.keep - d) / 40, -1, 1); mvx = -dx / d * r - dy / d * s * .8; mvy = -dy / d * r + dx / d * s * .8; break; } // runners: they circle at a distance and never strike
        if (d > E.attackRange) { mvx = dx / d; mvy = dy / d; }
        else if (e.cd <= 0) swingNow(e, blow(e, p));
        else { mvx = -dy / d * 0.5; mvy = dx / d * 0.5; sp *= 0.5; } // circle while waiting
        break;
      case 'windup': { const slow = Math.min(e.slowT > 0 ? e.slowK : 1, FK.slowOf(e)); if (slow < 1) e.t -= dt * (1 - slow) * 0.5; } if (e.t < e.atk.wu * 0.6) e.face = toP; if (e.t >= e.atk.wu) { e.state = 'attack'; e.t = 0; FOEAI.acted(e); } break;
      case 'guard': FOEAI.guarding(e, p, dt); break;
      case 'attack': {
        const a = e.atk; collide(e, e.x + Math.cos(e.face) * (a.lunge / a.act) * dt, e.y + Math.sin(e.face) * (a.lunge / a.act) * dt);
        if (swingAtMe(e)) break; // parried
        if (e.state === 'attack' && e.t >= a.act && !FOEAI.chain(e, p)) { e.state = 'recover'; e.t = 0; }
        break;
      }
      case 'recover': if (e.t >= e.atk.rec) { e.state = 'chase'; e.t = 0; e.cd = E.cooldown * (0.7 + Math.random() * 0.6); e.atk = null; FOEAI.rested(e); } break;
      case 'stagger': if (e.t >= (e.stunFor || 1)) { e.state = 'chase'; e.t = 0; e.cd = braced(E) ? 0 : 0.4; } break;
      case 'parried': if (e.t >= (now4() && (E.chief || E.boss) ? RU.parriedChief : CFG.parryStun)) { e.state = 'chase'; e.t = 0; e.cd = 0.5; } break;
    }
    if (e.toon && e.toon.k === 'hop' && performance.now() - e.toon.t0 < 750) mvx = mvy = 0; else if (ZONES.length && sp && rubberAt(e.x, e.y)) sp *= N5.env.slow; // hard to run on rubber
    if (Math.hypot(e.vx, e.vy) > 150) for (const o of obstacles) if (o.rub && Math.hypot(e.x - o.x, e.y - o.y) < o.r + e.r + 5 && !(e.rbT > performance.now())) { const n = Math.atan2(e.y - o.y, e.x - o.x), v = Math.hypot(e.vx, e.vy); e.rbT = performance.now() + 500; e.vx = Math.cos(n) * v; e.vy = Math.sin(n) * v; BG.bounceRock(o); BG.toon(e, 'spring', 1); showHurt(e.id, 30); tell({ k: 'hurt', i: e.id, d: 30 }); applyHit(e, 30, 40, 0, n, e.tg, null); nEnv.wall++; nPoint(2); if (!e.alive) return; break; }
    e.vx *= 0.82; e.vy *= 0.82; sp *= (e.slowT > 0 ? e.slowK : 1) * (e.fast || 1) * FK.slowOf(e);
    collide(e, e.x + (mvx * sp + e.vx) * dt, e.y + (mvy * sp + e.vy) * dt);
  }

  // enemies that dodge: they see a fist in the air, or a blow about to land, and leave sideways. Never while they attack or stagger, never twice in a row
  function evade(e, V, dt) {
    e.evT = Math.max(0, (e.evT || 0) - dt); if (!(e.evT > 0) && player.state !== 'attack') e.evC = 0; e.evD = Math.max(0, (e.evD || 0) - dt); if (e.evT > 0 || !['chase', 'idle'].includes(e.state)) return; const p = player, m = p.state === 'attack' ? p.move : null; if (!m) return; let a = null;
    if (m.py) { for (const f of m.py) if (f.ph === 'out' && Math.hypot(f.x - e.x, f.y - e.y) < V.see) a = f.a; } else if ((m.parts === 'kong' || m.parts === 'king' ? m.x && (m.x[0] === 1 || m.x[0] === 2) : p.t < m.wu + m.act && p.t > m.wu * .6) /* Kong Gun: when he comes flying, not while he loads */ && Math.hypot(p.x - e.x, p.y - e.y) < 120 && angDiff(Math.atan2(e.y - p.y, e.x - p.x), p.face) < .7) a = p.face; if (a == null) return;
    const s = Math.random() < .5 ? 1 : -1, b = a + s * (1.35 + Math.random() * .4); e.evC = (e.evC || 0) + 1; if (e.evC >= (V.chain || 1) || Math.random() > (V.again || 0)) { e.evC = 0; e.evT = V.cd; } else e.evT = V.t * .9; e.evD = V.t; e.vx += Math.cos(b) * V.v; e.vy += Math.sin(b) * V.v; if (V.counter) e.cd = Math.min(e.cd, .15); STEAM.dust(e.x, e.y, 4, .6); noise(.08, .06, 1900);
  }

  // does this enemy's swing reach the pirate on this machine? Everyone checks their own, so dodges and parries never lag.
  function swingAtMe(e) {
    const a = e.atk, p = player; if (e.hitDone || !a || a.tag === 'heal') return false;
    const dx = p.x - e.x, dy = p.y - e.y;
    if ((isFull() || p.ride != null) && p.z > FUL.fly.high && e.def.weak && Math.hypot(dx, dy) < a.reach + p.r + 12 && AZURE.lowOf(p.move && p.state === 'attack' ? p.move.clip : '', p.move, p.t) < .3) { e.hitDone = true; floater(e.x, e.y - 62, 'too high', '#9ac0e0'); return false; } // the small ones cannot reach you up there. Captains and bosses jump
    if (Math.hypot(dx, dy) < a.reach + p.r + (p.wide || 0) && PLACES.clear(PLACE, e.x, e.y, p.x, p.y) && angDiff(Math.atan2(dy, dx), e.face) < ((a.arc || e.def.arc) / 2) * Math.PI / 180) { e.hitDone = true; return hitPlayer(e, a.dmg * grow(e.kind, 'dmg'), a.stag) === 'parry'; }
    return false;
  }

  function updateProjectiles(dt) {
    if (AZURE.BL.length) AZURE.step(dt, FG);
    for (const pr of projectiles) {
      if (pr.back === 2) { const o = pr.owner || { x: pr.x0, y: pr.y0 + 22 }, a = Math.atan2(o.y - 22 - pr.y, o.x - pr.x); pr.vx = Math.cos(a) * pr.sp; pr.vy = Math.sin(a) * pr.sp; if (Math.hypot(o.x - pr.x, o.y - 22 - pr.y) < 12) pr.left = 0; }
      const st = Math.hypot(pr.vx, pr.vy) * dt; pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.left -= st; if (pr.gone != null) pr.gone += st; if (pr.left <= 0 && pr.back === 1) { pr.back = 2; pr.left = 400; pr.hit = new Set(); }
      if (pr.look === 'fire' || pr.look === 'sandblade' || pr.look === 'ice') for (let i = 0; i < (pr.size > 8 ? 3 : 1); i++) particles.push({ x: pr.x + (Math.random() - 0.5) * pr.size * 2, y: pr.y + (Math.random() - 0.5) * pr.size * 2 + (pr.look === 'sandblade' ? 16 : 0), vx: -pr.vx * 0.1, vy: -20, life: 0.35, t: 0, c: Math.random() < 0.5 ? pr.c : pr.look === 'ice' ? '#ffffff' : pr.d });
      if (PLACE.walls && TILE[tileAt(pr.x, pr.y + 16)].wall) { pr.left = 0; if (pr.back === 1) pr.back = 2, pr.left = 400, pr.hit = new Set(); else if (pr.back !== 2) { spark(pr.x, pr.y, '#c8ccd4', 5, 50); continue; } }
      for (const t of targets(1)) { if (pr.hit.has(t)) continue;  if (Math.hypot(t.x - pr.x, t.y - 22 - pr.y) < t.r + 6 + (pr.size || 0)) { pr.hit.add(t); if (!pr.ghost) { const b = Math.atan2(pr.vy, pr.vx); damageTarget(t, pr.m, b, true); if (pr.then) pr.then(t, b); } if (!pr.pierce) pr.left = 0; } }
      for (const o of obstacles) if (o.kind === 'rock' && Math.hypot(o.x - pr.x, o.y - 6 - pr.y) < o.r) { if (o.rub && (pr.bn || 0) < 2) { const a = Math.atan2(pr.y - o.y + 6, pr.x - o.x), v = Math.hypot(pr.vx, pr.vy), i = Math.atan2(pr.vy, pr.vx), b = 2 * a - i + Math.PI; pr.bn = (pr.bn || 0) + 1; pr.vx = Math.cos(b) * v; pr.vy = Math.sin(b) * v; pr.x += Math.cos(a) * 5; pr.y += Math.sin(a) * 5; pr.left += 60; pr.hit = new Set(); BG.bounceRock(o); } else { pr.left = 0; spark(pr.x, pr.y, '#bbb', 4, 30); } }
    }
    for (let i = projectiles.length - 1; i >= 0; i--) if (projectiles[i].left <= 0) projectiles.splice(i, 1);
  }

  // =============== CO-OP (online rooms) ===============
  // Every machine runs its own pirate, and every pirate goes where they want. In each place one of those who are there runs the enemies (its keeper, see crew.js); the others show what the keeper sends.
  // The host passes messages along and keeps what the crew shares, wherever the host's own pirate is. On this machine 0 is always me; in the room the host is 0 and the guests are 1, 2, 3…: only loc and wire know the difference
  const num = (v, a, b, d = 0) => (Number.isFinite(+v) ? clamp(+v, a, b) : d), r1 = (v) => Math.round(v * 10) / 10, r3 = (v) => Math.round(v * 1000) / 1000;
  const actor = (id) => (id === 0 || !mates.has(id) ? player : mates.get(id));
  const HOST = 99, loc = (w) => (w === NET.id ? 0 : w === 0 ? HOST : w), wire = (l) => (l === 0 ? NET.id : l === HOST ? 0 : l);
  const book = CREW.book(), ZONE = { keep: 0, n: 1, fed: false }; // keep = who runs the enemies of my place: 0 me, a number a friend, null = I have just arrived and nobody has told me yet
  const keeps = () => !NET.online || ZONE.keep === 0;
  // to everybody in my place (not = all but this one) · to its keeper · to one of them
  const tell = (m, not) => { if (!NET.online || ZONE.n < 2 || TRAVEL.on) return; const q = { ...m, z: PLACE.id }; if (NET.isHost) { q.id = 0; for (const id of book.here(PLACE.id)) if (id && id !== not) NET.send(id, q); } else { if (not != null) q.nt = wire(not); /* not x: that is where an effect happens */ NET.send(0, q); } };
  const askKeeper = (m) => { if (keeps()) return local(0, m); if (ZONE.keep == null || TRAVEL.on) return; if (NET.isHost) NET.send(ZONE.keep, { ...m, z: PLACE.id, id: 0 }); else NET.send(0, { ...m, z: PLACE.id, up: 1 }); };
  const whisper = (id, m) => { if (NET.isHost) NET.send(id, { ...m, z: PLACE.id, id: 0 }); else NET.send(0, { ...m, z: PLACE.id, to: wire(id) }); };
  const cut = (v, n) => String(v == null ? '' : v).slice(0, n);
  const BASE = COMBAT.ENEMIES.scamp.sprite;
  const cleanSprite = (q) => { q = q && typeof q === 'object' ? q : {}; return { gender: cut(q.gender, 12), body: cut(q.body, 12), age: cut(q.age, 12), race: cut(q.race, 16), style: cut(q.style, 16), look: WEAR.born(q.look || BASE.look) }; };
  // ---- what everybody wears ----
  // A friend is told to the others as they were born (skin, hair, marks) and as a row of eight item ids. No colours, no pictures: whoever receives the row dresses the pirate with their own copy of wear.js, so all see the same.
  // The host keeps what each friend owns (they show it when they come in, and again when it changes) and lets a row pass only if every thing exists, fits its slot and is really theirs. The answer goes to everybody, also to who asked
  const GEARCAT = ['weapon', 'armor', 'accessory'], gearOf1 = () => { const o = {}; for (const e of inv.items) { const d = DB[e.id]; if (d && GEARCAT.includes(d.cat)) o[e.id] = (o[e.id] || 0) + (e.qty || 1); } return o; };
  const cleanOwn = (o, into = {}) => { if (o && typeof o === 'object') for (const id of Object.keys(o).slice(0, 400)) { FORGE.ensure(id); const d = Object.prototype.hasOwnProperty.call(DB, id) && DB[id]; if (d && GEARCAT.includes(d.cat)) into[id] = num(o[id], 0, 999) | 0; } return into; };
  let toldGear = null, begged = 0, asked = 0; // toldGear = what the host knows that I own · asked = the number of my last question: only the answer to that one counts, because by the time an older answer arrives I may have changed again
  function tellWorn(row) {
    if (!NET.online) return; if (NET.isHost) { NET.all({ k: 'wear', id: 0, w: row }); return; }
    const own = gearOf1(), more = {}; for (const id of new Set([...Object.keys(own), ...Object.keys(toldGear || {})])) if ((own[id] || 0) !== ((toldGear || {})[id] || 0)) more[id] = own[id] || 0; toldGear = own; NET.send(0, { k: 'wear', n: ++asked, w: row, ...(Object.keys(more).length ? { own: more } : {}) });
  }
  // q = a friend. The row becomes clothes, weapons and the small lights that some things carry
  function putOn(q, w) { q.put = WEAR.allow(w, DB, ITEMS.SLOTS); q.sprite = { ...q.sprite, look: WEAR.dress(q.sprite.look, q.put, DB) }; q.wear = WEAR.aura(q.put, DB); }
  // the host said no to something of mine: it has an old list, so it gets the whole one again. If it still says no, the thing goes back into the bag
  function refused(w) { const mine = wornNow(), bad = WEAR.SLOTS.filter((k, i) => mine[i] && w[i] !== mine[i]); if (!bad.length) { begged = 0; return; } if (!begged) { begged = 1; toldGear = null; tellWorn(mine); return; } begged = 0; for (const k of bad) { const d = inv.def(inv.get(inv.equip[k])); inv.setSlot(k, null); if (d) toast(`${d.name} is back in your bag: the host could not check it.`); } }
  const KEY = (() => { try { return sessionStorage.mdsKey || (sessionStorage.mdsKey = Math.random().toString(36).slice(2, 12)); } catch (e) { return Math.random().toString(36).slice(2, 12); } })(); // who you are for the length of a session, so that a lost connection does not lose what you did in a fight
  const me = () => ({ u: KEY, pid: CREWSHIP.me.pid, name: PC.name, sprite: { ...playerSprite, look: WEAR.born(PC.look) }, w: wornNow() }), placeName = (id) => (id ? PLACES.nameOf(id) || 'somewhere' : 'on the way');

  function addMate(id, d, quiet) {
    if (crewmates.has(id)) return; const n = cut(d && d.name, 24) || 'Pirate';
    const u = cut(d && d.u, 12); crewmates.set(id, { id, host: id === (NET.isHost ? 0 : HOST), u: u && u !== KEY && ![...crewmates.values()].some((q) => q.u === u) ? u : 'n' + id + '-' + Math.random().toString(36).slice(2, 8), pid: d && /^[a-z0-9]{8,24}$/.test(d.pid || '') ? d.pid : null, name: n, place: d && typeof d.pl === 'string' ? cut(d.pl, 40) : null, sprite: cleanSprite(d && d.sprite), x: spawnPoint.x, y: spawnPoint.y, tx: spawnPoint.x, ty: spawnPoint.y, vx: 0, vy: 0, face: 0, r: 6, state: 'move', t: 0, hp: 1, maxHp: 1, move: null, wb: { kind: 'unarmed', blades: [], prof: COMBAT.WEAPONS.unarmed, w: { kind: 'unarmed' } }, scale: 1, blocking: false, sprinting: false, walkT: 0, flash: 0, invuln: 0, poison: 0, parryT: 0, dodgeX: 1, dodgeY: 0, dodgeTime: 0.4, haki: 0, bounty: 0, lv: 1, seen: false, away: true });
    { const q = crewmates.get(id); if (NET.isHost) q.own = cleanOwn(d && d.own); q.rm = NET.isGuest && !!(d && d.rm); if (q.rm) q.ra = spotOf(d.rm); /* only the host can say it: whoever comes in has no ROOM open */ putOn(q, NET.isHost ? WEAR.allow(d && d.w, DB, ITEMS.SLOTS, q.own) : d && d.w); } sortCrew(); if (!quiet) { toast(`${n} has joined the crew.`); tone(660, 0.12, 'triangle', 0.05); tone(990, 0.16, 'triangle', 0.05, 0, 0.09); } if (menu.open === 'online') renderMenu();
  }
  function dropMate(id) { const q = crewmates.get(id); if (!q) return; crewmates.delete(id); q.rm = false; ROOM.end(q); if (q.room) LEFT.push(q); q.away = true; q.place = null; if (mates.delete(id)) rescale(); if (player.ride === id) rideOff(); toast(`${q.name} has left the crew.`); if (menu.open === 'online') renderMenu(); }
  // mates = the part of the crew that is here with me
  function sortCrew() {
    let n = 0; for (const [id, q] of crewmates) { const here = q.place === PLACE.id && !TRAVEL.on; if (here === mates.has(id)) continue; n++; q.seen = false; q.away = !here; if (here) mates.set(id, q); else { mates.delete(id); q.state = q.state === 'dead' ? 'dead' : 'move'; q.move = null; if (player.ride === id) rideOff(); } }
    if (n) rescale();
  }
  // enemies are tougher with more pirates; the ones already wounded keep the same share of health
  function rescale() { if (!keeps()) return; for (const e of enemies) { const m = Math.round((e.def.boss ? MINDOF(e).hpFor() : e.def.hp * grow(e.kind, 'hp')) * enemyScale()); if (m !== e.maxHp) { if (e.alive) e.hp = Math.max(1, Math.round(e.hp * m / e.maxHp)); e.maxHp = m; } } }

  // ---- who does an enemy fight? The nearest pirate, with some patience before changing its mind ----
  function pickTarget(e, dt) {
    if (!mates.size) { e.tg = 0; return; }
    const cur = e.tg === 0 || mates.has(e.tg) ? actor(e.tg) : null, dist = (q) => Math.hypot(q.x - e.x, q.y - e.y); e.tgT += dt;
    if (cur && cur.state !== 'dead' && e.tgT < ON.retarget) return; e.tgT = 0;
    let best = null, bd = 1e9; for (const [id, q] of [[0, player], ...mates]) { if (q.state === 'dead' || (id && !q.seen)) continue; const d = dist(q) * (id === e.tg ? 0.7 : 1) * (PLACE.walls && !PLACES.clear(PLACE, e.x, e.y, q.x, q.y) ? 2 : 1) * FOEAI.liking(e, id, q); if (d < bd) { bd = d; best = id; } }
    if (best != null) e.tg = best;
  }
  function reviveIsland() { if (ENCOUNTER.on) return; spawnAll(); tell({ k: 'back' }); toast('The Marines are back.'); }
  function onAsk(what) { // resting never resets a fight a friend is in the middle of
    if (what === 'bell' ? !enemies.some((e) => e.alive) : !enemies.some((e) => e.alive && e.state !== 'idle')) reviveIsland();
  }
  let wiped = false;
  function checkWipe() { const all = mates.size > 0 && player.state === 'dead' && !BF.running && !BF.frozen && [...mates.values()].every((q) => q.state === 'dead'); if (all && !wiped) { wiped = true; if (ENCOUNTER.on) ENCOUNTER.reset(); tell({ k: 'say2', t: 'Everyone has fallen.' }); toast('Everyone has fallen.'); } if (wiped && !all) { wiped = false; reviveIsland(); } }

  // ---- sending ----
  let sentAt = 0, lastPos = null;
  // whoever reads a message already knows the usual value of everything (nearly always 0): only what is different travels
  const lean = (o, usual) => { const q = {}; for (const k in o) if (o[k] !== (k in usual ? usual[k] : 0)) q[k] = o[k]; return q; };
  const ME0 = { x: null, y: null, s: 'move', w: 'unarmed', rd: -1, dx: 1, dt: .4, lv: 1 }, FOE0 = { x: null, y: null };
  function packMe(now) {
    const p = player, dt = lastPos ? Math.max(0.01, (now - lastPos.t) / 1000) : 1, vx = lastPos ? (p.x - lastPos.x) / dt : 0, vy = lastPos ? (p.y - lastPos.y) / dt : 0; lastPos = { x: p.x, y: p.y, t: now };
    const m = p.state === 'attack' && p.move ? [p.move.clip, r3(p.move.wu), r3(p.move.act), r3(p.move.rec), p.combo, p.move.x ? p.move.x.map(r3) : 0] : 0;
    return lean({ pl: PLACE.id, x: r1(p.x), y: r1(p.y), vx: Math.round(vx), vy: Math.round(vy), f: r3(p.face), s: p.state, t: r3(p.t), h: Math.ceil(p.hp), H: p.maxHp, w: p.wb.kind, gr: p.gear === 'gear2' ? 2 : p.gear === 'gear3' ? 3 : p.gear === 'bounceman' ? 4 : p.gear === 'snakeman' ? 5 : p.gear === 'gear5' ? 6 : 0, gi: p.gig > 0 ? 1 : 0, nh: p.nHard ? 1 : 0, cw: clawOn() || fistOn() || seiOn() || FK.armed(player, player) ? 1 : 0, ml: isCat() ? momLv() : isQuake() ? qLv() : isSei() ? resLv() : 0, z: r1(p.z || 0), zv: Math.round(p.zv || 0), fa: p.fall ? 1 : 0, lo: p.dodgeX != null ? r3(p.dodgeY) : 0, fr: FK.code(p.fruit), fk: FK.ask(p, 'pack', p) || 0, lt: p.flame ? 1 : 0, fm: p.form || 0, bz: p.fire > 0 ? 1 : 0, rd: p.ride == null ? -1 : wire(p.ride), rl: p.reload > 0 && p.wb.prof.ranged ? r3(p.reload) : 0, rc: now - (p.reachT ?? -1e9) < 380 ? 1 : 0, am: p.lock ? 1 : 0, b: p.blocking ? 1 : 0, sw: p.swim ? 1 : 0, sp: p.sprinting ? 1 : 0, m, dx: r3(p.dodgeX || 0), dt: r3(p.dodgeTime || 0.4), po: p.poison > 0 ? 1 : 0, pr: r3(p.parryT), iv: r3(p.invuln), fl: r3(p.flash), hk: p.haki > 0 ? 1 : 0, bo: p.bounty, lv: PROG.levelOf(prog) }, ME0);
  }
  const packEnemy = (e) => (!e.alive ? { i: e.id, k: e.kind, x: r1(e.x), y: r1(e.y), H: e.maxHp } : lean({ i: e.id, k: e.kind, x: r1(e.x), y: r1(e.y), f: r3(e.face), s: e.state, t: r3(e.t), h: Math.ceil(e.hp), H: e.maxHp, p: Math.round(e.poise), v: 1, n: e.n, w: e.wm ? 1 : 0, kg: e.kinged ? 1 : 0, q: e.iceT > 0 || e.slowT > 0 || e.burnT > 0 ? [r3(e.iceT), r3(e.slowT), r3(e.burnT)] : 0, a: e.atk ? [e.atk.name, r3(e.atk.wu), e.atk.act, r3(e.atk.rec), Math.round(e.atk.dmg), e.atk.stag, e.atk.reach, e.atk.lunge, e.atk.arc || 0, e.atk.tag || 0] : 0, b: e.def.figure ? MINDOF(e).pack(e) : 0, mk: FK.packMarks(e) }, FOE0));
  // twenty times a second between pirates who are in the same place; whoever is alone only says now and then how they are. Nobody is told about another place, except where everybody is (who)
  let whoAt = 0;
  function netFrame() {
    if (!NET.online) return; const now = performance.now(), crowd = ZONE.n > 1; if (NET.isHost && now - whoAt > 500) { whoAt = now; sendWho(now); }
    if (now - sentAt < (NET.isGuest && !crowd ? 400 : 1000 / ON.sendRate - 4)) return; sentAt = now; // pictures come every 16.7 ms: without the small margin it waited for one more picture half of the times (16 a second in place of 20)
    if (NET.isGuest) { if (TRAVEL.on) return; const m = { k: 'p', ...packMe(now) }; if (crowd && keeps()) m.e = enemies.map(packEnemy); NET.send(0, m, true); return; }
    const near = crowd && !TRAVEL.on, mine = near ? packMe(now) : null, foes = near && keeps() ? enemies.map(packEnemy) : null;
    for (const id of crewmates.keys()) {
      const pl = book.at(id), L = book.here(pl); if (L.length < 2) continue; const keep = book.keeper(pl), p = [], k = keep ? crewmates.get(keep) : null;
      for (const w of L) if (w === id) continue; else if (!w) { if (mine) p.push([0, mine]); } else { const q = crewmates.get(w); if (q && q.fresh && q.raw) p.push([w, q.raw]); } // nobody is told about themselves
      const e = keep === id ? null : keep === 0 ? foes : k && k.fresh ? k.foes : null; if (p.length || e) NET.send(id, { k: 's', w: pl, p, ...(e ? { e } : {}) }, true);
    }
    for (const q of crewmates.values()) q.fresh = false;
  }
  // the roster of the crew: where everybody is and how they are
  function sendWho(now) {
    for (const pl of book.places()) { const k = book.keeper(pl), q = k ? crewmates.get(k) : null; if (q && book.here(pl).length > 1 && now - (q.heard || now) > 2600 && book.pass(pl)) tellZone(pl); } // whoever ran the enemies of that place does not answer: another one goes on
    const p = player, L = [[0, book.at(0), Math.ceil(p.hp), p.maxHp, PROG.levelOf(prog), p.bounty, p.state === 'dead' ? 1 : 0, p.rm ? p.ra : 0], ...[...crewmates.values()].map((q) => [q.id, book.at(q.id), Math.ceil(q.hp), q.maxHp, q.lv, q.bounty, q.state === 'dead' ? 1 : 0, q.rm ? q.ra : 0])]; NET.all({ k: 'who', L });
  }
  function readWho(L) {
    if (!Array.isArray(L)) return; for (const d of L.slice(0, 40)) { if (!Array.isArray(d)) continue; const q = crewmates.get(loc(d[0])); if (!q) { if (loc(d[0]) === 0 && !roomWait && player.rm && !d[7]) roomHeard({ id: d[0], on: 0 }); continue; } roomIs(q, !!d[7], false, spotOf(d[7])); q.place = typeof d[1] === 'string' ? cut(d[1], 40) : null; if (!mates.has(q.id)) { q.hp = num(d[2], 0, 1e6); q.maxHp = num(d[3], 1, 1e6, 1); q.lv = num(d[4], 1, 9999, 1); q.bounty = num(d[5], 0, 1e10); q.state = d[6] ? 'dead' : 'move'; } } sortCrew();
  }

  // ---- going from place to place ----
  // I leave: from now on somebody else runs the enemies here, if somebody is left
  function setOff() { if (!NET.online) return; ZONE.keep = null; ZONE.n = 1; if (NET.isHost) moved(0, null); else NET.send(0, { k: 'at', pl: null }); mates.clear(); for (const q of crewmates.values()) { q.away = true; q.seen = false; } }
  // I am there (called by setPlace). Alone the enemies are here already; in a room the book says who runs them
  function arrived() { FK.each('leave', KW); if (NET.online) roomsAgain(); ZONE.fed = false; ZONE.n = 1; if (!NET.online) { ZONE.keep = 0; return; } ZONE.keep = null; const on = TRAVEL.on; TRAVEL.on = false; if (NET.isHost) moved(0, PLACE.id); else { NET.send(0, { k: 'at', pl: PLACE.id }); sortCrew(); } TRAVEL.on = on; }
  // the host's side: somebody went somewhere. The book, the keepers, and everybody who has to know
  function moved(id, pl) { const q = crewmates.get(id); if (q) { roomLost(q); q.place = pl; q.raw = q.foes = null; q.fresh = false; q.heard = performance.now(); } const L = book.move(id, pl); sortCrew(); for (const p of L) tellZone(p); if (q) CREWSHIP.moved(id); whoAt = performance.now(); sendWho(whoAt); }
  function tellZone(pl) { const L = book.here(pl), m = { k: 'zone', pl, keep: book.keeper(pl), L }; for (const id of L) if (id) NET.send(id, m); else onZone(m); }
  function onZone(m) {
    if (m.pl !== PLACE.id || !Array.isArray(m.L)) return; const was = ZONE.keep, here = new Set(m.L.map(loc)); ZONE.n = here.size; for (const [id, q] of crewmates) if (here.has(id)) q.place = PLACE.id; else if (q.place === PLACE.id) q.place = null; sortCrew();
    ZONE.keep = loc(m.keep); if (ZONE.keep === 0 && was !== 0) takeOver(was != null && ZONE.fed);
  }
  // the enemies of this place are mine to run now. going = somebody ran them before me: they go on from where they are, and only need to know where they live
  function takeOver(going) {
    if (!going) { spawnAll(); return; } eid = Math.max(eid, ...enemies.map((e) => e.id)); const homes = PLACE.foes.map(([k, x, y]) => ({ k, x, y }));
    for (const e of enemies) { let b = -1, bd = 1e9; homes.forEach((h, i) => { const d = Math.hypot(h.x - e.x, h.y - e.y); if (h.k === e.kind && d < bd) { bd = d; b = i; } }); if (b >= 0) { e.homeX = homes[b].x; e.homeY = homes[b].y; homes.splice(b, 1); } e.tg = 0; e.tgT = 0; e.mine = 0; e.way = null; }
    if (ENCOUNTER.state === 'won') QUESTBOSS().clearAway(); else if (ENCOUNTER.state !== 'idle') { ENCOUNTER.reset(); toast('Whoever held this fight together is gone: it starts again.'); tell({ k: 'say2', t: 'Whoever held this fight together is gone: it starts again.' }); } rescale();
  }
  // somebody has come to the place I run: how the encounter stands, and what is already broken (l = for so many milliseconds more)
  function greet(id) { if (!keeps() || !NET.online) return; if (PLACE.arena) { whisper(id, ENCOUNTER.pack()); (PLACE.arena.hakuba ? HAKUBA : PLACE.arena.enforcer ? ENFORCER : ADMIRAL).welcome(id); } BREAKS.forEach((o, i) => { if (o.hx != null) whisper(id, { k: 'shob', i, x: o.x, y: o.y }); if (o.gone) whisper(id, { k: 'brk', i, a: 0, l: Math.round(o.gone - performance.now()) }); }); }

  // ---- receiving: friends ----
  function readMate(q, d) {
    if (!d || typeof d !== 'object' || d.pl !== PLACE.id || !mates.has(q.id)) return; // it was written somewhere else
    if (shOld(q, num(d.x, 0, WW), num(d.y, 0, WH))) d = { ...d, x: q.tx, y: q.ty, vx: 0, vy: 0 }; q.tx = num(d.x, 0, WW, q.tx); q.ty = num(d.y, 0, WH, q.ty); q.vx = num(d.vx, -400, 400); q.vy = num(d.vy, -400, 400); q.face = num(d.f, -7, 7);
    if (!q.seen || Math.hypot(q.tx - q.x, q.ty - q.y) > 90) { q.x = q.tx; q.y = q.ty; if (!q.seen) { q.seen = true; greet(q.id); } }
    if (d.rc && !(performance.now() - (q.reachT ?? -1e9) < 520)) q.reachT = performance.now(); const st = ['move', 'attack', 'dodge', 'dodgeRec', 'parryWhiff', 'hurt', 'stagger', 'useItem', 'dead'].includes(d.s) ? d.s : 'move', t = num(d.t, 0, 1e6);
    const mv = Array.isArray(d.m) ? { clip: cut(d.m[0], 24), wu: num(d.m[1], 0.01, 5, 0.1), act: num(d.m[2], 0.01, 5, 0.1), rec: num(d.m[3], 0.01, 5, 0.1), c: d.m[4], x: Array.isArray(d.m[5]) ? d.m[5].slice(0, 120).map((v) => num(v, -900, 900)) : undefined } : null;
    const fresh = st !== q.state || (mv && (!q.move || mv.c !== q.move.c)) || t < (q.rt || 0) - .1; q.rt = t; // something new: its clock starts from the beginning
    if (mv && mv.x && q.move && q.move.x && q.move.clip === mv.clip && mv.x.length < 3) mv.x[0] += (q.move.x[0] - mv.x[0]) * 0.35;
    if (fresh && st === 'attack' && Math.hypot(q.x - player.x, q.y - player.y) < 260) SFX.swing(); if (fresh || Math.abs(t - q.t) > 0.2) q.t = t; q.state = st; // the same blow after a pause (hit stop) or a jump: the clock is put right, the blow does not start again
    q.move = st === 'attack' ? (mv && !fresh && q.move && q.move.clip === mv.clip ? Object.assign(q.move, mv) : mv) || { clip: 'light0', wu: 0.1, act: 0.1, rec: 0.2 } : null;
    q.hp = num(d.h, 0, 1e6); q.maxHp = num(d.H, 1, 1e6, 1); { const lv = num(d.lv, 1, 9999, 1); if (lv !== q.lv) { q.lv = lv; rescale(); } }
    q.wb = { kind: COMBAT.WEAPONS[d.w] ? d.w : 'unarmed', blades: [] }; q.wb.blades = (q.put || []).slice(0, WEAR.held(q.wb.kind)).map((id) => (id && DB[id].blade) || null); q.wb.w = { kind: q.wb.kind }; q.wb.prof = COMBAT.WEAPONS[q.wb.kind]; q.fruit = FK.byCode(d.fr); q.fk = Array.isArray(d.fk) ? d.fk.slice(0, 8).map((v) => num(v, -1e6, 1e6)) : 0; q.gear = d.gr === 2 ? 'gear2' : d.gr === 3 ? 'gear3' : d.gr === 4 ? 'bounceman' : d.gr === 5 ? 'snakeman' : d.gr === 6 ? 'gear5' : null; q.gig = d.gi ? 1 : 0; q.nHard = !!d.nh; q.claws = !!d.cw; q.ml = num(d.ml, 0, 3) | 0; q.zt = num(d.z, 0, 80); q.zv = num(d.zv, -400, 400); q.fall = !!d.fa; q.dodgeY = num(d.lo, -1, 1); q.flame = d.lt ? 1 : 0; q.form = ['hybrid', 'dragon', 'phoenix', 'leopard'].includes(d.fm) ? d.fm : null; q.fire = d.bz ? 1 : 0; q.ride = Number.isInteger(d.rd) && d.rd >= 0 && d.rd < 1e6 ? loc(d.rd) : null; q.reload = num(d.rl, 0, 9); q.aim = !!d.am; q.swim = !!d.sw; q.blocking = !!d.b; q.sprinting = !!d.sp; q.dodgeX = num(d.dx, -1, 1, 1); q.dodgeTime = num(d.dt, 0.05, 3, 0.4);
    q.poison = d.po ? 1 : 0; q.parryT = num(d.pr, 0, 1); q.invuln = num(d.iv, 0, 5); q.flash = num(d.fl, 0, 1); q.haki = d.hk ? 1 : 0; q.bounty = num(d.bo, 0, 1e10);
  }
  function followMate(q, dt) {
    q.t += dt; q.flash = Math.max(0, q.flash - dt); q.parryT = Math.max(0, q.parryT - dt); q.invuln = Math.max(0, q.invuln - dt); q.walkT += dt * Math.hypot(q.vx, q.vy);
    if (q.zt || q.z) { const was = q.z || 0; q.z = Math.max(0, was + ((q.zt || 0) - was) * Math.min(1, dt * 18)); if (q.z < .4) { q.z = 0; if (was > 0) q.landT = 0; } } q.landT = (q.landT ?? 9) + dt; q.tx += q.vx * dt; q.ty += q.vy * dt; q.vx *= 0.985; q.vy *= 0.985; const k = Math.min(1, dt * 14); q.x += (q.tx - q.x) * k; q.y += (q.ty - q.y) * k;
  }
  // ---- receiving: the enemies of a place that somebody else runs ----
  const CHAIN = ['windup', 'attack', 'recover'];
  function readEnemies(list) {
    if (!Array.isArray(list) || keeps()) return; ZONE.fed = true; const ids = new Set();
    for (const d of list.slice(0, 60)) {
      if (!d || !COMBAT.ENEMIES[d.k]) continue; ids.add(d.i); let e = enemies.find((q) => q.id === d.i); if (e && e.kind !== d.k) { e.alive = false; enemies.splice(enemies.indexOf(e), 1); e = null; }
      const x = num(d.x, 0, WW), y = num(d.y, 0, WH);
      if (!e) { e = spawnEnemy(d.k, x, y); e.id = d.i; e.n = -1; e.mine = 0; if (!d.v) { e.alive = false; e.state = 'dead'; e.deadT = 9; } }
      if (!shOld(e, x, y)) { e.tx = x; e.ty = y; if (Math.hypot(e.x - x, e.y - y) > 70) { e.x = x; e.y = y; } }
      e.maxHp = num(d.H, 1, 1e6, 1); e.hp = num(d.h, 0, 1e6); e.poise = num(d.p, 0, 1e6); e.wm = !!d.w; e.kinged = !!d.kg; const Q = Array.isArray(d.q) ? d.q : []; e.iceT = num(Q[0], 0, 9); e.slowT = num(Q[1], 0, 9); e.burnT = num(Q[2], 0, 9); FK.readMarks(e, d.mk, num);
      if (!d.v) { if (e.alive) { e.alive = false; e.state = 'dead'; e.deadT = 0; } continue; }
      if (e.def.figure) { MINDOF(e).unpack(e, d.b); e.state = cut(d.s, 10); e.face = num(d.f, -7, 7); e.atk = null; continue; }
      if (!e.alive || (e.mine > 0 && !['parried', 'stagger'].includes(d.s))) continue; // my parry is on its way to the host
      if (CHAIN.includes(d.s) && Array.isArray(d.a)) {
        // a new swing: from here it plays by itself, so its timing is steady even when the line is not
        if (d.n !== e.n) { const a = d.a; e.n = d.n; e.atk = { name: a[0] === 'slam' || a[0] === 'crush' ? a[0] : 'swing', wu: num(a[1], 0.05, 5, 0.5), act: num(a[2], 0.02, 5, 0.1), rec: num(a[3], 0.05, 5, 0.5), dmg: num(a[4], 0, 9999), stag: num(a[5], 0, 9999), reach: num(a[6], 0, 500), lunge: num(a[7], 0, 200, a[0] === 'crush' ? RU.crush.lunge : a[0] === 'slam' ? 26 : 14), arc: num(a[8], 0, 360), tag: ['shot', 'heal', 'sweep', 'rush', 'q1sweep', 'q1chain', 'q1slam', 'q1drag', 'q1swing', 'q1back'].includes(a[9]) ? a[9] : 0 }; e.state = d.s; e.t = num(d.t, 0, 9); e.hitDone = d.s === 'recover'; e.face = num(d.f, -7, 7); if (d.s === 'windup') { if (e.atk.name === 'crush') SFX.crush(); else SFX.telegraph(); } }
        else if (e.state === 'windup') e.face = num(d.f, -7, 7);
      } else if (d.s === 'idle' || !['windup', 'attack'].includes(e.state) || ['parried', 'stagger'].includes(d.s)) { if (e.state !== d.s) { e.state = cut(d.s, 10); e.t = num(d.t, 0, 99); } e.atk = null; e.face = num(d.f, -7, 7); }
    }
    for (let i = enemies.length - 1; i >= 0; i--) if (!ids.has(enemies[i].id)) { enemies[i].alive = false; if (player.lock === enemies[i]) player.lock = null; enemies.splice(i, 1); }
  }
  function followEnemy(e, dt) {
    FK.marksTick(e, dt, false, KW); e.t += dt; e.flash = Math.max(0, e.flash - dt); e.flinch = Math.max(0, e.flinch - dt); e.mine = Math.max(0, (e.mine || 0) - dt); if (!e.alive) { e.deadT += dt; return; }
    if (e.sh && !e.sh.done) return; const k = Math.min(1, dt * 16); if (e.tx != null) { e.x += (e.tx - e.x) * k; e.y += (e.ty - e.y) * k; }
    if (e.def.figure) return MINDOF(e).follow(e, dt); if (!e.atk) return;
    if (e.state === 'windup' && e.t >= e.atk.wu) { e.state = 'attack'; e.t = 0; }
    else if (e.state === 'attack') { if (swingAtMe(e)) return; if (e.t >= e.atk.act) { e.state = 'recover'; e.t = 0; } }
    else if (e.state === 'recover' && e.t >= e.atk.rec) { e.state = 'chase'; e.t = 0; e.atk = null; }
  }

  // ---- messages ----
  function friendFx(from, m) { const q = mates.get(from);
    const mx = num(m.x, 0, WW), my = num(m.y, 0, WH), col = /^#[0-9a-f]{6}$/i.test(m.c) ? m.c : '#fff';
    if (m.k === 'ab' && Object.prototype.hasOwnProperty.call(COMBAT.FRUITS, m.f) && m.c && typeof m.c === 'object') { const F = COMBAT.FRUITS[m.f], a = ((m.aw && F.awake) || F.moves)[m.i | 0], c = m.c; if (a) castFx(F, a, { x: num(c.x, 0, WW), y: num(c.y, 0, WH), a: num(c.a, -7, 7), tx: num(c.tx, 0, WW), ty: num(c.ty, 0, WH), aim: !!c.aim, s: num(c.s, 1, 1e6, 1) | 0, l: Array.isArray(c.l) ? c.l.slice(0, 6).filter(Array.isArray).map((v) => [num(v[0], 0, WW), num(v[1], 0, WH)]) : null }, false); }
    if (m.k === 'brk') { const o = BREAKS[m.i | 0], i = obstacles.indexOf(o); if (o && m.l) { if (i >= 0) obstacles.splice(i, 1); o.gone = performance.now() + num(m.l, 1, 1e6); } else if (o) breakObj(o, num(m.a, -7, 7), true); }
    if (m.k === 'puff') PUFF(mx, my, num(m.b, 0, 131) | 0, num(m.a, -7, 7));
    if (m.k === 'toon') { const e = enemies.find((v) => v.id === m.i); if (e) e.toon = { k: cut(m.q, 6), t0: performance.now(), w: num(m.w, 0, 1), s: 1 }; }
    if (m.k === 'burst') { RING.push({ x: mx, y: my - 10, r: 34, t: 0, c: col }); spark(mx, my - 26, col, 18, 90); }
    if (m.k === 'heal' && player.state !== 'dead' && Math.hypot(mx - player.x, my - player.y) < num(m.r, 0, 120)) { const h = num(m.f, 0, 0.5) * player.maxHp; player.healing = { left: h, rate: h / num(m.d, 0.5, 10, 3) }; toast(`${q ? q.name : 'A friend'} heals you.`); } if (m.k === 'king') kingFx(num(m.x, 0, WW), num(m.y, 0, WH), num(m.r, 0, 300, HK.kingRadius)); if (m.k === 'cry' && q) floater(q.x, q.y - (q.gear === 'bounceman' ? 102 : 72) + num(m.d, 0, 20, 0), cut(m.t, 30).toUpperCase(), /^#[0-9a-f]{6}$/i.test(m.c) ? m.c : '#fff', true); }
  const cleanSt = (q) => { if (!q || typeof q !== 'object') return null; const o = { time: num(q.time, 0, 6) }; if (q.king) o.king = q.king === 2 ? 2 : 1; if (q.stun) { o.stun = num(q.stun, 0, 4); o.ice = q.ice ? 1 : 0; } if (q.slow) o.slow = num(q.slow, 0.1, 1); if (q.burn) o.burn = num(q.burn, 0, 60); if (q.pull) { o.pull = num(q.pull, 0, 120); o.px = num(q.px, 0, WW); o.py = num(q.py, 0, WH); } return FK.cleanSt(q, o, num); };
  const enemyBy = (i) => enemies.find((e) => e.id === i && e.alive);
  function ghostShot(m) { const a = num(m.a, -7, 7), v = num(m.v, 50, 900, 400), x = num(m.x, 0, WW), y = num(m.y, 0, WH); projectiles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, left: num(m.d, 0, 600, 240), hit: new Set(), kind: cut(m.w, 12), ghost: true, ...(m.w === 'gaicho' ? { draw: NEKO.bird, born: performance.now(), gone: 0, pierce: true } : {}) }); if (Math.hypot(x - player.x, y - player.y) < 300) SFX.shot(); spark(x, y, '#ffd060', 5, 40); }
  function showHurt(i, d) { const e = enemies.find((q) => q.id === i); if (!e) return; e.flash = 0.12; spark(e.x, e.y - 22, '#bcd8ff', 5); floater(e.x + (Math.random() * 14 - 7), e.y - 46, d, '#a8cbe8'); }
  const FX = new Set(['ab', 'burst', 'heal', 'king', 'cry', 'puff', 'toon', 'brk']);
  // what happens in my place. from = who did it, 0 = me
  function local(from, m) {
    if (m.k === 'shot') ghostShot(m); if (FX.has(m.k)) friendFx(from, m); if (m.k === 'adm') ADMIRAL.message(m, from); if (m.k === 'enf') ENFORCER.message(m, from); if (m.k === 'hak') HAKUBA.message(m, from); if (m.k === 'say2') toast(cut(m.t, 80)); if (m.k === 'tune') SHIPFX.sing(num(m.n, 0, 9) | 0); if (m.k === 'fk') FK.ask({ fruit: cut(m.f, 12) }, 'net', from, cut(m.e, 12), m.d, KW);
    if (!keeps()) { // from the one who runs the enemies here
      if (m.k === 'shgo') shGo(loc(num(m.by, 0, 1e6) | 0), m); if (m.k === 'shno' && shAsk) { shNo(); floater(player.x, player.y - 58, cut(m.t, 40), '#8ab8e8'); SHAMBLES.SOUND.no(1); } if (m.k === 'shob') { const o = BREAKS[m.i | 0]; if (o) { if (o.hx == null) { o.hx = o.x; o.hy = o.y; } o.x = num(m.x, 0, WW, o.x); o.y = num(m.y, 0, WH, o.y); NAV.forget(); } }
      if (m.k === 'enc') ENCOUNTER.read(m); if (m.k === 'hurt') showHurt(m.i, num(m.d, 0, ON.maxHit)); if (m.k === 'back') toast('The Marines are back.'); if (m.k === 'mend') mend();
      if (m.k === 'say') { const e = enemies.find((q) => q.id === m.i); if (e) floater(e.x, e.y - 64, cut(m.t, 20), cut(m.c, 9)); }
      if (m.k === 'kill') { const e = enemies.find((q) => q.id === m.i); if (e && e.alive) { e.x = num(m.x, 0, WW, e.x); e.y = num(m.y, 0, WH, e.y); const b = Array.isArray(m.b) ? m.b.find((q) => Array.isArray(q) && q[0] === NET.id) : null; killEnemy(e, b ? num(b[1], 0, e.def.bounty || 0) : 0); } } // everyone gets their own loot, and the bounty they earned
      return;
    } // to the one who runs them
    if (m.k === 'hit') { const e = enemyBy(m.i); if (!e) return; const d = num(m.d, 0, ON.maxHit); if (from) showHurt(e.id, d); tell({ k: 'hurt', i: e.id, d }, from); applyHit(e, d, num(m.s, 0, 999), num(m.b, 0, 2000), num(m.a, -7, 7), from, cleanSt(m.st)); if (m.r) riposted(e); }
    if (m.k === 'shb' && from) { const r = shRule(from, m); if (r) whisper(from, { k: 'shno', t: r }); }
    if (m.k === 'parry') { const e = enemyBy(m.i); if (e && e.def.figure) MINDOF(e).parried(e, from); else if (e) { e.ripMove = null; e.state = 'parried'; e.t = 0; e.atk = null; floater(e.x, e.y - 64, 'PARRIED', '#ffffff', true); } }
    if (m.k === 'smoke') blindAround(num(m.x, 0, WW), num(m.y, 0, WH), num(m.r, 0, 200), num(m.u, 0, 20)); if (m.k === 'rest' || m.k === 'bell') onAsk(m.k); if (m.k === 'alarm' && !ADMIRAL.start(true) && from) whisper(from, { k: 'say2', t: 'Not now.' });
  }
  // the host passes on what is said in a place: up = to its keeper, to = to one pirate, otherwise to everybody there. Whoever is not in that place is not heard
  function passOn(from, m) {
    const z = m.z; if (book.at(from) !== z) return; const q = { ...m, id: from }; delete q.up; delete q.to; delete q.nt; const give = (id) => { if (id) NET.send(id, q); else if (!TRAVEL.on) local(from, q); };
    if (m.up) { const k = book.keeper(z); if (m.k === 'shb') { const c = crewmates.get(from); if (!c || !c.rm || !c.raw || c.raw.fr !== 6 || performance.now() < (SHCD.get(shKey(c)) || 0)) { NET.send(from, { k: 'shno', t: 'Not yet', z, id: 0 }); return; } } /* the host knows how long ago it was, wherever that was */ if (k != null && k !== from) give(k); return; } if (m.to != null) { if (m.to !== from && book.at(m.to) === z) give(m.to); return; } if (m.k === 'shgo') { if (book.keeper(z) !== from) return; if (book.at(0) !== z || TRAVEL.on) shRest(crewmates.get(m.by)); } for (const id of book.here(z)) if (id !== from && id !== m.nt) give(id);
  }
  // a new friend starts next to the host. Whoever was in this room a moment ago goes on from where they were
  const bare = (q) => ({ ...q, look: WEAR.born(q.look) });
  function welcome(from, m) {
    const back = m.back && PLACES.has(m.pl); addMate(from, m); const n = crewmates.get(from); n.place = null;
    NET.send(from, { k: 'crew', at: back ? null : TRAVEL.on ? [TRAVEL.to, TRAVEL.at] : [PLACE.id, TRAVEL.door], list: [[0, { ...me(), pl: book.at(0), rm: player.rm ? player.ra : 0 }], ...[...crewmates].filter(([id]) => id !== from).map(([id, w]) => [id, { u: w.u, pid: w.pid, name: w.name, sprite: bare(w.sprite), w: w.put, pl: book.at(id), rm: w.rm ? w.ra : 0 }])] });
    NET.all({ k: 'new', id: from, u: n.u, pid: n.pid, name: n.name, sprite: bare(n.sprite), w: n.put }, from); if (!WEAR.same(n.put, m.w)) NET.send(from, { k: 'wear', id: from, w: n.put }); CREWSHIP.joined(from, n); STORY.joined(from); QUEST2.joined(from); LOBBY.joined(from);
  }
  NET.on.peer = () => {}; // a guest counts as here once it says hello
  NET.on.open = () => { try { sessionStorage.setItem('mds.host', NET.code); } catch (e) {} book.clear(); mates.clear(); crewmates.clear(); ZONE.keep = 0; ZONE.n = 1; if (!TRAVEL.on) book.move(0, PLACE.id); CREWSHIP.opened(); TREASURE.opened(); }; // my room is open: until friends come, I run the place I am in
  NET.on.leave = (id) => { dropMate(id); CREWSHIP.left(id); TREASURE.left(id); NET.all({ k: 'gone', id }); for (const pl of book.leave(id)) tellZone(pl); LOBBY.left(id); };
  // ---- handing a forged blade to a crewmate who is here. It leaves my bag only when theirs has answered that it has it; the training goes with it ----
  let handing = null; // { uid, to, n, t }
  const nearby = () => (NET.online ? [...mates].filter(([, q]) => q.seen && !q.away).map(([id, q]) => ({ id, name: q.name })) : []);
  function hand(uid, id) {
    const e = inv.get(uid), q = mates.get(id); if (!e || !q || !FORGE.parse(e.id)) return false; if (handing && performance.now() - handing.t < 6000) return false; if (inv.slotOf(uid)) { toast('Unequip the blade first.'); return false; }
    handing = { uid, n: (handing ? handing.n : 0) + 1, to: wire(id), t: performance.now() }; NET.send(NET.isHost ? id : 0, { k: 'hand', to: handing.to, n: handing.n, s: [e.id, e.up || 0, e.xp || 0] }); return true;
  }
  // src = who sent it, by their number in the room
  function handed(src, m) {
    if (m.k === 'handok') { if (!handing || handing.n !== m.n || handing.to !== src) return; const e = inv.get(handing.uid); handing = null; if (e) { const name = DB[e.id].name; inv.remove(e.uid, 1); saveNow(); toast(`${name} has changed hands.`); renderEquip(); } return; }
    const [id, up, xp] = Array.isArray(m.s) ? m.s : []; if (!FORGE.ensure(id)) return; const e = inv.add(id, 1); if (!e) return; if (up > 0) e.up = Math.min(9, up | 0); if (xp > 0) e.xp = Math.min(FORGE.BLACK.need, xp | 0); inv.changed(); saveNow();
    const q = crewmates.get(loc(src)); notify(`${esc(q ? q.name : 'A crewmate')} hands you ${esc(DB[id].name)}`, ITEMS.RARITY[DB[id].rarity].color); const back = { k: 'handok', to: src, n: m.n | 0 }; NET.send(NET.isHost ? loc(src) : 0, back);
  }
  // the host passes it on, or takes it when it is for the host
  function handRoute(from, m) {
    if (!NET.isHost) { handed(num(m.from, 0, 1e6, 0) | 0, m); return; }
    const to = num(m.to, 0, 1e6, -1) | 0; if (to === 0) handed(from, m); else if (crewmates.has(to)) NET.send(to, { ...m, from });
  }
  NET.on.msg = (from, m) => {
    if (m.k === 'hand' || m.k === 'handok') { if (!NET.isHost || crewmates.has(from)) handRoute(from, m); return; }
    if (m.k === 'lob') { if (!NET.isHost || crewmates.has(from)) { if (NET.isHost) crewmates.get(from).heard = performance.now(); LOBBY.message(from, m); } return; } // the crew lobby: lobby.js
    if (m.k === 'st') { if (!NET.isHost || crewmates.has(from)) { if (NET.isHost) crewmates.get(from).heard = performance.now(); STORY.message(from, m); } return; } // the quest: story.js
    if (m.k === 'st2') { if (!NET.isHost || crewmates.has(from)) { if (NET.isHost) crewmates.get(from).heard = performance.now(); QUEST2.message(from, m); } return; } // the second quest: quest2.js
    if (m.k === 'sh') { if (!NET.isHost || crewmates.has(from)) CREWSHIP.message(from, m); if (NET.isHost && crewmates.has(from)) crewmates.get(from).heard = performance.now(); return; } // about the ship of the crew: ship.js
    if (m.k === 'tr') { if (!NET.isHost || crewmates.has(from)) TREASURE.message(from, m); return; } if (m.k === 'trs') { if (!NET.isHost) TREASURE.heard(m); return; } // about treasures: treasure.js
    if (NET.isHost) {
      const q = crewmates.get(from); if (!q) { if (m.k === 'hello') welcome(from, m); return; } q.heard = performance.now();
      if (m.k === 'p') { if (m.pl !== book.at(from)) return; q.foes = Array.isArray(m.e) ? m.e : null; delete m.e; delete m.k; q.raw = m; q.fresh = true; if (q.rm && (m.s === 'dead' || m.fr !== 6)) roomLost(q); if (mates.has(from)) { readMate(q, m); if (q.foes && ZONE.keep === from) readEnemies(q.foes); } else { q.hp = num(m.h, 0, 1e6); q.maxHp = num(m.H, 1, 1e6, 1); q.lv = num(m.lv, 1, 9999, 1); q.bounty = num(m.bo, 0, 1e10); q.state = m.s === 'dead' ? 'dead' : 'move'; } return; }
      if (m.k === 'at') { const pl = m.pl == null ? null : cut(m.pl, 40); if (pl == null || PLACES.has(pl)) moved(from, pl); return; }
      if (m.z != null) return passOn(from, m);
      if (m.k === 'wear') { cleanOwn(m.own, q.own); putOn(q, WEAR.allow(m.w, DB, ITEMS.SLOTS, q.own)); NET.all({ k: 'wear', id: from, w: q.put, n: num(m.n, 0, 1e9) | 0 }); return; } // the row that is allowed, for everybody
      if (m.k === 'rm') return roomRule(q, m);
      if (m.k === 'shop' && SHOPS.get(m.s) && book.at(from) === m.s) { const T = shopNow(m.s); if (T) showStock(T, from); } if (m.k === 'buy') onBuy(from, m); if (m.k === 'unbuy') { const s = SHOPS.giveBack(MARKET, cut(m.r, 40)); if (s) { saveNow(); showStock(SHOPS.fresh(MARKET, s, Date.now(), LORE)); } }
      return;
    }
    if (m.z != null) { if (m.z === PLACE.id && !TRAVEL.on) local(loc(m.id), m); return; }
    if (m.k === 's') { if (m.w !== PLACE.id || TRAVEL.on) return; if (Array.isArray(m.p)) for (const [id, d] of m.p) { const q = mates.get(loc(id)); if (q) readMate(q, d); } if (m.e) readEnemies(m.e); return; }
    if (m.k === 'zone') { if (!TRAVEL.on) onZone(m); return; } if (m.k === 'who') return readWho(m.L); if (m.k === 'rm') return roomHeard(m);
    if (m.k === 'crew') { if (Array.isArray(m.list)) for (const [id, d] of m.list) addMate(loc(id), d, true); try { sessionStorage.setItem('mds.was', NET.code); } catch (e) {} askAgain(); TREASURE.joined(); const to = Array.isArray(m.at) ? cut(m.at[0], 40) : null; if (to && to !== PLACE.id && PLACES.has(to)) travel(to, m.at[1] == null ? null : cut(m.at[1], 40), true); else arrived(); toast(`You sail with ${[...crewmates.values()].map((q) => q.name).join(', ')}.`); return; }
    if (m.k === 'new') addMate(loc(m.id), m); if (m.k === 'gone') dropMate(loc(m.id)); if (m.k === 'stock') onStock(m); if (m.k === 'sold') onSold(m);
    if (m.k === 'wear') { const w = WEAR.row(m.w), id = loc(num(m.id, 0, 1e6) | 0), q = id && crewmates.get(id); if (q) putOn(q, w); else if (!id && (m.n | 0) === asked) refused(w); }
  };
  NET.on.end = (why, again) => { LOBBY.ended(why, again); if (ENCOUNTER.on) ENCOUNTER.set('idle', 1, true); STALL.clear(); shut(); if (player.ride != null) rideOff(); for (const q of crewmates.values()) { q.rm = false; q.away = true; ROOM.end(q); if (q.room) LEFT.push(q); } mates.clear(); crewmates.clear(); book.clear(); ZONE.keep = 0; ZONE.n = 1; lastPos = null; wiped = false; roomWait = 0; if (player.room) player.room.ok = true; CREWSHIP.alone(); TREASURE.alone(); if (!why) try { sessionStorage.removeItem('mds.was'); sessionStorage.removeItem('mds.host'); } catch (e) {} for (const e of enemies) e.alive = false; player.lock = null; projectiles.length = 0; netNote = ''; if (again) return startRejoin(again); /* the Marines stay away while we knock: nobody is set upon by a fresh island in the meantime */ spawnAll(); history.replaceState(null, '', location.pathname); toast(why ? why + ' You keep everything you found.' : 'You left the room. You keep everything you found.'); if (menu.open) renderMenu(); };

  // ---- getting back into a room ----
  // A guest whose line stalls or drops knocks again on the same room, without doing anything, for REJOIN_FOR. The address keeps ?room=, so also a page that loads again finds its way.
  // A host who loads the page again opens the same room (mds.host), which is where the guests are knocking. A room closed with "Leave the room" says so, and nobody knocks
  const REJOIN_FOR = 90000, REHOST_FOR = 60000, BACK = { code: '', until: 0, timer: 0 };
  function startRejoin(code) { BACK.code = code; BACK.until = performance.now() + REJOIN_FOR; BACK.timer = setTimeout(tryRejoin, 1500); toast('Connection lost. Getting back into the room…'); if (menu.open) renderMenu(); }
  function stopRejoin() { if (!BACK.code) return false; BACK.code = ''; clearTimeout(BACK.timer); if (NET.busy) NET.leave(); return true; }
  async function tryRejoin() {
    const code = BACK.code; if (!code) return; if (TRIAL.q) { BACK.until = performance.now() + REJOIN_FOR; BACK.timer = setTimeout(tryRejoin, 3000); return; } // a trial is for one pirate alone: after it
    const ok = await goJoin(code, true); if (BACK.code !== code) return; if (ok) { BACK.code = ''; toast('You are back in the room.'); } else if (performance.now() > BACK.until) giveUp('The room could not be reached again.'); else BACK.timer = setTimeout(tryRejoin, 3000);
    if (menu.open === 'online') renderMenu();
  }
  function giveUp(why) { if (!stopRejoin()) return; spawnAll(); history.replaceState(null, '', location.pathname); toast(why + ' You keep everything you found.'); if (menu.open) renderMenu(); }
  async function reopen(code) {
    const until = performance.now() + REHOST_FOR; BACK.host = code;
    while (BACK.host === code && !NET.online) { try { await NET.host(ON.maxPirates, code); history.replaceState(null, '', location.pathname); toast(`Your room ${code} is open again.`); break; } catch (e) { if (BACK.host !== code) return; if (performance.now() > until) { try { sessionStorage.removeItem('mds.host'); } catch (q) {} toast('Your room could not be opened again. Open a new one from the menu.'); break; } await new Promise((ok) => setTimeout(ok, 3000)); } }
    BACK.host = ''; if (menu.open === 'online') renderMenu();
  }

  // ---- drawing friends ----
  function renderMate(q, now) {
    if (!q.seen) return;
    try { renderPirate(q, q.sprite, now); } catch (e) { ctx.restore(); q.sprite = { ...BASE }; }
    if (q.state === 'dead' || INKED) return; const x = Math.round(q.x), y = Math.round(q.y - (q.form === 'dragon' ? 26 : 0) - (58 + (q.bf === 'snakeman' ? 14 : 31) * (q.bz || 0) + (q.nk || 0) * (10 + 70 * (q.ng || 0))) * (q.sprite.race === 'titan' ? 1.4 : 1) - (q.z || 0)), w = 30;
    ctx.font = '10px "Jersey 15"'; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; ctx.fillText(q.name, x + 1, y - 3); ctx.fillStyle = '#9ad8ff'; ctx.fillText(q.name, x, y - 4); if (q.form === 'dragon' && player.ride == null && Math.hypot(q.x - player.x, q.y - player.y) < 48 && nearDragon()) { ctx.fillStyle = '#ffe58a'; ctx.fillText(`${keyOf('interact')}: ride`, Math.round(player.x), Math.round(player.y) - 56); }
    ctx.fillStyle = '#120c06'; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 4); ctx.fillStyle = '#4a9a5a'; ctx.fillRect(x - w / 2, y, Math.round(w * clamp(q.hp / q.maxHp, 0, 1)), 2);
  }
  function mateArrow(q, cx, cy) { // points to friends outside the screen
    const x = q.x - cx, y = q.y - 20 - cy; if (!q.seen || (x > 0 && x < VW && y > 0 && y < VH)) return;
    const a = Math.atan2(y - VH / 2, x - VW / 2), k = Math.min((VW / 2 - 16) / Math.abs(Math.cos(a) || 1e-6), (VH / 2 - 16) / Math.abs(Math.sin(a) || 1e-6)), px = VW / 2 + Math.cos(a) * k, py = VH / 2 + Math.sin(a) * k;
    ctx.save(); ctx.translate(px, py); ctx.rotate(a); ctx.fillStyle = '#120c06'; ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-6, -7); ctx.lineTo(-6, 7); ctx.fill(); ctx.fillStyle = q.state === 'dead' ? '#b04a3a' : '#6ac8ff'; ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-4, -4); ctx.lineTo(-4, 4); ctx.fill(); ctx.restore();
  }
  let partyHTML = '';
  function renderParty() {
    const h = !NET.online ? '' : `<div class="rm">Room <b>${NET.code}</b></div>` + [...crewmates.values()].map((q) => `<div class="pm${mates.has(q.id) ? '' : ' far'}"><span>${esc(q.name)} <small>${mates.has(q.id) ? berry(q.bounty) : esc(placeName(q.place))}</small></span><div><i style="width:${q.state === 'dead' ? 0 : Math.round(100 * clamp(q.hp / q.maxHp, 0, 1))}%"></i></div></div>`).join('');
    if (h !== partyHTML) { partyHTML = h; $('#party').innerHTML = h; }
  }

  // ---- the online menu ----
  let netNote = '', netCode = '';
  async function goHost() { stopRejoin(); BACK.host = ''; netNote = 'Opening a room…'; renderMenu(); try { await NET.host(ON.maxPirates); netNote = ''; toast(`Room ${NET.code} is open. Send the code or the link to your friends.`); } catch (e) { netNote = e.message; } if (menu.open === 'online') renderMenu(); }
  // quiet = knocking again by ourselves: what is on the screen stays, and only tryRejoin speaks
  async function goJoin(code, quiet) {
    if (!quiet) { stopRejoin(); BACK.host = ''; }
    const c = NET.cleanCode(code); netCode = c; netNote = quiet ? '' : 'Looking for the room…'; if (menu.open === 'online') renderMenu();
    try {
      await NET.join(c); netNote = ''; STALL.clear(); for (const e of enemies) e.alive = false; enemies.length = 0; player.lock = null; projectiles.length = 0; if (!quiet && Math.hypot(player.x - spawnPoint.x, player.y - spawnPoint.y) < 20) toSpawn();
      let was = ''; try { was = sessionStorage.getItem('mds.was') || ''; } catch (e) {} mates.clear(); crewmates.clear(); ZONE.keep = null; ZONE.n = 1; ZONE.fed = false; toldGear = gearOf1(); begged = 0; player.rm = false; ROOM.drop(player); roomWait = 0; /* who comes into a room comes with their hands closed */ NET.send(0, { k: 'hello', ...me(), own: toldGear, pl: PLACE.id, back: was === c ? 1 : 0 }); history.replaceState(null, '', '?room=' + NET.code); try { sessionStorage.removeItem('mds.host'); } catch (e) {} if (!quiet) { menu.stack = []; if (menu.open) closeMenu(); } return true;
    } catch (e) { if (quiet && !(e.version > NET.VERSION)) return false; netNote = e.message; if (e.version > NET.VERSION && !sessionStorage.getItem('mds.fresh' + e.version)) { sessionStorage.setItem('mds.fresh' + e.version, 1); netNote = 'Getting the newest version…'; renderMenu(); await fetch(location.pathname, { cache: 'reload' }).catch(() => {}); saveNow(); location.href = location.pathname + '?room=' + c; return false; } if (menu.open === 'online') renderMenu(); else toast(e.message); return false; }
  }
  async function copy(text, said) { try { await navigator.clipboard.writeText(text); toast(said); } catch (e) { netNote = text; renderMenu(); toast('Copy the text shown in the menu.'); } }
  function onlineMenu() {
    const note = netNote ? `<p class="netnote">${esc(netNote)}</p>` : '';
    if (NET.online) return { title: 'Online room', html: `<div class="roomcode">${NET.code}</div><p class="hint">${NET.isHost ? 'You are the host: keep this page open, the crew meets on your machine. Your own pirate can go anywhere.' : 'You are a guest. If the host leaves, you go on alone.'} Everybody can be in a different place. Up to ${ON.maxPirates} pirates.${NET.relayed ? ' Your networks do not allow a direct line, so the game passes through a relay: movements can be a little less smooth.' : ''}</p>${note}<div class="crew"><div>${esc(PC.name)} <small>you${NET.isHost ? ' · host' : ''} · ${esc(PLACE.name)}</small></div>${[...crewmates.values()].map((q) => `<div>${esc(q.name)} <small>${berry(q.bounty)}${q.host ? ' · host' : ''} · ${esc(placeName(q.place))}</small></div>`).join('')}</div>`,
      items: [MI('Copy the invite link', () => copy(NET.link(), 'Link copied. Send it to your friends.')), MI('Copy the code', () => copy(NET.code, 'Code copied.')), MI('Leave the room', () => NET.leave()), MI('Back', () => closeMenu())] };
    if (BACK.code) return { title: 'Play online', html: `<p class="netnote">Getting back into room ${esc(BACK.code)}…</p>`, items: [MI('Stop trying', () => giveUp('You stopped trying.')), MI('Back', () => closeMenu())] };
    if (NET.busy) return { title: 'Play online', html: note, items: [MI('Cancel', () => { if (BACK.host) { BACK.host = ''; try { sessionStorage.removeItem('mds.host'); } catch (e) {} } NET.leave(); netNote = ''; renderMenu(); })] };
    return { title: 'Play online', html: `<p class="hint" style="margin-top:0">Explore and fight on the same island, each with your own pirate. Items and Berry you find stay yours. Up to ${ON.maxPirates} pirates.</p>${PC.missing ? '<p class="netnote">You have no saved pirate yet: you would play with a test character.</p>' : ''}${note}<label class="joinrow">Room code <input id="roomin" maxlength="${NET.CODE_LEN}" value="${esc(netCode)}" autocomplete="off" spellcheck="false" placeholder="ABCDE"></label>`,
      items: [MI('Join this room', () => goJoin($('#roomin').value)), MI('Open a new room (you host)', goHost), ...(PC.missing ? [MI('Create your pirate first', () => { try { if (netCode) sessionStorage.setItem('mds.room', netCode); } catch (e) {} location.href = 'index.html'; })] : []), MI('Back', () => { netNote = ''; closeMenu(); })],
      after: () => { const i = $('#roomin'); i.oninput = () => { i.value = NET.cleanCode(i.value); netCode = i.value; }; i.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); goJoin(i.value); } if (e.key === 'Escape') i.blur(); }; } };
  }
  // an invite link (?room=CODE) joins by itself; without a pirate it first offers to create one, then comes back here
  function invited() {
    let c = NET.cleanCode(new URLSearchParams(location.search).get('room')); try { c = c || NET.cleanCode(sessionStorage.getItem('mds.room')); if (!PC.missing) sessionStorage.removeItem('mds.room'); } catch (e) {}
    let mine = ''; try { mine = NET.cleanCode(sessionStorage.getItem('mds.host')); } catch (e) {} if (mine && !c) return reopen(mine); // the host loaded the page again
    if (!c) return; netCode = c; if (LOBBY.on) { if (!PC.missing) { LOBBY.open('room'); goJoin(c).then((ok) => { if (!ok && !NET.online) LOBBY.ended(netNote); }); } return; } openMenu('online'); if (!PC.missing) goJoin(c);
  }

  // =============== RENDER ===============
  const cv = $('#game'), ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
  const spr = document.createElement('canvas'), SPX = 80, SPY = 126; spr.width = 160; spr.height = 150; // room for giants and long blades (feet at SPX, SPY)
  const sc = spr.getContext('2d');
  const cam = { x: player.x, y: player.y };
  const playerSprite = { gender: PC.identity.gender, body: PC.identity.body, age: PC.identity.age, race: PC.race, look: PC.look, style: PC.style };
  let lookSaid = '';
  // what is worn right now, slot by slot, as a row of item ids. The pirate is dressed from this row and from nothing else, here and on the machines of the friends (wear.js)
  const wornNow = () => WEAR.SLOTS.map((k) => { const e = inv.get(inv.equip[k]); return e ? e.id : null; });
  function updateLook() { const row = wornNow(), said = row.join(); if (said === lookSaid) return; lookSaid = said; playerSprite.look = WEAR.dress(PC.look, row, DB); tellWorn(row); } // drinking a tonic or taking a coin does not change how you look: nothing to repaint, nothing to tell
  const dirOf = (a) => { const c = Math.cos(a), s = Math.sin(a); return Math.abs(c) > Math.abs(s) * 0.9 ? (c > 0 ? 1 : 3) : (s > 0 ? 0 : 2); };
  let HANDS = null; // where the hands of the last body drawn are, on its 48 x 64 sheet
  // a body cut out of paper: the same drawing on a white sheet that is a little larger
  let sheetC = null; function cutOut(g, c) { sheetC = sheetC || Object.assign(document.createElement('canvas'), { width: c.width, height: c.height }); const q = sheetC.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, c.width, c.height); for (const [a, b] of [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, -2], [-2, 2], [2, 2]]) q.drawImage(c, a, b); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fbf6e6'; q.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-over'; g.drawImage(sheetC, 0, 0); g.globalCompositeOperation = 'source-over'; }
  function drawChar(s, x, y, o, fx = {}) {
    if (s.sheet) return MOBS.draw(ctx, s, x, y, o, Math.abs(fx.rot || 0) > 1.4 && fx.down == null ? { ...fx, rot: 0, down: 1 } : fx); // drawn from a sheet (mobs.js)
    const R = PX.paint(s, o); HANDS = R.hand; if (!fx.rot && !fx.squash && !fx.sx && !fx.swim && PX.stand(ctx, R, Math.round(x), Math.round(y) - Math.round(fx.lift || 0), fx.tint, fx.alpha)) return;
    sc.clearRect(0, 0, 160, 150); PX.place(sc, R, { x: SPX - 24, y: SPY - 61 });
    if (fx.sheet) cutOut(sc, spr); if (fx.tint) { sc.globalCompositeOperation = 'source-atop'; sc.fillStyle = fx.tint; sc.fillRect(0, 0, 160, 150); sc.globalCompositeOperation = 'source-over'; }
    ctx.save(); ctx.translate(Math.round(x), Math.round(y));
    if (fx.alpha != null) ctx.globalAlpha = fx.alpha;
    if (fx.lift) ctx.translate(0, -Math.round(fx.lift)); if (fx.rot) { const h = fx.pivot || 18; ctx.translate(0, -h); ctx.rotate(fx.rot); ctx.translate(0, h); }
    if (fx.squash) ctx.scale(1 + fx.squash, 1 - fx.squash); if (fx.sx) ctx.scale(fx.sx, fx.sy);
    if (fx.swim) { ctx.drawImage(spr, 0, 0, 160, SPY - 19, -SPX, 13 - SPY + Math.round(Math.sin(performance.now() / 260)), 160, SPY - 19); ctx.fillStyle = 'rgba(200,235,255,.8)'; ctx.fillRect(-9, -7, 18, 1); ctx.fillRect(-13, -5, 26, 1); } else ctx.drawImage(spr, -SPX, -SPY); ctx.restore();
  }
  // ----- a pirate in pieces (Bara Bara no Mi). B comes from BARA: which parts are cut, and where they are -----
  const over = document.createElement('canvas'); over.width = VW; over.height = VH; const ov = over.getContext('2d'); ov.imageSmoothingEnabled = false; let overUsed = false, camX = 0, camY = 0;
  // drawing over everybody (the overlay is laid on top of the island at the end), in island coordinates
  const inked = (fn) => { const g = PX.pen(ctx); fn(g); g.flush(); }; // the same for the island itself: what fn paints goes through a pen
  const aloft = (fn) => { const g = PX.pen(ov); overUsed = true; g.save(); g.translate(-camX, -camY); fn(g); g.flush(); g.restore(); };
  function drawParts(p, s, B, o, fx = {}) {
    // a cut shows only while the part is really away from its place
    const hm = p.hm, I0 = hm ? B.items(hm) : null, cut = {}; for (const n in B.cut) { const v = I0 && I0[n]; if (!I0 || !v || v.img || Math.hypot(v.x - hm[n].x, v.y, v.z - hm[n].z) > 2.6) cut[n] = 1; }
    const Q = PX.parts(s, { ...o, cut }, 0), S = Q.big, H = {}, by = {}; for (const q of Q.list) { by[q.n] = q; H[q.n] = { x: (q.at[0] - 24) * S * (Q.flip ? -1 : 1), y: 0, z: (61 - q.at[1]) * S }; }
    p.hm = H; const I = B.items(H), limbs = Object.values(I).some((v) => v && v.img) ? PX.parts(s, { dir: 1, pose: 'idle', t: 0, limbs: true, cut: B.cut }, 1) : null, L = {}; if (limbs) for (const q of limbs.list) L[q.n] = q;
    const tint = (q) => { if (fx.tint) { q.x.globalCompositeOperation = 'source-atop'; q.x.fillStyle = fx.tint; q.x.fillRect(0, 0, 48, 64); q.x.globalCompositeOperation = 'source-over'; } }; Q.list.forEach(tint); if (limbs) limbs.list.forEach(tint);
    const put = (c, q, v, flip, dx = 0) => { // rotation goes in steps of 15 degrees: the pixels stay clean
      const far = Math.hypot(v.x, v.y) > 30 || v.img, g = far ? ov : ctx; if (far) overUsed = true; g.save(); if (far) g.translate(-camX, -camY); if (fx.alpha != null) g.globalAlpha = fx.alpha;
      g.translate(Math.round(p.x + v.x), Math.round(p.y + v.y - v.z)); if (v.r) g.rotate(Math.round(v.r / 15) * 15 * Math.PI / 180); if (flip === 'y') g.scale(1, -1); else if (flip) g.scale(-1, 1); g.imageSmoothingEnabled = false; g.drawImage(c, Math.round((-q[0] + dx) * S), Math.round(-q[1] * S), 48 * S, 64 * S); g.restore(); };
    ctx.fillStyle = 'rgba(0,0,0,.24)'; for (const n of BARA.ALL) { const v = I[n]; if (v && H[n] && Math.hypot(v.x - H[n].x, v.y) > 5) { ctx.fillRect(Math.round(p.x + v.x - 4), Math.round(p.y + v.y - 1), 8, 3); ctx.fillRect(Math.round(p.x + v.x - 5), Math.round(p.y + v.y), 10, 1); } }
    const keep = {};
    for (const q of Q.list) { const base = q.n.replace('B', ''), v0 = I[base]; if (v0 === null || (v0 && v0.img)) continue; const v = v0 || H[base]; put(q.c, (by[base] || q).at, v, Q.flip); if (H[base]) keep[base] = { x: v.x - H[base].x, y: v.y, z: v.z - H[base].z, r: v.r || 0 }; }
    for (const n of ['legL', 'legR', 'armL', 'armR']) { const v = I[n]; if (!v || !v.img) continue; const arm = v.img === 'arm', sd = n[3], A = L[arm ? n : 'legR'], E = L[arm ? 'hand' + sd : 'footR'], c = Math.cos((v.r || 0) * Math.PI / 180), y = c < -0.01 ? 'y' : 0, tip = E.at;
      if (v.trail) { overUsed = true; ov.save(); ov.translate(-camX, -camY); const ca = Math.cos(v.a), sa = Math.sin(v.a); for (let i = 0; i < 7; i++) { const l = (v.near ? 5 : 13) + i * 5, w = (i % 3 - 1) * 4; ov.fillStyle = i % 2 ? 'rgba(255,255,255,.75)' : 'rgba(255,190,120,.7)'; for (let j = 0; j < 5; j++) ov.fillRect(Math.round(p.x + v.x - ca * (l + j) - sa * w), Math.round(p.y + v.y - v.z - sa * (l + j) + ca * w), 1, 1); } ov.restore(); }
      put(A.c, tip, v, y, -(v.gap || 0)); put(E.c, tip, v, y); for (const k of [n, (arm ? 'hand' : 'foot') + sd]) if (H[k]) keep[k] = { x: v.x - H[k].x, y: v.y, z: v.z - H[k].z, r: 0 }; }
    p.bp = keep; p.bpT = performance.now();
  }
  // whatever cuts an ability short, the parts fly home in a moment
  function rejoin(p) { const k = p.bp ? (performance.now() - p.bpT) / 170 : 1; if (k >= 1) { p.bp = null; return null; } const from = p.bp0 && p.bp0.t === p.bpT ? p.bp0.v : p.bp, f = 1 - BARA.inOut(k); p.bp0 = { t: p.bpT, v: from }; return { cut: BARA.cutAll, items: (H) => Object.fromEntries(Object.keys(H).map((n) => [n, from[n] ? { x: H[n].x + from[n].x * f, y: H[n].y + from[n].y * f, z: H[n].z + from[n].z * f, r: from[n].r * f } : H[n]])) }; }
  // ----- a pirate made of rubber (Gomu Gomu no Mi). make(H) returns the hands, see rubber.js -----
  function drawRubber(p, s, make, o, fx = {}) {
    const Q = PX.parts(s, o, 0), S = Q.big, f = Q.flip ? -1 : 1, W = (q) => ({ x: (q[0] - 24) * S * f, y: 0, z: (61 - q[1]) * S }), by = {}; for (const q of Q.list) by[q.n] = q;
    const H = { R: W(Q.sh.R), L: W(Q.sh.L), hR: W(by.handR ? by.handR.at : Q.sh.R), hL: W(by.handL ? by.handL.at : Q.sh.L), G: W(Q.hip) }, F = make(H); if (!F) return false;
    const K = Q.look, side = o.dir === 1 || o.dir === 3, q = { S, w: Math.max(3, Math.round((K.aw + 1) * S)), skin: fx.tint && p.flash > 0 ? '#ffffff' : p.haki > 0 ? '#2a2030' : K.skin, sleeve: K.sleeve, sleeveLen: K.sleeveLen, tone: PX.shade, flat: side };
    const ca = Math.cos(p.face), bend = F.bend || 0, hip = by.legR ? by.legR.at[1] - 5 : 47, hide = {}; for (const n of ['R', 'L']) if (F[n]) hide['arm' + n] = hide['hand' + n] = 1;
    const lean = (y) => { const k = clamp((hip - y) / 30, 0, 1.3); return bend * k ** 1.5; }; // the body bends row by row: every pixel stays whole
    const shy = (n) => { const l = lean(Q.sh[n][1]); return { x: l * (side ? ca : ca * .5) * S, y: side ? 0 : l * .45 * Math.sin(p.face) * S }; };
    const arm = (n, e, g, a0 = 0, a1 = 1, ghost) => { const Z = ghost ? { ...q, skin: e.jet ? '#ff9a88' : PX.shade(q.skin, .35), out: e.jet ? '#e04a3a' : PX.shade(q.skin, .1) } : q, b = shy(n), P = RUBBER.path([p.x + H[n].x + b.x, p.y - H[n].z + b.y - (F.tall || 0)], [p.x + e.h.x, p.y + e.h.y - e.h.z], e); if (e.giant) { GIANT.limb(g, ghost ? P.slice(P.length >> 1) : P, ghost ? Z : q, q.w, e.w, { bulge: e.bulge }); const E = P[P.length - 1]; if (e.wind) windTrail(g, E, e.a, e.giant); GIANT.hand(g, E[0], E[1], e.a, Z, e.giant); if (e.thumb) { const f = Math.cos(e.a) < 0 ? -1 : 1, x = Math.round(E[0] - f * (e.giant / 2 + 2)), y = Math.round(E[1] - e.giant * .1); g.fillStyle = '#16110d'; g.fillRect(x - 4, y - 3, 9, 6); g.fillStyle = q.skin; g.fillRect(x - 3, y - 2, 7, 4); g.fillStyle = PX.shade(q.skin, -.2); g.fillRect(x - 3, y + 1, 7, 1); } return; } if (!ghost) { RUBBER.limb(g, P, e.thick ? { ...q, thick: e.thick } : q, a0, a1); if (e.coat) { RUBBER.limb(g, P, { ...q, ...BOUND.HAND, sleeveLen: 0 }, 1 - e.coat * .8, 1); RUBBER.hand(g, P[P.length - 1][0], P[P.length - 1][1], e.a, { ...q, ...BOUND.HAND }, e.shape, e.size); return; } } else RUBBER.limb(g, P, Z, .55, 1);
      if (a1 >= 1) { const E = P[P.length - 1]; if (e.fast && !ghost && e.jet) jetTrail(g, E, e.a, e.size, Math.hypot(E[0] - P[0][0], E[1] - P[0][1])); else if (e.fast && !ghost) { const c = Math.cos(e.a), z = Math.sin(e.a); for (let i = 0; i < 6; i++) { const l = 10 + i * 6, w = (i % 3 - 1) * 5; g.fillStyle = i % 2 ? '#ffffff' : '#ffe0a0'; for (let j = 0; j < 7; j++) g.fillRect(Math.round(E[0] - c * (l + j) - z * w), Math.round(E[1] - z * (l + j) + c * w), 1, 1); } } RUBBER.hand(g, E[0], E[1], e.a, Z, e.shape, e.size); } };
    const onTop = (g, fn) => { g.save(); g.translate(-camX, -camY); fn(g); g.restore(); overUsed = true; }, far = (e) => Math.hypot(e.h.x, e.h.y) > 16, up = o.dir === 2;
    if (fx.alpha != null) ctx.globalAlpha = fx.alpha;
    const front = (e) => !e.behind && far(e) && !up && (e.h.x * ca + e.h.y * Math.sin(p.face) > 0); // punches thrown forward pass over the enemies
    ctx.fillStyle = 'rgba(0,0,0,.22)'; for (const n of ['R', 'L']) if (F[n] && far(F[n])) { const w = F[n].giant ? Math.round(F[n].giant * .42) : 5; ctx.fillRect(Math.round(p.x + F[n].h.x - w), Math.round(p.y + F[n].h.y - 1), w * 2, 3); if (w > 7) ctx.fillRect(Math.round(p.x + F[n].h.x - w + 3), Math.round(p.y + F[n].h.y - 2), w * 2 - 6, 5); }
    if (F.ghosts) F.ghosts.forEach((G, i) => { for (const n of ['L', 'R']) if (G[n] && far(G[n])) onTop(ov, (g) => { g.globalAlpha = [.36, .22, .13][i]; arm(n, G[n], g, 0, 1, 1); }); });
    for (const n of ['L', 'R']) { const e = F[n]; if (e && (up || !front(e)) && (up || n === 'L' || e.behind || (far(e) && !front(e)))) arm(n, e, ctx); else if (e && n === 'L' && side) arm(n, e, ctx, 0, .5); }
    for (const part of Q.list) { if (hide[part.n]) continue; if (fx.tint) { part.x.globalCompositeOperation = 'source-atop'; part.x.fillStyle = fx.tint; part.x.fillRect(0, 0, 48, 64); part.x.globalCompositeOperation = 'source-over'; }
      const leg = /leg|foot/.test(part.n), X0 = Math.round(p.x), Y0 = Math.round(p.y); if (leg || (!bend && !F.tall)) { ctx.save(); ctx.translate(X0, Y0); ctx.scale(f, 1); ctx.drawImage(part.c, -24 * S, -61 * S, 48 * S, 64 * S); ctx.restore(); continue; }
      const step = 1; for (let y = 0; y < 64; y += step) { const l = lean(y), dx = Math.round(l * (side ? ca : ca * .5) * S), dy = side ? 0 : Math.round(l * .45 * Math.sin(p.face) * S), tall = F.tall ? Math.round(F.tall * clamp((hip - y) / 14, 0, 1)) : 0; ctx.save(); ctx.translate(X0 + dx, Y0 + dy - tall); ctx.scale(f, 1); ctx.drawImage(part.c, 0, y, 48, step, -24 * S, Math.round((y - 61) * S), 48 * S, Math.ceil(step * S) + (tall || dy ? 1 : 0)); ctx.restore(); } }
    for (const n of ['L', 'R']) { const e = F[n]; if (!e || up) continue; if (front(e)) onTop(ov, (g) => { if (fx.alpha != null) g.globalAlpha = fx.alpha; arm(n, e, g, n === 'L' && side ? .3 : 0, 1); }); else if (n === 'R' && !far(e) && !e.behind) arm(n, e, ctx); else if (n === 'L' && !side && !far(e)) arm(n, e, ctx); }
    ctx.globalAlpha = 1; p.gum = F; return true;
  }
  // without a Gear the body is the small one of everybody, and gumart.js stretches it. A Gear or a finer form still goes through drawRubber
  function drawGum(p, s, make, o, fx, clip, st) {
    if (s.gear || s.form || !window.GUMART) return drawRubber(p, s, make, o, fx); const now = performance.now(); ov.save(); ov.translate(-camX, -camY);
    const F = GUMART.draw(ctx, p, s, make, o, fx, { clip, st, over: () => { overUsed = true; return ov; }, since: (on) => { if (!on) { p.gumOn = 0; return 1; } return (now - (p.gumOn = p.gumOn || now)) / 130; } }); ov.restore(); if (F) p.gum = F; return !!F;
  }
  // air pushed aside by something enormous: curved strokes around it, longer behind
  function windTrail(g, E, a, n) { const c = Math.cos(a), z = Math.sin(a), t = performance.now() / 40; for (let i = 0; i < 7; i++) { const w = (i - 3) * n * .19, s = n * .55 + Math.abs(i - 3) * 3, len = 16 + ((i * 7 + t) % 13); g.fillStyle = i % 2 ? 'rgba(255,255,255,.9)' : 'rgba(225,232,240,.75)'; for (let j = 0; j < len; j++) { const b = w * (1 + j * .012); g.fillRect(Math.round(E[0] - c * (s + j) - z * b), Math.round(E[1] - z * (s + j) + c * b), 1, 1); } } }
  // the red and white wake of a Jet attack: long solid lines that get thinner toward the shoulder
  function jetTrail(g, E, a, size, room = 99) { const c = Math.cos(a), z = Math.sin(a), n = 7; for (let i = 0; i < n; i++) { const w = (i - 3) * (size / 5.5), len = Math.min(room - 8, 46 - Math.abs(i - 3) * 9), gap = 6 + (i % 2) * 5; g.fillStyle = i === 3 ? '#ffffff' : i % 2 ? '#ff7a66' : '#d8382a'; for (let j = 0; j < len; j++) { if (j > len * .6 && j % 3 === 2 || (i === 3 && room < 60)) continue; const x = Math.round(E[0] - c * (gap + j) - z * w), y = Math.round(E[1] - z * (gap + j) + c * w); g.fillRect(x, y, 1, i === 3 || j < len * .4 ? 2 : 1); } } }
  const TWO = new Set(['katana2', 'katana3', 'daggers', 'rifle', 'staff', 'spear', 'greatsword']);
  const HANDY = ['unarmed', 'knuckles', 'katana', 'cutlass', 'pistol', 'slingshot'];
  function rubber(p, s, o, fx, clip, now, S) {
    if (p.state === 'attack' && clip === 'cast:gear3on' && p.t > p.move.wu * .27 && p.t < p.move.wu) s = { ...s, puff: 1 }; const busy = (q) => ({ ...q, weapon: 'unarmed', stow: q.weapon === 'unarmed' || q.weapon === 'knuckles' ? null : q.weapon });
    if (p.state === 'attack' && RUBBER.MOVES[clip]) { const m = p.move, st = { t: p.t, wu: m.wu, act: m.act, rec: m.rec, a: p.face, x: m.x, S }; drawGum(p, /off$/.test(clip) ? s : busy(s), (H) => { const F = RUBBER.frame(clip, st, H); if (F.R && F.R.giant) p.g3h = F.R.h; return F; }, o, fx, clip, st); p.gumT = now; p.gumCut = /off$/.test(clip) || p.gear === 'gear3' ? 0 : 1; return true; }
    if (p.gumCut) { const t = (now - p.gumT) / 1000; if (t < .2 && p.gum) { const last = p.gum; drawGum(p, busy(s), (H) => RUBBER.snap(t, last, H), o, fx, 'snap', { t, wu: 0, act: 0, S }); p.gum = last; return true; } p.gumCut = 0; p.gum = null; }
    if (p.zPad && p.z > .5 && p.fruit === 'gomu') { o = { ...o, pose: p.zv > 0 ? 'guard' : 'hurt' }; ctx.save(); ctx.translate(0, -Math.round(p.z)); drawChar(s, p.x, p.y, o, { ...fx, squash: p.zv > 0 ? -.16 : .06 }); ctx.restore(); return true; }
    if (p.fruit !== 'gomu' || p.swim || p.state === 'dead') { p.gz = 0; return false; }
    p.gz = 0; p.g3h = null; // Gear 3 changes only the blows: between them the pirate is the same as always
    // blows and landings make the body wobble
    if (p.state !== p.gumWas) { if (p.state === 'hurt' || p.state === 'stagger') p.jig = [now, -9]; else if (p.gumWas === 'dodge') p.jig = [now, p.gear ? 3 : 6]; p.gumWas = p.state; }
    if (o.pose !== 'idle' || p.state !== 'move') p.gumStill = now;
    if (p.jig && now - p.jig[0] < 620) { const b = p.jig[1] * RUBBER.spring((now - p.jig[0]) / 1000, 21, 5.5); if (Math.abs(b) > .6 && p.state !== 'dodge') return drawGum(p, s, () => ({ bend: b }), o, fx, '', { t: 0 }); }
    if (p.gear && p.gear !== 'gear3') return false; const w = now - (p.gumStill || (p.gumStill = now)) - 3200; if (w > 0 && HANDY.includes(p.wb.kind)) return drawGum(p, s, (H) => RUBBER.idle(w / 1000, S, H), o, fx, '', { t: 0 });
    return false;
  }
  // ----- Gear 4: the bodies of bound.js (Bounceman) and snake.js (Snakeman). p.bf = which one, p.bz = how complete it is, 0-1 -----
  let SKY5 = []; // where the shadow of a Bajrang Gun is
  const FORM = { bounceman: BOUND, snakeman: SNAKE }, HATS = ['bandana', 'tricorn', 'wide', 'helm'];
  function bounce(p, s, o, fx, clip, now, S) {
    const dt = clamp((now - (p.bzAt || now)) / 1000, 0, .05), atk = p.state === 'attack', on = atk && (/^cast:(bounceman|snakeman)on$/.exec(clip || '') || [])[1], own = (atk && !BOUND.MOVES[clip] && !SNAKE.MOVES[clip]) || p.state === 'useItem' || o.pose === 'aim' || o.pose === 'reload'; p.bzAt = now;
    let hold = 0, early = null; if (on && p.bz > .06 && p.bf !== on && p.t < FORM[on].START) { p.bz *= Math.exp(-dt * 9); hold = 1; } // from one form to the other: first the old body goes away
    else if (on) { p.bf = on; p.bz = FORM[on].inflate(p.t, p.move); if (p.bz <= 0 && JETBODY.on) { p.bz = .02; early = on; } else if (p.bz <= 0) return drawRubber(p, { ...s, weapon: 'unarmed', stow: s.weapon === 'unarmed' || s.weapon === 'knuckles' ? null : s.weapon }, (H) => FORM[on].prep({ t: p.t, S, a: p.face }, H), o, fx); }
    else { const want = FORM[p.gear] ? 1 : 0; if (want && p.bf !== p.gear) { p.bf = p.gear; p.bz = Math.min(p.bz || 0, .3); } p.bz = (p.bz || 0) + (want - (p.bz || 0)) * (1 - Math.exp(-dt * (want ? 9 : p.state === 'dead' ? 7 : 5))); if (!want && p.bz < .06) p.bz = 0; }
    if (!p.bz) return false; p.gumCut = 0; p.gum = null; p.g3h = null; p.gz = 0;
    const k = p.bz, A = early ? SNAKE : FORM[p.bf] || BOUND, snake = A === SNAKE, face = { ...s, gear: p.bf, hatOff: snake && !early }; if (!own) { face.weapon = 'unarmed'; face.stow = s.weapon === 'unarmed' || s.weapon === 'knuckles' ? null : s.weapon; } const armed = p.haki > 0, Q0 = PX.parts(face, own || atk ? { ...o, pose: atk ? 'attack' : o.pose } : { ...o, pose: 'idle' }, 0), f = Q0.flip ? -1 : 1, g = A.geo(k, S, o.dir, (61 - Q0.hip[1]) * S, Q0.sh.R[0] > 24 ? 1 : -1, { slim: 7, avg: 9, broad: 11, heavy: 11 }[s.body] || 9);
    const st = { a: p.face, S, v: p.zv || 0, land: p.landT ?? 9 }; let F, time = snake ? now / 1000 : p.hopT ?? now / 1000, Q = Q0;
    if (early) F = SNAKE.before(early, { ...st, t: p.t }, g); else if (atk && !hold && A.MOVES[clip]) { F = A.frame(clip, { ...st, t: p.t, wu: p.move.wu, act: p.move.act, rec: p.move.rec, x: p.move.x }, g); if (F.restT != null) { p.bmMode = 'idle'; p.bmOn = now; p.bmAt = now - F.restT * 1000; } if (F.puff) Q = PX.parts({ ...face, puff: 1 }, { ...o, pose: 'attack' }, 0); }
    else if (own) { const by = {}; for (const q of Q0.list) by[q.n] = q; const u = o.u || 0, hit = atk && u >= 1 && u < 2, bare = s.weapon === 'unarmed' || s.weapon === 'knuckles'; F = A.stance('idle', snake ? 0 : .31 * BOUND.BEAT, st, g); F.z = 0; F.still = null; F.sq = (snake ? .25 : 0) + (atk ? (u < 1 ? .3 * u : hit ? -.25 : .2 * (3 - u)) : 0); F.tilt = atk ? (u < 1 ? -7 * u : hit ? 13 : 13 * (3 - u)) : 0; for (const n of ['R', 'L']) { const H = by['hand' + n]; if (!H) continue; const x = (H.at[0] - Q0.sh[n][0]) * f * S, y = (H.at[1] - Q0.sh[n][1]) * S; F[n] = { h: { x: g[n].x + x * (snake ? 1.25 : 1.4) + (g.side ? g.c * (snake ? 3 : 9) : Math.sign(g[n].x) * (snake ? 3 : 7)) * g.G, y: n === 'R' ? 2 : 0, z: g.sh - y * 1.15 - 1 }, n: (bare ? g.n * (hit ? 1.25 : 1) : g.n * .8), ...(bare && atk && !hit ? { comp: u < 1 ? .95 * BARA.inOut(u) : .8 * Math.max(0, 1 - Math.abs(u - 2.35) * 2.6), a: g.side ? (g.c > 0 ? 0 : Math.PI) : null } : {}) }; } } // bare fists too: they sink into the arm, leave, and sink again coming home
    else { const mode = p.state === 'dead' ? 'fall' : p.state === 'dodge' ? 'dodge' : p.state === 'hurt' ? 'hurt' : p.state === 'stagger' ? 'stagger' : p.z > 2 ? (p.fall ? 'fall' : 'fly') : o.pose === 'guard' ? 'guard' : o.pose === 'run' ? 'run' : o.pose === 'walk' ? 'walk' : 'idle'; if (mode === 'dodge') { st.back = g.side && Math.sign(p.dodgeX || g.c) !== g.c; time = p.t / p.dodgeTime; } else if (mode === 'hurt' || mode === 'stagger') time = p.t; if (!snake && ['idle', 'fly', 'fall'].includes(mode)) { if (p.bmMode !== mode || now - p.bmOn > 200) { p.bmAt = now; p.bmFrom = now - (p.bmLeft || 0) < 130 && k ? (p.bmRise || 0) / k : 0; } st.from = p.bmFrom; p.bmMode = mode; p.bmOn = now; st.rest = (now - p.bmAt) / 1000; st.z = p.z || 0; st.dead = p.state === 'dead'; } F = A.stance(mode, time, st, g); if (p.state === 'dead') F.tilt = (g.side ? 88 : 40) * Math.min(1, p.t * 2.2);
      const l = p.bh; if (l && now - l.t < 120 && !['dodge'].includes(mode)) for (const n of ['R', 'L']) { const h = F[n].h, a = l[n], q = 1 - Math.exp(-dt * 20); if (a) { h.x = a.x + (h.x - a.x) * q; h.y = a.y + (h.y - a.y) * q; h.z = a.z + (h.z - a.z) * q; } } }
    if (F.R && F.L) p.bh = { t: now, R: { ...F.R.h }, L: { ...F.L.h } }; const jt = p.jolt ? (now - p.jolt) / 1000 : 9; if (jt < .45 && p.state !== 'dead') F.sq += .55 * Math.cos(jt * 24) * Math.exp(-jt * 8); // a hit runs through the balloon
    F.z = (F.z || 0) * k + (p.z || 0); if (F.rise != null) { p.bmRise = F.rise * k; p.bmLeft = now; } else if (p.bmRise && now - p.bmLeft < 130) F.z += p.bmRise * (1 - (now - p.bmLeft) / 130); /* he comes down from his bounce, he does not jump down */ if (!FORM[p.gear] && !on && F.hk == null) F.hk = clamp(k * 1.4 - .4, 0, 1);
    let extra = {}; if (snake) { const lk = s.look, white = s.race === 'lunarian' || s.race === 'seraphim', col = white ? '#f2f0ea' : CC.LOOK.hairColor[lk.hairColor] || '#2a2a2a'; extra = { hairCol: col, steam: SNAKE.scarf, hair: SNAKE.hair({ col, dark: PX.shade(col, -.35), light: PX.shade(col, .3), w: 10, hat: HATS.includes(lk.acc), bald: lk.hair === 'bald', back: o.dir === 2 }, k, now, p), hairUp: k > .5 && ['long', 'wavy', 'ponytail', 'braids', 'wild', 'curly', 'twintail'].includes(lk.hair) }; if (!atk && !F.polys) { const L = SNAKE.recoil(p, now); if (L) F.polys = L; } echoes(p, now, S); }
    BOUND.draw({ ...extra, s: face, o: own || atk ? { ...o, pose: atk ? 'attack' : o.pose } : { ...o, pose: 'idle' }, hatOff: snake && !early, ctx, top: aloft, p, Q, F, g, dir: o.dir, now, armed, look: s.look, race: s.race, gender: s.gender, stripe: s.look.clothHex || CC.LOOK.clothColor[s.look.clothColor] || '#2f4a7a', weapon: own && s.weapon !== 'unarmed' && s.weapon !== 'knuckles', tint: p.flash > 0 ? 'rgba(255,255,255,.8)' : p.state === 'stagger' ? 'rgba(255,160,60,.18)' : p.state === 'dead' ? 'rgba(80,0,0,.3)' : null, alpha: p.state === 'dead' || (p.invuln > 0 && p.state === 'move') ? fx.alpha : null }); if (snake) echoes(p, now, S, 1); return true;
  }
  // afterimages of Snakeman: 5 canvases used over and over, only while it really moves fast
  function echoes(p, now, S, keep) {
    const E = p.ec = p.ec || { i: 0, last: 0, list: Array.from({ length: 5 }, () => { const c = document.createElement('canvas'); c.width = 150; c.height = 130; return { c, x: c.getContext('2d'), t: -1e9 }; }) }, sp = Math.hypot(p.vx || 0, p.vy || 0), fast = p.state === 'dodge' || (p.state === 'move' && p.sprinting && sp > 120);
    if (!keep) { for (const e of E.list) { const q = (now - e.t) / 210; if (q < 0 || q >= 1) continue; ctx.globalAlpha = .5 * (1 - q); ctx.drawImage(e.c, Math.round(e.px / 2) * 2 - 76, Math.round(e.py / 2) * 2 - 106); } ctx.globalAlpha = 1; if (fast) { const v = p.state === 'dodge' ? [p.dodgeX || 0, p.dodgeY || 0] : [p.vx / sp, p.vy / sp]; for (let i = 0; i < 5; i++) { const l = 15 + ((now / 6 + i * 23) % 30), w = ((i * 37) % 30) - 28; const g = JETBODY.on ? JETBODY.cells(ctx) : ctx; g.fillStyle = i % 2 ? '#ffffff' : '#e0405c'; for (let j = 0; j < 11; j += JETBODY.on ? 2 : 1) g.fillRect(Math.round(p.x - v[0] * (l + j) - (Math.abs(v[1]) > .7 ? w + 13 : 0)), Math.round(p.y + (Math.abs(v[1]) > .7 ? -14 : w) - v[1] * (l + j)), 1, 1); } } return; }
    if (!fast || now - E.last < (p.state === 'dodge' ? 34 : 60)) return; E.last = now; const e = E.list[E.i = (E.i + 1) % 5], [b, bx, by] = BOUND.bufs(); e.t = now; e.px = Math.round(p.x); e.py = Math.round(p.y); e.x.globalCompositeOperation = 'source-over'; e.x.clearRect(0, 0, 150, 130); e.x.drawImage(b, 76 - bx, 106 - by); e.x.globalCompositeOperation = 'source-atop'; e.x.fillStyle = 'rgba(168,28,60,.86)'; e.x.fillRect(0, 0, 150, 130);
  }
  // ----- Gear 5 (nika.js). p.nk = how awake the body is (0-1), p.ng = how much of a giant -----
  function nika(p, s, o, fx, clip, now, S) {
    const dt = clamp((now - (p.nAt || now)) / 1000, 0, .05), atk = p.state === 'attack', on = atk && clip === 'cast:gear5on'; p.nAt = now; if (p.swim) { p.nk = p.ng = 0; return false; }
    if (on) p.nk = NIKA.colour(p.t, p.move.wu); else if (p.gear === 'gear5') p.nk = (p.nk || 0) + (1 - (p.nk || 0)) * (1 - Math.exp(-dt * 10)); else if (p.nk > 0) p.nk = Math.max(0, p.nk - dt * (p.state === 'dead' ? 1.2 : 1.5)); if (!on && !p.nk) return false;
    p.ng = (p.ng || 0) + ((p.gig > 0 ? 1 : 0) - (p.ng || 0)) * (1 - Math.exp(-dt * 7)); if (p.ng < .02) p.ng = 0; p.gumCut = 0; p.gum = p.g3h = null; p.gz = p.bz = 0;
    const own = (atk && !NIKA.MOVES[clip]) || p.state === 'useItem' || o.pose === 'aim' || o.pose === 'reload', bare = s.weapon === 'unarmed' || s.weapon === 'knuckles', white = { ...s, look: { ...s.look, ...(p.nk > .5 ? { hairColor: 6, clothHex: '#f4f0f8', trimHex: '#8a46cc' } : {}) }, bk: 1 }; if (!own) { white.weapon = 'unarmed'; white.stow = bare ? null : s.weapon; }
    const Q = PX.parts(white, own || atk ? { ...o, pose: atk ? 'attack' : o.pose } : { ...o, pose: 'idle' }, 0), Q0 = p.nk > .5 ? { ...Q, look: PX.parts({ ...s, weapon: 'unarmed' }, { ...o, pose: 'idle' }, 1).look } : Q, g = NIKA.geo(S, o.dir, s, p.ng), G = g.G, st = { a: p.face, S, v: p.zv || 0, dx: p.dodgeX || 0, hard: p.nHard }; let F;
    if (o.pose === 'run' && p.state === 'move') p.nRun = (p.nRun || 0) + dt; else if (p.state !== 'dodge') p.nRun = 0; if (o.pose !== 'idle' || p.state !== 'move' || p.z > 1) p.nStill = now; st.fresh = p.nRun || 0; st.still = (now - (p.nStill || (p.nStill = now))) / 1000;
    if (atk && NIKA.MOVES[clip]) F = NIKA.frame(clip, { ...st, t: p.t, wu: p.move.wu, act: p.move.act, rec: p.move.rec, x: p.move.x }, g);
    else if (own) { const by = {}; for (const q of Q.list) by[q.n] = q; const u = o.u || 0, hit = atk && u >= 1 && u < 2, f = Q.flip ? -1 : 1, w = atk ? (u < 1 ? u : hit ? 1 : Math.max(0, 3 - u)) : 0, sh = g.leg + g.H * .86; F = NIKA.stance('idle', .4, { ...st, still: 0 }, g); const v = atk ? (u < 1 ? .22 * u : hit ? -.2 : .16 * w) : 0; F.len *= 1 - v; F.wid *= 1 + v; F.sh = g.side ? g.c * (u < 1 ? -5 * u : hit ? 8 : 6 * w) * G : 0; F.ex = hit ? 'laugh' : atk ? 'fierce' : 'joy'; F.wild = w * .7; const reach = bare ? 1.35 : 1.15;
      for (const n of ['R', 'L']) { const H = by['hand' + n]; if (!H) continue; const x = (H.at[0] - Q.sh[n][0]) * f, y = H.at[1] - Q.sh[n][1], far = hit && bare && Math.abs(x) + Math.abs(y - 6) > 7 ? 1 : 0, sx = g.side ? 0 : (n === 'R' ? 1 : -1) * (g.up ? -1 : 1) * g.W * .46; F[n] = { h: { x: sx + (x * reach + far * Math.cos(p.face) * 13) * G, y: n === 'R' ? 2 : 0, z: sh - (y * 1.1 - 1) * G + far * -Math.sin(p.face) * 13 * G }, n: (bare ? (hit ? 17 : 8.5) : 7) * G, ...(bare && far ? { a: p.face, wind: 1 } : {}) }; } }
    else { const mode = p.state === 'dead' ? 'dead' : p.z > .5 ? (p.zv > 15 ? 'jump' : 'fall') : p.state === 'dodge' ? 'dodge' : p.state === 'hurt' ? 'hurt' : p.state === 'stagger' ? 'stagger' : o.pose === 'guard' ? 'guard' : o.pose === 'run' ? 'run' : o.pose === 'walk' ? 'walk' : 'idle'; let t = now / 1000; if (mode === 'dodge') { t = p.t / p.dodgeTime; st.back = g.side && Math.sign(p.dodgeX || g.c) !== g.c; } else if (['hurt', 'stagger', 'dead'].includes(mode)) t = p.t; F = NIKA.stance(mode, t, st, g); const l = p.landT ?? 9; if (l < .42 && mode !== 'dead' && !(p.z > .5)) { const v = .62 * NIKA.spring(l, 21, 7.5); F.len *= 1 - v * .85; F.wid *= 1 + v * .8; F.hd.h *= 1 - v * .4; F.hd.w *= 1 + v * .3; if (F.R) F.R.h.z += 13 * v * G; if (F.L) F.L.h.z += 13 * v * G; } }
    if (p.nk < 1 && p.gear !== 'gear5' && !on) { const v = (1 - p.nk) * .18 * Math.sin(now / 45); F.len *= 1 + v; F.wild = 0; if (p.state !== 'dead') F.ex = 'tired'; }
    NIKA.draw({ ctx, top: aloft, p, Q: { ...Q, look: Q0.look }, F, g, s: { ...s, dead: p.state === 'dead' }, k: p.nk, now, armed: p.haki > 0, weapon: own && !bare, tint: p.flash > 0 ? 'rgba(255,255,255,.8)' : p.state === 'stagger' ? 'rgba(255,160,60,.16)' : null, alpha: clip === 'cast:hybshigan' && m && p.t >= m.wu && p.t < m.wu + .06 ? .01 : p.state === 'dead' ? Math.max(.2, 1 - p.t / CFG.respawnTime) : p.invuln > 0 && p.state === 'move' ? fx.alpha : null });
    if (clip === 'cast:bajrang' && atk) SKY.push({ p, G, skin: Q0.look.skin, st: { t: p.t, wu: p.move.wu, act: p.move.act, rec: p.move.rec, x: p.move.x } }); if (clip === 'cast:molepistol' && atk) { const M = { t: p.t, wu: p.move.wu, a: p.face, x: p.move.x }, sk = Q0.look.skin; ov.save(); ov.translate(-camX, -camY); NIKA.burrow(ov, p, M, S * (1 + .5 * p.ng), p.haki > 0 ? '#241a2c' : sk, now); ov.restore(); overUsed = true; }
    if (clip === 'cast:gumlightning' && atk && p.move.x && p.t > p.move.wu && p.t < p.move.wu + .45) { ov.save(); ov.translate(-camX, -camY); NIKA.chain(ov, p, p.face, p.move.x, p.t - p.move.wu, now); ov.restore(); overUsed = true; }
    return true;
  }
  // the skeletons of the fruits (leopard, tremor): from one stance to the next the bones travel, they do not jump. K = the numbers that are positions; everything else (sides, switches) changes at once
  const BONES = ['h', 'ln', 'R', 'L', 'A', 'B', 'hd'];
  function glide(p, F, key, now, dur = 110) {
    const G = p.gl = p.gl || { at: -1e9 }; if (now - G.at > 200) { G.key = key; G.from = null; } else if (key !== G.key) { G.key = key; G.from = G.out; G.t0 = G.at; G.d = dur; }
    G.at = now; if (G.from) { const t = (now - G.t0) / G.d; if (t >= 1) G.from = null; else { const k = t * t * (3 - 2 * t), q = { ...F }; for (const n of BONES) { const a = G.from[n], b = F[n]; if (typeof a === 'number' && typeof b === 'number') q[n] = a + (b - a) * k; else if (Array.isArray(a) && Array.isArray(b)) q[n] = b.map((v, i) => (typeof v === 'number' && typeof a[i] === 'number' ? a[i] + (v - a[i]) * k : v)); } F = q; } }
    G.out = F; return F;
  }
  // ----- Neko Neko no Mi, human form (neko.js). At rest far from enemies the pirate is drawn as always; as soon as it matters, the skeleton takes over -----
  // The Hybrid Form: every state of the pirate has its own drawing. hf = how much of the leopard is out (0-1), it never jumps
  function hybrid(p, s, o, fx, clip, now, S) {
    const atk = p.state === 'attack', m = p.move, dt = clamp((now - (p.hyA || now)) / 1000, 0, .05), kt = atk && m ? HYB.kOf(clip, m, p.t) : null; p.hyA = now; const goal = kt != null ? kt : p.form === 'hybrid' ? 1 : 0; p.hf = kt != null ? kt : (p.hf || 0) + clamp(goal - (p.hf || 0), -dt * 5, dt * 5); if (p.hf <= 0 && kt == null || p.swim) { p.tail = null; return false; }
    const L = momLv(p), claws = clawOn(p), spd = Math.hypot(p.vx || 0, p.vy || 0), air = p.z > .5, bare = ['unarmed', 'knuckles'].includes(s.weapon), mine = atk && (HYB.MOVES[clip] || /^hyb:/.test(clip || '')), own = !bare && !claws && !HYB.MOVES[clip], king = p === player && p2king(), look = { ...s, form: 'hybrid', hung: p.hf > .5, ...(own ? {} : { weapon: 'unarmed', stow: bare ? null : s.weapon }) }, st = { S, t: p.t, a: p.face }; let F, u = 0, mode = '';
    if (enemies.some((e) => e.alive && e.state !== 'idle' && Math.hypot(e.x - p.x, e.y - p.y) < 200) || p.lock || mine) p.catT = now; const alert = now - (p.catT ?? -1e9) < 2600;
    if (mine) { u = moment(m, p.t); Object.assign(st, { wu: m.wu, act: m.act, rec: m.rec, x: m.x, who: p, own: p === player }); F = glide(p, HYB.frame(clip, u, st), clip, now, 50); if (/^hyb:(air|airx|dive)$/.test(clip) && air) F.fly = 1; }
    else { mode = p.state === 'dead' ? 'dead' : p.state === 'dodge' ? 'dodge' : p.state === 'hurt' ? 'hurt' : p.state === 'stagger' ? 'stagger' : p.state === 'parryWhiff' || p.parryT > 0 ? 'parry' : air ? (p.zv > 0 ? 'jump' : 'fall') : (p.landT ?? 9) < .36 && spd < 150 ? 'land' : o.pose === 'guard' ? 'guard' : ['run', 'walk'].includes(o.pose) ? (spd > 74 ? 'run' : 'walk') : alert || own ? 'alert' : 'idle'; let t = now / 1000;
      if (mode === 'run' && p.hyV < 60) p.hyGo = now; if (p.hyFast && spd < 70 && ['idle', 'alert', 'walk'].includes(mode)) p.hyStop = now; p.hyFast = mode === 'run' && spd > 118; p.hyV = spd; if (now - (p.hyStop ?? -1e9) < 260 && ['idle', 'alert', 'walk'].includes(mode)) mode = 'stop'; if (mode !== p.hyM) { p.hyM = mode; p.hyMt = now; }
      if (mode === 'dodge') { t = p.t / p.dodgeTime; const d = Math.atan2(Math.sin(Math.atan2(p.dodgeY || 0, p.dodgeX || 0) - p.face), Math.cos(Math.atan2(p.dodgeY || 0, p.dodgeX || 0) - p.face)); st.back = Math.abs(d) > 2.2; st.side = !st.back && Math.abs(d) > .8 ? Math.sign(d) : 0; } else if (mode === 'land') t = p.landT; else if (mode === 'stop') t = (now - p.hyStop) / 1000; else if (mode === 'parry') t = (now - p.hyMt) / 1000; else if (['hurt', 'stagger', 'dead'].includes(mode)) t = p.t; else if (mode === 'run' || mode === 'walk') { p.catW = (p.catW || 0) + dt * clamp(spd / (mode === 'run' ? 140 : 60), .6, 1.4) / Math.sqrt(S); t = p.catW; } st.fast = p.sprinting && spd > 105; st.acc = clamp(1 - (now - (p.hyGo ?? -1e9)) / 240, 0, 1); F = glide(p, HYB.stance(mode, t, st), mode, now); if (air || st.back) F.fly = 1; }
    const a = p.face + (F.tn || 0) * Math.PI / 2, dir = dirOf(a), Q = PX.parts(look, { dir, pose: own && atk ? 'attack' : own && ['aim', 'reload', 'guard'].includes(o.pose) ? o.pose : 'idle', t: own ? o.t : 0, clip: own ? o.clip : undefined, u: own ? o.u : undefined }, 0);
    if (own && (atk || ['idle', 'alert', 'guard'].includes(mode))) { const g = (n) => { const h = Q.list.find((q) => q.n === 'hand' + n && q.at), b = Q.sh[n]; if (!h) return; const dx = (h.at[0] - b[0]) * 1.45, dz = 27 - (h.at[1] - b[1]) * 1.35; F[n] = dir === 1 || dir === 3 ? [dx + 5, F[n][1] * .5, Math.max(4, dz)] : [Math.max(6, 16 - Math.abs(dx)), (n === 'R' ? 1 : -1) * (8 + dx * (n === 'R' ? -1 : 1) * .5), Math.max(4, dz)]; }; g('R'); g('L'); if (atk) { const v = o.u ?? 0; F.ln = v < 1 ? 30 - 26 * v : v < 2 ? 46 : 46 - 14 * (v - 2); F.h = [v < 1 ? -4 * v : 7, 10.6]; F.B = [v < 1 ? 7 : 14, -5, 0]; F.A = [-10, 5, 0]; F.cl = .3; } else F.ln = Math.min(F.ln, 30); } // your own style, with the arms of the beast
    // until the fur has come, and again once it has gone, this is simply the pirate, shaking as the change takes hold
    if (p.hf <= .5 && kt != null) { const w = m.wu + m.act + m.rec, q = p.t / w, up = clip === 'cast:hybridon', jit = up && q > .12 && q < .5 ? (Math.floor(p.t * 30) % 2 ? 2 : -2) : 0; drawChar(stowed(s), p.x + jit, p.y - (p.z || 0), { ...o, pose: 'idle' }, fx); overUsed = true; ov.save(); ov.translate(-camX, -camY); HYB.aura(ov, p, m, S, !up); ov.restore(); return true; }
    F.tense = 1; const ghost = p.hf > .9 && (p.state === 'dodge' || (st.fast && !air) || ['cast:hybshigan', 'cast:hybpounce', 'hyb:leapclaw', 'hyb:spin', 'hyb:rush', 'hyb:dash', 'cast:hybbarrage'].includes(clip) || (clip === 'cast:hybsavage' && p.t > m.wu * .6 && p.t < m.wu + .2) || (L > 1 && mine)); HYB.afterimages(ctx, p, now, ghost, L, S, 1);
    const turning = atk && /^cast:leo/.test(clip || ''); if (turning) LEO.burst(ctx, p, m, S, false);
    const R = HYB.draw(ctx, p, F, Q, { dir, a, S, race: s.race, k: p.hf, armed: p.haki > 0, lv: L, now, weapon: own, reach: s.race === 'reach' ? 1.3 : 1, tint: p.flash > 0 ? 'rgba(255,255,255,.75)' : p.state === 'stagger' ? 'rgba(255,160,60,.18)' : p.state === 'dead' ? 'rgba(80,0,0,.25)' : clip === 'cast:hybridon' && u > .99 && m && Math.abs(p.t / (m.wu + m.act + m.rec) - .53) < .035 ? 'rgba(255,240,190,.85)' : null, alpha: p.state === 'dead' ? Math.max(.2, 1 - p.t / CFG.respawnTime) : p.invuln > 0 && p.state === 'move' ? fx.alpha : null }); HYB.afterimages(ctx, p, now, ghost, L, S, 0); if (turning) LEO.burst(ctx, p, m, S, true);
    if (mine) { const ca = Math.cos(p.face), sa = Math.sin(p.face); overUsed = true; ov.save(); ov.translate(-camX, -camY); if (/hybrid/.test(clip)) HYB.aura(ov, p, m, S, clip === 'cast:hybridoff'); else HYB.trails(ov, clip, u, st, { X: R.X, Y: R.Y, W: (f, r, z) => [(f * ca - r * sa) * S, ((f * sa + r * ca) * .78 - z) * S] }, S, p.haki > 0, L, king && m.big); ov.restore(); } else if (L > 0 && st.fast && dir !== 2) { ctx.fillStyle = L > 2 ? '#ff7a1a' : '#ffd567'; for (let i = 0; i < 11; i++) ctx.fillRect(Math.round(R.eye[0] - (p.vx / spd) * i * 2), Math.round(R.eye[1] - (p.vy / spd) * i * 2), 2, i < 5 ? 2 : 1); }
    return true;
  }
  // the human form is the pirate's own body with their own movements; the fruit only adds its claws and light over it
  const stowed = (s) => ({ ...s, weapon: 'unarmed', stow: ['unarmed', 'knuckles'].includes(s.weapon) ? null : s.weapon });
  function feline(p, s, o, fx, clip, now, S) {
    if (p.form === 'leopard' && !p.swim && LEO.draw(ctx, p, clip, p.scale || 1, now, p.state === 'dead' ? Math.max(.2, 1 - p.t / CFG.respawnTime) : p.invuln > 0 && p.state === 'move' ? fx.alpha : null, p.flash > 0 ? 'rgba(255,255,255,.75)' : p.state === 'stagger' ? 'rgba(255,160,60,.25)' : null)) return true;
    if (p.form === 'hybrid' || p.form === 'leopard') LEO.load();
    if (p.form === 'hybrid' || p.form === 'leopard' || p.hf > 0 || /hybrid|cast:leo/.test(clip || '')) { if (hybrid(p, s, o, fx, clip, now, S)) return true; }
    const m = p.move; if (p.state !== 'attack' || !(NEKO.MOVES[clip] || /^neko:/.test(clip || '')) || p.swim || p.gear) return false;
    const u = p.t < m.wu ? p.t / m.wu : p.t < m.wu + m.act ? 1 + (p.t - m.wu) / m.act : Math.min(3, 2 + (p.t - m.wu - m.act) / m.rec), st = { S, t: p.t, a: p.face, wu: m.wu, act: m.act, rec: m.rec, x: m.x, who: p }, F = NEKO.frame(clip, u, st);
    // which of the ordinary bare-handed movements this one looks like
    const id = clip.replace(/^(neko|cast):/, ''), flurry = id === 'nekobarrage' && p.t > m.wu && p.t < m.wu + m.act, as = flurry ? 'light' + (Math.floor((p.t - m.wu) / .098) % 2) : /^light\d/.test(id) ? 'light' + (+id[5] % 3) : /heavy|bite|smash|finish/i.test(id) ? 'heavy' : id === 'counter' ? 'counter' : 'dodge', au = flurry ? .7 + ((p.t - m.wu) / .098 % 1) * 1.4 : u;
    const y = p.y - (p.z || 0), lift = (F.z || 0) * S; drawChar(stowed(s), p.x, y - lift, { ...o, pose: 'attack', clip: as, u: au }, fx);
    const ca = Math.cos(p.face), sa = Math.sin(p.face); overUsed = true; ov.save(); ov.translate(-camX, -camY); NEKO.trails(ov, clip, u, st, { X: Math.round(p.x), Y: Math.round(y), W: (f, r, z) => [(f * ca - r * sa) * S, ((f * sa + r * ca) * .78 - z) * S] }, S, p.haki > 0, momLv(p)); ov.restore();
    return true;
  }
  // ----- the Hybrid Form of the Seiryu (dragon.js). hf = how much of the dragon is out (0-1); while it changes, each part has its own moment (DRAGON.partOf) -----
  function wyrm(p, s, o, fx, clip, now, S) {
    const atk = p.state === 'attack', m = p.move, dt = clamp((now - (p.hyA || now)) / 1000, 0, .05), change = atk && m ? DRAGON.partOf(clip, m, p.t) : null; p.hyA = now; p.hf = change ? change.size : (p.hf || 0) + clamp((p.form === 'hybrid' ? 1 : 0) - (p.hf || 0), -dt * 5, dt * 5); if ((p.hf <= 0 && !change) || p.swim) { p.dtail = null; return false; }
    const lv = resLv(p), fer = p === player ? huntLv() : 0, fists = seiOn(p), spd = Math.hypot(p.vx || 0, p.vy || 0), air = p.z > .5, bare = ['unarmed', 'knuckles'].includes(s.weapon), mine = atk && (DRAGON.MOVES[clip] || /^drg:/.test(clip || '')), own = !bare && !fists && !DRAGON.MOVES[clip], hak = p.haki > 0, cam = [camX, camY], tt = now / 1000, look = { ...s, form: 'hybrid', hung: p.hf > .5, ...(own ? {} : { weapon: 'unarmed', stow: bare ? null : s.weapon }) }, st = { S, t: p.t, a: p.face, fer }; let F, u = 0, mode = '';
    if (enemies.some((e) => e.alive && e.state !== 'idle' && Math.hypot(e.x - p.x, e.y - p.y) < 200) || p.lock || mine) p.catT = now; const alert = now - (p.catT ?? -1e9) < 2600, moved = p.dgX == null ? 0 : Math.hypot(p.x - p.dgX, p.y - p.dgY), back = moved > .01 && (p.x - p.dgX) * Math.cos(p.face) + (p.y - p.dgY) * Math.sin(p.face) < -moved * .35 ? -1 : 1; p.dgX = p.x; p.dgY = p.y;
    if (mine) { u = moment(m, p.t); Object.assign(st, { wu: m.wu, act: m.act, rec: m.rec, x: m.x }); F = glide(p, DRAGON.frame(clip, u, st), clip, now, 60); }
    else { mode = p.state === 'dead' ? 'dead' : p.state === 'dodge' ? 'dodge' : p.state === 'hurt' ? 'hurt' : p.state === 'stagger' ? 'stagger' : p.state === 'parryWhiff' || p.parryT > 0 ? 'parry' : air ? (p.zv > 0 ? 'jump' : 'fall') : (p.landT ?? 9) < .46 && spd < 130 ? 'land' : o.pose === 'guard' ? 'guard' : ['run', 'walk'].includes(o.pose) ? (spd > 58 ? 'run' : 'walk') : alert || own ? 'alert' : 'idle'; let t = tt; st.fast = p.sprinting && spd > 100;
      if (p.hyFast && spd < 70 && ['idle', 'alert', 'walk'].includes(mode)) p.hyStop = now; p.hyFast = mode === 'run' && spd > 112; if (now - (p.hyStop ?? -1e9) < 300 && ['idle', 'alert', 'walk'].includes(mode)) mode = 'stop'; if (mode !== p.hyM) { p.hyM = mode; p.hyMt = now; }
      if (mode === 'dodge') { t = p.t / p.dodgeTime; const d = Math.atan2(Math.sin(Math.atan2(p.dodgeY || 0, p.dodgeX || 0) - p.face), Math.cos(Math.atan2(p.dodgeY || 0, p.dodgeX || 0) - p.face)); st.back = Math.abs(d) > 2.2; st.side = !st.back && Math.abs(d) > .8 ? Math.sign(d) : 0; } else if (mode === 'land') t = p.landT; else if (mode === 'stop') t = (now - p.hyStop) / 1000; else if (mode === 'parry') t = (now - p.hyMt) / 1000; else if (['hurt', 'stagger', 'dead'].includes(mode)) t = p.t;
      else if (mode === 'run' || mode === 'walk') { if (moved < 30) p.dgC = (((p.dgC || 0) + back * moved / (DRAGON.LEN(mode === 'walk' ? 'walk' : st.fast ? 'sprint' : 'run') * S)) % 1 + 1) % 1; t = p.dgC || 0; } // the steps follow the ground, so the feet do not slide
      if (p.azFade != null) { mode = 'land'; t = .13; } F = glide(p, DRAGON.stance(mode, t, st), mode, now); if (air) F.fly = 1; }
    // small swings of the shoulders keep the side you are looking at; great turns (tail, twister) really turn the body
    const small = Math.abs(F.tn || 0) < .5, base = o.m && !atk ? [Math.PI / 2, 0, -Math.PI / 2, Math.PI][o.dir] : p.face, d0 = dirOf(base), flat = small && d0 % 2 === 0, a = flat ? [Math.PI / 2, 0, -Math.PI / 2][d0] : (small ? base : p.face) + (F.tn || 0) * Math.PI / 2, dir = flat ? d0 : small ? d0 : dirOf(a); if (flat && F.tn && !F.tw) F = { ...F, tw: clamp(F.tn * 2.4, -1, 1), sw: clamp(F.tn * 6, -3, 3) };
    const Q = PX.parts(look, { dir, pose: own && atk ? 'attack' : own && ['aim', 'reload', 'guard'].includes(o.pose) ? o.pose : 'idle', t: own ? o.t : 0, clip: own ? o.clip : undefined, u: own ? o.u : undefined }, 0);
    if (own && (atk || ['idle', 'alert', 'guard'].includes(mode))) { const g = (n) => { const h = Q.list.find((q) => q.n === 'hand' + n && q.at), b = Q.sh[n]; if (!h) return; const dx = (h.at[0] - b[0]) * 1.5, dz = 26 - (h.at[1] - b[1]) * 1.35; F[n] = dir % 2 ? [dx + 5, F[n][1] * .5, Math.max(4, dz)] : [Math.max(6, 16 - Math.abs(dx)), (n === 'R' ? 1 : -1) * (10 + dx * (n === 'R' ? -1 : 1) * .5), Math.max(4, dz)]; }; g('R'); g('L'); if (atk) { const v = o.u ?? 0; F.ln = v < 1 ? 16 - 18 * v : v < 2 ? 32 : 32 - 14 * (v - 2); F.h = [v < 1 ? -4 * v : 6, 11.6]; F.B = [v < 1 ? 7 : 13, -6, 0]; F.A = [-10, 6, 0]; F.cl = .3; } } // your own style, with the arms of the dragon
    const breath = clip === 'cast:drgbreath' && m, T = m ? p.t - m.wu : 0, fire = breath && T > 0 && m.x ? [Math.max(0, (T - DRAGON.BR.end) * DRG.moves[2].rig.speed), Math.min(m.x[0], T * DRG.moves[2].rig.speed)] : null, blow = (g, q) => { if (fire) DRAGON.flame(g, q[0] + Math.cos(p.face) * 3, q[1], p.face, fire[0], fire[1], tt, S, fire[1] >= m.x[0] - 1); else if (breath && T < 0) DRAGON.mouth(g, q[0] + Math.cos(p.face) * 2 * S, q[1], clamp((p.t / m.wu - .3) / .6, 0, 1), tt, S); }, wind = clip === 'cast:drgtwister' && m && T > -.1, R0 = DRG.moves[1].rig.radius * S;
    if (p.state !== 'dead' && !air && (lv || alert)) SEIRYU.presence(ctx, p.x, p.y, lv, tt, S * 1.25, hak); DRAGON.charge(ctx, p, clip, atk ? m : null, a, S, now, [camX, camY]); DRAGON.fissure(ctx, p, clip, atk ? m : null, S, now, [camX, camY]); if (wind) DRAGON.twist(ctx, p.x, p.y, T + .1, S, cam, hak, R0, DRAGON.TW.end + .1, false);
    
    const ghost = p.hf > .9 && (p.state === 'dodge' || clip === 'drg:dash' || (st.fast && !air && lv > 1)); DRAGON.echoes(ctx, p, now, ghost, lv, S, 1);
    const R = DRAGON.draw(ctx, p, F, Q, { dir, a, S, part: change || DRAGON.PART(p.hf), armed: hak, lv, now, weapon: own, reach: s.race === 'reach' ? 1.25 : 1, tint: p.flash > 0 ? 'rgba(255,255,255,.75)' : p.state === 'stagger' ? 'rgba(255,160,60,.18)' : p.state === 'dead' ? 'rgba(80,0,0,.25)' : clip === 'cast:drgon' && m && Math.abs(p.t / (m.wu + m.act + m.rec) - .76) < .012 ? 'rgba(214,240,255,.85)' : null, alpha: p.azFade != null ? p.azFade : p.state === 'dead' ? Math.max(.2, 1 - p.t / CFG.respawnTime) : p.invuln > 0 && p.state === 'move' ? fx.alpha : null }); DRAGON.echoes(ctx, p, now, ghost, lv, S, 0); p.dgM = [R.mouth[0] - p.x, R.mouth[1] - p.y];
    const ca = Math.cos(p.face), sa = Math.sin(p.face); overUsed = true; ov.save(); ov.translate(-camX, -camY); DRAGON.chargeOver(ov, p, now, [camX, camY]); DRAGON.fissure(ov, p, clip, atk ? m : null, S, now, [camX, camY], 1);
    if (change) DRAGON.aura(ov, p, m, S, clip === 'cast:drgoff', hak); else if (mine) DRAGON.trails(ov, p, clip, u, st, { ...R, W: (f, r, z) => [(f * ca - r * sa) * S, ((f * sa + r * ca) * .78 - z) * S] }, S, hak, fer, now);
    if (wind) DRAGON.twist(ov, p.x, p.y, T + .1, S, cam, hak, R0, DRAGON.TW.end + .1, true); 
    if (clip === 'drg:light4' && p.t < m.wu && R.hands.R) SEIRYU.gather(ov, 'fist', R.hands.R[0], R.hands.R[1], clamp((p.t / m.wu - .3) / .5, 0, 1), tt, S * (.95 + .12 * fer), cam, hak); ov.restore();
    if (fer > 1 && spd > 30 && dir !== 2 && !mine) { ctx.fillStyle = '#bfe6ff'; for (let i = 0; i < 9; i++) ctx.fillRect(Math.round(R.eye[0] - p.vx / spd * i * 2), Math.round(R.eye[1] - p.vy / spd * i * 2), 2, i < 4 ? 2 : 1); }
    return true;
  }
  // ----- the Full Dragon (azure.js). fx = the pictures that belong to the body; what flies away from it lives in AZURE.BL and EFX -----
  const carrier = (p) => (p.ride === 0 && p !== player ? player : mates.get(p.ride));
  const blown = (p) => Math.min(5, Math.round(Math.hypot(p.vx || 0, p.vy || 0) / 32)); // how far a coat flies behind
  const hairHex = (s) => (s.race === 'lunarian' || s.race === 'seraphim' ? '#f2f0ea' : CC.LOOK.hairColor[(s.look || {}).hairColor] || '#2a2a2a'); // the mane
  function seiryu(p, s, o, fx, clip, now, S) {
    const atk = p.state === 'attack', m = p.move, tt = now / 1000, hak = p.haki > 0, lv = resLv(p), X = FUL.fly, spd = Math.hypot(p.vx || 0, p.vy || 0), z = p.z || 0, air = clamp(z / 10, 0, 1), mine = atk && m && (AZURE.MOVES[clip] || /^az:/.test(clip || '')), dt = clamp((now - (p.azN || now)) / 1000, 0, .05), cam = [camX, camY]; p.azN = now; if (p.swim) return false;
    let F, u = 0, key, pic = null; const st = { v: air ? clamp((spd - 20) / (X.fastV - 30), 0, 1) : 0, up: clamp((p.zv || 0) / X.up, -1, 1), brake: p.brake ? 1 : 0, turn: p.turn || 0, air, walk: !air && spd > 8, c: p.azC || 0 };
    for (const [n, k] of [['v', 5], ['up', 6], ['brake', 9]]) { const q = p.azS = p.azS || {}; q[n] = (q[n] || 0) + (st[n] - (q[n] || 0)) * Math.min(1, dt * k); st[n] = q[n]; } if (st.walk) { p.azC = ((p.azC || 0) + dt * spd / 34) % 1; st.c = p.azC; } if (p !== player) { const d = Math.atan2(Math.sin(p.face - (p.fc0 ?? p.face)), Math.cos(p.face - (p.fc0 ?? p.face))); p.turn = (p.turn || 0) + ((dt ? d / dt / 4 : 0) - (p.turn || 0)) * PX.ease(.1); p.fc0 = p.face; }
    const birth = clip === 'cast:azon' || clip === 'cast:azoff' ? AZURE.birth(clip, clamp(p.t / (m.wu + m.act + m.rec), 0, 1)) : null; if (birth && birth.man > 0) { p.azFade = birth.man; const f0 = p.hf; p.hf = 1; const form = p.form; p.form = 'hybrid'; wyrm(p, s, o, fx, null, now, S); p.form = form; p.hf = f0 || 1; p.azFade = null; }
    if (mine) { u = moment(m, p.t); F = AZURE.frame(clip, u, { t: p.t, wu: m.wu, act: m.act, rec: m.rec }); key = clip; pic = { name: clip.replace(/^(az|cast):/, ''), u: birth ? clamp(p.t / (m.wu + m.act + m.rec), 0, 1) : u }; if (/^az:/.test(clip) && !air) { const g = AZURE.stance('idle', tt, st), k = Math.max(0, 1 - Math.abs(u - 1.5) / 1.5); F = { ...F, hc: 15 + (g.hc - 15) * (1 - k), leg: (1 - k) * .9 }; } }
    else { let t = tt; key = p.state === 'dead' ? 'dead' : p.state === 'dodge' ? 'dodge' : p.state === 'hurt' ? 'hurt' : p.state === 'stagger' ? 'stagger' : p.state === 'parryWhiff' || p.parryT > 0 ? 'parry' : !air && (p.landT ?? 9) < .5 ? 'land' : (p.takeT ?? 9) < .45 && p === player ? 'take' : o.pose === 'guard' ? 'guard' : 'live'; if (key !== p.azK) { p.azK = key; p.azKt = now; } if (key === 'dodge') { t = p.t / p.dodgeTime; st.side = Math.sin(Math.atan2(p.dodgeY || 0, p.dodgeX || 0) - p.face) < 0 ? -1 : 1; } else if (key === 'land') t = p.landT; else if (key === 'take') t = p.takeT; else if (key === 'parry') t = (now - p.azKt) / 1000; else if (['hurt', 'stagger', 'dead'].includes(key)) t = p.t; F = AZURE.stance(key === 'live' ? 'idle' : key, t, st); pic = key === 'live' ? { loop: 1, st, sprint: !!p.sprinting, pace: spd / 37 } : key === 'stagger' ? { loop: 1, name: 'stag' } : { name: key === 'dodge' ? 'slipR' : key, u: key === 'guard' ? (now - p.azKt) / 1000 : t }; }
    F = AZURE.live(p, F, key, now, mine ? 90 : 190); const d = Math.atan2(Math.sin(p.face - (p.azA ?? p.face)), Math.cos(p.face - (p.azA ?? p.face))); p.azA = (p.azA ?? p.face) + d * (1 - Math.exp(-dt * (mine ? 16 : 9)));
    if (birth && birth.k <= .01) { p.az = null; p.azF = null; if (clip === 'cast:azon') AZART.prep('azon', p.azA); } const k = birth ? birth.k : 1; if (lv || mine) SEIRYU.presence(ctx, p.x, p.y, lv, tt, S * 2.6, hak); const kf = clip === 'cast:aztatsu' && atk ? AZURE.kaen(p.t, m.wu, m.act, m.rec) : null; if (kf) { AZURE.kaenGround(ctx, p, p.t, m.wu, cam); AZURE.kaenSky(ctx, p, p.t, m.wu, cam); pic = kf.coil ? { name: 'aztatsu', u: kf.coil } : { loop: 1, st, name: 'fast' }; if (kf.T >= AZURE.TA.hit) { p.kaenU = kf.T - AZURE.TA.hit; p.kaenAt = now; } }
    // it goes on burning after the move is over, and cools slowly
    if (p.fire > 0 && !kf) { p.kaenAt = now; p.kaenU = AZURE.TA.hot - .3; } /* as long as the Flame Dragon lasts it burns like this, then cools the same way */ const since = !kf && p.kaenAt ? p.kaenU + (now - p.kaenAt) / 1000 : null, hot = since != null && p.state !== 'dead' ? AZURE.kaenCool(since) : 0; if (since != null && !hot) p.kaenAt = 0;
    const T = m ? p.t - m.wu : 0, beam = clip === 'cast:azboro' && atk && T > 0 && m.x ? [Math.max(0, (T - m.act) * AZURE.BO.speed * 1.4), Math.min(m.x[0], T * AZURE.BO.speed)] : null, shoot = (g) => { const f = p === player ? p.face : p.azA, D = p.az; if (beam && beam[1] > beam[0] && D && D.mouth) AZURE.beam(g, D.mouth, f, beam[0], beam[1], tt, S, beam[1] >= m.x[0] - 1 && m.x[0] < FUL.moves[0].rig.range - 3, cam); }, away = Math.sin(p.azA) < -.45; if (beam && away) shoot(ctx);
    const O = { a: p.azA, S, z: kf ? z + kf.z : z, dx: kf ? -Math.cos(p.azA) * kf.back : 0, flame: kf && kf.k > 0 ? { k: 1, tilt: kf.tilt > 0 ? Math.round(kf.tilt * Math.abs(Math.cos(p.azA))) : kf.tilt, flick: kf.flick, aim: kf.aim } : p.fire > 0 ? { k: 1, tilt: kf && kf.tilt || 0, flick: Math.floor(now / 62) % 3 } : kf && kf.tilt ? { plain: 1, tilt: kf.tilt } : hot > 0 ? { k: hot > .25 ? 1 : 0, blend: hot > .25 ? Math.min(1, (hot - .25) / .75) : 1, tilt: 0, flick: Math.floor(now / 62) % 3 } : null, k, hair: hairHex(s), armed: hak, lv, now, vx: p.vx, vy: p.vy, light: birth ? birth.light : 0, tint: p.flash > 0 ? 'rgba(255,255,255,.7)' : p.state === 'stagger' ? 'rgba(255,160,60,.18)' : p.state === 'dead' ? 'rgba(60,0,10,.25)' : null, alpha: p.state === 'dead' ? Math.max(.15, 1 - p.t / CFG.respawnTime) : p.invuln > 0 && p.state === 'move' ? fx.alpha : null }, R = k > .01 && !(kf && kf.hide) ? AZART.show(ctx, p, pic, O) || AZURE.draw(ctx, p, F, O) : null; /* the drawings; the live body only while they are still on their way */
    overUsed = true; ov.save(); ov.translate(-camX, -camY); if (birth) AZURE.aura(ov, p, clip, clamp(p.t / (m.wu + m.act + m.rec), 0, 1), S, hak); if (R) { AZURE.trails(ov, p, mine ? clip : '', u, { t: p.t, wu: m ? m.wu : 0 }, R, S, now, hak); if (clip === 'cast:azboro' && atk && T < 0) AZURE.charge(ov, R.mouth[0], R.mouth[1], clamp((p.t / m.wu - .22) / .74, 0, 1), tt, S); } if (kf) AZURE.kaenOver(ov, p, p.t, m.wu, R, cam, p === player);
    ov.restore(); if (beam && !away) shoot(ctx); if (R && (lv > 1 || p.sprinting) && !mine && spd > 40) { ctx.fillStyle = lv > 1 ? '#bfeaff' : '#ffd43a'; for (const e of R.eyes) for (let i = 0; i < 14; i++) ctx.fillRect(Math.round(e[0] - p.vx / spd * i * 2.2), Math.round(e[1] - p.vy / spd * i * 2.2), 2, i < 5 ? 2 : 1); } return true;
  }
  // ----- Uo Uo no Mi, Model: Seiryu, normal form (seiryu.js) -----
  function azure(p, s, o, fx, clip, now, S) {
    if (p.form === 'dragon' || p.form === 'hybrid' || (p.tf && p.tf.azure)) AZART.load(); if (p.form === 'dragon' || /^cast:azo/.test(clip || '')) return seiryu(p, s, o, fx, clip, now, S);
    if (p.form === 'hybrid' || p.hf > 0 || /^cast:drgo/.test(clip || '')) { if (wyrm(p, s, o, fx, clip, now, S)) return true; }
    // the normal form is the pirate as anybody else: the ordinary drawing stands, walks and dodges. Here only what belongs to the moves is added, and the fists take over from the weapon while they strike
    p.szLift = 0; if (p.swim || p.gear) return false; const atk = p.state === 'attack', m = p.move, mine = atk && (SEIRYU.MOVES[clip] || /^sei:/.test(clip || '')), airb = p.z > .5, lv = resLv(p), cam = [camX, camY], hak = p.haki > 0, tt = now / 1000; if (mine || p.lock || enemies.some((e) => e.alive && e.state !== 'idle' && Math.hypot(e.x - p.x, e.y - p.y) < 200)) p.catT = now; const alert = now - (p.catT ?? -1e9) < 2600;
    if (p.state !== 'dead' && !airb && (lv || alert)) SEIRYU.presence(ctx, p.x, p.y, lv, tt, S, hak);
    if (!mine) return false;
    if (!['unarmed', 'knuckles'].includes(s.weapon)) { s.stow = s.weapon; s.weapon = 'unarmed'; }
    o.clip = SEI_BODY[clip] || clip;
    // the left click: the claw cuts that go with the swipe, behind him when he strikes away from us
    // Z, Raimei Hakke: one long blade of blue light laid along the road of the dash, from where he set off to past where he stops (the start is remembered here, so a friend's copy has it too)
    if (clip === 'cast:seibagua') { if (p.t < m.wu || !p.szZ || p.szZ.m !== m) p.szZ = { m, x: p.x, y: p.y }; else DRAGON.cut(ctx, p.szZ.x, p.szZ.y - 18 * S, p.x + Math.cos(p.face) * 48 * S, p.y - 18 * S + Math.sin(p.face) * 40 * S, m.x && m.x[0] ? p.t - m.x[1] : 0, S, cam, tt); }
    // X, Kongo Kabura: the swing bursts in black Haki off the fist, behind him when it goes away from us
    if (clip === 'cast:seidemolition' && p.t >= m.wu && p.t - m.wu < .55) { const front = Math.sin(p.face) > -.3; if (front) { overUsed = true; ov.save(); ov.translate(-camX, -camY); } DRAGON.kabura(front ? ov : ctx, p.x, p.y - 19 * S, p.face, p.t - m.wu, S, cam, tt); if (front) ov.restore(); }
    // C, Horai Hakke: a huge leap (the body goes up, renderPirate reads szLift), and he comes down as a bolt out of the sky that spreads over the ground as far as the blow reaches
    if (clip === 'cast:seipressure') { const q = clamp((p.t / m.wu - .2) / .8, 0, 1); p.szLift = q > 0 && q < 1 ? Math.round(Math.sin(Math.PI * q ** 1.3) * 45 * S) * 2 : 0; if (p.t >= m.wu && p.t - m.wu < .62) DRAGON.horai(ctx, p.x, p.y, p.t - m.wu, 88 * S, S, cam, tt); }
    // the right click: slabs of the ground burst up in front of the foot, stand, and sink back
    else if (clip === 'sei:heavy') { const u = p.t - m.wu, down = (u - m.act - m.rec * .35) / (m.rec * .5); if (down < 1) { const front = Math.sin(p.face) > -.3; if (front) { overUsed = true; ov.save(); ov.translate(-camX, -camY); } SEIRYU.rocks(front ? ov : ctx, p.x, p.y, p.face, S, u, Math.max(0, down)); if (front) ov.restore(); } }
    else if (/^sei:(light\d|step|answer)$/.test(clip)) { const big = clip === 'sei:light3' || clip === 'sei:answer', front = Math.sin(p.face) > -.3, g = front ? ov : ctx, hit = (p.t - m.wu) / m.act, gone = (p.t - m.wu - m.act - m.rec * .25) / (m.rec * .5); if (gone < 1) { if (front) { overUsed = true; ov.save(); ov.translate(-camX, -camY); } SEIRYU.claws(g, p.x + Math.cos(p.face) * 20 * S, p.y - 19 * S + Math.sin(p.face) * 15 * S, p.face, (clip === 'sei:light1' ? -1 : 1) * (Math.cos(p.face) < -.1 ? -1 : 1), hit, gone, S * (big ? 1.25 : 1), hak); if (front) ov.restore(); } }
    return false;
  }
  // which of the ordinary body's movements each of these moves is drawn with
  const SEI_BODY = { 'sei:light0': 'cast:seiclawr', 'sei:light1': 'cast:seiclawl', 'sei:light2': 'cast:seiclawr', 'sei:light3': 'cast:seiclaw2', 'sei:heavy': 'cast:seistomp', 'sei:step': 'cast:seiclawr', 'sei:answer': 'cast:seiclaw2', 'cast:seibagua': 'cast:seiraimei', 'cast:seidemolition': 'cast:fist', 'cast:seipressure': 'cast:seihorai' };
  // ----- Gura Gura no Mi, normal form (quake.js) -----
  function tremor(p, s, o, fx, clip, now, S) {
    const atk = p.state === 'attack', m = p.move, mine = atk && (QUAKE.MOVES[clip] || /^quake:/.test(clip || '')), fists = fistOn(p); if (p.swim || p.gear) return false; const spd = Math.hypot(p.vx || 0, p.vy || 0), airb = p.z > .5; if (mine || p.lock || enemies.some((e) => e.alive && e.state !== 'idle' && Math.hypot(e.x - p.x, e.y - p.y) < 200)) p.catT = now; const alert = now - (p.catT ?? -1e9) < 2600;
    if (!mine && ((!fists && !airb) || atk || p.state === 'useItem')) return false; if (!mine && p.state === 'move' && !airb && o.pose === 'idle' && !alert && (p.landT ?? 9) > .5 && !(p.parryT > 0)) return false; // at rest you stand as you always did
    const bare = ['unarmed', 'knuckles'].includes(s.weapon), own = !fists && !mine && !bare, look = own ? s : { ...s, weapon: 'unarmed', stow: bare ? null : s.weapon, iron: s.weapon === 'knuckles' }, st = { S, t: p.t, a: p.face }; let F, u = 0;
    if (mine) { u = moment(m, p.t); Object.assign(st, { wu: m.wu, act: m.act, rec: m.rec, x: m.x }); F = glide(p, QUAKE.frame(clip, u, st), clip, now, 50); if (clip === 'quake:drop' && airb) F.fly = 1; }
    else { const mode = p.state === 'dead' ? 'dead' : p.state === 'dodge' ? 'dodge' : p.state === 'hurt' ? 'hurt' : p.state === 'stagger' ? 'stagger' : p.state === 'parryWhiff' || p.parryT > 0 ? 'parry' : airb ? (p.zv > 0 ? 'jump' : 'fall') : (p.landT ?? 9) < .42 && spd < 130 ? 'land' : o.pose === 'guard' ? 'guard' : ['run', 'walk'].includes(o.pose) ? (spd > 74 ? 'run' : 'walk') : 'alert'; let t = now / 1000; if (mode !== p.qM) { p.qM = mode; p.qMt = now; } if (mode === 'dodge') { t = p.t / p.dodgeTime; const d = Math.atan2(Math.sin(Math.atan2(p.dodgeY || 0, p.dodgeX || 0) - p.face), Math.cos(Math.atan2(p.dodgeY || 0, p.dodgeX || 0) - p.face)); st.back = Math.abs(d) > 2.2; st.side = !st.back && Math.abs(d) > .8 ? Math.sign(d) : 0; } else if (mode === 'land') t = p.landT; else if (mode === 'parry') t = (now - p.qMt) / 1000; else if (['hurt', 'stagger', 'dead'].includes(mode)) t = p.t; else if (mode === 'run' || mode === 'walk') { p.catW = (p.catW || 0) + clamp((now - (p.catA || now)) / 1000, 0, .05) * clamp(spd / (mode === 'run' ? 125 : 60), .6, 1.4) / Math.sqrt(S); t = p.catW; } st.fast = p.sprinting && spd > 100; F = glide(p, QUAKE.stance(mode, t, st), mode, now); if (airb) F.fly = 1; }
    p.catA = now; const a = p.face + (F.tn || 0) * Math.PI / 2, dir = dirOf(a), Q = PX.parts(look, { dir, pose: 'idle', t: 0, trail: blown(p) }, 0), gather = mine && QUAKE.MOVES[clip] && p.t < m.wu ? clamp((p.t / m.wu - .25) / .5, 0, 1) : 0, cam = [camX, camY];
    const R = NEKO.draw(ctx, p, F, Q, { dir, a, S, fist: 1, look: s.look, armed: p.haki > 0, lv: 0, weapon: own, reach: s.race === 'reach' ? 1.35 : 1, tint: p.flash > 0 ? 'rgba(255,255,255,.75)' : p.state === 'stagger' ? 'rgba(255,160,60,.18)' : p.state === 'dead' ? 'rgba(80,0,0,.25)' : null, alpha: p.state === 'dead' ? Math.max(.2, 1 - p.t / CFG.respawnTime) : p.invuln > 0 && p.state === 'move' ? fx.alpha : null });
    if (gather > 0) for (const h of clip === 'cast:quakeslam' ? ['R', 'L'] : ['R']) if (R.hands[h]) QUAKE.aura(ctx, R.X + R.hands[h][0], R.Y + R.hands[h][1], gather, (clip === 'cast:quakeair' ? 13 : clip === 'cast:quakepunch' ? 16 : 11) * S * (1 + .2 * qLv(p)), now / 1000, cam, p.haki > 0);
    else if (qLv(p) > 1 && fists && !mine && p.state === 'move' && R.hands.R && Math.floor(now / 90) % 3 === 0) QUAKE.aura(ctx, R.X + R.hands.R[0], R.Y + R.hands.R[1], .5, 7 * S, now / 1000, cam, p.haki > 0); // full charge: the fist cannot stay still
    return true;
  }
  const SKY = [];
  function pieces(p, s, o, fx, clip, now, S) {
    if (FK.ask(p, 'body', ctx, p, s, o, fx, clip, now, S, KW)) return true;
    if (p.fruit === 'seiryu' && azure(p, s, o, fx, clip, now, S)) return true;
    if (p.fruit === 'gura' && tremor(p, s, o, fx, clip, now, S)) return true;
    if (p.fruit === 'neko' && feline(p, s, o, fx, clip, now, S)) return true;
    if ((p.gear === 'gear5' || p.nk > 0 || clip === 'cast:gear5on') && nika(p, s, o, fx, clip, now, S)) return true;
    if ((FORM[p.gear] || p.bz > 0 || clip === 'cast:bouncemanon' || clip === 'cast:snakemanon') && !p.swim && bounce(p, s, o, fx, clip, now, S)) return true;
    if (rubber(p, s, o, fx, clip, now, S)) return true;
    let B = BARA.view(p, clip, S); if (B) return drawParts(p, s, B, o, fx), true;
    if (p.bp) { const T = p.bpT; B = rejoin(p); if (B) { drawParts(p, s, B, o, fx); p.bpT = T; return true; } }
    if (p.fruit !== 'bara' || p.swim) return false;
    if (o.pose !== 'idle') p.stillAt = now; B = o.pose === 'run' && p.state === 'move' ? BARA.run(now / 1000, S) : o.pose === 'idle' && p.state === 'move' && now - (p.stillAt || (p.stillAt = now)) > 2600 ? BARA.idle((now - p.stillAt - 2600) / 1000, S) : null;
    if (!B) return false; drawParts(p, s, B, o, fx); p.bp = null; return true;
  }
  // red afterimages: each one is a copy of the exact frame the pirate was in, on one of 6 canvases that are used over and over
  function ghosts(p, s, o, now, spd) {
    const G = p.gh = p.gh || { list: Array.from({ length: 6 }, () => { const c = document.createElement('canvas'); c.width = 96; c.height = 108; return { c, x: c.getContext('2d'), t: -1e9 }; }), i: 0, last: 0 }, fast = !!o.force || p.state === 'dodge' || (spd > 105 && p.state === 'move');
    for (const g of G.list) { const k = (now - g.t) / 230; if (k >= 1 || k < 0) continue; ctx.globalAlpha = .62 * (1 - k); ctx.drawImage(g.c, g.px - 48, g.py - 101); } ctx.globalAlpha = 1;
    if (fast && now - G.last > (p.state === 'dodge' || o.force ? 34 : 62)) { G.last = now; const g = G.list[G.i = (G.i + 1) % 6]; g.t = now; g.px = Math.round(p.x); g.py = Math.round(p.y); g.x.globalCompositeOperation = 'source-over'; g.x.clearRect(0, 0, 96, 108); PX.draw(g.x, s, { ...o, x: 24, y: 40 }); g.x.globalCompositeOperation = 'source-atop'; g.x.fillStyle = o.tint || 'rgba(240,52,36,.84)'; g.x.fillRect(0, 0, 96, 108); }
    if (fast && p.state !== 'attack') { const v = p.state === 'dodge' ? [p.dodgeX || 0, p.dodgeY || 0] : [p.vx / spd, p.vy / spd]; for (let i = 0; i < 5; i++) { const l = 13 + ((now / 7 + i * 23) % 26), w = ((i * 37) % 30) - 26; ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.75)' : 'rgba(255,120,100,.8)'; for (let j = 0; j < 9; j++) ctx.fillRect(Math.round(p.x - v[0] * (l + j) - (Math.abs(v[1]) > .7 ? w + 11 : 0)), Math.round(p.y + (Math.abs(v[1]) > .7 ? -14 : w - 2) - v[1] * (l + j)), 1, 1); } } // speed lines follow the real direction
  }
  // how a body really moves on the screen, whoever moves it (your keys, the line of a friend, an enemy): speed, phase of the stride, the push of starting and stopping, and the side it shows
  const MO = new WeakMap();
  function motion(b, now, face, scale = 1, hold = false, at = b) {
    let M = MO.get(b); if (!M || now - M.now > 400) MO.set(b, M = { now, x: at.x, y: at.y, v: 0, slow: 0, c: M ? M.c : 0, lean: 0, dir: dirOf(face), turnT: -1e9, via: 0, mem: M ? M.mem : {} }); if (now === M.now) return M;
    const dt = Math.min(.1, (now - M.now) / 1000), dx = at.x - M.x, dy = at.y - M.y, d = Math.hypot(dx, dy); M.now = now; M.x = at.x; M.y = at.y;
    if (d < 40) { const back = d > .01 && dx * Math.cos(face) + dy * Math.sin(face) < -d * .35 ? -1 : 1; M.v += (d / dt - M.v) * (1 - Math.exp(-dt * 16)); M.slow += (M.v - M.slow) * (1 - Math.exp(-dt * 5.5)); if (M.v < 1) M.v = 0; M.lean = clamp((M.v - M.slow) * .06 * back, -3, 3); M.c = (M.c + back * d / (ANIMS.CYCLE(M.v) * scale) + 1) % 1; }
    // the side it shows: at the edge between two sides it does not flicker, and a turn to the opposite side passes through the one between
    const want = dirOf(face), W = [Math.PI / 2, 0, -Math.PI / 2, Math.PI][M.dir], off = Math.abs(Math.atan2(Math.sin(face - W), Math.cos(face - W)));
    if (want !== M.dir && (hold || off > .92)) { if (!hold && (want + 2) % 4 === M.dir) { M.via = want % 2 ? (Math.sin(face) < -.2 ? 2 : 0) : Math.cos(face) < 0 ? 3 : 1; M.turnT = now; } M.dir = want; }
    M.show = !hold && now - M.turnT < 60 ? M.via : M.dir; return M;
  }
  // moment of a move for anims.js: 0-1 wind-up, 1-2 active, 2-3 recovery
  const moment = (m, t) => (t < m.wu ? t / m.wu : t < m.wu + m.act ? 1 + (t - m.wu) / m.act : Math.min(3, 2 + (t - m.wu - m.act) / m.rec));
  function renderPirate(p, look, now) {
    if (p.unseen > performance.now()) return; // gone from here for an instant (a weapon's teleport)
    if (p.ride != null) { const c = carrier(p); if (c && c.az && c.az.ride && c.form === 'dragon') { drawChar({ ...look, weapon: 'unarmed', stow: ['unarmed', 'knuckles'].includes(p.wb.kind) ? null : p.wb.kind, form: null }, c.az.ride[0], c.az.ride[1] + 7, { dir: dirOf(c.face), pose: 'guard', t: now }, {}); return; } }
    const s = { ...look, weapon: p.wb.kind, blades: p.wb.blades, flame: p.flame, form: p.form, shook: p === player && ST.wear.rattle && now - TREASUREUI.shook < 260 }, big = look.race === 'titan' ? 1.4 : 1, gun = !!p.wb.prof.ranged, set = ANIMS.setOf(look.style, p.wb.kind);
    const M = motion(p, now, p.face, big, p.state !== 'move'), dir = M.show; s.nr = dir === 3 ? 1 : 0; let pose = 'idle', t = now, fx = {}, clip, u, roll = 0;
    const spd = Math.hypot(p.vx, p.vy), still = () => (p.blocking ? 'guard' : p.sprinting && spd > 60 ? 'run' : spd > 8 ? 'walk' : gun && p.reload > 0.05 ? 'reload' : gun && (p.lock || p.aim) ? 'aim' : 'idle');
    if (p.state === 'move' || p.state === 'useItem' || p.state === 'dodgeRec') { pose = still(); t = pose === 'walk' || pose === 'run' ? p.walkT * (pose === 'run' ? 7 : 6) / Math.sqrt(big) * (p.gear && p.gear !== 'gear3' ? 1.15 : 1) : now; }
    if (p.state === 'attack') { pose = 'attack'; clip = p.move.clip; u = moment(p.move, p.t); if (clip === 'cast:baraescape') { pose = 'walk'; t = p.t * 1500; } }
    if (p.state === 'parryWhiff') { pose = 'guard'; fx.tint = 'rgba(120,120,160,.25)'; }
    if (p.state === 'dodge') { const k = Math.min(1, p.t / p.dodgeTime); pose = 'run'; t = p.t * 1000 * 2.4; if (set.dash && !FORM[p.gear]) { fx.alpha = 0.8; fx.squash = .1 * Math.sin(k * Math.PI); for (let i = 3; i > 0; i--) drawChar(s, p.x - (p.dodgeX || 0) * i * 9, p.y - (p.dodgeY || 0) * i * 9, { dir, pose, t }, { alpha: 0.14 * (4 - i) }); } else { roll = 1; const q = clamp((k - .06) / .8, 0, 1), e = q * q * (3 - 2 * q); fx.rot = (p.dodgeX >= 0 ? 1 : -1) * e * Math.PI * 2; fx.squash = .14 * Math.sin(k * Math.PI); fx.pivot = 14 * big; fx.lift = 1.6 * Math.sin(k * Math.PI); } }
    if (p.state === 'hurt' || p.state === 'stagger') { pose = 'hurt'; t = p.t * 1000; fx.tint = p.flash > 0 ? 'rgba(255,255,255,.8)' : p.state === 'stagger' ? 'rgba(255,160,60,.18)' : null; }
    if (p.state === 'dead') { pose = 'hurt'; t = 0; { const q = Math.min(1, p.t / .42), b = p.t > .42 ? Math.max(0, 1 - (p.t - .42) / .22) : 0; fx.rot = (q * q - .09 * Math.sin(b * Math.PI) * b) * Math.PI / 2; } fx.alpha = Math.max(0.2, 1 - p.t / CFG.respawnTime); fx.tint = 'rgba(80,0,0,.3)'; }
    if (p.buffs && p.buffs.split) { fx.alpha = 0.75; }
    if (p.invuln > 0 && p.state === 'move' && Math.floor(now / 60) % 2) fx.alpha = 0.55;
    if (p.flash > 0 && !fx.tint) fx.tint = 'rgba(255,255,255,.7)'; if (p.haki > 0 && !fx.tint) fx.tint = 'rgba(20,8,50,.38)';
    if (p.swim) fx.swim = true;
    if (window.ARMS && ARMS.gone(p)) fx.alpha = .001; // running too fast to be seen (arms.js)
    if (window.ARMS) ARMS.dress(p, s); // Takeru in its black coating (arms.js)
    // the Gear comes and goes little by little: skin, face and posture follow gk (0-1)
    { const on = clip === 'cast:gear2on' && u < 1 ? u * .74 : p.gear === 'gear2' ? 1 : 0; p.gk = (p.gk || 0) + (on - (p.gk || 0)) * PX.ease(.22); if (p.gk > .06 && p.state !== 'dead') { s.gear = 'gear2'; s.gk = p.gk; } else if (p.state === 'dead') p.gk = 0; }
    if (p.gear === 'gear2') { if (p.state === 'dodge') { s.low = 1; fx.rot = 0; fx.squash = 0; fx.alpha = null; pose = 'run'; } if (!(['move', 'dodge', 'dodgeRec'].includes(p.state) && p.gk > .9)) ghosts(p, s, { dir, pose, t, clip, u, m: M }, now, spd); } else if (window.ARMS && ARMS.rush(p)) ghosts(p, s, { dir, pose, t, clip, u, m: M, force: 1, tint: 'rgba(90,150,210,.8)' }, now, spd); else p.gh = null;
    if (p.state === 'attack') trail(p, 0); // cuts going up are drawn behind, cuts toward the camera in front
    if (p.state === 'dead' && p.fruit === 'bara') fx.rot = 0;
    const o = { dir, pose, t, clip, u, m: M, mem: M.mem, now };
    if (p.state === 'attack' && (clip === 'cast:gear2on' || clip === 'cast:gear2off')) { const s0 = { ...s, gear: null, weapon: 'unarmed', stow: ['unarmed', 'knuckles'].includes(s.weapon) ? null : s.weapon }, on = clip === 'cast:gear2on', gp = () => ({ ...PX.parts(on && p.t < p.move.wu ? { ...s0 } : { ...s0, gear: 'gear2', gk: 1 }, { dir: on && p.t < p.move.wu * .98 && dir === 0 && p.t > p.move.wu * .09 && JET.sprite(s) ? 2 : dir, pose: 'idle', t: now }, 0), skin: PX.parts(s0, { dir, pose: 'idle', t: 0 }, 1).look.skin }); inked((g) => JET.turn(g, s0, { X: Math.round(p.x), Y: Math.round(p.y), dir, t: p.t, T: p.move, off: !on, scale: big, parts: gp })); p.jetIdle = p.gumStill = now; p.gumCut = 0; p.gum = null; return; } // second detail: into the Gear and out
    // Snakeman moves with the steps, the brake and the dash of Gear 2, painted in his own body (SNAKEART.pose); his scarf of steam follows him, and is gone while he is too fast to be seen
    const coil = JETBODY.on && p.gear === 'snakeman' && p.bf === 'snakeman' && p.bz > .96 && !p.swim && !p.blocking && !(p.z > .5) && ['move', 'dodge', 'dodgeRec'].includes(p.state), jt = coil || (p.gear === 'gear2' && p.gk > .9);
    if (coil) { fx.alpha = p.invuln > 0 && p.state === 'move' ? fx.alpha : null; fx.tint = p.flash > 0 ? 'rgba(255,255,255,.8)' : null; } const wrap = () => { if (!coil) return; p.bzAt = now; const k = p.state === 'dodge' ? p.t / p.dodgeTime : 1; if (k < .13 || k > .68) inked((g) => SNAKE.scarf(JETBODY.cells(g), p, 28 * big, big, false, 1, now)); };
    const free = ['unarmed', 'knuckles'].includes(s.weapon), sj = coil ? { ...s, gear: null, hatOff: true, snake: p.haki > 0 ? 2 : 1, weapon: 'unarmed', stow: free ? null : s.weapon } : p.gear === 'gear2' && !free ? { ...s, weapon: 'unarmed', stow: s.weapon } : s; // to move in Gear 2 both hands are free: the weapon waits on the back
    // Gear 2, the new 2D drawings (jet.js). First detail: standing, with bare hands
    if (jt && p.state === 'move' && ['idle', 'walk', 'run'].includes(o.pose) && M.v < 6 && !(p.jet && now - (p.jet.quick ?? -1e9) < 260) && !(p.z > .5) && (p.landT ?? 9) > .16) { wrap(); const s0 = { ...sj, gear: null }, gp = () => ({ ...PX.parts(sj, { dir, pose: 'idle', t: now }, 0), skin: PX.parts(s0, { dir, pose: 'idle', t: 0 }, 1).look.skin }); inked((g) => JET.stand(g, sj, { X: Math.round(p.x), Y: Math.round(p.y), dir, now, scale: big, tint: fx.tint, alpha: fx.alpha, parts: gp })); p.jetIdle = p.gumStill = now; return; }
    const jetTop = () => { const J = p.jet; if (J && ((J.shot && J.shot.length) || (J.gat && J.gat.length))) aloft((g) => { JET.shots(g, J, now); JET.rain(g, J, now); }); }; // what lives over the enemies
    // Gear 3 (grand.js): the transformation, the Elephant Gun, the Grizzly Magnum, Red Roc
    if (p.g3 && p.g3.hit) { inked((g) => { GRAND.hits(g, p.g3, now, 1, INKED); if (dir === 2) GRAND.hits(g, p.g3, now, 0, INKED); }); if (dir !== 2) aloft((g) => GRAND.hits(g, p.g3, now, 0, INKED)); }
    if (p.state === 'attack' && (clip === 'cast:gear3on' || clip === 'cast:gear3off' || clip === 'cast:elephantgun' || clip === 'cast:redroc' || clip === 'cast:grizzlymagnum')) { const s0 = { ...s, gear: null, weapon: 'unarmed', stow: ['unarmed', 'knuckles'].includes(s.weapon) ? null : s.weapon }, base = PX.parts(s0, { dir, pose: 'idle', t: 0 }, 1).look.skin, gp = (puff) => () => ({ ...PX.parts(puff ? { ...s0, puff: 1 } : s0, { dir, pose: 'idle', t: 0 }, 0), skin: base }), J = p.g3 = p.g3 || {}, O = { X: Math.round(p.x), Y: Math.round(p.y), dir, now, a: p.face, t: p.t, m: p.move, scale: big, tones: JET.tones(base), parts: gp, tint: fx.tint, alpha: fx.alpha, mem: J, on: clip !== 'cast:gear3off', top: aloft, ink: INKED }; inked((g) => GRAND[clip === 'cast:elephantgun' || clip === 'cast:redroc' ? 'gun' : clip === 'cast:grizzlymagnum' ? 'grizzly' : 'turn'](g, s0, O)); p.gumStill = now; p.gumCut = 0; p.gum = null; return; }
    // the punches of Gear 2 (bare hands): own drawings, the numbers stay those of the fighting style
    if (p.state === 'attack' && p.gear === 'gear2' && p.gk > .9 && !(p.z > .5) && ['unarmed', 'knuckles'].includes(p.wb.kind) && /^(light\d|dodge|counter|heavy)$/.test(clip || '')) { const J = p.jet = p.jet || {}, s0 = { ...s, gear: null }, base = PX.parts(s0, { dir, pose: 'idle', t: 0 }, 1).look.skin, gp = () => ({ ...PX.parts(s, { dir, pose: 'idle', t: now }, 0), skin: base }); p.move.jetBlow = 1; inked((g) => JET.punch(g, s, { X: Math.round(p.x), Y: Math.round(p.y), dir, now, a: p.face, t: p.t, m: p.move, n: clip[0] === 'l' ? +clip.slice(5) : 1, len: set.light.length, kind: clip === 'heavy' ? 'bell' : clip === 'dodge' ? 'cross' : clip === 'counter' ? 'upper' : null, hit: p === player ? p.hitSet : p.t >= p.move.wu ? p.move.near = p.move.near || new Set(enemies.filter((e) => e.alive && Math.hypot(e.x - p.x, e.y - p.y) < 34 + e.r && Math.cos(Math.atan2(e.y - p.y, e.x - p.x) - p.face) > .6)) : null, scale: big, tint: fx.tint, alpha: fx.alpha, parts: gp, mem: J })); p.jetIdle = p.gumStill = now; jetTop(); return; }
    // Jet Pistol: no arm, only what it leaves
    if (p.state === 'attack' && (clip === 'cast:jetpistol' || clip === 'cast:jetgatling' || clip === 'cast:jetbazooka')) { const J = p.jet = p.jet || {}, s0 = { ...s, weapon: 'unarmed', stow: ['unarmed', 'knuckles'].includes(s.weapon) ? null : s.weapon }, base = PX.parts({ ...s0, gear: null }, { dir, pose: 'idle', t: 0 }, 1).look.skin, gp = () => ({ ...PX.parts(s0, { dir, pose: 'idle', t: now }, 0), skin: base }); inked((g) => JET[clip === 'cast:jetpistol' ? 'pistol' : clip === 'cast:jetgatling' ? 'gatling' : 'bazooka'](g, s0, { G: clip === 'cast:jetbazooka' ? RUBBER.JBAZ : RUBBER.JGAT, X: Math.round(p.x), Y: Math.round(p.y), dir, now, a: p.face, t: p.t, m: p.move, skin: JET.skin(base, .9).map((c) => `rgb(${c})`), scale: big, tint: fx.tint, alpha: fx.alpha, parts: gp, mem: J })); p.jetIdle = p.gumStill = now; p.gumCut = 0; p.gum = null; jetTop(); return; }
    jetTop();
    // fourth detail: the dash, and the slide that ends it
    if (jt && !(p.z > .5)) { const J = p.jet = p.jet || {}, on = p.state === 'dodge'; if (on) { J.dg = 1; J.da = Math.atan2(p.dodgeY || 0, p.dodgeX || 0); J.end = null; } else if (J.dg && J.end == null) J.end = now; const af = J.end == null ? null : (now - J.end) / 1000; if (!on && J.dg && (af > .24 || !['move', 'dodgeRec'].includes(p.state) || p.blocking || (p.state === 'move' && af > .1 && M.v > 74))) J.dg = 0;
      if (J.dg) { wrap(); const s0 = { ...sj, gear: null }, gp = () => ({ ...PX.parts({ ...sj, low: 0 }, { dir, pose: 'idle', t: now }, 0), skin: PX.parts(s0, { dir, pose: 'idle', t: 0 }, 1).look.skin }); inked((g) => JET.dash(g, sj, { X: Math.round(p.x), Y: Math.round(p.y), dir, now, a: J.da, face: p.face, k: on ? Math.min(1, p.t / p.dodgeTime) : 1, after: on ? null : af, scale: big, tint: fx.tint, alpha: null, parts: gp, mem: J })); p.jetIdle = p.gumStill = now; J.quick = null; return; } }
    // third detail: walking, running, braking
    if (jt && p.state === 'move' && !(p.z > .5) && ['walk', 'run', 'idle'].includes(o.pose)) { const J = p.jet = p.jet || {}; if (M.v > 128) J.quick = now; const stop = M.v < 40 && now - (J.quick ?? -1e9) < 260 ? clamp(((J.brk = J.brk && now - J.brk < 200 ? J.brk : now), now - J.brk) / 180, 0, .99) : null; if (stop != null || M.v >= 6) { wrap(); const s0 = { ...sj, gear: null }, gp = () => ({ ...PX.parts(sj, { dir, pose: 'idle', t: now }, 0), skin: PX.parts(s0, { dir, pose: 'idle', t: 0 }, 1).look.skin }), al = Math.hypot(p.vx, p.vy) > 5 ? Math.atan2(p.vy, p.vx) : p.face; inked((g) => JET.move(g, sj, { X: Math.round(p.x), Y: Math.round(p.y), dir, now, c: M.c, v: M.v, a: al, dash: p.sprinting && M.v > 110, stop, scale: big, tint: fx.tint, alpha: fx.alpha, parts: gp, mem: J })); p.jetIdle = p.gumStill = now; return; } }
    if (!pieces(p, s, o, fx, p.move && p.move.clip, now, big)) { // the ordinary body: roll, leap and landing have poses of their own
      const land = p.landT ?? 9; if (roll && (!p.gear || p.gear === 'gear3')) o.pose = p.t / p.dodgeTime > .84 ? 'land' : 'roll'; else if (p.state === 'move' && p.z > .5) o.pose = p.zv > 0 ? 'jump' : 'fall'; else if (p.state === 'move' && ((land < .16 && M.v < 90) || (now - (p.reachT ?? -1e9) < 380 && M.v < 60))) o.pose = 'land'; // also to open a chest or to pick something up: the knees bend, the hands go down
      const cast = p.state === 'attack' && (clip === 'cast:roomon' || clip === 'cast:shambles'); let sR = s; if (cast) { o.dir = M.dir; if (TWO.has(s.weapon)) sR = { ...s, weapon: 'unarmed', stow: s.weapon }; } /* weapons that need both hands wait on the back */ const hold = !cast && roomHold(p, s.weapon); if (hold) o.hold = hold;
      const sk = INKED ? 0 : shApart(p); if (sk > 0) SHAMBLES.pieces(ctx, p.x, p.y, (g) => PX.place(g, PX.paint(sR, o), { x: 56, y: 65 }), sk, 3); else drawChar(sR, p.x, p.y - (p.fruit === 'seiryu' && p.szLift || 0), o, fx);
      if ((cast || hold) && clip !== 'cast:shambles' && !INKED) { const kd = sR.weapon, h = HANDS[kd === 'unarmed' || kd === 'knuckles' ? 'r' : 'l'], f = o.dir === 3 ? -1 : 1; ROOM.gesture(ctx, p, [(h[0] - 24) * big * f + (o.dir & 1 ? 4 * f : Math.sign(h[0] - 24) * 4), (h[1] - 61) * big], now, !!hold, [camX, camY]); }
    }
    if (p.state === 'attack') trail(p, 1);
    if (p.state === 'useItem') { ctx.fillStyle = '#8a3a2a'; ctx.fillRect(Math.round(p.x + 6), Math.round(p.y - 34), 3, 5); ctx.fillStyle = '#e2cf9f'; ctx.fillRect(Math.round(p.x + 6), Math.round(p.y - 36), 3, 2); }
    if (p.state === 'stagger') stars(p.x, p.y - 50, now);
    if (p.poison > 0 && Math.random() < 0.15 * PX.pace) particles.push({ x: p.x + Math.random() * 12 - 6, y: p.y - 20 - Math.random() * 20, vx: 0, vy: -15, life: 0.5, t: 0, c: '#7ac85a' });
    if (p.parryT > 0) { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(p.x + Math.cos(p.face) * 10, p.y - 22, 9, p.face - 1, p.face + 1); ctx.stroke(); }
  }
  // the trail a weapon leaves: exactly the area that hits, so what you see is what lands
  function trail(p, front) {
    const m = p.move, k = (p.t - m.wu) / m.act; if (!m || m.jetBlow || m.fruit || /^(neko|hyb|quake|sei|drg|az):/.test(m.clip) || m.none || m.ranged || (m.clip.startsWith('cast:') && ANIMS.CASTS[m.clip.slice(5)]?.bare) || k < 0 || k > 1.6 || (Math.sin(p.face) > -0.3) !== !!front) return; const own = p === player, set = p.wb.prof;
    const mm = own ? m : { ...m, ...((ANIMS.clipOf(ANIMS.setOf(p.sprite.style, p.wb.kind), m.clip) || {}).mv || {}) }, blunt = ['unarmed', 'knuckles', 'staff'].includes(p.wb.kind), r = mm.radius || mm.range || p.wb.range || set.range, cx = p.x, cy = p.y - 14 * (p.scale || 1);
    const [lo, hi] = mm.radius ? [0, 6.28] : swept({ ...mm, arc: mm.arc || set.arc }, Math.min(1, k), p.face), n = Math.max(1, Math.min(3, p.wb.kind === 'katana3' ? 3 : p.wb.kind === 'katana2' ? 2 : 1)), fade = k > 1 ? Math.max(0, 1 - (k - 1) / 0.6) : 1; if (hi - lo < 0.05) return;
    const col = (i) => (p.haki > 0 ? '#5a3a9a' : p.form === 'leopard' ? '#f0c04a' : p.wb.blades[i] || (blunt ? '#ffe8b0' : ['#f4f8ff', '#cfe0ff', '#ffe9c0'][i]));
    if (!mm.sweep && !mm.radius && (mm.arc || set.arc) < 100) return STRIKE.thrust(ctx, cx, cy, p.face, r * .3, r * Math.min(1, k * 1.6), blunt, col(0), fade);
    const dirn = (mm.sweep || 1) * (Math.cos(p.face) < -0.1 ? -1 : 1); for (let i = 0; i < n; i++) STRIKE.cut(ctx, cx, cy, Math.max(4, r * (1 - i * .17) - 2), p.face + lo, p.face + hi, dirn, blunt, col(i), fade);
  }
  // ----- drawings of the Devil Fruit abilities -----
  const px = (c, x, y, w, h = w) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x - w / 2), Math.round(y - h / 2), Math.round(w), Math.round(h)); };
  const line = (pts, w, c, g = ctx) => { const ctx = g; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.lineWidth = 1; };
  const ell = (x, y, r, c, w, g = ctx) => { const ctx = g; ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.5, r), Math.max(0.5, r * 0.8), 0, 0, 7); if (w) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); ctx.lineWidth = 1; } else { ctx.fillStyle = c; ctx.fill(); } };
  const jag = (x0, y0, x1, y1, n = 6, j = 7) => { const o = [[x0, y0]]; for (let i = 1; i < n; i++) o.push([x0 + (x1 - x0) * i / n + (Math.random() - 0.5) * j * 2, y0 + (y1 - y0) * i / n + (Math.random() - 0.5) * j * 2]); o.push([x1, y1]); return o; };
  const fist = (x, y, c = '#e8b088', z = 1) => { px('#16110d', x, y, 9 * z, 8 * z); px(c, x, y, 7 * z, 6 * z); px('#8a5038', x + 1.5 * z, y - 1 * z, 2 * z, 1); px('#8a5038', x + 1.5 * z, y + 1 * z, 2 * z, 1); };
  function drawZone(z, now) { // on the ground, under everyone
    if (z.t < 0) return; const { x, y, r } = z, f = Math.min(1, z.t * 5, (z.dur - z.t) * 4), a = Math.max(0, f); ctx.save(); ctx.globalAlpha = a;
    if (z.draw) { z.draw(ctx, z, now); ctx.restore(); return; }
    if (z.look === 'rubber') { if (JETBODY.on) { if (z === ZONES.find((q) => q.look === 'rubber' && q.t >= 0)) NIKA.ground(ctx, ZONES.filter((q) => q.look === 'rubber' && q.t >= 0)); } else inked((g) => NIKA.patch(g, z, now)); if (z.pad) { const b = (now / 90) % 12; for (let i = 0; i < 3; i++) { const q = b + i * 7, X = x + Math.cos(z.pad.a) * (q - 8), Y = y + Math.sin(z.pad.a) * (q - 8) * .8; px('#7a3cc0', X, Y, 5, 5); px('#ffd84a', X, Y, 3, 3); } } return; }
    if (z.look === 'klaunch') { ctx.globalAlpha = 1; KONG.launch(ctx, x, y, z.a, z.t, 1); ctx.restore(); return; }
    if (z.look === 'q_web') { QUAKE.web(ctx, z, z.t / z.dur); ctx.restore(); return; }
    if (z.look === 'nk_gash') { ctx.globalAlpha = 1; NEKO.impact(ctx, 'gash', x, y, z.a || 0, z.t / z.dur, r, 0, 0); ctx.restore(); return; }
    if (z.look === 'n_fist') { ctx.globalAlpha = Math.min(1, z.dur - z.t); NIKA.print(ctx, x, y, r); ctx.globalAlpha = 1; return; }
    if (z.look === 'n_foot') { ctx.globalAlpha = Math.min(1, z.dur - z.t); ell(x, y, 20, '#4a7a40'); ell(x, y - 1, 18, '#3c6636'); for (let i = -2; i < 3; i++) px('#4a7a40', x + i * 6, y, 2, 20); ctx.globalAlpha = 1; return; }
    if (z.look === 'ktrench') { KINGGUN.trench(ctx, z); ctx.restore(); return; }
    if (z.look === 'cracks') { ctx.globalAlpha = Math.min(1, (z.dur - z.t) * 1.2); const g = Math.min(1, z.t * 9), W = z.big || 19; if (z.big) { ell(x, y, W * 1.12 * g, '#7a6440'); ell(x, y + 1, W * g, '#3c3020'); ell(x, y + 3, W * .8 * g, '#57462c'); ell(x, y + 5, W * .5 * g, '#6e5a3a'); } else { ell(x, y, 19 * g, '#3c3020'); ell(x, y - 1, 14 * g, '#57462c'); } for (let i = 0; i < 9; i++) px('#6e5a3a', x + Math.cos(i * .7) * W * g, y + Math.sin(i * .7) * W * .74 * g, 5, 3); for (let i = 0; i < 11; i++) { const b = i * .571 + z.sd, l = r * (.4 + .4 * Math.abs(Math.sin(i * 5.3 + z.sd))) * g, k1 = .35 + .1 * Math.sin(i * 3), j = Math.sin(i * 7.7 + z.sd) * .24, p1 = [x + Math.cos(b) * l * k1, y + Math.sin(b) * l * k1 * .75], p2 = [x + Math.cos(b + j) * l, y + Math.sin(b + j) * l * .75]; { const pm = [(p1[0] + p2[0]) / 2 + Math.sin(i * 9 + z.sd) * 6, (p1[1] + p2[1]) / 2 + Math.cos(i * 4 + z.sd) * 4]; line([[x, y], p1], 3, '#3c3020'); line([p1, pm], 2, '#3c3020'); line([pm, p2], 1, '#3c3020'); } if (i % 2) line([p1, [x + Math.cos(b - j * 2) * l * .8, y + Math.sin(b - j * 2) * l * .6]], 1, '#3c3020'); } }
    else if (z.look === 'quicksand') { ell(x, y, r, 'rgba(150,110,40,.75)'); for (let i = 0; i < 5; i++) ell(x, y, r * (((i / 5) - now / 1400) % 1 + 1) % r || 1, 'rgba(230,195,110,.8)', 2); ell(x, y, 8, '#4a3410'); }
    else if (z.look === 'icefield') { ell(x, y, r, 'rgba(190,235,250,.55)'); ell(x, y, r - 3, 'rgba(255,255,255,.7)', 1); for (let i = 0; i < 14; i++) { const b = i * 2.4, q = r * (0.25 + ((i * 37) % 60) / 85); px('#f4fcff', x + Math.cos(b) * q, y + Math.sin(b) * q * 0.8, 3 + i % 3 * 2, 1); } }
    else if (z.look === 'shake') { ell(x, y, r, 'rgba(230,230,245,.16)'); for (let i = 0; i < 9; i++) { const b = i * 0.7; line([[x, y], [x + Math.cos(b) * r * 0.45, y + Math.sin(b) * r * 0.32], [x + Math.cos(b + 0.16) * r * 0.95, y + Math.sin(b + 0.16) * r * 0.74]], 2, 'rgba(20,16,24,.7)'); } ell(x, y, r * ((z.t * 1.7) % 1), 'rgba(255,255,255,.8)', 2); }
    else if (z.look === 'dome') { ell(x, y, r, 'rgba(90,170,230,.13)'); ell(x, y, r, 'rgba(170,225,255,.8)', 2); }
    else if (z.look === 'tornado') ell(x, y, r * 0.8, 'rgba(120,90,40,.35)');
    ctx.restore();
  }
  function drawZoneTop(z, now) {
    if (z.t < 0) return; const { x, y, r } = z, a = Math.max(0, Math.min(1, z.t * 5, (z.dur - z.t) * 4)); ctx.save(); ctx.globalAlpha = a;
    if (z.look === 'tornado') for (let i = 0; i < 15; i++) { const h = i * 5, w = 9 + i * 3.1, sw = Math.sin(now / 90 + i * 0.6) * (2 + i * 0.5); ctx.globalAlpha = a * 0.75; px(i % 2 ? z.c : z.d, x + sw, y - h, w * 2, 4); px('#f4e0a8', x + sw + Math.sin(now / 50 + i * 2) * w * 0.8, y - h, 5, 2); }
    if (z.look === 'dome') { ctx.beginPath(); ctx.ellipse(x, y, r, r * 1.02, 0, Math.PI, 0); ctx.fillStyle = 'rgba(120,190,240,.08)'; ctx.fill(); ctx.strokeStyle = 'rgba(190,235,255,.45)'; ctx.stroke(); ctx.beginPath(); ctx.ellipse(x, y, r * 0.55, r * 1.02, 0, Math.PI, 0); ctx.strokeStyle = 'rgba(190,235,255,.18)'; ctx.stroke(); }
    ctx.restore();
  }
  function drawEfx(q, now) {
    const k = q.t / q.dur, o = 1 - k, { x, y, r } = q, cs = Math.cos(q.a), sn = Math.sin(q.a); ctx.save(); ctx.globalAlpha = Math.min(1, o * 1.6);
    if (q.draw) { q.draw(ctx, q, now); ctx.restore(); return; }
    switch (q.look) {
      // Gear 3 impacts: a jagged comic star, a double pressure ring, thick strokes.
      case 'gpow': { const n = Math.floor(k * 8), big = r > 30; ctx.globalAlpha = 1; if (n < 4) { const m = 14, R0 = r * (n < 1 ? .75 : 1.05 - n * .12); for (const [f, c] of [[1.12, '#16110d'], [1, '#ffd060'], [.72, '#ffffff']]) { ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < m * 2; i++) { const b = i * Math.PI / m + .2, l = R0 * f * (i % 2 ? .52 : 1 - .22 * ((i * 7) % 5) / 5); ctx[i ? 'lineTo' : 'moveTo'](Math.round(x + Math.cos(b) * l), Math.round(y + Math.sin(b) * l * .9)); } ctx.fill(); } } for (let i = 0; i < (big ? 3 : 1); i++) { const d = n * (big ? 9 : 5) - i * 12; if (d < 0) continue; ctx.save(); ctx.translate(Math.round(x + cs * d), Math.round(y + sn * d)); ctx.rotate(q.a); ctx.strokeStyle = i % 2 ? '#e0c890' : '#ffffff'; ctx.lineWidth = Math.max(1, (big ? 5 : 3) - i - n * .4); ctx.beginPath(); ctx.ellipse(0, 0, 7 + d * .16, r * .55 + d * .34, 0, 0, 7); ctx.stroke(); ctx.restore(); } for (let i = 0; i < (big ? 14 : 7); i++) { const b = q.a + (i - (big ? 6.5 : 3)) * (big ? .22 : .36), l = r * .8 + n * (big ? 9 : 5) + (i % 3) * 5, w = Math.max(2, (big ? 14 : 7) - n * 1.5); line([[Math.round(x + Math.cos(b) * l), Math.round(y + Math.sin(b) * l * .88)], [Math.round(x + Math.cos(b) * (l + w)), Math.round(y + Math.sin(b) * (l + w) * .88)]], i % 2 ? 2 : 1, i % 3 ? '#ffffff' : '#ffd060'); } break; }
      // Bounceman: a star of black iron with a crimson and a white heart, rings that run along the blow, splinters. bring = the ring left by a kick in the air
      case 'kblast': KONG.blast(ctx, x, y, q.a, k, r > 1); break;
      case 'korgan': KONG.blast(ctx, x, y, q.a, k, r > 1, .62); break;
      case 'bpow': { const paint = (ctx) => { const K = r > 40, n = Math.floor(k * (K ? 14 : 8)); ctx.globalAlpha = 1; if (n < (K ? 6 : 4)) { const m = K ? 18 : 12, R0 = r * [.8, 1.12, 1, .84, .62, .4][n]; for (const [f, c] of [[1.12, '#16110d'], [1, '#a81c38'], [.8, '#ff93a4'], [.6, '#ffffff']]) { ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < m * 2; i++) { const b = i * Math.PI / m + .13, l = R0 * f * (i % 2 ? .5 : 1 - .3 * ((i * 7) % 5) / 5); ctx[i ? 'lineTo' : 'moveTo'](Math.round(x + Math.cos(b) * l), Math.round(y + Math.sin(b) * l * .88)); } ctx.fill(); } } for (let i = 0; i < (K ? 5 : 3); i++) { const d = n * (K ? 12 : 11) - i * (K ? 17 : 12); if (d < 0) continue; ctx.save(); ctx.translate(Math.round(x + cs * d * .9), Math.round(y + sn * d * .9)); ctx.rotate(q.a); for (const [w, c] of [[3, '#16110d'], [0, i % 2 ? '#e0405c' : '#ffffff']]) { ctx.strokeStyle = c; ctx.lineWidth = Math.max(1, (K ? 6 : 4) - i - n * .3 + w); ctx.beginPath(); ctx.ellipse(0, 0, 6 + d * .16, r * .5 + d * .36, 0, 0, 7); ctx.stroke(); } ctx.restore(); } if (K && n > 0) ell(x, y + 20, 92 * Math.min(1, .3 + n * .11), n > 8 ? 'rgba(255,255,255,.45)' : 'rgba(255,255,255,.85)', n > 6 ? 1 : 3, ctx); for (let i = 0; i < (K ? 22 : 11); i++) { const b = q.a + (i - (K ? 10.5 : 5)) * (K ? .2 : .28), l = r * .7 + n * (K ? 11 : 8) + (i % 4) * 6, w = Math.max(2, (K ? 18 : 10) - n * 1.4); line([[Math.round(x + Math.cos(b) * l), Math.round(y + Math.sin(b) * l * .88)], [Math.round(x + Math.cos(b) * (l + w)), Math.round(y + Math.sin(b) * (l + w) * .88)]], i % 2 ? 2 : 1, ['#ffffff', '#e0405c', '#2a0a14'][i % 3], ctx); } }; JETBODY.on ? JETBODY.hard(ctx, x, y, r > 40 ? 210 : 130, paint) : paint(ctx); break; }
      // Snakeman: scorner = the flash of a sharp turn, sbite = two fangs closing, scobra = the bite of the King Cobra
      case 'q_pane': ctx.globalAlpha = 1; QUAKE.pane(ctx, x, y, q.a, k, r, q.sd, [camX, camY], 0, player.haki > 0 && isQuake()); break;
      case 'q_burst': ctx.globalAlpha = 1; QUAKE.burst(ctx, x, y, q.a, k, r, [camX, camY], player.haki > 0 && isQuake()); break;
      case 'azclaw': case 'aztail': case 'azbite': case 'azcoil': case 'azwrath': case 'azbeam': case 'azblade': case 'azgust': case 'azroar': case 'azland': ctx.globalAlpha = 1; AZURE.impact(ctx, q.look, x, y, q.a, k, r, [camX, camY], q.hak, 0); break;
      case 'dz_dclaw': case 'dz_dfang': case 'dz_dtail': case 'dz_dmaul': case 'dz_dend': case 'dz_dgreat': case 'dz_dbagua': case 'dz_dpass': case 'dz_dlast': case 'dz_dfire': case 'dz_dwall': case 'dz_dburst': ctx.globalAlpha = 1; DRAGON.impact(ctx, q.look.slice(3), x, y, q.a, k, r, [camX, camY], q.hak, q.bg); break;
      case 'sz_knuckle': case 'sz_cross': case 'sz_elbow': case 'sz_thunder': case 'sz_breaker': case 'sz_bagua': case 'sz_crush': case 'sz_hold': case 'sz_rise': ctx.globalAlpha = 1; SEIRYU.impact(ctx, q.look.slice(3), x, y, q.a, k, r, [camX, camY], q.hak, q.bg); break;
      case 'q_ward': ctx.globalAlpha = 1; QUAKE.ward(ctx, x, y, k, [camX, camY]); break;
      case 'q_bits': { ctx.globalAlpha = Math.min(1, (1 - k) * 4); for (let i = 0; i < 11; i++) { const h = (n) => { const v = Math.sin((q.sd + 1) * 31 + i * 17 + n) * 43758.5; return v - Math.floor(v); }, b = q.a + (h(1) - .5) * 2.6, v = 24 + h(2) * 52, z = Math.max(0, (60 + h(3) * 70) * q.t - 190 * q.t * q.t), X = Math.round(x + Math.cos(b) * v * Math.min(q.t, .6)), Y = Math.round(y + Math.sin(b) * v * .7 * Math.min(q.t, .6) - z), l = 3 + Math.floor(h(4) * 6), up = z > 1 ? Math.floor(q.t * 14 + i) % 2 : 0, c = q.wood ? ['#a8743c', '#7a5028'][i % 2] : ['#9a9488', '#6e695f'][i % 2]; ctx.fillStyle = '#1c140e'; ctx.fillRect(X - 1, Y - 1, (up ? 3 : l) + 2, (up ? l : 3) + 2); ctx.fillStyle = c; ctx.fillRect(X, Y, up ? 3 : l, up ? l : 3); } break; }
      case 'nk_king': { ctx.globalAlpha = 1 - k * k; for (let i = 0; i < 7; i++) { let a = i / 7 * 6.28 + 1, X = x, Y = y; const c = i % 2 ? '#e0203a' : '#1a0208'; for (let j = 0; j < 9; j++) { a += Math.sin(i * 7 + j * 3 + Math.floor(k * 8) * 5) * .7; X += Math.cos(a) * r * .15; Y += Math.sin(a) * r * .15; ctx.fillStyle = c; ctx.fillRect(Math.round(X) - 1, Math.round(Y) - 1, 3, 3); ctx.fillStyle = i % 2 ? '#ffd0d8' : '#e0203a'; ctx.fillRect(Math.round(X), Math.round(Y), 1, 1); } } break; }
      case 'nk_hit': case 'nk_cross': case 'nk_bite': ctx.globalAlpha = 1; NEKO.impact(ctx, q.look.slice(3), x, y, q.a, k, r, momLv(), player.haki > 0); break;
      // Gear 5
      case 'n_word': ctx.globalAlpha = 1; NIKA.word(ctx, q.w, x, y - 76 - 10 * k, k, q.c); break;
      case 'n_pow': NIKA.pow(ctx, x, y, r, k, r > 30, now); break;
      case 'n_ring': if (NIKA.blow('n_ring', ctx, x, y, r, k, o, now)) break; for (let i = 0; i < 3; i++) { const R = r * Math.min(1, k * 1.7 - i * .2); if (R > 2) { ctx.globalAlpha = o; ell(x, y, R + 2, '#7a3cc0', 5 - i); ell(x, y, R, i % 2 ? '#ffd84a' : '#ffffff', 3 - i * .7); } } break;
      case 'n_clap': if (NIKA.blow('n_clap', ctx, x, y, r, k, o, now)) break; for (let i = 0; i < 4; i++) { const R = r * (k * 1.5 - i * .16); if (R > 3) { ctx.globalAlpha = o; ctx.strokeStyle = i % 2 ? '#ffd84a' : '#ffffff'; ctx.lineWidth = 4 - i * .7; ctx.beginPath(); for (let a = 0; a <= 40; a++) { const b = a / 40 * 6.2832, l = R * (1 + .08 * Math.sin(b * 12 + k * 30)); ctx[a ? 'lineTo' : 'moveTo'](Math.round(x + Math.cos(b) * l), Math.round(y + Math.sin(b) * l * .85)); } ctx.stroke(); } } NIKA.pow(ctx, x, y, 26, k, 0, now); break;
      case 'n_bolt': if (NIKA.blow('n_bolt', ctx, x, y, r, k, o, now)) break; ctx.globalAlpha = 1; if (k < .8 && !(k > .45 && Math.floor(k * 25) % 2)) NIKA.real(ctx, [[x + 30, y - 330], [x, y - 4]], now, 10 * (1 - k * .5), 4); NIKA.ground0(ctx, x, y - 4, r * 1.1, k, now); break;
      case 'n_quake': if (NIKA.blow('n_quake', ctx, x, y, r, k, o, now)) break; { const e = 1 - (1 - k) ** 2; for (let i = 0; i < 5; i++) { const R = r * (e * 1.25 - i * .13); if (R < 8) continue; ctx.globalAlpha = Math.min(1, o * 1.6); ell(x, y, R + 3, i % 2 ? '#c02744' : '#16110d', 10 - i * 1.4); ell(x, y, R, i % 2 ? '#ffd84a' : '#ffffff', 6 - i); } if (k < .6) for (let i = 0; i < 40; i++) { const b = i * .157, d = r * (.5 + e * (.6 + (i * 7 % 5) * .12)), h = (22 - k * 34) * (1 + (i * 3) % 3 * .4); if (h > 1) { px('#16110d', x + Math.cos(b) * d, y + Math.sin(b) * d * .8 - h / 2, 11, h + 3); px(i % 3 ? '#8a6a3e' : '#c8a870', x + Math.cos(b) * d, y + Math.sin(b) * d * .8 - h / 2, 9, h); } } for (let i = 0; i < 12; i++) { const b = i * .5236 + .2, d = r * .3 + r * .9 * e, z = 90 * Math.sin(Math.min(1, k * 1.3) * Math.PI); NIKA.star(ctx, x + Math.cos(b) * d, y + Math.sin(b) * d * .75 - z * (.5 + (i % 3) * .3), 9 * o + 2, i % 2 ? '#ffd84a' : '#ffffff'); } break; }
      case 'scorner': { const paint = (ctx) => { const n = Math.floor(k * 4); ctx.globalAlpha = 1; for (let i = 0; i < 4; i++) { const b = q.a + Math.PI / 4 + i * Math.PI / 2, l = 4 + n * 3; line([[Math.round(x + Math.cos(b) * l), Math.round(y + Math.sin(b) * l)], [Math.round(x + Math.cos(b) * (l + 5 - n)), Math.round(y + Math.sin(b) * (l + 5 - n))]], n ? 1 : 2, i % 2 ? '#ffffff' : '#e0405c', ctx); } if (!n) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 4, y - 4, 8, 8); } }; JETBODY.on ? JETBODY.hard(ctx, x, y, 24, paint) : paint(ctx); break; }
      case 'scrush': ctx.globalAlpha = 1; JETBODY.hard(ctx, x, y - 20, k * 24 < 2 ? 420 : 200, (g) => SNAKEART.crush(g, x, y, q.a, k)); break;
      case 'srain': ctx.globalAlpha = 1; SNAKEART.rain(ctx, x, y, q.a, q.t); break;
      case 'sjet': ctx.globalAlpha = 1; JETBODY.hard(ctx, x, y, 150, (g) => SNAKEART.jet(g, x, y, q.a, k, r)); break;
      case 'sbite': case 'scobra': { const paint = (ctx) => { const K = r > 40, n = Math.floor(k * (K ? 13 : 7)); ctx.globalAlpha = 1; if (n < (K ? 5 : 3)) for (const [f, c] of [[1.16, '#16110d'], [1, '#c02744'], [.66, '#ffffff']]) { ctx.fillStyle = c; ctx.beginPath(); const R0 = r * [.75, 1.1, .9, .7, .45][n] * f; for (let i = 0; i < 16; i++) { const b = q.a + i * Math.PI / 8, l = i % 2 ? R0 * .34 : R0 * (i % 4 ? .7 : i % 8 ? .55 : 1.25); ctx[i ? 'lineTo' : 'moveTo'](Math.round(x + Math.cos(b) * l), Math.round(y + Math.sin(b) * l)); } ctx.fill(); } const j = r * .75 * Math.max(.1, 1 - n / (K ? 4 : 3)) + (n > 3 ? (n - 3) * 2 : 0), tri = (P, c) => { ctx.fillStyle = c; ctx.beginPath(); P.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](Math.round(a), Math.round(b))); ctx.fill(); }; if (n < (K ? 9 : 5)) for (const s of [-1, 1]) for (const u of [-.34, .34]) { const at2 = (d, w) => [x + cs * (u * r + w) - sn * s * d, y + sn * (u * r + w) + cs * s * d], L = r * .62, W = r * .15; for (const [o, c] of [[2, '#16110d'], [0, '#c02744'], [-1.6, '#ffffff']]) tri([at2(j + L + o, -W - o), at2(j + L + o, W + o), at2(j - o * 1.6, 0)], c); } for (let i = 0; i < (K ? 18 : 8); i++) { const b = q.a + (i - (K ? 8.5 : 3.5)) * (K ? .24 : .36), l = r * .6 + n * (K ? 11 : 7) + (i % 3) * 5, w = Math.max(2, (K ? 16 : 8) - n); line([[Math.round(x + Math.cos(b) * l), Math.round(y + Math.sin(b) * l)], [Math.round(x + Math.cos(b) * (l + w)), Math.round(y + Math.sin(b) * (l + w))]], i % 2 ? 1 : 2, ['#ffffff', '#e0405c', '#2a0a14'][i % 3], ctx); } if (K) for (let i = 0; i < 2; i++) { const d = (n - i * 2) * 9; if (d > 0) ell(x, y + 18, d, i ? '#e0405c' : '#ffffff', 2, ctx); } }; JETBODY.on ? JETBODY.hard(ctx, x, y, Math.min(190, r * 2.6 + 30), paint) : paint(ctx); break; }
      case 'bring': { const paint = (ctx) => { const n = Math.floor(k * 6); ctx.globalAlpha = 1 - k * .6; for (const [w, c] of [[3, '#8a97b4'], [1.5, '#ffffff']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.ellipse(x, y + 2, 6 + n * 3.4, 3 + n * 1.5, 0, 0, 7); ctx.stroke(); } }; JETBODY.on ? JETBODY.hard(ctx, x, y, 40, paint) : paint(ctx); break; }
      // Gear 2 impacts: a white core, red shards thrown forward, thin red rings. big = Jet Pistol and last blow, small = Gatling
      case 'jhit': { const n = Math.floor(k * 6), big = r > 12; ctx.globalAlpha = 1; if (n < 2) { ell(x, y, r * .5 - n * 2, '#ffffff'); px('#ffffff', x, y, r * 1.7 - n * 8, big ? 3 : 2); px('#ffd8d0', x, y, big ? 3 : 2, r * 1.2 - n * 5); } for (let i = 0; i < (big ? 11 : 5); i++) { const a = q.a + (i - (big ? 5 : 2)) * (big ? .3 : .5), l = r * .5 + n * (big ? 6 : 3), w = big ? 8 - n : 3; line([[Math.round(x + Math.cos(a) * l), Math.round(y + Math.sin(a) * l)], [Math.round(x + Math.cos(a) * (l + w)), Math.round(y + Math.sin(a) * (l + w))]], big && i % 2 ? 2 : 1, ['#ff6a58', '#ffffff', '#b02a20'][(i + n) % 3]); } if (big) { ctx.save(); ctx.translate(Math.round(x + cs * n * 3), Math.round(y + sn * n * 3)); ctx.rotate(q.a); ctx.strokeStyle = n % 2 ? '#ff6a58' : '#ffffff'; ctx.lineWidth = n > 3 ? 1 : 2; ctx.beginPath(); ctx.ellipse(0, 0, 3 + n * 1.6, 9 + n * 4, 0, 0, 7); ctx.stroke(); ctx.restore(); } break; }
      case 'jboom': { const n = Math.floor(k * 9); ctx.globalAlpha = 1; if (n < 2) { ell(x, y, 19 - n * 4, '#ffd8d0'); ell(x, y, 12 - n * 3, '#ffffff'); px('#ffffff', x, y, 56 - n * 12, 3); px('#ffffff', x, y, 3, 44 - n * 10); } for (let i = 0; i < 4; i++) { const d = n * 9 - i * 12; if (d < 0) continue; ctx.save(); ctx.translate(Math.round(x + cs * d), Math.round(y + sn * d)); ctx.rotate(q.a); ctx.strokeStyle = ['#ffffff', '#ff6a58', '#ffffff', '#b02a20'][i]; ctx.lineWidth = Math.max(1, 4 - i - n * .3); ctx.beginPath(); ctx.ellipse(0, 0, 5 + d * .15, 19 + d * .34, 0, 0, 7); ctx.stroke(); ctx.restore(); } for (let i = 0; i < 16; i++) { const a = q.a + (i - 7.5) * .14, l = 18 + n * 10 + (i % 4) * 6, w = 11 - n; line([[Math.round(x + Math.cos(a) * l), Math.round(y + Math.sin(a) * l * .85)], [Math.round(x + Math.cos(a) * (l + w)), Math.round(y + Math.sin(a) * (l + w) * .85)]], i % 3 ? 1 : 2, ['#ff6a58', '#ffffff', '#b02a20'][(i + n) % 3]); } break; }
      case 'ghit': ctx.globalAlpha = 1; GUMART.burst(ctx, x, y, q.a, k, r > 12 ? 9 : 6); break; // the blows of rubber without a Gear
      case 'gboom': ctx.globalAlpha = 1; GUMART.burst(ctx, x, y, q.a, k, 13, 1); break;
      case 'bpop': { const n = Math.floor(k * 4); ctx.globalAlpha = 1; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]) px(n < 2 ? '#fff4c8' : '#f0a060', x + a * (4 + n * 3), y + b * (4 + n * 3), n < 3 ? 2 : 1); break; }
      case 'bhit': { const n = Math.floor(k * 4); ctx.globalAlpha = 1; if (n < 2) { px('#fff4c8', x, y, 9 - n * 2); px('#ffffff', x, y, 15 - n * 4, 3); px('#ffffff', x, y, 3, 15 - n * 4); } for (let i = 0; i < 8; i++) { const a = i * .785 + .3, l = 7 + n * 4; px(i % 2 ? '#ffd060' : '#f07a3a', x + Math.cos(a) * l, y + Math.sin(a) * l, n < 3 ? 3 : 2); } break; }
      case 'bboom': { const n = Math.floor(k * 6); ctx.globalAlpha = 1; if (n < 2) { px('#fff4c8', x, y, 18 - n * 6, 14 - n * 6); px('#ffffff', x, y, 40 - n * 10, 3); px('#ffffff', x, y, 3, 32 - n * 10); } for (let i = 0; i < 16; i++) { const a = i * .393, l = 16 + n * 6 + (i % 2) * 7; px(['#ffffff', '#ffd060', '#f07a3a', '#a8301a'][(i + n) % 4], x + Math.cos(a) * l, y + 8 + Math.sin(a) * l * .7, Math.max(2, 5 - n)); } ell(x, y + 14, 12 + n * 7, n % 2 ? '#fff4c8' : '#f07a3a', 2); break; }
      case 'arm': { const l = r * Math.sin(Math.min(1, k * 1.15) * Math.PI) , ex = x + cs * l, ey = y + sn * l; ctx.globalAlpha = 1; line([[x, y], [ex, ey]], 7, '#16110d'); line([[x, y], [ex, ey]], 5, '#e8b088'); line([[x, y - 1], [ex, ey - 1]], 1, '#ffd8b8'); fist(ex, ey, '#e8b088', 1.6); break; }
      case 'fists': { const bx = q.own ? player.x : x, by = q.own ? player.y - 20 : y; for (let i = 0; i < 7; i++) { const s0 = Math.sin(i * 12.9 + Math.floor(q.t * 26) * 7.7), l = r * (0.45 + 0.55 * Math.abs(Math.sin(q.t * 34 + i * 1.7))), a = q.a + s0 * 0.5, ex = bx + Math.cos(a) * l, ey = by + Math.sin(a) * l; ctx.globalAlpha = 0.8; line([[bx, by], [ex, ey]], 3, 'rgba(232,176,136,.55)'); fist(ex, ey, '#e8b088', 1.15); } break; }
      case 'trail': case 'bluetrail': for (let i = 0; i < 14; i++) { const l = (i / 14) * 90 * Math.min(1, k * 3), w = Math.sin(i * 2.3 + now / 60) * 7; px(i % 3 ? q.c : '#ffffff', x + cs * l - sn * w, y - 16 + sn * l + cs * w, q.look === 'trail' ? 4 : 6, q.look === 'trail' ? 2 : 6); } break;
      case 'parts': for (let i = 0; i < 9; i++) { const a = i * 0.7 + k * 5, l = r * Math.sin(k * Math.PI); if (i % 3 === 0) fist(x + Math.cos(a) * l, y - 18 + Math.sin(a) * l * 0.8, '#e8b088', 1.1); else { px('#16110d', x + Math.cos(a) * l, y - 18 + Math.sin(a) * l * 0.8, 9, 7); px(i % 2 ? q.c : q.d, x + Math.cos(a) * l, y - 18 + Math.sin(a) * l * 0.8, 7, 5); } } break;
      case 'freeze': for (let i = 0; i < 8; i++) { const a = q.a - 0.75 + i * 0.21, l = r * (0.5 + (i % 3) * 0.2), h = 22 * Math.min(1, k * 6) * (1 - (i % 3) * 0.2), X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l * 0.85; px('#3a92c0', X, Y - h / 2, 8, h); px('#c8f0ff', X - 1, Y - h / 2 - 1, 4, h); px('#ffffff', X - 1, Y - h, 2, 4); } break;
      case 'icefield': for (let i = 0; i < 22; i++) { const a = i * 0.95, l = Math.min(1, k * 2.4) * r * (0.35 + (i % 5) * 0.15), h = 12 + (i % 4) * 5, X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l * 0.8; px('#3a92c0', X, Y - h / 2, 6, h); px('#d8f6ff', X - 1, Y - h / 2 - 1, 3, h); } break;
      case 'pillar': for (let i = 0; i < 16; i++) { const h = i * 7 * Math.min(1, k * 5), w = (30 - i * 1.1) * (0.7 + o * 0.5), sw = Math.sin(now / 45 + i) * 4; px(q.d, x + sw, y - h, w * 1.5, 8); px(q.c, x + sw, y - h, w * 1.1, 8); px('#ffd36a', x + sw * 1.3, y - h, w * 0.6, 8); if (i < 9) px('#fff4c8', x, y - h, w * 0.25, 8); } ell(x, y, r * Math.min(1, k * 3), '#ff9a3a', 4); break;
      case 'chain': for (let i = 1; i < (q.l || []).length; i++) { const [a, b] = [q.l[i - 1], q.l[i]], p0 = jag(...a, ...b); line(p0, 6, 'rgba(240,220,80,.4)'); line(p0, 3, q.c); line(p0, 1, '#ffffff'); px('#ffffff', b[0], b[1], 8 * o); } break;
      case 'flash': for (let i = 0; i < 6; i++) { const a = i * 1.05 + k; line(jag(x, y - 18, x + Math.cos(a) * r, y - 18 + Math.sin(a) * r * 0.8, 4, 5), 2, i % 2 ? '#ffffff' : q.c); } line(jag(x, y - 18, q.tx, q.ty - 18, 7, 6), 2, q.c); break;
      case 'swap': ell(x, y - 18, r * k + 3, 'rgba(190,235,255,.9)', 2); for (let i = 0; i < 8; i++) { const a = i * 0.8 + k * 4; px(i % 2 ? '#bfe8ff' : q.c, x + Math.cos(a) * r * o, y - 18 + Math.sin(a) * r * o, 4); } break;
      case 'bolt': { const P0 = jag(x + 16, y - 190, x, y, 9, 11); line(P0, 13, 'rgba(240,220,80,.35)'); line(P0, 6, q.c); line(P0, 2, '#ffffff'); ell(x, y, r * Math.min(1, k * 3), '#fff4a0', 3); break; }
      case 'crack': case 'quake': { const cx = q.look === 'crack' ? x + cs * 26 : x, cy = q.look === 'crack' ? y - 20 + sn * 26 : y - 14, R0 = (q.look === 'crack' ? 38 : r) * Math.min(1, k * 4); ctx.globalAlpha = Math.min(1, o * 1.8); for (let i = 0; i < (q.look === 'crack' ? 8 : 13); i++) { const a = i * 6.283 / (q.look === 'crack' ? 8 : 13) + 0.2, pts = [[cx, cy]]; for (let j = 1; j < 5; j++) pts.push([cx + Math.cos(a + Math.sin(i * 9 + j * 5) * 0.17) * R0 * j / 4, cy + Math.sin(a + Math.sin(i * 9 + j * 5) * 0.17) * R0 * 0.85 * j / 4]); line(pts, 5, 'rgba(90,100,130,.8)'); line(pts, 2, '#ffffff'); } ell(cx, cy, R0 * 0.35, 'rgba(255,255,255,.55)', 2); ell(cx, cy, R0 * 0.7, 'rgba(255,255,255,.45)', 2); if (q.look === 'quake') ell(x, y, r * k * 1.15, '#e8e8f8', 6 * o + 1); break; }
      case 'gamma': line([[x + cs * 8, y - 20 + sn * 8], [x + cs * 38, y - 20 + sn * 38]], 9, 'rgba(90,240,150,.4)'); line([[x + cs * 8, y - 20 + sn * 8], [x + cs * 38, y - 20 + sn * 38]], 4, '#7affb0'); line([[x + cs * 10, y - 20 + sn * 10], [x + cs * 36, y - 20 + sn * 36]], 1, '#ffffff'); ell(x + cs * 36, y - 20 + sn * 36, 20 * k, '#7affb0', 2); break;
      case 'bluefire': case 'phoenix': { const R0 = q.look === 'bluefire' ? 32 : r; for (let i = 0; i < 26; i++) { const a = i * 0.72, l = R0 * (0.35 + (i % 5) * 0.16) * Math.min(1, k * 3), h = (now / 9 + i * 13) % 34; px(i % 4 === 0 ? '#ffd84a' : i % 2 ? q.c : '#8ae8ff', x + Math.cos(a) * l, y - h + Math.sin(a) * l * 0.7, 4, 7 * o + 2); } if (q.look === 'phoenix') for (const g of [-1, 1]) for (let i = 0; i < 12; i++) px(i % 2 ? '#3ac8f0' : '#8ae8ff', x + g * (6 + i * 5 * Math.min(1, k * 3)), y - 30 - i * 2 + i * i * 0.28, 6, 16 - i); break; }
      case 'beast': for (let i = 0; i < 4; i++) line([[x - 24 + i * 12, y - 44], [x - 12 + i * 12, y - 4]], 3 * o + 1, i % 2 ? '#fff0c0' : q.c); ell(x, y - 8, r * k, q.c, 3); break;
      case 'shock': for (let i = 0; i < 4; i++) { const l = 20 + (i * 17 + k * 60) % 76; ctx.beginPath(); ctx.ellipse(x + cs * l, y - 20 + sn * l, 5 + l * 0.12, 13 + l * 0.12, q.a, 0, 7); ctx.strokeStyle = i % 2 ? '#ffffff' : q.c; ctx.lineWidth = 3; ctx.stroke(); } break;
    }
    ctx.restore();
  }
  function drawShot(pr, now) {
    if (pr.draw) { pr.draw(ctx, pr, now); return true; }
    const a = Math.atan2(pr.vy, pr.vx), z = pr.size || 3, { x, y } = pr;
    if (pr.look === 'hand' || pr.kind === 'hand') { if (Math.floor(x / 9) % 2 === 0 || pr.back === 1) fist(x, y, '#e8b088', 1.4); else fist(x, y, '#e8b088', 1.25); px(pr.c || '#f07a3a', x - Math.cos(a) * 7, y - Math.sin(a) * 7, 5, 6); return true; }
    if (pr.look === 'fire' && z > 8) { const f = Math.sin(now / 40) * 2; for (let i = 6; i > 0; i--) { const q = z * (1.05 - i * 0.12); ell(x - Math.cos(a) * i * 6, y - Math.sin(a) * i * 6 + (i % 2 ? f : -f), q, i % 2 ? pr.c : pr.d); } ell(x, y, z * 1.35 + f * 0.5, pr.d); ell(x, y, z * 1.15, pr.c); ell(x + Math.cos(a) * 3, y + Math.sin(a) * 3, z * 0.85, '#ffb83a'); px('#ffe08a', x + Math.cos(a) * 5, y + Math.sin(a) * 5, 13, 12); for (let i = 0; i < 3; i++) px('#d8601a', x + Math.cos(a) * 5 + 4, y + Math.sin(a) * 5 - 3 + i * 3, 5, 1); px('#fff4c8', x + Math.cos(a) * 5 - 3, y + Math.sin(a) * 5 - 3, 4, 3); return true; }
    if (pr.look === 'fire') { px(pr.d, x, y, z * 2.3); px(pr.c, x, y, z * 1.8, z * 2.2); px(pr.c, x, y, z * 2.2, z * 1.6); px('#ffd36a', x, y, z * 1.2); px('#fff4c8', x, y, z * 0.6); return true; }
    if (pr.look === 'ice') { ctx.save(); ctx.translate(x, y); ctx.rotate(a); px('#3a92c0', 0, 0, 22, 5); px('#c8f0ff', 1, -0.5, 18, 3); px('#fff', 9, 0, 6, 1); ctx.restore(); return true; }
    if (pr.look === 'sandblade') { for (let i = 0; i < 7; i++) px(i % 2 ? pr.c : '#f0d890', x - Math.cos(a) * i * 5, y + 18 - Math.sin(a) * i * 5 - (7 - i) * 2, 6, (7 - i) * 5); return true; }
    if (pr.look === 'crescent' || pr.kind === 'crescent') { for (let i = -5; i <= 5; i++) { const b = a + i * 0.2; px(Math.abs(i) < 3 ? '#ffffff' : '#a8d8ff', x + Math.cos(b) * z * 1.3 - Math.cos(a) * z, y + Math.sin(b) * z * 1.3 - Math.sin(a) * z, 5 - Math.abs(i) * 0.5); } return true; }
    return false;
  }
  const stars = (x, y, now) => STRIKE.dizzy(ctx, x, y, now);
  function renderEnemy(e, now) {
    const E = e.def; let pose = 'idle', t = now, fx = {}; const sk = e.alive && !INKED ? shApart(e) : 0; if (E.mind) { (E.mind === 'HAKUBA' ? HAKUBA_VIEW : ENFORCER_VIEW).show(ctx, e, now); FK.drawMarks(ctx, e, now); return; } if (E.figure) { if (e.alive) { if (sk > 0 && e.b) SHAMBLES.pieces(ctx, e.x, e.y, (g) => KIZUNA.draw(g, 80, 126, { fine: 0, pose: 'hurt', k: .5, t: 0, left: e.b.left }), sk, 5); else ADMIRAL_VIEW.show(ctx, e, now); FK.drawMarks(ctx, e, now); } return; }
    const M = motion(e, now, e.face, 1, !['chase', 'idle'].includes(e.state)), dir = M.show;
    { const q = e.alive && !E.weak && (e.state === 'attack' || (e.state === 'windup' && e.t > e.atk.wu * .7)) ? actor(e.tg) : null, hi = q && q.form === 'dragon' && q.z > 16 ? Math.min(46, q.z * .62) : 0; e.hop = (e.hop || 0) + (hi - (e.hop || 0)) * PX.ease(.28); if (e.hop > .5) fx.lift = e.hop; } // a captain does not wait for you to come down
    if (!e.alive) { if (e.deadT > 2.5) return; fx.rot = Math.min(1, e.deadT * 2.4) ** 2 * Math.PI / 2 * (Math.cos(e.face) > 0 ? -1 : 1); fx.alpha = Math.max(0, 1 - e.deadT / 2.5); }
    else if (e.state === 'chase' || e.state === 'idle') { pose = M.v > 5 ? 'walk' : 'idle'; }
    else if (e.state === 'guard') { pose = 'guard'; fx.tint = 'rgba(150,180,255,.18)'; }
    else if (e.state === 'windup' && e.atk.tag === 'heal') { pose = 'attack'; t = (e.t / e.atk.wu) * 2.4 * 110; fx.tint = Math.floor(now / 110) % 2 ? 'rgba(90,230,120,.45)' : 'rgba(90,230,120,.2)'; }
    else if (e.state === 'windup') { pose = 'attack'; t = (e.t / e.atk.wu) * 2.4 * 110; const k = Math.floor(now / 80) % 2; fx.tint = e.atk.name === 'crush' ? (k ? 'rgba(120,10,40,.6)' : 'rgba(120,10,40,.3)') : e.atk.name === 'slam' ? (k ? 'rgba(255,140,30,.45)' : 'rgba(255,140,30,.2)') : (k ? 'rgba(255,40,40,.4)' : 'rgba(255,40,40,.15)'); }
    else if (e.state === 'attack') { pose = 'attack'; t = (2.5 + (e.t / e.atk.act) * 2) * 110; }
    else if (e.state === 'recover') { pose = 'attack'; t = (4.5 + (e.t / e.atk.rec) * 4.4) * 110; }
    else if (e.state === 'stagger' || e.state === 'parried') { pose = 'idle'; t = 0; fx.tint = 'rgba(255,220,120,.25)'; }
    if (e.iceT > 0) { pose = 'idle'; t = 0; fx.tint = 'rgba(150,220,250,.65)'; } else if (e.burnT > 0) fx.tint = fx.tint || `rgba(255,110,30,${0.22 + 0.12 * Math.sin(now / 70)})`; else if (e.slowT > 0) fx.tint = fx.tint || 'rgba(120,190,230,.25)';
    if (e.flinch > 0 && e.alive) { fx.squash = -0.1 * e.flinch / 0.16; fx.rot = (Math.cos(e.flinchA || 0) >= 0 ? 1 : -1) * 0.22 * e.flinch / 0.16; }
    if (e.alive) fx.tint = FK.tintOf(e) || fx.tint;
    if (e.alive) Object.assign(fx, FK.shapeOf(e, now));
    if (e.flash > 0) fx.tint = 'rgba(255,255,255,.85)';
    if (E.sprite.sheet) { fx.left = Math.cos(e.face) < 0; if (!e.alive) { fx.down = e.deadT; fx.rot = 0; } else if (e.flinch > 0) pose = 'hurt'; }
    if (INKED) { if (e.alive) drawChar({ ...E.sprite, n: e.id, anim: 'slash' }, e.x + 4 * Math.cos(IMPACT.a), e.y + 3 * Math.sin(IMPACT.a), { dir, pose: 'idle', t: 0, m: M }, { rot: (Math.cos(IMPACT.a) >= 0 ? 1 : -1) * .3 }); return; } // in the frames of the impact: the bare enemy, bent by the blow
    const T5 = NIKA.toon(e, now); if (T5) { fx.sx = T5.sx; fx.sy = T5.sy; if (T5.sheet) { fx.sheet = 1; fx.rot = T5.rot; if (e.alive) fx.tint = null; else fx.alpha = clamp((2.5 - e.deadT) * 1.1, 0, 1); } else if (T5.rot) fx.rot = T5.rot; if (T5.lift) fx.lift = T5.lift; if (T5.tint) fx.tint = T5.tint; }
    if (e.kind === 'drum') { if (!e.alive) return; STRIKE.drum(ctx, e.x, e.y, Math.sin(now / 400 + e.id) * 2.6); return; }
    const QT = performance.now() - (e.qk || -1e9), QJ = QT < 380 ? Math.sin(QT / 11) * 3.2 * (1 - QT / 380) : 0, QHk = e.qh ? (performance.now() - e.qh.t) / 420 : 1, QH = QHk < 1 ? Math.sin(QHk * Math.PI) * e.qh.h : 0; if (QT < 380 && e.alive) for (const s of [-1, 1]) drawChar({ ...E.sprite, n: e.id }, e.x + s * (3 + 5 * (1 - QT / 380)), e.y - QH, { dir, pose, t }, { tint: 'rgba(200,232,255,.9)', alpha: .3 * (1 - QT / 380) }); // the outline of a body that vibrates
    const FC = E.faces ? GEARBY[E.faces[Math.min(3, Math.floor((1 - e.hp / e.maxHp) * 4 + 1e-6))]] : null; if (FC && e.alive) { ctx.globalAlpha = .5 + .2 * Math.sin(now / 120); ell(e.x, e.y, 20, FC.color, 3); ctx.globalAlpha = 1; ctx.font = 'bold 11px "Jersey 15"'; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; ctx.fillText(FC.short || FC.name, Math.round(e.x) + 1, Math.round(e.y - 71)); ctx.fillStyle = FC.color; ctx.fillText(FC.short || FC.name, Math.round(e.x), Math.round(e.y - 72)); }
    if (sk > 0) { SHAMBLES.pieces(ctx, e.x, e.y, (g) => (E.sprite.sheet ? MOBS.draw(g, { ...E.sprite, n: e.id }, 56, 65, { dir, pose: 'idle', t: 0 }, { left: fx.left }) : PX.place(g, PX.paint({ ...E.sprite, anim: 'slash' }, { dir, pose: 'idle', t: 0 }), { x: 56, y: 65 })), sk, 5); return; }
    drawChar({ ...E.sprite, n: e.id, ...(e.bare > performance.now() ? { weapon: 'unarmed' } : {}), ...(FC ? { look: { ...E.sprite.look, clothHex: FC.color } } : {}), anim: E.gun || E.sprite.anim === 'punch' ? E.sprite.anim : e.atk && e.atk.name !== 'swing' ? 'heavy' : 'slash' }, e.x + QJ + (T5 && T5.dx || 0), e.y - (T5 && T5.hop || 0) - QH, { dir, pose, t, m: M }, fx);
    if (!e.alive) return; if (T5 && T5.bones) NIKA.skeleton(ctx, e.x, e.y); const under = SKY5.find((q) => Math.hypot(e.x - q.x, (e.y - q.y) / .6) < 175); if ((T5 && T5.eyes) || under) { NIKA.pop(ctx, e.x, e.y - (T5 && T5.hop || 0) - 37 * (T5 ? T5.sy : 1) * (E.scale || 1), under ? .8 + .3 * Math.sin(now / 60) : 1, dir); if (under && under.sign === e.id) aloft((o) => NIKA.sign(o, e.x, e.y - 52 + Math.sin(now / 50), ['HELP!', 'MAMA!', 'OH NO!', 'BYE!'][e.id % 4 || 0])); }
    if (e.iceT > 0) STRIKE.frozen(ctx, e.x, e.y);
    if (e.burnT > 0) STRIKE.burning(ctx, e.x, e.y, now);
    FK.drawMarks(ctx, e, now);
    const up = e.alive && FK.shapeOf(e, now)?.lift || 0; // the marks over the head go up with a body a status holds off the ground
    FOEAI.draw(ctx, e, now);
    if (e.state === 'windup' && e.atk.tag !== 'heal') STRIKE.warn(ctx, e.x, e.y - (e.hp < e.maxHp || player.lock === e ? 66 : 50) - up, e.atk.name === 'slam', e.atk.name === 'crush');
    if (e.state === 'stagger' || e.state === 'parried') stars(e.x, e.y - 52 - up, now);
    if (e.hp < e.maxHp || player.lock === e) STRIKE.life(ctx, e.x, e.y - 62 - up, 34, e.hp / e.maxHp, Math.max(0, e.poise) / E.poise);
  }
  const GUARD = { marine: COMBAT.ENEMIES.marine.sprite, officer: COMBAT.ENEMIES.brute.sprite }; // Marines who only stand and talk
  let barkT = 5; function barks(dt) { const L = props.filter((q) => q.bark); if (!L.length || ADMIRAL.running || ADMIRAL.frozen) return; barkT -= dt; if (barkT > 0) return; barkT = 7 + Math.random() * 8; const near = L.filter((q) => { const d = Math.hypot(q.x - player.x, q.y - player.y); return d > 60 && d < 330; }); if (near.length) { const q = near[Math.floor(Math.random() * near.length)]; floater(q.x, q.y - 58, q.bark, '#e6eefc'); floaters[floaters.length - 1].t = -1.5; } } // a voice from down the street
  function renderProp(pr, now) {
    if (pr.tre) return TREASUREART.draw(ctx, pr, now); // chests, crates, keys, hidden doors: treasure-art.js
    const x = Math.round(pr.x), y = Math.round(pr.y);
    if (pr.kind === 'dunbo') { drawChar(DUNBO.sprite, x, y, { dir: 0, pose: 'idle', t: now }); const b = (now % 1500) / 1000, h = b < .12 || (b > .42 && b < .52) || (b > .62 && b < .72) ? 1 : 0; DAWNART.drum(ctx, x, y + h * 2); if (player.fruit === 'gomu' && player.nq.s < 6) { ctx.font = 'bold 15px "Jersey 15"'; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; ctx.fillText('!', x + 1, y - 59); ctx.fillStyle = '#fff0c0'; ctx.fillText('!', x, y - 60 + Math.sin(now / 250) * 2); } return; }
    if (pr.kind === 'wren') { drawChar(WREN.sprite, x, y, { dir: 0, pose: 'idle', t: now }); DAWNART.target(ctx, x + 26, y); if (player.fruit === 'gomu' && player.forms.bounceman && !player.forms.snakeman) { px('#16110d', x, y - 58 + Math.sin(now / 300) * 2, 6, 12); px('#c050e8', x, y - 60 + Math.sin(now / 300) * 2, 4, 6); px('#c050e8', x, y - 54 + Math.sin(now / 300) * 2, 4, 3); } }
    if (pr.kind === 'hermit') { drawChar(HERMIT.sprite, x, y, { dir: Math.abs(player.x - x) > Math.abs(player.y - y) ? (player.x > x ? 1 : 3) : player.y > y ? 0 : 2, pose: 'idle', t: now }); if (player.fruit === 'gomu' && !player.forms.bounceman) { px('#16110d', x, y - 58 + Math.sin(now / 300) * 2, 6, 12); px('#e0405c', x, y - 60 + Math.sin(now / 300) * 2, 4, 6); px('#e0405c', x, y - 54 + Math.sin(now / 300) * 2, 4, 3); } }
    if (pr.kind === 'guard') { const s = pr.sprite || GUARD[pr.look] || GUARD.marine; drawChar(s, x, y, { dir: pr.turn && pr.turn.t > now ? dirOf(pr.turn.a) : pr.face, pose: 'idle', t: now + x * 7 }); return; }
    if (pr.kind === 'gather') { if (TREASURE.ripe(pr.key)) glint(pr, x, y - 6, now); return; } if (pr.kind === 'find') { if (pr.label) { SHIPBERTH.found(ctx, pr, x, y, now); glint(pr, x, y - 8, now); } return; }
    if (pr.kind === 'berth') return SHIPBERTH.draw(ctx, pr, now, [player, ...mates.values()].filter((q) => !q.away)); if (pr.pic) { const q = SHIPBERTH.pic(pr.pic); ctx.drawImage(q.c, x - q.ox, y - q.oy); return; } if (pr.kind === 'ship') return;
    if (pr.story) return STORY.draw(ctx, pr, now); // the people and things of the quest: story.js
    if (pr.story2) return QUEST2.draw(ctx, pr, now); // and of the second one: quest2.js
    if (pr.kind === 'counter') { if (pr.first) glint(pr, x, y, now); return; } if (pr.kind === 'look' || pr.kind === 'rest' || (pr.kind === 'door' && (pr.door.look === 'house' || pr.door.den))) return;
    if (DAWNART.prop(ctx, pr, now, pr.kind === 'stele' ? { lit: player.nq.k & (1 << pr.st.i), near: player.nq.s === 1 && !(player.nq.k & (1 << pr.st.i)) } : pr.kind === 'dummy' ? { shake: dummy.shake > 0 ? Math.sin(now / 20) * 2 : 0, flash: dummy.flash > 0 } : pr.kind === 'door' ? { locked: PLACES.locked(pr.door, KEYS) } : undefined)) {
      if (pr.kind === 'fruitchest') Object.values(COMBAT.FRUITS).slice(0, 6).forEach((F, i) => ctx.drawImage(itemIcon(DB['fruit_' + F.id], 9), x - 12 + Math.round(i * 3.4), y - 19 + (i % 2) * 3 + Math.round(Math.sin(now / 420 + i) * 0.6), 7, 7)); // always open, full of fruits
      if (pr.kind === 'weaponchest') [['#f4f4ee', '#c8a040'], ['#a8182c', '#c89c40'], ['#2a2434', '#d8a838'], ['#8a56c8', '#e8c86a']].forEach(([hilt, guard], i) => { const hx = x - 10 + i * 6, hy = y - 22 + (i % 2) * 2; ctx.fillStyle = '#16110d'; ctx.fillRect(hx - 2, hy - 2, 6, 12); ctx.fillStyle = hilt; ctx.fillRect(hx, hy, 2, 6); ctx.fillStyle = guard; ctx.fillRect(hx - 2, hy + 6, 6, 2); }); // the hilts standing in it
      return;
    }
  }
  // something exceptional is on the counter: one slow glint, nothing more
  function glint(pr, x, y, now) { const T = NET.isGuest ? STALL.get(pr.shop) : MARKET.stock[pr.shop], v = T && T.L.find((q) => q.star && q.qty > 0); if (!v || ITEMS.RARITY[DB[v.id].rarity].order < 3) return; const k = (now % 2600) / 700; if (k > 1) return; const r = Math.round(5 * Math.sin(k * Math.PI)); ctx.fillStyle = ITEMS.RARITY[DB[v.id].rarity].color; ctx.fillRect(x - r, y - 24, r * 2 + 1, 1); ctx.fillRect(x, y - 24 - r, 1, r * 2 + 1); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 25, 3, 3); }
  const iconCache = {};
  function itemIcon(d, size) { const key = d.id + ':' + size; if (iconCache[key]) return iconCache[key]; const c = d.cat === 'weapon' ? PX.weaponIcon(d.kind, Math.max(1, Math.round(size / 20)), d.blade, d.id) : PX.icon(d.icon ? d.icon[0] : 'bag', Math.max(1, Math.round(size / 9)), d.icon && { ...d.icon[1], ...WEAR.iconInk(d.id, PC.look) }); iconCache[key] = c; return c; }
  // soft lights that are always the same: the glow of an item on the ground (one for each colour) and the edges of the screen
  const LIGHT = new Map();
  function lightArt(key) {
    let c = LIGHT.get(key); if (c) return c; c = document.createElement('canvas'); const g = c.getContext('2d'), edge = key === 'shade' || key === 'haze'; c.width = edge ? VW : 20; c.height = edge ? VH : 20;
    const v = edge ? g.createRadialGradient(VW / 2, VH / 2, VH * 0.4, VW / 2, VH / 2, VH * 0.9) : g.createRadialGradient(10, 10, 1, 10, 10, 10); if (key === 'haze') { v.addColorStop(0, 'rgba(206,255,244,0)'); v.addColorStop(1, 'rgba(206,255,244,.16)'); } else if (key === 'shade') { v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,20,50,.22)'); } else { v.addColorStop(0, key + '88'); v.addColorStop(1, key + '00'); }
    g.fillStyle = v; g.fillRect(0, 0, c.width, c.height); LIGHT.set(key, c); return c;
  }
  function renderPickup(pk, now) {
    const x = Math.round(pk.x), y = Math.round(pk.y - 2 + Math.sin(now / 300 + pk.x) * 1.5);
    const top = pk.items[0] ? DB[pk.items[0].id] : null, col = top ? ITEMS.RARITY[top.rarity].color : '#d2a94e';
    ctx.drawImage(lightArt(col), x - 10, y - 14);
    if (top) { const ic = itemIcon(top, 9), w = ic.width < 10 ? 18 : 20; ctx.drawImage(ic, Math.round(x / 2) * 2 - w / 2, Math.round(y / 2) * 2 - w, w, w); } else { ctx.fillStyle = '#d2a94e'; ctx.fillRect(x - 3, y - 6, 6, 4); ctx.fillStyle = '#f0d040'; ctx.fillRect(x - 2, y - 7, 4, 2); }
    if (Math.sin(now / 200 + pk.y) > 0.8) { ctx.fillStyle = '#fff'; ctx.fillRect(x + 4, y - 12, 1, 1); }
  }
  function cracks(o, x, y, qs) { ctx.globalAlpha = Math.min(1, (2600 - qs) / 500); ctx.fillStyle = '#24242c'; for (let b = 0; b < 3; b++) { let X = x + (b - 1) * 2, Y = y - o.r * .7; for (let i = 0; i < o.r * .9; i++) { ctx.fillRect(Math.round(X), Math.round(Y), 1, 1); X += (b - 1) * .8 + Math.sin(i * 2 + b * 3) * .8; Y += b === 1 ? .8 : .45 * (i % 3 - .6); } } ctx.globalAlpha = 1; }
  function renderObstacle(o, now) {
    const T0 = performance.now(), qs = o.qs ? T0 - o.qs : 1e9, jig = qs < 420 ? Math.round(Math.sin(qs / 16) * 2.4 * (1 - qs / 420)) : 0, x = Math.round(o.x) + jig, y = Math.round(o.y);
    if (o.rub) { if (o.rub > T0 && JETBODY.on && o.kind === 'rock') { const own = SABAODYART.thing('rock', o.hx ?? o.x, o.hy ?? o.y, Math.round(o.r)); if (own) { NIKA.softRock(ctx, own, x, y, (now - o.rubHit) / 1000, (o.rub - T0) / 1000); return; } } if (o.rub > T0 && (o.kind === 'rock' || o.kind === 'palm')) { NIKA.ball(ctx, o, (now - o.rubHit) / 1000, (o.rub - T0) / 1000, now); return; } if (o.rub <= T0) o.rub = 0; }
    const own = SABAODYART.thing(o.kind, o.hx ?? o.x, o.hy ?? o.y, o.kind === 'rock' ? Math.round(o.r) : o.kind !== 'palm' ? 0 : qs < 1200 ? Math.round(Math.sin(qs / 60) * 1.6 * (1 - qs / 1200)) : DAWNART.sway(now, o.x)); if (!own) return; // a palm: the wind, or an earthquake, chooses the drawing
    const sk = shApart(o); if (sk > 0) { SHAMBLES.pieces(ctx, x, y, (g) => g.drawImage(own.c, 80 - own.ox, 126 - own.oy), sk, 7); return; } ctx.drawImage(own.c, x - own.ox, y - own.oy); if (o.kind === 'rock' && qs < 2600) cracks(o, x, y, qs);
  }
  const CULL = { on: true, all: 0, drawn: 0 };
  const renderMe = (p, now) => renderPirate(p, playerSprite, now), renderArt = (q) => q.f(ctx), renderGate = (o, now) => ENCOUNTER.draw(ctx, now);
  // somebody of the town. q = where they are and what they do right now
  function renderFolk({ f, q }, now) {
    const M = motion(f, now, q.a, 1, false, q); drawChar(f.sprite, q.x, q.y, { dir: M.show, pose: M.v > 4 ? 'walk' : 'idle', t: q.t, m: M });
    if (q.bang) { const X = Math.round(q.x), Y = Math.round(q.y) - 52; px('#16324a', X, Y, 6, 13); px('#ffffff', X, Y - 1, 4, 11); px('#ff6a5a', X, Y - 2, 2, 5); px('#ff6a5a', X, Y + 3, 2, 2); }
  }
  // the shadow under a body that is in the air: it says where the feet will land. Whoever stands on the ground has none
  function shadow(c) {
    if (!(c.z > 1) || c.away || c.ride != null || (c.fruit === 'seiryu' && c.az && c.form === 'dragon' && AZURE.shadow(ctx, c, c.scale || 1))) return; const w = (8 + (c.bf === 'snakeman' ? 2 : 7) * (c.bz || 0) + 12 * (c.ng || 0)) * (c.def && c.def.scale || c.scale || 1) * (1 - Math.min(.45, (c.z || 0) / 60));
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(Math.round(c.x), Math.round(c.y), w, w * .38, 0, 0, 7); ctx.fill();
  }
  function render(now) {
    const p = player;
    const look = p.state === 'attack' && p.move ? p.move.ahead ?? (p.move.cam && p.t < p.move.wu + .1 ? p.move.cam : 0) : 0; // big attacks: the camera leans where the blow will land
    if (isFull()) { const v = Math.min(1, Math.hypot(p.vx, p.vy) / 200), f = 16 + 30 * v; const k = PX.ease(.05); p.cmx = (p.cmx || 0) + (Math.cos(p.face) * f - (p.cmx || 0)) * k; p.cmy = (p.cmy || 0) + (Math.sin(p.face) * f * .8 - (p.cmy || 0)) * k; } else { const k = PX.pace === 1 ? .9 : .9 ** PX.pace; p.cmx = (p.cmx || 0) * k; p.cmy = (p.cmy || 0) * k; } // the dragon: the camera goes up with it and looks a little ahead of its head, slowly
    // on foot the camera goes with the pirate, step for step. Trailing behind, it slid back and forth on the big pixels and the whole picture trembled
    if (['move', 'useItem', 'dodgeRec'].includes(p.state) && cam.px !== undefined && Math.abs(p.x - cam.px) < 8 && Math.abs(p.y - cam.py) < 8) { cam.x += p.x - cam.px; cam.y += p.y - cam.py; } cam.px = p.x; cam.py = p.y;
    cam.x += (p.x + (p.cmx || 0) + Math.cos(p.face) * look - cam.x) * PX.ease(.12); cam.y += (p.y - 12 * p.scale * p.scale + (p.cmy || 0) + Math.sin(p.face) * look - (p.gear === 'bounceman' ? 8 : 0) - (p.gig > 0 ? 34 : 0) - (isFull() ? 14 + p.z * .72 : 0) - (p.state === 'attack' && p.move && p.move.up && p.t > .4 && p.t < p.move.wu + .3 ? p.move.up : 0) - cam.y) * PX.ease(p.move && p.move.up ? .07 : .12);
    const LENS = ADMIRAL_VIEW.lens(cam.x, cam.y) || ENFORCER_VIEW.lens(cam.x, cam.y) || HAKUBA_VIEW.lens(cam.x, cam.y) || (window.STORY && STORY.lens(cam.x, cam.y)); if (LENS) { cam.x = LENS[0]; cam.y = LENS[1]; } // a scene of the encounter leads the eye
    // the pirate and the camera are rounded together. Rounded each on its own, a pirate who walks at a steady pace trembled by one pixel on the screen, ten times a second (more than a hundred on a fast screen)
    const hold = (was, v) => (Math.abs(v - (was ?? 1e9)) > 1.25 ? Math.round(v / 2) * 2 : was), even = (v) => Math.round(v / 2) * 2; cam.ox = hold(cam.ox, cam.x - p.x); cam.oy = hold(cam.oy, cam.y - p.y);
    viewSize();
    let cx = WW < VW ? Math.round((WW - VW) / 2) : clamp(even(Math.round(p.x)) + cam.ox - VW / 2, 0, WW - VW), cy = WH < VH ? Math.round((WH - VH) / 2) : clamp(even(Math.round(p.y)) + cam.oy - VH / 2, 0, WH - VH); // everything stands on big pixels, 2x2 on the screen. A room smaller than the screen stays in the middle
    if (shake > 0) { cx += even((Math.random() - 0.5) * shake * 2 * shakeOn); cy += even((Math.random() - 0.5) * shake * 2 * shakeOn); } // a shake moves by whole big pixels, or the picture gets blurred
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
    if (WW < VW || WH < VH) { ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, VW, VH); } const ART = PLACE.art; if (ART) ART.under(ctx, cx, cy, VW, VH, now); ctx.drawImage(ground, cx, cy, VW, VH, 0, 0, VW, VH);
    ctx.translate(-cx, -cy); camX = cx; camY = cy; if (overUsed) { ov.setTransform(1, 0, 0, 1, 0, 0); ov.clearRect(0, 0, VW, VH); overUsed = false; }
    // water sparkle
    for (let i = 0; i < 60; i++) { const wx = cx + ((i * 97 + Math.floor(now / 50)) % VW), wy = cy + ((i * 53) % VH); if (TILE[tileAt(wx, wy)].water && (PLACE.id === 'dawn' || (wx >= 0 && wy >= 0 && wx < WW && wy < WH)) && Math.sin(now / 400 + i) > 0.6) { ctx.fillStyle = 'rgba(200,225,255,.5)'; ctx.fillRect(wx, wy, 2, 1); } }
    // shadows
    // only what the camera can see is drawn; everything keeps living. SEE = room for tall palms, giants and wide auras. A rubber rock and a deformed enemy put themselves back in order while they are drawn, so they are never skipped
    const SEE = 110, near = (o) => !CULL.on || (o.x > cx - SEE && o.x < cx + VW + SEE && o.y > cy - 60 && o.y < cy + VH + SEE); CULL.all = pickups.length + obstacles.length + props.length + enemies.length;
    // everything that stands on the island, from the farthest to the nearest: y = where its feet are, f = who draws it, o = what
    const ents = [], add = (y, f, o, x, low) => ents.push({ y, f, o, x, low }), raised = (q) => (isFull(q) && q.z > 14 ? 34 : q.ride != null ? 36 : 0), crowd = [...mates.values()];
    for (const pk of pickups) if (near(pk)) add(pk.y - 1, renderPickup, pk, pk.x, true);
    for (const o of obstacles) if ((o.kind === 'rock' || o.kind === 'palm' || o.id != null) && (o.rub || near(o))) add(o.y, renderObstacle, o, o.x, o.kind === 'rock');
    for (const pr of props) if (pr.far || near(pr)) add(pr.y, renderProp, pr);
    add(p.y + raised(p), renderMe, p); for (const q of crowd) add(q.y + raised(q), renderMate, q);
    for (const e of enemies) if (e.toon || near(e)) add(e.y, renderEnemy, e); CULL.drawn = ents.length;
    const seen = ART && [p, ...crowd.filter((q) => q.seen), ...enemies.filter((e) => e.alive && near(e))];
    if (ART) { for (const q of ART.list(cx, cy, VW, VH, seen, now)) add(q.y, renderArt, q); if (PLACE.folk && PLACE.folk.length) { const crew = [p, ...crowd].filter((q) => !q.away); for (const f of PLACE.folk) { const q = FOLK.at(f, crew); if (q && near(q)) add(q.y, renderFolk, { f, q }); } } }
    FK.each('things', add, ctx, now, KW);
    const VIEW = [cx, cy, VW, VH], rooms = roomsHere(), casting = [p, ...crowd].filter((q) => q.state === 'attack' && q.move && q.move.clip === 'cast:roomon' && !rooms.includes(q));
    shadow(p); for (const q of crowd) shadow(q); for (const e of enemies) if (e.alive && !e.def.figure && near(e)) shadow(e);
    // Observation Haki: you see where the next blow will fall
    if (ADMIRAL.here) ADMIRAL_VIEW.ground(ctx, now);
    if (ENFORCER.here) ENFORCER_VIEW.ground(ctx, now); if (HAKUBA.here) HAKUBA_VIEW.ground(ctx, now); if (PLACE.id === 'q2-root') QUEST2FIGHTS.ground(ctx);
    if (sees()) for (const e of enemies) if (e.alive && e.state === 'windup' && e.atk && Math.hypot(e.x - p.x, e.y - p.y) < HK.sight + HT.sight) { const k = Math.min(1, e.t / e.atk.wu), h = (e.def.arc / 2) * Math.PI / 180; ctx.fillStyle = `rgba(255,60,60,${0.1 + 0.22 * k})`; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, e.atk.reach + 6, e.face - h, e.face + h); ctx.fill(); ctx.fillStyle = 'rgba(255,90,90,.3)'; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, (e.atk.reach + 6) * k, e.face - h, e.face + h); ctx.fill(); }
    if (TRIAL.stars) for (const [x, y] of TRIAL.stars) { ell(x, y, 6, 'rgba(0,0,0,.25)'); NIKA.star(ctx, x, y - 30 + Math.sin(now / 200 + x) * 3, 8, '#ffd84a'); }
    if (TRIAL.q) { ell(RING0.x, RING0.y, UQ.ring, 'rgba(224,64,92,.10)'); ell(RING0.x, RING0.y, UQ.ring, Math.floor(now / 300) % 2 ? '#e0405c' : '#a81c38', 3); }
    for (let i = BURN.length - 1; i >= 0; i--) { const b = BURN[i]; b.t += PX.pace / 60; const k = b.t / 2.6; if (k >= 1) { BURN.splice(i, 1); continue; } const x = Math.round(b.x), y = Math.round(b.y), w = 15 * (1 - k * .3); ctx.fillStyle = `rgba(30,12,8,${.5 * (1 - k)})`; for (let v = -2 * Math.floor(w * .225); v <= w * .45; v += 2) { const r = 2 * Math.round(w * Math.sqrt(Math.max(0, 1 - (v / (w * .45)) ** 2)) / 2); if (r) ctx.fillRect(2 * Math.round(x / 2) - r, 2 * Math.round(y / 2) + v, r * 2, 2); } /* in the world's big pixels */ if (k < .75) for (let j = 0; j < 4; j++) { const q = (now / 420 + j / 4 + b.s) % 1, h = (1 - k) * 12 * (1 - q), X = x + Math.sin(j * 2.1 + b.s) * w * .6; if (h > 1) { px(j % 2 ? '#ff7a1c' : '#c22f12', X, y - q * 9, h * .55, h); px(q < .4 ? '#fff0a0' : '#ffc23c', X, y - q * 9 + 1, h * .28, h * .5); } } } // where the great fire has passed
    for (const z of ZONES) drawZone(z, now); AZURE.dim(ctx, camX, camY, VW, VH); for (const w of QUAKE.WAVES) if (w.look === 'ground') QUAKE.front(ctx, w, [camX, camY]); /* the Seiryu's C ('sei') has no picture of its own: its bolt is drawn with the body */
    FK.each('under', ctx, now, KW);
    SWORDS.under(ctx);
    for (const q of rooms) ROOM.under(ctx, q, now, VIEW, q !== p); for (const q of casting) ROOM.under(ctx, q, now, VIEW, true);
    for (const s of SHX) SHAMBLES.under(ctx, s); STEAM.draw(ctx, 0);
    SKY5 = [player, ...mates.values()].filter((q) => q.state === 'attack' && q.move && q.move.clip === 'cast:bajrang' && q.t > 1.85 && q.t < q.move.wu + .44 && q.move.x).map((q) => ({ x: q.x + q.move.x[0], y: q.y + q.move.x[1] })); for (const q of SKY5) { let d = 1e9; for (const e of enemies) { const v = Math.hypot(e.x - q.x, (e.y - q.y) / .6); if (e.alive && v < Math.min(d, 175)) { d = v; q.sign = e.id; } } } SKY.length = 0; if (PLACE.arena && PLACE.arena.gate[0]) add(PLACE.arena.gate[0].y, renderGate); { const D = [player, ...mates.values()].filter((q) => isFull(q) && !q.away); if (D.length) for (const e of ents) if (e.low) for (const q of D) if (e.y > q.y && e.y < q.y + 300 && Math.abs(e.x - q.x) < 300) e.y = q.y - 1; } /* what is low on the ground stays under the dragon, that walks on its clouds */ ents.sort((a, b) => a.y - b.y); const INK = inked2(now); if (INK < 0) for (const e of ents) e.f(e.o, now); // INK = which frame of the impact, -1 = none
    if (ART && ART.inside) { ctx.setTransform(1, 0, 0, 1, 0, 0); ART.light(ctx, cx, cy, VW, VH, now); ctx.translate(-cx, -cy); } else if (ART) { ART.over(ctx, cx, cy, VW, VH, seen); if (!ART.dry) { BUBBLES.tick(now, cx, cy, VW, VH, ART.springs, seen); BUBBLES.draw(ctx, cx, cy, VW, VH); } ctx.setTransform(1, 0, 0, 1, 0, 0); ART.light(ctx, cx, cy, VW, VH, now); if (!ART.dry && !ADMIRAL.running) BUBBLES.front(ctx, cx, cy, VW, VH, now); ctx.translate(-cx, -cy); }
    TREASUREART.auras(ctx, [player, ...mates.values()], now, window.TREASUREUI ? TREASUREUI.shook : 0);
    if (AZURE.BL.length) AZURE.drawBlades(ctx, [camX, camY]);
    if (overUsed) ctx.drawImage(over, cx, cy);
    if (rooms.length) ROOM.over(ctx, rooms.reverse(), now, VIEW, p); // mine over the others
    if (shSee && (shSee.def ? shSee.alive : !shSee.gone)) SHAMBLES.mark(ctx, shSee.x, shSee.y, shSee.r, shTall(shSee), now); for (const s of SHX) SHAMBLES.over(ctx, s);
    if (SKY.length) NIKA.sky(ctx, SKY, { cx, cy, w: VW, h: VH }, now);
    STEAM.draw(ctx, 1); GIANT.draw(ctx);
    if (ADMIRAL.here) ADMIRAL_VIEW.top(ctx, now);
    if (ENFORCER.here) ENFORCER_VIEW.top(ctx, now); if (HAKUBA.here) HAKUBA_VIEW.top(ctx, now);
    for (const z of ZONES) drawZoneTop(z, now); for (const w of QUAKE.WAVES) if (w.look === 'air') QUAKE.front(ctx, w, [camX, camY]); SNAKEART.over(ctx); for (const q of EFX) drawEfx(q, now);
    FK.each('over', ctx, now, KW);
    SWORDS.over(ctx, now, KW);
    // projectiles
    for (const pr of projectiles) { if (drawShot(pr, now)) continue; STRIKE.ball(ctx, pr); }
    for (const q of RING) if (q.t >= 0) { const k = Math.min(1, q.t / 0.35); ctx.globalAlpha = 1 - k * 0.9; ctx.strokeStyle = q.c;
      if (q.len) { const l = q.len * Math.sin(Math.min(1, q.t / 0.3) * Math.PI), ex = q.x + Math.cos(q.a) * l, ey = q.y + Math.sin(q.a) * l; ctx.globalAlpha = 1; ctx.lineWidth = 6; ctx.strokeStyle = '#16110d'; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(ex, ey); ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = q.c; ctx.stroke(); ctx.fillStyle = '#16110d'; ctx.fillRect(Math.round(ex) - 6, Math.round(ey) - 6, 12, 12); ctx.fillStyle = q.c; ctx.fillRect(Math.round(ex) - 5, Math.round(ey) - 5, 10, 10); }
      else { ctx.globalAlpha = 1; STRIKE.ring(ctx, q.x, q.y, q.r * k, .85, q.c, k); } } ctx.globalAlpha = 1; ctx.lineWidth = 1;
    if (window.DEV && DEV.on) DEV.overlay(ctx, cx, cy, VW, VH, now);
    // lock reticle
    if (p.lock) STRIKE.aim(ctx, p.lock.x, p.lock.y - 22, now);
    // particles + floaters
    for (const q of particles) STRIKE.bit(ctx, q);
    ctx.globalAlpha = 1; ctx.textAlign = 'center'; CHUNK.whole(ctx, cv, VW, VH); // the world is made of big pixels; words and scenes stay fine
    FK.each('fine', ctx, now, KW); // a fruit's own pictures that must keep every pixel
    for (const f of floaters) { if (f.text === '!') { if (f.t < .9 || Math.floor(f.t * 20) % 2) STRIKE.warn(ctx, f.x, f.y + 10 - Math.max(0, f.t) * 18); ctx.globalAlpha = 1; continue; } ctx.font = `${f.big ? 'bold 13px' : '10px'} "Jersey 15"`; ctx.globalAlpha = clamp(1 - f.t / 1.1, 0, 1); ctx.fillStyle = '#000'; ctx.fillText(f.text, Math.round(f.x) + 1, Math.round(f.y - Math.max(0, f.t) * 18) + 1); ctx.fillStyle = f.c; ctx.fillText(f.text, Math.round(f.x), Math.round(f.y - Math.max(0, f.t) * 18)); }
    ctx.globalAlpha = 1;
    // dummy dps
    const recent = dummy.dps.filter((d) => now - d[0] < 3000); dummy.dps = recent;
    if (recent.length && Math.hypot(p.x - dummy.x, p.y - dummy.y) < 160) { const tot = recent.reduce((a, b) => a + b[1], 0); ctx.font = '10px "Jersey 15"'; ctx.fillStyle = '#e2cf9f'; ctx.fillText(`${tot} dmg / 3s`, Math.round(dummy.x), Math.round(dummy.y - 46)); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (shakeOn) for (const s of SHX) SHAMBLES.fold(ctx, cv, s, cx, cy);
    for (const q of mates.values()) mateArrow(q, cx, cy);
    // the frame of the impact: for a moment only black and white. Turned down together with the camera shake
    if (SHOCK.t > 0) { if (SHOCK.big && SHOCK.t > .36 && shakeOn) { ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VW, VH); ctx.globalCompositeOperation = SHOCK.t > .42 ? 'difference' : 'color-dodge'; ctx.fillStyle = SHOCK.t > .42 ? '#fff' : '#888'; ctx.fillRect(0, 0, VW, VH); ctx.globalCompositeOperation = 'source-over'; const X = SHOCK.x - cx, Y = SHOCK.y - cy; for (let i = 0; i < 46; i++) { const a = i * .1366 + .05 * Math.sin(i * 7), r0 = 150 + (i * 37) % 60; ctx.fillStyle = i % 2 ? '#fff' : '#000'; ctx.beginPath(); ctx.moveTo(X + Math.cos(a) * r0, Y + Math.sin(a) * r0 * .8); ctx.lineTo(X + Math.cos(a - .018) * 700, Y + Math.sin(a - .018) * 700); ctx.lineTo(X + Math.cos(a + .018) * 700, Y + Math.sin(a + .018) * 700); ctx.fill(); } } else { ctx.fillStyle = `rgba(255,252,240,${Math.min(.55, SHOCK.t * 1.5) * (shakeOn ? 1 : .4)})`; ctx.fillRect(0, 0, VW, VH); if (SHOCK.t < .05) SHOCK.big = 0; } }
    // the frames of the impact (Red Roc): only paper, ink, and who is there. Not drawn when the camera shake is off
    if (INK >= 0) { const X = IMPACT.x - cx, Y = IMPACT.y - cy, by = (f) => ents.filter((e) => f.includes(e.f)); INKED = true; GRAND.ink(ctx, INK, X, Y, IMPACT.a, VW, VH, IMPACT.n); ctx.translate(-cx, -cy); for (const e of by([renderMe, renderMate, renderEnemy])) e.f(e.o, now); if (overUsed) ctx.drawImage(over, cx, cy);
      for (const e of by([renderEnemy])) if (Math.hypot(e.o.x - IMPACT.x, e.o.y - IMPACT.y - 34) < 70) e.f(e.o, now); INKED = false; ctx.setTransform(1, 0, 0, 1, 0, 0); GRAND.press(ctx, INK, X, Y, IMPACT.a, VW, VH, IMPACT.n); return; } // whoever is hit is seen in front of the fist
    // vignette
    ctx.drawImage(lightArt(PLACE.art && !PLACE.art.inside ? 'haze' : 'shade'), 0, 0); // under the giant trees the edges melt into light, not into dark
    if (p.hp < p.maxHp * 0.25 && p.state !== 'dead') { ctx.fillStyle = `rgba(140,0,0,${0.12 + 0.08 * Math.sin(now / 200)})`; ctx.fillRect(0, 0, VW, VH); }
    ADMIRAL_VIEW.screen(ctx, VW, VH, now, cv); ENFORCER_VIEW.screen(ctx, VW, VH, now, cv); HAKUBA_VIEW.screen(); STORY.screen(ctx, VW, VH, now);
  }

  // =============== HUD ===============
  const hpEl = $('#hp'), stEl = $('#st');
  function fitCanvas() { const s = Math.max(1, Math.min(innerWidth / 640, innerHeight / 360)); cv.style.width = 640 * s + 'px'; cv.style.height = 360 * s + 'px'; } // the same size on the page, however far the view has drawn back
  // a kit's zoom hook asks for a wider view (1 = as always, 2.5 = all of Dawn Island, 3.7 = the most: the Ope finisher's ROOM round the whole island). Only on Dawn Island: the other places paint for the ordinary view
  function viewSize() {
    const Z = { v: 1 }; if (PLACE.id === 'dawn') FK.each('zoom', Z, KW);
    const k = Math.max(1, Math.min(3.7, Z.v)), w = Math.round(320 * k) * 2, h = Math.round(180 * k) * 2; if (w === VW && h === VH) return;
    VW = w; VH = h; cv.width = w; cv.height = h; over.width = w; over.height = h; ov.imageSmoothingEnabled = false; overUsed = false; LIGHT.clear(); // the screen-wide lights are painted again at the new size
  }
  const fitUi = () => document.documentElement.style.setProperty('--z', clamp(Math.min(innerWidth / 1280, innerHeight / 720), .5, 3).toFixed(3)); addEventListener('resize', () => { fitCanvas(); fitUi(); }); fitCanvas(); fitUi();
  $('#pname').textContent = (PC.epithet ? '“' + PC.epithet + '” ' : '') + PC.name + (PC.missing ? ' (no saved pirate — using a test character)' : '');
  // the portrait, the level under it, and the life of the captain you are fighting
  // the page is touched only where something has really changed: rewriting it every frame made the browser lay everything out again sixty times a second. was = what is written now
  const was = {}, write = (k, v, f) => { if (was[k] !== v) { was[k] = v; f(v); } }, wide = (k, e, v, unit = '%') => { if (was[k] !== v) { was[k] = v; e.style.width = v + unit; } }, inside = (q) => (e) => e.querySelector(q);
  const [hpI, stI] = [hpEl, stEl].map(inside('i')), [hpB, stB] = [hpEl, stEl].map(inside('b')), lblEl = $('#stlbl'), countEl = $('#fcount'), coinEl = $('#coins'), statEl = $('#status'), interEl = $('#interact'), fruitEl = $('#fruits'), bossEl = $('#boss'), bossI = bossEl.querySelector('i'), bossU = bossEl.querySelector('u');
  let faceKey = '', faceOf = null, bossSee = 0;
  function renderFace() { const lv = PROG.levelOf(prog); if (faceOf === playerSprite.look && was.lv === lv) return; faceOf = playerSprite.look; was.lv = lv; const k = JSON.stringify(playerSprite.look) + playerSprite.race + lv; if (k === faceKey) return; faceKey = k; const f = $('#face'); f.innerHTML = `<span class="lv">${lv}</span>`; f.prepend(PX.thumb({ ...playerSprite, weapon: 'unarmed' }, 'head', 88)); }
  function renderBoss() { renderFace(); let b = null, bd = 260; for (const e of enemies) { if (!e.alive || e.def.weak || !e.def.name || e.kind === 'drum' || (e.state === 'idle' && e.hp >= e.maxHp && player.lock !== e)) continue; const d = Math.hypot(e.x - player.x, e.y - player.y) * (player.lock === e ? .3 : 1); if (d < bd) { bd = d; b = e; } } const q = bossEl; if (b) bossSee = performance.now(); write('boss', performance.now() - bossSee < 300, (on) => q.classList.toggle('on', on)); if (!b) return; const n = q.querySelector('.bn'), t = b.def.name + '|' + (b.def.bounty || 0); if (q.dataset.n !== t) { q.dataset.n = t; n.innerHTML = `${b.def.bounty ? `<small>${berry(b.def.bounty)}</small>` : ''}${esc(b.def.name)}`; } wide('bossI', bossI, 100 * Math.max(0, b.hp) / b.maxHp); wide('bossU', bossU, 100 * clamp(b.poise / b.def.poise, 0, 1)); }
  function renderHUD() { if (hintWas !== hintsNow()) drawPrompts();
    const p = player, life = 100 * Math.max(0, p.hp) / p.maxHp, stam = 100 * p.st / p.maxSt, lv = PROG.levelOf(prog);
    wide('hpW', hpEl, 100 + Math.min(180, p.maxHp * .2), 'px'); wide('stW', stEl, 80 + Math.min(150, p.maxSt * .7), 'px'); wide('hpI', hpI, life); wide('hpB', hpB, life); wide('stI', stI, stam); wide('stB', stB, stam);
    write('hpn', Math.ceil(p.hp), (v) => (hpEl.dataset.v = v)); write('ex', !!p.exhausted, (on) => stEl.classList.toggle('ex', on)); write('poison', p.poison > 0, (on) => hpEl.classList.toggle('poison', on));
    write('lbl', p.exhausted ? 'EXHAUSTED — let your stamina recover' : `${Math.ceil(Math.max(0, p.hp))} / ${p.maxHp} HP`, (v) => { lblEl.textContent = v; });
    const qe = inv.get(inv.equip['q' + (p.quick + 1)]); write('count', qe ? '×' + qe.qty : '', (v) => { countEl.textContent = v; });
    write('coins', lv + '|' + inv.coins + '|' + p.bounty, () => { coinEl.innerHTML = `<span class="lv">Lv ${lv}</span> ${inv.coins} ${ITEMS.CURRENCY.name} <span class="bty">Bounty ${berry(p.bounty)}</span>`; }); renderPowers(); renderWeaponMoves();
    let sts = ''; if (p.poison > 0) sts += `<span class="stat" style="color:#8ae07a">☠ Poison ${Math.ceil(p.poison)}s</span>`; if (p.stamBuff > 0) sts += `<span class="stat" style="color:#8ac86a">⚡ ${Math.ceil(p.stamBuff)}s</span>`; if (p.hone > 0) sts += `<span class="stat" style="color:#e2cf9f">⚔ +10% ${Math.ceil(p.hone)}s</span>`; if (p.poisonImm > 0) sts += `<span class="stat" style="color:#8ad0ff">✚ ${Math.ceil(p.poisonImm)}s</span>`;
    write('sts', sts, (v) => { statEl.innerHTML = v; });
    renderBoss();
    const pr = p.state === 'move' ? nearestProp() : null; if (pr) write('inter', IN.prompt('interact', pr.label), (v) => { interEl.innerHTML = v; }); write('interOn', !!pr, (on) => { interEl.style.display = on ? 'block' : 'none'; });
    renderParty();
  }
  let lastPow = '', ROWS = [];
  // Devil Fruit and race pages of the character sheet
  const tierDots = (n, id) => `<span class="dots">${mastOf(id).xp.map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
  function gearSheet(F) { if (!F.gears) return ''; const lv = masteryLv(F.id), A = !!HT.arm; return `<h4 style="margin-top:8px">Gears</h4>${COMBAT.GEARS.map((G) => { const ok = G.quest || player.tf.max ? !gearWhy(G) : lv >= G.tier && (!G.haki || A), need = [`mastery tier ${G.tier}`, ...(G.quest ? [{ snakeman: 'the quest “The Uncatchable” (Sister Wren, on the island)', gear5: 'the quest “The Rhythm of Liberation” (Mama Dunbo, on the island)' }[G.id] || 'the quest “The Weight of Haki” (Old Morrow, on the island)'] : []), ...(G.haki ? ['Armament Haki (Hardening)'] : []), ...(G.awakening ? ['awakening'] : [])].join(', '); return `<div class="fr"><div><b>${G.name}</b><small>${ok ? 'Requirements met' : 'Locked'} · needs ${need}${G.ready ? '' : ' · in development'}</small>${G.info ? `<p>${esc(G.info)}</p>${G.moves.map((a, i) => `<p><kbd>${keyOf('fruit' + (i % 3 + 1))}</kbd> <b>${esc(a.short)}</b> <small>${G.sets ? `set ${G.sets[Math.floor(i / 3)]}${a.rank ? ', rank ' + a.rank : ''} · ` : ''}${abilityDamage(F, a)} damage${(a.hits || 1) > 1 ? ' × ' + a.hits : ''} · ${a.stam} stamina · ${cooldownOf(F, a)}s</small> ${esc(a.info)}</p>`).join('')}<p><small>${G.cost} stamina to enter · lasts ${G.dur}s · ${G.cd}s before the next time · key ${keyOf('gear')}</small></p>` : ''}</div></div>`; }).join('')}`; }
  const p2xp = () => { const H = hybOf(), X = H.mast.xp, n = X[hybLv()]; return n ? `${player.mastery[H.key] || 0} / ${n} to the next level.` : 'maximum.'; };
  const pcOf = (v) => Math.round(v * 1000) / 10;
  function seiSheet(F, lv, Q) { const B = F.body, R = F.resolve, H = F.hunt; return `<div class="fr"><kbd>LMB</kbd><div><b>Dragon fists</b><small>${seiAtk()} attack · with empty hands${bareHands() ? '' : `, or ${keyOf('tech')} to put your weapon away`}</small><p>Four clawed swipes. The fourth one sends weak enemies away and leaves you open for a moment.</p></div></div><div class="fr"><kbd>RMB</kbd><div><b>Dragon Breaker</b><small>${Math.round(28 * B.heavy)} stamina</small><p>A stomp that bursts rocks out of the ground in front. It breaks guards, and it can be punished.</p></div></div><h4 style="margin-top:8px">Passives</h4><p><b>Mythical Zoan Constitution</b>: +${pcOf(seiHp() - 1)}% health, +${pcOf(F.melee - 1)}% physical damage, -${pcOf(1 - F.take * (lv >= 8 ? B.takeLv : 1))}% damage taken. Blows move you ${pcOf(1 - B.push)}% less and stop you for ${pcOf(1 - B.stun)}% less time. Heavy attacks cost ${pcOf(1 - B.heavy)}% less.</p><p><b>Unbreakable Body</b>: in the middle of Dragon Breaker and of your techniques, lighter blows do not stop you. The more Resolve, the harder the blow you can hold. You still lose the health, and ${R.armorCost} Resolve.</p><p><b>Predator’s Momentum</b>: fists that land, one after the other, make you up to ${pcOf(H.tempo * 3)}% quicker and ${pcOf(H.atk * 3)}% stronger. Being hit takes it away.</p><p><b>Mythical Resolve</b>: grows when you hit, interrupt, parry, dodge in time and take real blows. From ${R.names[1]} on, Demolition Fist spends ${R.spend[1]} and Dragon’s Intimidation ${R.spend[2]} to become stronger.</p><h4 style="margin-top:8px">Mastery</h4>${Q.says.map((t, i) => `<p style="color:${i < lv ? 'var(--good)' : 'var(--dim)'}">${i < lv ? '◆' : '◇'} ${i + 1}. ${esc(t)}</p>`).join('')}`; }
  function fullSheet(F) { const X = F.full, B = X.body, v = lvOf(X), n = X.mast.xp[v], K = keyOf; if (!v) return `<h4 style="margin-top:8px">Full Dragon</h4><p>Locked: needs ${X.needs} mastery ${X.need} (now ${lvOf(F.hybrid)}).</p>`; return `<h4 style="margin-top:8px">Full Dragon</h4><p>Hold ${K('gear')} in the Hybrid Form, under the open sky. ${hybCost(X)} stamina. Mastery ${v} / ${X.mast.xp.length}: ${n ? `${player.mastery[X.key] || 0} / ${n} to the next level.` : 'maximum.'}</p>${X.moves.map((a, i) => `<div class="fr"><kbd>${K('fruit' + (i + 1))}</kbd><div><b>${esc(a.name)}</b><small>${abilityDamage(F, a)} damage × ${a.hits} · ${a.stam} stamina · ${cooldownOf(F, a)}s cooldown · ${X.resolve.spend[i]} Resolve if you have it</small><p>${esc(a.info)}</p></div></div>`).join('')}<div class="fr"><kbd>LMB</kbd><div><b>The body of the dragon</b><small>Azure Claw, Serpent Tail, Dragon’s Bite, Azure Coil</small><p>You dive on the enemy and climb back. Only the part of the body that really touches somebody hurts them.</p></div></div><div class="fr"><kbd>RMB</kbd><div><b>Dragon’s Wrath</b><small>40 stamina</small><p>The whole body winds up and opens like a spring. It breaks guards.</p></div></div><div class="fr"><kbd>${K('skill')}</kbd><div><b>Flame Clouds</b><small>${K('skill')} up · ${K('block')} down · ${K('sprint')} fast</small><p>Flying takes energy: hovering a little, speed and height more. It comes back on the ground. At zero you glide down. Up high small enemies cannot reach you; captains and bosses can.</p></div></div><p><b>Mythical Dragon Physique</b> (instead of the others): +${pcOf(B.hp - 1)}% health, +${pcOf(B.melee - 1)}% physical damage, -${pcOf(1 - B.take)}% damage taken. Blows move you ${pcOf(1 - B.push)}% less and stop you for ${pcOf(1 - B.stun)}% less time. But you are a large target.</p><p><b>Azure Scales</b>: ordinary blows hurt another ${pcOf(1 - X.scales.take)}% less.</p><p><b>Sky Sovereignty</b>: you turn, brake and strike in the air without losing height.</p><p><b>Dragon’s Presence</b>: weaker enemies who come for you hesitate for a moment, at most every ${X.presence.cd} seconds. This is not Conqueror’s Haki.</p>${X.mast.says.map((t, i) => `<p style="color:${i < v ? 'var(--good)' : 'var(--dim)'}">${i < v ? '◆' : '◇'} ${i + 1}. ${esc(t)}</p>`).join('')}`; }
  function dragonSheet(F) { const X = F.hybrid, B = X.body, H = X.ferocity, v = lvOf(X), dz = isDrg(); if (!v) return `<h4 style="margin-top:8px">Hybrid Form</h4><p>Locked: needs ${X.needs} mastery ${X.need}.</p>`;
    return `<h4 style="margin-top:8px">Hybrid Form</h4><p>${keyOf('gear')} to transform${dz ? ' back' : ''}. ${hybCost(X)} stamina. Mastery ${v} / ${X.mast.xp.length}: ${X.mast.xp[v] ? `${player.mastery[X.key] || 0} / ${X.mast.xp[v]} to the next level.` : 'maximum.'}</p>${X.moves.flatMap((a, i) => (a.hold ? [[a, i], [a.hold, i, 'Hold ']] : [[a, i]])).map(([a, i, held = '']) => `<div class="fr"><kbd>${held}${keyOf('fruit' + (i + 1))}</kbd><div><b>${esc(a.name)}</b><small>${abilityDamage(F, a)} damage${(a.hits || 1) > 1 ? ' × ' + a.hits : ''} · ${Math.round(a.stam * (!i && v >= 4 ? .85 : 1))} stamina · ${cooldownOf(F, a)}s cooldown · ${X.resolve.spend[i]} Resolve if you have it</small><p>${esc(a.info)}</p></div></div>`).join('')}<div class="fr"><kbd>LMB</kbd><div><b>Claws and tail</b><small>${dz ? seiAtk() + ' attack · ' : ''}with empty hands${bareHands() ? '' : `, or ${keyOf('tech')} to put your weapon away`}</small><p>Dragon Claw, Iron Fang, Savage Tail, Crushing Maul, Azure Devastation. The tail reaches everybody around the front, the fifth blow sends weak enemies far away and leaves you open.</p></div></div><div class="fr"><kbd>RMB</kbd><div><b>Dragon Mauler</b><small>${Math.round(32 * B.heavy)} stamina</small><p>Both hands through the ground. It breaks guards and hits everybody near the claws.</p></div></div><div class="fr"><kbd>${keyOf('skill')}</kbd><div><b>Dragon Dash</b><small>14 stamina · ${X.dash.cd}s cooldown</small><p>One push of both legs. An attack comes out of it at once.</p></div></div><p><b>Enhanced Mythical Constitution</b> (instead of the normal one): +${pcOf(B.hp - 1)}% health, +${pcOf(B.melee - 1)}% physical damage, -${pcOf(1 - B.take)}% damage taken. Blows move you ${pcOf(1 - B.push)}% less and stop you for ${pcOf(1 - B.stun)}% less time. Stamina comes back ${pcOf(1 - B.regen)}% slower.</p><p><b>Dragon Scales</b>: ordinary blows hurt another ${pcOf(1 - X.scales.take)}% less and shake you ${pcOf(1 - X.scales.hold)}% less.</p><p><b>Dragon’s Ferocity</b> (instead of Momentum): blows that land one after the other make you up to ${pcOf(H.tempo * 3)}% quicker and ${pcOf(H.atk * 3)}% stronger.</p><p><b>Predatory Recovery</b>: a whole combo that lands gives back ${Math.round(X.recover.stam * (v >= 8 ? 1.5 : 1))} stamina.</p>${X.mast.says.map((t, i) => `<p style="color:${i < v ? 'var(--good)' : 'var(--dim)'}">${i < v ? '◆' : '◇'} ${i + 1}. ${esc(t)}</p>`).join('')}`; }
  function fruitSheet() {
    const F = COMBAT.FRUITS[player.fruit]; if (!F) return '<div class="fsheet"><h4>Devil Fruit</h4><p>None yet. A fruit is an item: find one, then eat it from the inventory. One per life.</p></div>';
    const lv = masteryLv(F.id), Q = mastOf(F.id), next = Q.xp[lv], own = FK.ask(player, 'sheet', F, KW) || '';
    return `<div class="fsheet" style="--fc:${F.color}"><h4>${esc(F.name)} <small>${esc(F.type)} · ${esc(F.role)}</small></h4><p>${esc(F.passive)} You can no longer swim.</p>${F.moves.map((a, i) => `<div class="fr"><kbd>${keyOf('fruit' + (i + 1))}</kbd><div><b>${esc(a.name)}</b><small>${a.dmg ? abilityDamage(F, a) + ' damage' + ((a.hits || 1) > 1 ? ' × ' + a.hits : '') + ' · ' : ''}${Math.round(a.stam * (F.feline && masteryLv('neko') >= 8 ? .9 : F.azure && !i && lv >= 3 ? .85 : 1))} stamina · ${cooldownOf(F, a)}s cooldown</small><p>${esc(a.info)}</p></div></div>`).join('')}${F.room ? `<div class="fr"><kbd>${keyOf('gear')}</kbd><div><b>ROOM</b><small>no cost · no time limit</small><p>A great sphere opens around you and stays there until you press the key again, wherever you are. You can walk, fight, dodge and use Haki inside it, and walk out of it. It closes if you go to another place. By itself it does no damage: your techniques work inside it.</p></div></div>` : ''}${own}${F.azure ? seiSheet(F, lv, Q) + dragonSheet(F) + fullSheet(F) : ''}${F.quake ? `<div class="fr"><kbd>LMB</kbd><div><b>Tremor fists</b><small>${quakeAtk()} attack · ${keyOf('tech')} to switch between fists and your weapon</small><p>Four blows in a row, a two-handed punch, an uppercut when you end a combo with a heavy attack, a shoulder charge and a ground punch out of a sprint, a hammer from the air and on staggered enemies. Slow to recover: choose the moment.</p></div></div><div class="fr"><kbd>${keyOf('skill')}</kbd><div><b>Tremor Guard</b><small>18 stamina · ${F.resonance.guard.cd}s cooldown</small><p>A quarter of a second in which light attacks near you fall apart. Heavy attacks go through.</p></div></div><h4 style="margin-top:8px">Mastery</h4>${Q.says.map((t, i) => `<p style="color:${i < lv ? 'var(--good)' : 'var(--dim)'}">${i < lv ? '◆' : '◇'} ${i + 1}. ${esc(t)}</p>`).join('')}` : ''}${F.feline ? `<div class="fr"><kbd>LMB</kbd><div><b>Claws</b><small>${clawAtk()} attack · ${keyOf('tech')} to switch between claws and your weapon</small><p>Four blows in a row, a heavy kick, a spin when you end a combo with a heavy attack, a lunge out of a sprint, a rising claw out of a dodge, a dive from a leap, and a finisher on staggered enemies.</p></div></div><h4 style="margin-top:8px">Mastery of the human form</h4>${Q.says.map((t, i) => `<p style="color:${i < lv ? 'var(--good)' : 'var(--dim)'}">${i < lv ? '◆' : '◇'} ${i + 1}. ${esc(t)}</p>`).join('')}<h4 style="margin-top:8px">Hybrid Form</h4>${hybWhy() ? `<p>Locked: ${hybWhy()}.</p>` : `<p>${keyOf('gear')} to transform. ${F.hybrid.cost} stamina. Stronger and faster, but stamina comes back slower and heavy blows leave you open. Mastery ${hybLv()} / ${F.hybrid.mast.xp.length}: ${p2xp()}</p>`}${F.hybrid.mast.says.map((t, i) => `<p style="color:${i < hybLv() ? 'var(--good)' : 'var(--dim)'}">${i < hybLv() ? '◆' : '◇'} ${i + 1}. ${esc(t)}</p>`).join('')}<p><small>${F.stages.filter((v) => !v.ready).map((v) => v.name).join(', ')}: not in the game yet.</small></p>` : ''}${`<p>Mastery ${lv} / ${Q.xp.length}: ${next ? `${masteryXp(F.id)} / ${next} to the next level` : 'complete'}. Every level gives +${Math.round(Q.dmg * 1000) / 10}% damage and -${Math.round(Q.cd * 1000) / 10}% cooldown.</p>`}${gearSheet(F)}</div>`;
  }
  const raceSheet = () => { const r = byId(CC.RACES, PC.race), RF = COMBAT.RACE_FLAME[PC.race]; return `<div class="fsheet"><h4>${esc(r.name)}</h4>${r.trait ? `<p>${esc(r.trait)}</p>` : ''}${RF ? `<p>Press <kbd>${keyOf('flame')}</kbd> to light or put out the flame.</p>` : ''}</div>`; };
  const keyOf = (a) => IN.name(IN.binds[a][IN.device === 'pad' ? 'pad' : 'kb']);
  function renderPowers() {
    const p = player, F = COMBAT.FRUITS[p.fruit], RF = COMBAT.RACE_FLAME[PC.race], armed = !!(HT.arm || HT.king), fs = fruitEl, hs = $('#hslot'), fl = $('#flame');
    const dear = (a) => p.st < a.stam * 0.5 || p.exhausted, key = [p.fruit, FK.ask(p, 'hudKey', p), p.fcd.map((v) => Math.ceil(v * 5)), F && movesOf(F).map(dear), F && masteryLv(F.id), p.gear, Math.ceil((p.gearT || 0) * 4), Math.ceil(p.gearCd || 0), p.airN, p.g5, nRank(), isCat() && [Math.round(p.mom), clawOn(), masteryXp('neko'), p.tf.neko, p.form, hybLv(), p.mastery.nekoH, Math.ceil(p.formCd || 0), Math.ceil(p.dashCd || 0)], isSei() && [Math.round(p.rs), Math.round(p.hm), seiOn(), masteryXp('seiryu'), p.tf.seiryu, p.tf.dragon, p.tf.azure, bareHands(), p.form, p.form === 'dragon' && [Math.round(p.fe / 2), Math.round(p.z / 3), Math.sign(Math.round((p.zv || 0) / 13)), p.sprinting, p.feOut, Math.hypot(p.vx, p.vy) > 24], p.mastery.seiryuD, hybLv(), p.mastery.seiryuH, Math.ceil(p.formCd || 0), Math.ceil(p.dashCd || 0), Math.ceil(p.fire || 0), Math.ceil(p.fireCd || 0)], isQuake() && [Math.round(p.qc), fistOn(), masteryXp('gura'), p.tf.gura, Math.ceil(p.wardCd)], Math.ceil(p.gig || 0), ZONES.filter((z) => z.look === 'rubber' && z.own).length, gearWhy(GEARBY.bounceman), gearWhy(GEARBY.snakeman), gearWhy(N5), Object.values(p.buffs).map((b) => b.id + Math.ceil(b.t)), armed, p.haki > 0, Math.ceil(p.haki > 0 ? p.haki : p.hakiCd), !!p.rm, p.rm && ROOM.inside(p), IN.device, ['fruit1', 'fruit2', 'fruit3', 'haki', 'flame', 'gear'].map(keyOf), p.flame, Math.round(p.heat), Math.ceil(p.flameCd)].join(); if (key === lastPow) return; lastPow = key;
    fs.style.display = F ? '' : 'none'; hs.style.display = armed ? '' : 'none'; fl.style.display = RF ? '' : 'none'; // nothing at all until a fruit is eaten
    if (F) {
      const B = Object.values(p.buffs).filter((b) => b.id !== 'burst').map((b) => `<em>${{ split: 'Split', room: 'Room', phoenix: 'Phoenix', leopard: 'Leopard', spent: 'Worn out', dazzle: 'Dazzled', meal: esc(b.name || 'Meal'), care: 'Good hands', read: 'Sharp eyes' }[b.id]} ${Math.ceil(b.t)}s</em>`).join('');
      const G = gearOf(p), MV = movesOf(F), id = F.id + (p.form === 'dragon' ? 'full' : p.form === 'hybrid' && F.hybrid ? 'hyb' : p.form === 'leopard' ? 'leo' : '') + (p.gear || '') + (p.gear === 'gear5' ? p.g5 : ''); fs.classList.toggle('g5', p.gear === 'gear5'); fs.classList.toggle('nk', F.id === 'neko' || F.id === 'gura' || F.id === 'seiryu' || !!F.room); fs.classList.toggle('sz', F.id === 'seiryu'); fs.classList.toggle('dz', isDrg()); fs.classList.toggle('qk', F.id === 'gura'); fs.classList.toggle('geared', !!G); fs.classList.toggle('ending', !!G && p.gearT < G.warn);
      if (fs.dataset.f !== id) { fs.dataset.f = id; fs.querySelector('.fic').innerHTML = ''; fs.querySelector('.fic').append(p.form === 'dragon' && F.full ? PX.icon(F.full.icon, 4, { k: '#3f97dd', y: '#ffd23a', b: '#7ad4ff' }) : p.form === 'hybrid' && F.hybrid ? PX.icon(F.hybrid.icon, 4) : G ? PX.icon(G.id, 4) : PX.icon('fruit_' + F.id, 4, { c: F.color, d: F.dark })); fs.style.setProperty('--fc', G ? G.color : F.color); }
      write('fnm', G ? `<b class="gn">${G.name}${G.title ? `<i class="gt">${G.title}</i>` : ''}</b><small>${Math.ceil(p.gearT)}s · ${keyOf('gear')} to stop</small><div class="gbar"><i style="width:${clamp(p.gearT / G.dur * 100, 0, 100)}%"></i></div>${G.sets ? `<small class="sets"><kbd>${keyOf('tech')}</kbd>${G.sets.map((n, i) => `<b class="${i === p.g5 ? 'on' : ''}">${n}</b>`).join('')}</small><small>${p.gig > 0 ? `<b style="display:inline;color:#fff">GIANT ${Math.ceil(p.gig)}s</b> · ` : ''}Rubber ${ZONES.filter((z) => z.look === 'rubber' && z.own).length}/${G.env.max} · Rebounds ${'●'.repeat(Math.max(0, p.airN || 0))}${'○'.repeat(Math.max(0, nBounces() - (p.airN || 0)))}</small>` : G.air ? `<small>Air rebounds ${'●'.repeat(Math.max(0, p.airN))}${'○'.repeat(Math.max(0, G.air.bounces - p.airN))}</small>` : ''}` : F.feline ? catHud(F) : F.azure ? seiHud(F) : F.quake ? quakeHud(F) : F.room ? `<b>${esc(F.name)}</b><small class="x">${esc(F.type)}</small><div class="clw"><kbd>${keyOf('gear')}</kbd><b class="${p.rm ? 'on' : ''}">ROOM open</b><b class="${p.rm ? '' : 'on'}">Closed</b></div>${p.rm && ROOM.whole(p) && !ROOM.inside(p) ? '<small style="display:block">You are outside it</small>' : ''}` : `<b>${esc(F.name)}</b><small class="x">${esc(F.type)} · Mastery ${masteryLv(F.id)}/${COMBAT.MASTERY.xp.length}</small>${B}${F.gears && !(gearWhy(GEARBY.gear2) && gearWhy(GEARBY[tapGear()])) ? `<small class="gh"><kbd>${keyOf('gear')}</kbd> ${p.gearCd > 0 ? 'Gears in ' + Math.ceil(p.gearCd) + 's' : GEARBY[tapGear()].name + ' ready'}${gearWhy(GEARBY.gear3) && gearWhy(GEARBY.bounceman) && gearWhy(GEARBY.snakeman) && gearWhy(N5) ? '' : ' · hold: choose'}</small>` : ''}`, (v) => { fs.querySelector('.fnm').innerHTML = v; });
      const pal = G && G.id === 'gear5' ? { k: '#e8b8ff', p: '#fff0d8', w: '#ffffff', y: '#ffd84a', n: '#a878d8', r: '#ff5a78' } : G ? { k: '#ffb0a0', r: '#ff5a48', R: '#ff5a48', b: '#6a8ac8' } : { k: F.color, R: F.color };
      write('fab', id + MV.map((a, i) => (a.short || a.name) + a.icon + keyOf('fruit' + (i + 1))).join('|'), () => { // the three abilities: names, keys and icons stay, only what moves is written again (below)
        const box = fs.querySelector('.fab'); box.innerHTML = MV.map((a, i) => `<div><i></i><kbd>${keyOf('fruit' + (i + 1))}</kbd><span>${esc(a.short || a.name)}</span><small></small></div>`).join(''); ROWS = [...box.children].map((e, i) => { if (MV[i].icon) e.insertBefore(PX.icon(MV[i].icon, 2, pal), e.querySelector('span')); return { e, bar: e.firstChild, says: e.lastChild }; }); for (const k of ['c', 'w', 't']) for (let i = 0; i < 9; i++) was['ab' + k + i] = null; });
      MV.forEach((a, i) => { const cd = p.fcd[i], full = cooldownOf(F, a), R = ROWS[i]; write('abc' + i, `ab ${cd > 0 ? 'cd' : ''} ${dear(a) ? 'low' : ''} ${i === 2 ? 'sig' : ''}`, (v) => { R.e.className = v; }); wide('abw' + i, R.bar, cd > 0 ? Math.min(100, (cd / full) * 100) : 0);
        write('abt' + i, a.hlv > hybLv() ? 'Hybrid ' + a.hlv : a.lv > masteryLv(F.id) ? 'Mastery ' + a.lv : a.rank > nRank() ? 'Rank ' + a.rank : cd > 0 ? Math.ceil(cd) + 's' : Math.round(a.stam * (F.feline && masteryLv('neko') >= 8 ? .9 : F.azure && !i && !isFull() && (isDrg() ? hybLv() >= 4 : masteryLv('seiryu') >= 3) ? .85 : 1)) + ' ST', (v) => { R.says.textContent = v; }); });
    }
    if (F) kitPanel(fs, p, F);
    if (RF) { const sera = PC.race === 'seraphim'; fl.className = 'box ' + (p.flame ? 'on' : 'offf') + (sera ? ' sera' : ''); fl.innerHTML = `<b>${esc(RF.name)}: ${p.flame ? 'ON' : p.buffs.burst ? 'BURST' : 'OFF'}</b><small>${keyOf('flame')}${p.flameCd > 0 ? ' · ' + Math.ceil(p.flameCd) + 's' : ''}</small><div><i style="width:${p.heat}%"></i></div>`; }
    if (armed) { hs.innerHTML = `<small>${keyOf('haki')}</small>${p.haki > 0 || p.hakiCd > 0 ? `<em>${Math.ceil(p.haki > 0 ? p.haki : p.hakiCd)}</em>` : !HT.arm && p.kingCd > 0 ? `<em>${Math.ceil(p.kingCd)}</em>` : ''}`; hs.prepend(PX.icon('fist', 6, { p: '#2a1a4a', k: '#a98aff' })); hs.classList.toggle('off', !(p.haki > 0) && (HT.arm ? p.hakiCd > 0 : p.kingCd > 0)); hs.classList.toggle('lit', p.haki > 0); }
  }
  // the two moves of the weapon in your hand (F and Y, swords.js): their own panel, beside the fruit's. A weapon without moves of its own shows nothing
  const wmEl = $('#wmoves'); let WROWS = [];
  // F is sometimes the fruit's own for as long as you fight its way (Y always stays the weapon's)
  const fTaken = () => (isFull() ? 'Flying' : isHyb() && clawOn() && hybLv() >= 8 ? 'Predator Dash' : fistOn() ? 'Tremor Guard' : isDrg() && seiOn() ? 'Dragon Dash' : '');
  const boundKey = (a) => (IN.binds[a][IN.device === 'pad' ? 'pad' : 'kb'] ? keyOf(a) : '—'); // Y has no button of its own on a controller
  function renderWeaponMoves() {
    const p = player, w = p.wb.w, ids = SWORDS.of(w.id);
    write('wmOn', !!ids, (on) => { wmEl.style.display = on ? '' : 'none'; });
    if (!ids) return;
    const keys = ['skill', 'skill2', 'styletech'].map(boundKey), taken = fTaken(), T = techSkill();
    write('wmRows', w.id + '|' + T.name + '|' + keys.join('|'), () => {
      const box = wmEl.querySelector('.wab'); box.innerHTML = [...ids.map((id) => SWORDS.MOVES[id].name), T.name].map((name, i) => `<div><i></i><kbd>${esc(keys[i])}</kbd><span>${esc(name)}</span><small></small></div>`).join('');
      WROWS = [...box.children].map((e) => ({ e, bar: e.firstChild, says: e.lastChild })); for (const k of ['c', 'w', 't']) for (let i = 0; i < 3; i++) was['wm' + k + i] = null;
    });
    ids.forEach((id, i) => {
      const M = SWORDS.MOVES[id], cd = (p.wcd && p.wcd[id]) || 0, cost = Math.round(M.stam * p.wb.stamMul * (famWeapon().stam || 1) * famSave()), off = i === 0 && taken, R = WROWS[i];
      write('wmc' + i, `ab ${off ? 'off' : cd > 0 ? 'cd' : ''} ${p.st < cost * 0.5 || p.exhausted ? 'low' : ''}`, (v) => { R.e.className = v; });
      wide('wmw' + i, R.bar, !off && cd > 0 ? Math.min(100, (cd / M.cd) * 100) : 0);
      write('wmt' + i, off || (cd > 0 ? Math.ceil(cd) + 's' : cost + ' ST'), (v) => { R.says.textContent = v; });
    });
    // the third row: the technique of your style
    const R = WROWS[2], why = techWhy(), cd = p.tcd || 0, cost = Math.round(T.stam * p.wb.stamMul * (famWeapon().stam || 1) * famSave());
    write('wmc2', `ab ${why ? 'off' : cd > 0 ? 'cd' : ''} ${p.st < cost * 0.5 || p.exhausted ? 'low' : ''}`, (v) => { R.e.className = v; });
    wide('wmw2', R.bar, !why && cd > 0 ? Math.min(100, (cd / FAMILIES.tech.cd) * 100) : 0);
    write('wmt2', why || (cd > 0 ? Math.ceil(cd) + 's' : cost + ' ST'), (v) => { R.says.textContent = v; });
  }
  // what a fruit of its own file adds under the three abilities
  function kitPanel(fs, p, F) { const html = FK.ask(p, 'hud', p, F, KW) || ''; let el = fs.querySelector('.fkit'); if (!el) { if (!html) return; el = document.createElement('div'); el.className = 'fkit'; el.style.gridColumn = '1/-1'; fs.append(el); was.fkit = ''; } write('fkit', html, (v) => { el.innerHTML = v; }); }
  // the panel of the Leopard: mastery, passive, momentum, what your hands are doing
  function seiHud(F) { const p = player, L = resLv(), R = F.resolve, cuts = [0, ...R.at, 100], seg = [0, 1, 2].map((i) => `<u class="${i === 2 && L > 1 ? 'full' : ''}"><i style="width:${clamp((p.rs - cuts[i]) / (cuts[i + 1] - cuts[i]), 0, 1) * 100}%"></i></u>`).join(''), h = huntLv(); if (isFull()) return fullHud(F, seg, L); const X = F.hybrid, dz = isDrg(), tr = hybLv() ? `<small class="gh">${dz && seiOn() ? `<kbd>${keyOf('skill')}</kbd> Dash${p.dashCd > 0 ? ' ' + Math.ceil(p.dashCd) + 's' : ''} · ` : ''}<kbd>${keyOf('gear')}</kbd> ${dz ? 'human' + (lvOf(F.full) ? ` · hold: ${p.formCd > 0 ? 'Dragon in ' + Math.ceil(p.formCd) + 's' : 'Full Dragon'}` : '') : p.formCd > 0 ? 'Hybrid in ' + Math.ceil(p.formCd) + 's' : 'Hybrid Form ready'}</small>` : ''; if (dz) return `<b class="gn" style="--fc:${X.color}">${X.name}</b><small class="x">Model: Seiryu · Hybrid mastery ${hybLv()}/${X.mast.xp.length}</small><small class="x">Mythical Resolve</small><div class="mom">${seg}<b>${R.names[L]}</b></div><small class="hunt">${X.ferocity.name} <s><i style="width:${Math.round(p.hm)}%"></i></s><b>${'◆'.repeat(h)}${'◇'.repeat(3 - h)}</b></small>${bareHands() ? '' : `<div class="clw"><kbd>${keyOf('tech')}</kbd><b class="${seiOn() ? 'on' : ''}">Claws</b><b class="${seiOn() ? '' : 'on'}">Weapon</b></div>`}${tr}`; return `<b>Uo Uo no Mi</b><small class="x">Model: Seiryu · Mastery ${masteryLv('seiryu')}/${F.mast.xp.length}</small><small class="x">Mythical Resolve</small><div class="mom">${seg}<b>${R.names[L]}</b></div><small class="hunt">Momentum <s><i style="width:${Math.round(p.hm)}%"></i></s><b>${'◆'.repeat(h)}${'◇'.repeat(3 - h)}</b></small>${bareHands() ? '' : `<div class="clw"><kbd>${keyOf('tech')}</kbd><b class="${seiOn() ? 'on' : ''}">Dragon fists</b><b class="${seiOn() ? '' : 'on'}">Weapon</b></div>`}${tr}`; }
  function fullHud(F, seg, L) { const p = player, X = F.full, f = X.fly, sp = Math.hypot(p.vx, p.vy), st = p.feOut ? 'coming down' : !(p.z > 0) ? 'on the ground' : p.zv > 12 ? 'climbing' : p.zv < -12 ? 'descending' : p.sprinting ? 'fast flight' : sp > 24 ? 'flying' : 'hovering'; return `<b class="gn" style="--fc:${X.color}">${X.name}</b><small class="x">Model: Seiryu · Dragon mastery ${hybLv()}/${X.mast.xp.length}</small><small class="x">Mythical Resolve</small><div class="mom">${seg}<b>${F.resolve.names[L]}</b></div><small style="display:block">Flight energy · ${st}</small><div class="mom fly ${p.fe < f.low || p.feOut ? 'low' : ''}"><u><i style="width:${Math.round(p.fe)}%"></i></u><b>${Math.round(p.z / f.max * 100)} m</b></div><small class="gh"><kbd>${keyOf('skill')}</kbd> up · <kbd>${keyOf('block')}</kbd> down · <kbd>${keyOf('gear')}</kbd> hybrid${lvOf(X) >= X.flame.need ? ` · hold: ${p.fire > 0 ? 'burning ' + Math.ceil(p.fire) + 's' : p.fireCd > 0 ? 'Flame in ' + Math.ceil(p.fireCd) + 's' : X.flame.name}` : ''}</small>`; }
  function quakeHud(F) { const p = player, lv = masteryLv('gura'), L = qLv(), C = F.charge, cuts = [0, ...C.at, 100], seg = [0, 1, 2].map((i) => `<u class="${i === 2 && L > 1 ? 'full' : ''}"><i style="width:${clamp((p.qc - cuts[i]) / (cuts[i + 1] - cuts[i]), 0, 1) * 100}%"></i></u>`).join(''); return `<b>${esc(F.name)}</b><small class="x">${esc(F.type)} · Mastery ${lv}/${F.mast.xp.length}</small><small class="x">Tremor Resonance: on</small>${lv >= 5 ? `<div class="mom">${seg}<b>${C.names[L]}</b></div>` : '<small class="x">Quake Charge: mastery 5</small>'}<div class="clw"><kbd>${keyOf('tech')}</kbd><b class="${fistOn() ? 'on' : ''}">Tremor</b><b class="${fistOn() ? '' : 'on'}">${bareHands() ? 'Fists' : 'Weapon'}</b>${fistOn() ? `<kbd>${keyOf('skill')}</kbd><span>Guard${p.wardCd > 0 ? ' ' + Math.ceil(p.wardCd) + 's' : ''}</span>` : ''}</div>${bareHands() ? '' : `<small class="x">${fistOn() ? 'Empty hands: your weapon is on your back' : 'Abilities put your weapon away by themselves'}</small>`}`; }
  function catHud(F) { const p = player, lv = masteryLv('neko'), L = momLv(), M = F.momentum, cuts = [0, ...M.at, 100], seg = [0, 1, 2, 3].map((i) => { const k = clamp((p.mom - cuts[i]) / (cuts[i + 1] - cuts[i]), 0, 1) * 100; return `<u class="${i === 3 && L > 2 ? 'full' : ''}"><i style="width:${k}%"></i></u>`; }).join(''); const X = F.hybrid, hy = isHyb(), hl = hybLv(); return `<b${hy ? ' class="gn" style="--fc:#e8a04a"' : ''}>${hy ? 'Hybrid Form' : 'Neko Neko no Mi'}</b><small class="x">${hy ? `Neko Neko no Mi · Hybrid ${hl}/${X.mast.xp.length}` : `Model: Leopard · Mastery ${lv}/${F.mast.xp.length}`}</small><small class="x">${hy ? `Apex Instinct: ${hl >= 7 ? 'full' : 'partial'}${hl >= 8 && clawOn() ? ` · ${keyOf('skill')} Dash${p.dashCd > 0 ? ' ' + Math.ceil(p.dashCd) + 's' : ''}` : ''}` : 'Feline Instinct: on'}</small>${hl ? `<div class="clw"><kbd>${keyOf('gear')}</kbd><b class="${hy ? '' : 'on'}">Human</b><b class="${hy ? 'on' : ''}">Hybrid${!hy && p.formCd > 0 ? ' ' + Math.ceil(p.formCd) + 's' : ''}</b></div>` : ''}${lv >= 5 ? `<div class="mom">${seg}<b>${M.names[L]}</b></div>` : '<small class="x">Predator Momentum: mastery 5</small>'}<div class="clw"><kbd>${keyOf('tech')}</kbd><b class="${clawOn() ? 'on' : ''}">Claws</b><b class="${clawOn() ? '' : 'on'}">${bareHands() ? 'Fists' : 'Weapon'}</b></div>${bareHands() ? '' : `<small class="x">${clawOn() ? 'Empty hands: your weapon is on your back' : 'Abilities put your weapon away by themselves'}</small>`}`; }
  // ----- the Gear wheel: hold the key, push a direction, let go -----
  function wheelDraw() {
    const el0 = $('#gears'); el0.classList.toggle('on', WHEEL.open); if (!WHEEL.open) return; const p = player, L = [{ id: null, name: 'Base form', color: COMBAT.FRUITS.gomu.color }, ...COMBAT.GEARS];
    const key = [WHEEL.sel, p.gear, Math.ceil(p.gearCd || 0), masteryLv('gomu'), p.tf.max, p.tf.bounceman, p.tf.snakeman, p.tf.gear5].join(); if (key === WHEEL.key) return; WHEEL.key = key;
    el0.innerHTML = `<div class="hub">${WHEEL.sel < 0 ? 'Choose a Gear' : esc(L[WHEEL.sel].name) + (L[WHEEL.sel].role ? `<small>${esc(L[WHEEL.sel].role)}</small>` : '')}</div>` + L.map((G, i) => { const a = (-90 + 360 / L.length * i) * Math.PI / 180, why = G.id ? gearWhy(G) : ''; return `<div class="w ${i === WHEEL.sel ? 'sel' : ''} ${why ? 'no' : ''} ${(p.gear || null) === G.id ? 'cur' : ''}" style="left:${50 + Math.cos(a) * 36}%;top:${50 + Math.sin(a) * 36}%;--c:${G.color || '#8a92a8'}"><b>${G.short || G.name}</b><small>${G.gear ? 'Gear ' + G.gear + ' · ' : ''}${(p.gear || null) === G.id ? 'active' : why || (G.id && p.gearCd > 0 ? Math.ceil(p.gearCd) + 's' : G.id ? G.cost + (G.gear ? ' ST' : ' stamina') : 'normal')}</small></div>`; }).join('');
  }
  function wheelTick() {
    if (IN.pressed('gear') && FK.ask(player, 'gear', player, KW)) return;
    const p = player, W = WHEEL, F = COMBAT.FRUITS[p.fruit]; if (F && F.room) { if (W.open || W.down) { W.open = W.down = false; wheelDraw(); } if (IN.pressed('gear')) roomKey(); return; } // ROOM answers the moment the key goes down
    if (IN.pressed('gear')) { W.at = performance.now(); W.down = true; W.sel = -1; W.mx = 0; }
    if (!W.down) return; const held = IN.down('gear'), dt = performance.now() - W.at; if (held && dt > 260 && isFull() && p.state !== 'dead') { W.down = false; flameKey(); return; } if (held && dt > 260 && F && (F.full || F.leopard) && p.form === 'hybrid' && p.state !== 'dead') { W.down = false; gearKey(F.full ? 'dragon' : 'leopard'); return; }
    if (held && dt > 240 && !W.open && F && F.gears && p.state !== 'dead') { W.open = true; W.key = ''; tone(420, .05, 'triangle', .05); }
    if (W.open) { const m = IN.move(), v = m.mag > .5 ? [m.x, m.y] : W.mx ? W.mx : null; if (v) { const a = Math.atan2(v[1], v[0]) * 180 / Math.PI; let b = 0, bd = 1e9; const N = COMBAT.GEARS.length + 1; for (let i = 0; i < N; i++) { const d = Math.abs(((a - (-90 + 360 / N * i)) % 360 + 540) % 360 - 180); if (d < bd) { bd = d; b = i; } } if (b !== W.sel) { W.sel = b; tone(500 + b * 40, .04, 'triangle', .04); } } }
    if (!held || p.state === 'dead') { const open = W.open, sel = W.sel; W.down = W.open = false; if (p.state !== 'dead') { if (!open) gearKey(p.gear || tapGear()); else if (sel >= 0) { const id = sel ? COMBAT.GEARS[sel - 1].id : null; if (id !== p.gear) gearKey(id); } } }
    wheelDraw();
  }
  addEventListener('mousemove', (e) => { if (WHEEL.open) { const x = e.clientX - innerWidth / 2, y = e.clientY - innerHeight / 2; if (Math.hypot(x, y) > 50) WHEEL.mx = [x, y]; } });
  function renderEquip() {
    const w = player.wb.w, ws = $('#wslot'); ws.innerHTML = ''; ws.style.setProperty('--rc', ITEMS.RARITY[w.rarity].color); ws.appendChild(ITEMS.picture(w) || PX.weaponIcon(player.wb.kind, 3, null, /^katana[23]/.test(player.wb.kind) || w.id === 'unarmed' ? null : w.id));
    const off = inv.def(inv.get(inv.equip.off)); if (off && !/^katana[23]/.test(player.wb.kind)) { const oc = PX.weaponIcon(off.kind, 1, null, off.id); oc.className = 'pxi offw'; ws.appendChild(oc); }
    const fs = $('#fslot'); [...fs.querySelectorAll('canvas')].forEach((c) => c.remove());
    const qd = inv.def(inv.get(inv.equip['q' + (player.quick + 1)])); if (qd) { const c = itemIcon(qd, 54).cloneNode(); c.getContext('2d').drawImage(itemIcon(qd, 54), 0, 0); c.style.width = c.style.height = '54px'; fs.prepend(c); }
    $('#qdots').innerHTML = [0, 1, 2, 3].map((i) => `<i class="${i === player.quick ? 'on' : ''} ${inv.equip['q' + (i + 1)] ? 'full' : ''}"></i>`).join('');
    $('#winfo').innerHTML = `<b style="color:${ITEMS.RARITY[w.rarity].color === '#b8b0a0' ? 'var(--parch)' : ITEMS.RARITY[w.rarity].color}">${esc(w.name)}</b><span><b class="stl">${esc(styleDef.name)}</b>${(styleDef.blades || 1) > 1 ? ` · ${{ katana: 1, katana2: 2, katana3: 3 }[player.wb.kind] || 0} of ${styleDef.blades} swords` : ''} · ATK ${player.wb.atk}${FAM() && famXp(famId()) ? ` · Mastery ${famRank()}` : ''}${player.wb.compat ? '' : ' · <em style="color:var(--bad)">unsuited</em>'}</span><span> · ${qd ? esc(qd.name) : 'Quick slot ' + (player.quick + 1) + ' empty'} · Load <em style="color:${ST.band.color};font-style:normal">${ST.band.name}</em></span>`;
  }
  // key hints: 0 = none, 1 = the five that matter, 2 = all. A tall Devil Fruit panel leaves room for the short list only
  let hintSet = 1; try { const v = localStorage.getItem('mds.hints'); if (v != null) hintSet = clamp(+v | 0, 0, 2); } catch (e) {}
  let hintWas = -1; const hintsNow = () => Math.min(hintSet, player.gear || player.fruit === 'neko' || player.fruit === 'gura' || player.fruit === 'seiryu' || FK.has(player.fruit) ? 1 : 2);
  function renderPrompts() { drawPrompts(); renderHUD(); }
  function drawPrompts() { const hints = hintWas = hintsNow();
    const L = [['light', 'Light attack'], ['heavy', 'Heavy attack'], ['dodge', 'Dodge / roll'], ['block', isFull() && player.z > 0 ? 'Fly down' : IN.device === 'pad' ? 'Block · tap to parry' : 'Hold: block · tap: parry'], ['lock', 'Lock-on'], ['skill', isFull() ? 'Fly up' : isDrg() && seiOn() ? 'Dragon Dash' : isHyb() && clawOn() && hybLv() >= 8 ? 'Predator Dash' : fistOn() ? 'Tremor Guard' : (FK.armed(player, player) && FK.of(player).skill) || player.wb.skill.name], ...(SWORDS.of(player.wb.w.id) ? [['skill2', player.wb.w.skill2]] : []), ['heal', 'Use quick item'], ['quickNext', 'Next quick slot'], ['inventory', 'Inventory'], ['equipment', 'Equipment'], ['sprint', 'Sprint'], ['pause', 'Menu']].filter(([a]) => hints === 2 || (hints === 1 && ['light', 'heavy', 'dodge', 'block', 'pause'].includes(a)));
    $('#prompts').innerHTML = L.map(([a, t]) => IN.prompt(a, t)).filter(Boolean).join('');
  }
  function renderQuest() { if (PC.voyage === 'new' && !WORLD.seen.has('dawn') && !(window.STORY && STORY.line()) && !(window.QUEST2 && QUEST2.line()) && player.mq.s === 0 && player.nq.s === 0 && player.wq.s === 0) { $('#quest').innerHTML = `<h4>${esc(PLACE.name)}</h4>` + (GROVE.at ? `<p class="gr">Grove ${GROVE.at.n}${GROVE.at.name ? ' · ' + esc(GROVE.at.name) : ''}</p>` : '') + (CREWSHIP.doc.dock === 'open-sea' && !CREWSHIP.doc.trip ? '<div>Take the wheel and set a course for Sabaody.</div>' : ''); return; } // a new journey is not sent anywhere: no lesson is forced on it (the list is in the Journal)
    const open = QUESTS.filter((q) => !done.has(q.id)), told = (window.QUEST2 && QUEST2.line()) || (window.STORY && STORY.line()); $('#quest').innerHTML = `<h4>${esc(PLACE.name)} <small>${done.size}/${QUESTS.length}</small></h4>` + (GROVE.at ? `<p class="gr">Grove ${GROVE.at.n}${GROVE.at.name ? ' · ' + esc(GROVE.at.name) : ''}</p>` : '') + (player.mq.s === 1 ? trials().filter((t) => !t[1]).map((t) => `<div style="color:#ff93a4">${esc(t[0])}</div>`).join('') : player.mq.s > 1 && player.mq.s < 4 ? '<div style="color:#ff93a4">Go back to Old Morrow</div>' : '') + (player.nq.s === 1 ? STELES.filter((_, i) => !(player.nq.k & (1 << i))).map((q) => `<div style="color:#ffe9a8">Read ${q.name.toLowerCase()}</div>`).join('') || '<div style="color:#ffe9a8">Go back to Mama Dunbo</div>' : TRIAL.q === 'nika4' ? `<div style="color:#ffe9a8">${esc(LESSON() || '')}</div>` : player.nq.s > 1 && player.nq.s < 6 ? '<div style="color:#ffe9a8">Mama Dunbo is waiting</div>' : '') + (player.wq.s === 1 || (player.wq.s === 2 && TRIAL.loan) ? trialsW().filter((t) => !t[1]).map((t) => `<div style="color:#d898f0">${esc(t[0])}</div>`).join('') : player.wq.s > 1 && player.wq.s < 5 ? '<div style="color:#d898f0">Go back to Sister Wren</div>' : '') + (told ? `<div style="color:#f4cc64">${esc(told.title)}<br><span style="color:#f8ecd4">${esc(told.text)}</span></div>` : open.length ? `<div>${esc(open[0].text)}</div>` : '<div class="ok">You are ready for the Grand Line!</div>'); [...$('#quest').querySelectorAll(':scope > div')].slice(1).forEach((e) => e.remove()); } // one quest at a time: a trial under way comes first. The whole list is in the Quest Log
  IN.onDevice(() => { renderPrompts(); if (menu.open) renderMenu(); });

  // =============== MENUS ===============
  const SETTINGS_ONLY = new URLSearchParams(location.search).has('settings'); // opened from the main menu: only the settings, and Back goes there
  let confirmReset = false;
  const menu = { open: null, stack: [], cur: 0, tab: 0, draft: null, captureFor: null, pending: null };
  const menuEl = $('#menu'), mbody = $('#mbody');
  function openMenu(id, push) { confirmReset = false; if (push && menu.open) menu.stack.push([menu.open, menu.cur, menu.tab]); else menu.stack = []; menu.open = id; menu.cur = 0; menu.tab = 0; menu.fresh = true; if (id === 'controls') menu.draft = JSON.parse(JSON.stringify(IN.binds)); menuEl.classList.add('on'); renderMenu(); }
  function closeMenu() { confirmReset = false; if (menu.stack.length) { const [id, c, t] = menu.stack.pop(); menu.open = id; menu.cur = c; menu.tab = t; renderMenu(); return; } if (SETTINGS_ONLY) { location.href = 'index.html'; return; } menu.open = null; menuEl.classList.remove('on'); }
  const MI = (html, fn, cls = '') => ({ html, fn, cls });
  const CTABS = ['Movement', 'Combat', 'Interaction', 'Inventory and Menus', 'Controller'];
  // beside a menu line, its key or button on the device being used (nothing when a controller has none for it)
  const tag = (a) => { const c = IN.binds[a][IN.device === 'pad' ? 'pad' : 'kb']; return c ? `<small>${IN.name(c)}</small>` : ''; };
  function menuItems() {
    const p = player;
    switch (menu.open) {
      case 'pause': return { title: NET.online ? 'Menu <small style="font-size:18px;color:var(--dim)">online: the island does not pause</small>' : 'Paused', items: [
        MI('Resume', () => closeMenu()), MI(`Inventory ${tag('inventory')}`, () => { closeMenu(); UI().open('inventory'); }), MI(`Character ${tag('character')}`, () => { closeMenu(); LV().open('sheet'); }),
        ...(p.fruit ? [MI('Devil Fruit moves', () => openMenu('character', true))] : []),
        MI(`Equipment ${tag('equipment')}`, () => { closeMenu(); UI().open('equipment'); }), MI(`Haki Tree ${tag('hakitree')}`, () => { closeMenu(); window.HAKIUI.open(); }), MI(`Map ${tag('map')}`, () => openMenu('map', true)), MI(`Quest Log ${tag('quests')}`, () => openMenu('quests', true)),
        MI(`Wanted poster <small>${berry(p.bounty)}</small>`, () => openMenu('wanted', true)),
        MI(NET.online ? `Online room <small>${NET.code} · ${crewmates.size + 1} pirate${crewmates.size ? 's' : ''}</small>` : 'Play online with friends', () => openMenu('online', true)),
        MI('Settings', () => openMenu('settings', true)), MI('Start over (items, chests, Devil Fruit, bounty)', () => { if (confirmReset) { clearTimeout(saveT); saveT = null; forgetSave(); location.reload(); } else { confirmReset = true; toast('Select again to confirm: you go back to your starting gear, with no Devil Fruit and no bounty.'); } }), MI('Main Menu', () => { saveNow(); if (NET.online) NET.leave(); location.href = 'index.html'; }), ...(TESTER.menu ? [MI('Developer Testing Mode', () => openMenu('dev', true))] : []) ] };
      case 'dev': if (TESTER.menu) return TESTER.menu.page(menu, MI); break;
      case 'settings': return { title: 'Settings', items: [MI('Controls', () => openMenu('controls', true)), MI(`Sound: ${soundOn ? 'On' : 'Off'}`, () => { soundOn = !soundOn; try { localStorage.setItem('mds.sound', soundOn ? '1' : '0'); } catch (e) {} renderMenu(); }), MI(`Camera shake: ${shakeOn ? 'on' : 'off'}`, () => { shakeOn = shakeOn ? 0 : 1; try { localStorage.setItem('mds.shake', shakeOn ? '1' : '0'); } catch (e) {} renderMenu(); }), MI(`Key hints on screen: ${['none', 'short', 'all'][hintSet]}`, () => { hintSet = (hintSet + 2) % 3; try { localStorage.setItem('mds.hints', hintSet); } catch (e) {} drawPrompts(); renderMenu(); }), MI('Back', () => closeMenu())] };
      case 'online': return onlineMenu(); case 'hermit': return hermitMenu(); case 'wren': return wrenMenu(); case 'dunbo': return dunboMenu(); case 'stele': { const q = TRIAL.stone; return { title: q.name, html: `<p style="font-size:20px;line-height:1.4">${q.text}</p>`, items: [MI('Leave', () => closeMenu())] }; }
      case 'clothingchest': return { title: 'Clothing Chest', html: '<p style="font-size:18px;margin:0 0 8px">Pick a piece to put it on. Pick it again to take it off.</p>', items: [...[...new Set(Object.values(DB).map((d) => d.set).filter(Boolean))].map((n) => MI(`<div style="flex:1"><b>Wear the whole ${n} set</b><small>Every piece of it at once.</small></div>`, () => wearSet(n))), ...Object.values(DB).filter((d) => d.wardrobe).map((d) => MI(`<div style="flex:1"><b>${d.name}</b><small>${d.desc}${d.passive ? `<br><b>${d.passive}</b>` : ''}</small></div>`, () => wardrobe(d.id), Object.values(inv.equip).some((u) => u && (inv.get(u) || {}).id === d.id) ? 'On' : '')), MI('Back', () => closeMenu())], after: () => document.querySelectorAll('#mbody .mi').forEach((e, i) => { const d = Object.values(DB).filter((q) => q.wardrobe)[i - new Set(Object.values(DB).map((q) => q.set).filter(Boolean)).size]; if (d && !e.querySelector('canvas')) { const c = itemIcon(d, 36), v = document.createElement('canvas'); v.width = c.width; v.height = c.height; v.getContext('2d').drawImage(c, 0, 0); v.className = 'pxi'; v.style.cssText = 'flex:none;width:36px;height:36px;margin-right:12px'; e.prepend(v); } }) };
      case 'weaponchest': return { title: 'Weapon Chest', html: '<p style="font-size:18px;margin:0 0 8px">Take any weapon and swap whenever you want.</p>', items: Object.values(DB).filter((w) => w.cat === 'weapon' && !w.hidden).map((w) => MI(`<div style="flex:1"><b>${w.name}</b><small>${[w.skill && `${keyOf('skill')} ${w.skill.name}`, w.skill2 && `${keyOf('skill2')} ${w.skill2}`].filter(Boolean).join(' · ')}</small></div>`, () => { equip(w.id); closeMenu(); }, p.wb.w.id === w.id ? 'On' : '')) }; // whatever weapon items.js registers is in here
      case 'fruits': { const L = Object.values(COMBAT.FRUITS); return { title: 'Test Chest', html: '<p style="font-size:18px;margin:0 0 8px">Every fruit you pick here comes maxed out: full mastery, every move and form. Fruits found in the world still start from your own mastery.</p>', items: [...['bounceman', 'snakeman', 'gear5'].map((id) => MI(`<span style="flex:none;width:28px;height:28px;margin-right:12px;border:3px solid ${p.tf[id] ? 'var(--good)' : 'var(--dim)'};display:grid;place-items:center;font-size:24px;line-height:1;color:var(--good)" class="tick">${p.tf[id] ? '✔' : ''}</span><div style="flex:1"><b>Unlock ${id === 'gear5' ? 'Gear 5' : 'Gear 4 ' + GEARBY[id].short} right now</b><small>${p.tf[id] ? 'On: hold ' + keyOf('gear') + ' to choose it. Untick to go back to your real progress' : 'For testing: no quest, level, mastery or Haki needed.' + (id === 'gear5' ? ' All nine techniques are open' : ' Also gives you the Gomu Gomu no Mi')}</small></div>`, () => testForm(id))), MI(`<span style="flex:none;width:28px;height:28px;margin-right:12px;border:3px solid ${p.tf.neko ? 'var(--good)' : 'var(--dim)'};display:grid;place-items:center;font-size:24px;line-height:1;color:var(--good)" class="tick">${p.tf.neko ? '✔' : ''}</span><div style="flex:1"><b>Unlock every Leopard technique right now</b><small>${p.tf.neko ? 'On: mastery 10 of 10. Untick to go back to your real progress' : 'For testing: full mastery of the Neko Neko no Mi, human form. Also gives you the fruit'}</small></div>`, () => testCat()), MI(`<span style="flex:none;width:28px;height:28px;margin-right:12px;border:3px solid ${p.tf.hybrid ? 'var(--good)' : 'var(--dim)'};display:grid;place-items:center;font-size:24px;line-height:1;color:var(--good)" class="tick">${p.tf.hybrid ? '✔' : ''}</span><div style="flex:1"><b>Unlock the Leopard Hybrid Form right now</b><small>${p.tf.hybrid ? `On: Hybrid mastery 10 of 10. ${keyOf('gear')} to transform. Untick to go back to your real progress` : 'For testing: the transformation and all its techniques. Also gives you the fruit'}</small></div>`, () => testCat('hybrid')), MI(`<span style="flex:none;width:28px;height:28px;margin-right:12px;border:3px solid ${p.tf.gura ? 'var(--good)' : 'var(--dim)'};display:grid;place-items:center;font-size:24px;line-height:1;color:var(--good)" class="tick">${p.tf.gura ? '✔' : ''}</span><div style="flex:1"><b>Unlock every Tremor technique right now</b><small>${p.tf.gura ? 'On: mastery 10 of 10. Untick to go back to your real progress' : 'For testing: full mastery of the Gura Gura no Mi, normal form. Also gives you the fruit'}</small></div>`, () => testCat('gura')), MI(`<span style="flex:none;width:28px;height:28px;margin-right:12px;border:3px solid ${p.tf.seiryu ? 'var(--good)' : 'var(--dim)'};display:grid;place-items:center;font-size:24px;line-height:1;color:var(--good)" class="tick">${p.tf.seiryu ? '✔' : ''}</span><div style="flex:1"><b>Master the Seiryu right now</b><small>${p.tf.seiryu ? 'On: mastery 10 of 10. Untick to go back to your real progress' : 'For testing: full mastery of the Uo Uo no Mi, normal form. Also gives you the fruit'}</small></div>`, () => testCat('seiryu')), MI(`<span style="flex:none;width:28px;height:28px;margin-right:12px;border:3px solid ${p.tf.dragon ? 'var(--good)' : 'var(--dim)'};display:grid;place-items:center;font-size:24px;line-height:1;color:var(--good)" class="tick">${p.tf.dragon ? '✔' : ''}</span><div style="flex:1"><b>Unlock the Dragon Hybrid Form right now</b><small>${p.tf.dragon ? `On: Hybrid mastery 10 of 10. ${keyOf('gear')} to transform. Untick to go back to your real progress` : 'For testing: the transformation of the Uo Uo no Mi and all its techniques. Also gives you the fruit'}</small></div>`, () => testCat('dragon')), MI(`<span style="flex:none;width:28px;height:28px;margin-right:12px;border:3px solid ${p.tf.azure ? 'var(--good)' : 'var(--dim)'};display:grid;place-items:center;font-size:24px;line-height:1;color:var(--good)" class="tick">${p.tf.azure ? '✔' : ''}</span><div style="flex:1"><b>Unlock the Full Dragon right now</b><small>${p.tf.azure ? `On: Dragon mastery 10 of 10. ${keyOf('gear')} for the hybrid, then hold ${keyOf('gear')} for the dragon. Untick to go back to your real progress` : 'For testing: every form of the Uo Uo no Mi and the open sky. Also gives you the fruit'}</small></div>`, () => testCat('azure')), ...(p.fruit ? [MI(`<div style="flex:1"><b>Raise the mastery of ${esc(COMBAT.FRUITS[p.fruit].name)}</b><small>Now ${mastOf(p.fruit).says ? 'level' : 'tier'} ${masteryLv(p.fruit)} of ${mastOf(p.fruit).xp.length}</small></div>${tierDots(masteryLv(p.fruit), p.fruit)}`, () => testTier(1), masteryLv(p.fruit) >= mastOf(p.fruit).xp.length ? 'dis' : ''), MI('Lower it by one tier', () => testTier(-1), masteryLv(p.fruit) ? '' : 'dis')] : []), ...L.map((F) => MI(`<div style="flex:1"><b style="color:${F.color}">${esc(F.name)}</b><small>${F.moves.map((m) => esc(m.name)).join(' · ') || !F.room && 'its techniques are still to come' || F.room.title + ' (' + keyOf('gear') + ') · its techniques are still to come'}</small></div>${F.room ? '' : tierDots(mastOf(F.id).xp.length, F.id)}${p.fruit === F.id ? '<b style="color:var(--good)">ACTIVE</b>' : ''}`, () => testFruit(F.id))), MI('No fruit', () => testFruit(null)), MI('Back', () => closeMenu())], after: () => document.querySelectorAll('#mbody .mi').forEach((e, i) => { const F = L[i - (p.fruit ? 11 : 9)]; if (F && !e.querySelector('canvas')) e.prepend(PX.icon('fruit_' + F.id, 4, { c: F.color, d: F.dark })); }) }; }
      case 'wanted': return { title: 'Wanted', html: '<canvas id="poster" width="360" height="500"></canvas>', items: [MI('Save the poster as an image', () => { const a = document.createElement('a'); a.download = 'wanted.png'; a.href = $('#poster').toDataURL('image/png'); a.click(); }), MI('Back', () => closeMenu())], after: () => { drawPoster(); if (document.fonts) document.fonts.load("700 40px 'Pixelify Sans'").then(drawPoster).catch(() => {}); } };
      case 'character': { const A = PC.attributes; return { title: esc(PC.name), html: `<div class="kv">${CC.ATTRS.map((a) => `<div><span>${a.name}</span><b>${A[a.id]}</b></div>`).join('')}<div><span>HP</span><b>${Math.ceil(p.hp)} / ${p.maxHp}</b></div><div><span>Stamina</span><b>${p.maxSt}</b></div><div><span>Attack (${esc(p.wb.w.name)})</span><b>${p.wb.atk}</b></div><div><span>Defense</span><b>${p.def}</b></div><div><span>Poise</span><b>${p.poise}</b></div><div><span>Stamina regen</span><b>${p.regen}/s</b></div><div><span>Fighting style</span><b>${esc(styleDef.name)}</b></div><div><span>Weapon skill</span><b>${esc(p.wb.skill.name)}</b></div><div><span>Equip load</span><b>${ST.load} / ${ST.maxLoad} (${ST.band.name})</b></div><div><span>${ITEMS.CURRENCY.name}</span><b>${inv.coins}</b></div><div><span>Race</span><b>${esc(byId(CC.RACES, PC.race).name)}</b></div><div><span>Haki</span><b>${hakiName()}</b></div><div><span>Bounty</span><b>${berry(p.bounty)}</b></div></div>${fruitSheet()}${raceSheet()}`, items: [MI('Back', () => closeMenu())], after: () => { const q = $('#mbody'); q.scrollTop = 0; requestAnimationFrame(() => (q.scrollTop = 0)); } }; }
      case 'map': { const G = (PLACE.groves || []).filter((g) => g.name); return { title: 'Map', html: screenTabs('map') + `<div class="index"><div class="sec">${esc(PLACE.name)}</div>${G.map((g) => `<div class="loc"><b>${g.n}</b>${esc(g.name)}</div>`).join('')}<div class="sec">Marks</div>${MAPUI.legend(mapMarks())}</div>` + '<div class="maps"><div class="view"><canvas id="mapc" width="180" height="120"></canvas><div class="zoom"><button type="button" class="btn" id="mapin">+</button><button type="button" class="btn" id="mapout">−</button></div></div>' + (SABAODY.SECTIONS[PLACE.id] || SABAODY.SHOPS.some((q) => q.id === PLACE.id) ? '<canvas id="chartc" width="560" height="580"></canvas>' : '') + '</div>' + `<div class="maphint">${IN.device === 'pad' ? 'LB / RB zoom · D-pad move' : 'Wheel or Q / E zoom · drag or arrows move'}</div>`, items: [MI('Back', () => closeMenu())], after: drawMap }; }
      case 'quests': {
        const open = QUESTS.filter((q) => !done.has(q.id)), had = QUESTS.filter((q) => done.has(q.id)), L = [...open, ...had], q = L[menu.cur] || L[0], ok = q && done.has(q.id);
        const row = (x) => MI(`<span>${esc(x.text)}<small>${done.has(x.id) ? 'Done' : 'Not done yet'}</small></span><i class="box${done.has(x.id) ? ' ok' : ''}"></i>`, () => renderMenu(), 'quest' + (done.has(x.id) ? ' done' : ''));
        return { title: 'Journal', html: screenTabs('quests') + (QUEST2.journal() ? `<div class="entry">${QUEST2.journal()}</div>` : '') + (STORY.journal() ? `<div class="entry">${STORY.journal()}</div>` : '') + `<div class="entry"><h3>${esc(q ? q.text : '')}</h3><p class="state">${ok ? '✓ Done' : '◇ Not done yet'}</p><p>A list of things to try. Many of them are on Dawn Island, by boat from the Sabaody shore.</p><div class="sec">${had.length} | ${QUESTS.length} done</div></div>`, items: [...L.map(row), MI('Open the Explorer’s Journal <small>treasures, maps, papers, secrets</small>', () => { closeMenu(); SHIPUI.open('journal'); }), MI('Back', () => closeMenu())] };
      }
      case 'controls': {
        const tab = CTABS[menu.tab], d = menu.draft, items = [];
        const tabs = CTABS.map((t, i) => `<button class="mi ${i === menu.tab ? 'on' : ''}" data-tab="${i}">${t}</button>`).join('');
        if (tab === 'Controller') {
          for (const a of IN.ACTIONS) { if (a.id === 'walk' || a.id === 'targetNext' || a.id === 'targetPrev' || ['up', 'down', 'left', 'right'].includes(a.id)) continue; const c = d[a.id].pad; items.push(MI(`<span>${esc(a.label)}${a.note ? `<small>${esc(a.note)}</small>` : ''}</span><span class="bind ${c ? '' : 'empty'}">${IN.name(c)}</span>`, () => beginCapture(a.id, 'pad'))); }
        } else {
          for (const a of IN.ACTIONS.filter((x) => x.group === tab)) { const c = d[a.id].kb, cf = IN.conflicts(d, a.id, 'kb', c); items.push(MI(`<span>${esc(a.label)}${a.note ? `<small>${esc(a.note)}</small>` : ''}${cf.length ? `<small style="color:var(--bad)">Conflicts with ${esc(cf.join(', '))}</small>` : ''}</span><span class="bind ${c ? '' : 'empty'} ${cf.length ? 'warn' : ''}">${IN.name(c)}</span>`, a.id === 'jump' ? null : () => beginCapture(a.id, 'kb'), a.id === 'jump' ? 'dis' : '')); }
        }
        items.push(MI('Apply Changes', () => { IN.save(menu.draft); toast('Controls saved.'); renderPrompts(); closeMenu(); }), MI('Cancel Changes', () => { closeMenu(); }), MI('Reset All to Default', () => { menu.draft = IN.defaults(); renderMenu(); toast('Defaults loaded — Apply to keep them.'); }),
          MI('Restore Previous Bindings', () => { const pv = IN.previous(); if (pv) { menu.draft = { ...IN.defaults(), ...pv }; renderMenu(); toast('Previous bindings loaded — Apply to keep them.'); } else toast('No previous bindings saved yet.'); }));
        const fixed = tab === 'Controller' ? `<div class="hint">${IN.FIXED_PAD.map(([k, v]) => `<b>${k}</b>: ${v}`).join(' · ')}</div>` : '';
        return { title: 'Controls', html: `<div class="tabs">${tabs}</div>${fixed}`, items, foot: `<div class="hint">${IN.device === 'pad' ? 'LB / RB' : 'Q / E or ← →'}: change tab · Enter / A: rebind · Esc / B: back. Wheel Up/Down are shared on purpose: they switch target while locked on, otherwise they cycle weapons.</div>` };
      }
    }
    return { title: '', items: [] };
  }
  // Inventory, Equipment, Map and Journal are one book: Tab (View on a controller) turns to the next one
  const SCREENS = [['inventory', 'Inventory'], ['equipment', 'Equipment'], ['map', 'Map'], ['quests', 'Journal']];
  const screenTabs = (on) => `<nav class="screens">${SCREENS.map(([id, n]) => `<span class="mode${id === on ? ' on' : ''}" data-screen="${id}">${n}</span>`).join('')}<span class="${IN.device === 'pad' ? 'pad' : 'key'}">${IN.device === 'pad' ? 'View' : 'Tab'}</span></nav>`;
  function turnTo(id) { if (id === 'map' || id === 'quests') { openMenu(id); return; } menu.stack = []; closeMenu(); UI().open(id); IN.endFrame(); }
  function renderMenu() {
    const m = menuItems(); $('#menu').dataset.id = menu.open || ''; $('#mtitle').innerHTML = m.title; mbody.innerHTML = m.html || '';
    const list = el('div'); m.items.forEach((it, i) => { const b = el('button', 'mi ' + it.cls + (i === menu.cur ? ' cur' : ''), it.html); b.onclick = () => { menu.cur = i; if (it.fn) it.fn(); }; b.onmousemove = () => { if (menu.cur === i) return; menu.cur = i; [...list.children].forEach((c, j) => c.classList.toggle('cur', j === i)); }; list.appendChild(b); });
    mbody.appendChild(list); if (m.foot) mbody.appendChild(el('div', null, m.foot));
    mbody.querySelectorAll('[data-screen]').forEach((b) => (b.onclick = () => turnTo(b.dataset.screen)));
    mbody.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { menu.tab = +b.dataset.tab; menu.cur = 0; renderMenu(); }));
    menu.count = m.items.length; menu.items = m.items;
    const c = list.children[menu.cur]; if (c) c.scrollIntoView({ block: 'nearest' });
    if (m.after) m.after();
    menu.fresh = false;
  }
  // the archipelago as the grove map shows it: districts, crossings, and where you are. Only what sabaody-data.js says
  function drawChart() {
    const c = $('#chartc'); if (!c) return; const g = c.getContext('2d'), k = c.width / 1120, S = SABAODY, sec = S.SECTIONS[PLACE.id] ? PLACE.id : (S.SHOPS.find((q) => q.id === PLACE.id) || {}).section, HUE = { lawless: '#b8564e', amusement: '#d8b64a', tourist: '#e79ab0', shipyard: '#9a94b8', town: '#5fb0c8', hotel: '#66b878' }; g.fillStyle = '#123f63'; g.fillRect(0, 0, c.width, c.height);
    const R = { 0: [195, 118], 10: [190, 138], 20: [180, 150], 30: [180, 165], 40: [155, 175], 50: [155, 240], 60: [330, 125], 70: [170, 205] }; for (const [n, [x, y]] of Object.entries(S.CHART)) { g.fillStyle = HUE[S.grove(Math.max(1, +n)).district]; g.strokeStyle = '#0a1d30'; g.lineWidth = 3; g.beginPath(); g.ellipse(x * k, y * k, R[n][0] * k, R[n][1] * k, 0, 0, 7); g.fill(); g.stroke(); }
    for (const [a, b] of S.BRIDGES) { const [p, q] = [S.CHART[a], S.CHART[b]], t = Math.atan2(q[1] - p[1], q[0] - p[0]), rim = (n) => 1 / Math.hypot(Math.cos(t) / R[n][0], Math.sin(t) / R[n][1]), u = rim(a) / (rim(a) + rim(b)), x = (p[0] + (q[0] - p[0]) * u) * k, y = (p[1] + (q[1] - p[1]) * u) * k; g.save(); g.translate(x, y); g.rotate(t); g.fillStyle = '#f6e7c0'; g.fillRect(-9, -3, 18, 6); g.restore(); }
    g.textAlign = 'center'; g.fillStyle = '#0a1d30'; for (const [n, [x, y]] of Object.entries(S.CHART)) { const d = S.DISTRICTS[S.grove(Math.max(1, +n)).district]; g.font = '26px "Jersey 15"'; g.fillText(`${Math.max(1, +n)}-${+n + 9}`, x * k, y * k + 2); g.font = '16px "Jersey 15"'; g.fillText(d.name.replace(' District', '').replace('Shipping and ', ''), x * k, y * k + 20); }
    if (sec) { const [x, y] = S.spot(sec), X = x * k, Y = (y - 62) * k; g.fillStyle = '#0a1d30'; g.beginPath(); g.arc(X, Y, 9, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(X, Y, 6, 0, 7); g.fill(); g.fillStyle = '#e03a2a'; g.beginPath(); g.arc(X, Y, 3, 0, 7); g.fill(); }
  }
  // the little map in the corner of the game screen: the ground around you, without colour, and who is on it
  let miniAt = 0;
  function drawMini() {
    const now = performance.now(); if (now - miniAt < 120) return; miniAt = now;
    const c = $('#mini'); if (!c) return; const g = c.getContext('2d'), W = c.width, R = 260, k = W / (R * 2), ox = player.x - R, oy = player.y - R;
    g.fillStyle = '#050507'; g.fillRect(0, 0, W, W); g.filter = 'grayscale(1) brightness(.62) contrast(1.2)'; const x0 = Math.max(0, ox), y0 = Math.max(0, oy), x1 = Math.min(WW, ox + R * 2), y1 = Math.min(WH, oy + R * 2); if (x1 > x0 && y1 > y0) g.drawImage(ground, x0, y0, x1 - x0, y1 - y0, (x0 - ox) * k, (y0 - oy) * k, (x1 - x0) * k, (y1 - y0) * k); g.filter = 'none';
    const dot = (px, py, col, s = 6) => { const X = (px - ox) * k, Y = (py - oy) * k; if (X < 0 || Y < 0 || X > W || Y > W) return; g.fillStyle = '#000'; g.fillRect(X - s / 2 - 1, Y - s / 2 - 1, s + 2, s + 2); g.fillStyle = col; g.fillRect(X - s / 2, Y - s / 2, s, s); };
    for (const pr of props) if (pr.npc) dot(pr.x, pr.y, '#7fe0a8'); for (const e of enemies) if (e.alive) dot(e.x, e.y, '#e8483c'); for (const q of mates.values()) dot(q.x, q.y, '#6ac8ff', 7);
    g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(W / 2, W / 2 - 8); g.lineTo(W / 2 + 6, W / 2 + 7); g.lineTo(W / 2 - 6, W / 2 + 7); g.closePath(); g.stroke(); g.fill();
  }
  // the whole place as it looks, for the Map screen: the screen's own brush walks over it once, piece by piece (the next frame paints the screen again)
  function paintWorld() {
    const c = document.createElement('canvas'); c.width = WW; c.height = WH; const g = c.getContext('2d'), ART = PLACE.art, now = performance.now(), cull = CULL.on;
    g.fillStyle = '#05060a'; g.fillRect(0, 0, WW, WH); ctx.save();
    for (let cy = 0; cy < WH; cy += VH) for (let cx = 0; cx < WW; cx += VW) {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, VW, VH); if (ART) ART.under(ctx, cx, cy, VW, VH, now); ctx.drawImage(ground, -cx, -cy); ctx.translate(-cx, -cy);
      const near = (o) => o.x > cx - 160 && o.x < cx + VW + 160 && o.y > cy - 80 && o.y < cy + VH + 160, ents = [];
      for (const o of obstacles) if ((o.kind === 'rock' || o.kind === 'palm' || o.id != null) && near(o)) ents.push({ y: o.y, f: renderObstacle, o });
      for (const pr of props) if (!pr.tre && !pr.npc && !['dunbo', 'wren', 'hermit', 'guard'].includes(pr.kind) && (pr.far || near(pr))) ents.push({ y: pr.y, f: renderProp, o: pr });
      if (ART) for (const q of ART.list(cx, cy, VW, VH, [], now)) ents.push({ y: q.y, f: renderArt, o: q });
      ents.sort((a, b) => a.y - b.y); for (const e of ents) e.f(e.o, now);
      g.drawImage(cv, 0, 0, VW, VH, cx, cy, VW, VH);
    }
    ctx.restore(); CULL.on = cull;
    const dim = document.createElement('canvas'); dim.width = WW; dim.height = WH; const d = dim.getContext('2d'); d.filter = 'saturate(.7) brightness(.82)'; d.drawImage(c, 0, 0); return dim;
  }
  const MARK = { beacon: 'fire', rest: 'fire', chest: 'chest', fruitchest: 'chest', clothingchest: 'chest', weaponchest: 'chest', bell: 'bell', sign: 'sign', post: 'sign', dunbo: 'person', wren: 'person', hermit: 'person', guard: 'person', counter: 'shop', shop: 'shop', play: 'game', trainer: 'train', dummy: 'train', stele: 'stone', look: 'look', door: 'door', ship: 'ship', berth: 'ship' };
  // what the map marks. Hidden treasure is not given away
  function mapMarks() {
    const L = [];
    for (const pr of props) { if (pr.tre || (pr.kind === 'door' && !pr.label)) continue; const kind = MARK[pr.kind] || (pr.npc ? 'person' : null); if (kind) L.push({ kind, x: pr.x, y: pr.y }); }
    for (const e of enemies) if (e.alive) L.push({ kind: 'enemy', x: e.x, y: e.y });
    for (const q of mates.values()) L.push({ kind: 'friend', x: q.x, y: q.y });
    L.push({ kind: 'you', x: player.x, y: player.y }); return L;
  }
  let mapOf = null;
  function drawMap() {
    drawChart();
    const c = $('#mapc'); if (!c) return; const fresh = menu.fresh || !mapOf || mapOf.id !== PLACE.id;
    if (fresh) mapOf = { id: PLACE.id, world: paintWorld() };
    MAPUI.show(c, mapOf.world, mapMarks(), PLACE.art && !PLACE.room ? grovesOf(PLACE) : null, player, fresh);
    $('#mapin').onclick = () => MAPUI.zoom(1.4); $('#mapout').onclick = () => MAPUI.zoom(1 / 1.4);
  }
  function beginCapture(id, slot) {
    menu.captureFor = { id, slot }; menu.pending = null;
    const a = IN.ACTIONS.find((q) => q.id === id);
    $('#capture').classList.add('on'); $('#ctitle').textContent = slot === 'pad' ? 'Press any button to assign' : 'Press any key to assign'; $('#cfor').textContent = a.label; $('#cwarn').textContent = '';
    const listen = () => IN.capture((code) => {
      if (code === 'Backspace') return endCapture();
      if (code === 'Delete') { menu.draft[id][slot] = ''; return endCapture(); }
      const isPad = code.startsWith('Pad'), isNav = code.startsWith('LS') || code.startsWith('RS');
      if (isNav || (slot === 'pad') !== isPad) { $('#cwarn').textContent = slot === 'pad' ? 'Use a controller button here (keyboard binds are in the other tabs).' : 'Use a key or mouse button here (controller binds are in the Controller tab).'; return listen(); }
      const cf = IN.conflicts(menu.draft, id, slot, code);
      if (cf.length && !(menu.pending && menu.pending === code)) { menu.pending = code; $('#cwarn').textContent = `${IN.name(code)} is already used by ${cf.join(', ')}. Press it again to assign anyway (the other action loses it), or press a different key.`; return listen(); }
      if (cf.length) for (const other of IN.ACTIONS) if (other.id !== id && menu.draft[other.id][slot] === code && other.id !== a.share) menu.draft[other.id][slot] = '';
      menu.draft[id][slot] = code; endCapture();
    });
    listen();
  }
  function endCapture() { IN.cancelCapture(); menu.captureFor = null; $('#capture').classList.remove('on'); renderMenu(); swallow = true; }
  let swallow = false;
  function menuInput() {
    if (menu.captureFor) return;
    if (swallow) { swallow = false; return; }
    const n = IN.nav();
    if ((menu.open === 'map' || menu.open === 'quests') && (IN.rawPressed('Tab') || IN.rawPressed('Pad8'))) { turnTo(SCREENS[(SCREENS.findIndex((t) => t[0] === menu.open) + 1) % SCREENS.length][0]); return; }
    if (menu.open === 'map') { if (n.tabL || n.tabR) MAPUI.zoom(n.tabR ? 1.35 : 1 / 1.35); if (n.left || n.right || n.up || n.down) { MAPUI.move(n.right - n.left, n.down - n.up); return; } }
    if (n.up || n.down) { menu.cur = (((menu.cur + n.down - n.up) % menu.count) + menu.count) % menu.count; renderMenu(); }
    if (menu.open === 'dev' && (n.tabL || n.tabR)) { TESTER.menu.turn(n.tabR - n.tabL); menu.cur = 0; renderMenu(); }
    else if (menu.open === 'dev' && (n.left || n.right)) { const it = menu.items[menu.cur]; if (it && it.adj) it.adj(n.right - n.left); }
    if (menu.open === 'controls' && (n.left || n.right || n.tabL || n.tabR)) { menu.tab = (((menu.tab + n.right + n.tabR - n.left - n.tabL) % CTABS.length) + CTABS.length) % CTABS.length; menu.cur = 0; renderMenu(); }
    if (n.ok) { const it = menu.items[menu.cur]; if (it && it.fn) it.fn(); }
    else if (n.back || (menu.open !== 'controls' && IN.pressed('pause') && menu.open === 'pause')) closeMenu();
    else for (const k of ['character', 'map', 'quests']) if (IN.pressed(k) && menu.open === k && !menu.stack.length) closeMenu();
  }

  // =============== LOOP ===============
  let last = performance.now(), acc = 0;
  const STEP = 1 / 60;
  // Browsers round the clock of the screen to a tenth of a millisecond. On a 60 Hz screen that was enough to show, now and then, a picture where nothing moved and right after one with a double step.
  // A picture that comes almost exactly one, two, three, half or a quarter of a step after the one before counts as exactly that
  const even = (dt) => { const n = dt / STEP; for (const m of [1, 2, .5, 3, .25]) if (Math.abs(n - m) < .025 * Math.min(1, m)) return m * STEP; return dt; };
  function tick(now) {
    IN.poll();
    const dt = even(clamp((now - last) / 1000, 0, 0.1)); last = now;
    if (TRAVEL.on) { travelTick(); acc = 0; IN.endFrame(); netFrame(); return; }
    if (LOBBY.on) { LOBBY.tick(IN.nav(), now); acc = 0; IN.endFrame(); netFrame(); return; } // the crew lobby is in front: the journey has not begun
    const ui = UI(), busy = ui.isOpen || menu.open;
    if (ui.isOpen) ui.tick();
    else if (menu.open) menuInput();
    else {
      if (IN.pressed('pause')) openMenu('pause');
      else if (IN.pressed('inventory')) ui.open('inventory');
      else if (IN.pressed('equipment')) ui.open('equipment');
      else if (IN.pressed('character')) LV().open('sheet');
      else if (IN.pressed('hakitree')) { if (window.HAKIUI) window.HAKIUI.open(); }
      else for (const k of ['map', 'quests']) if (IN.pressed(k)) { openMenu(k); break; }
    }
    if (!busy && (menu.open || UI().isOpen)) IN.endFrame(); // the key that opened a screen must not also act inside it
    const paused = busy || menu.open || UI().isOpen;
    if (!paused || NET.online) { // online the island never pauses: with a menu open your pirate just stands there
      acc += dt; IN.muted = !!paused || BF.frozen; if (BF.frozen && !paused && IN.nav().ok) BF.skip();
      while (acc >= STEP - 1e-9) {
        acc = Math.max(0, acc - STEP); remember();
        if (hitStop > 0) { hitStop -= STEP; if (NET.online) worldStep(); continue; }
        updatePlayer(STEP); keepIn(player); doorTick(); worldStep(); if (TRAVEL.on) { acc = 0; IN.endFrame(); break; }
        IN.endFrame(); // edges are consumed by the first fixed step
      }
      IN.muted = false; if (paused) IN.endFrame();
    } else { acc = 0; IN.endFrame(); if (ROOM.SOUND.humming) ROOM.SOUND.hum(0); } // paused: also the hum of a ROOM waits
    drawMini();
    netFrame();
  }
  function worldStep() {
    for (const e of [...enemies]) if (!keeps()) followEnemy(e, STEP); else { updateEnemy(e, STEP); if (e.alive) keepIn(e); }
    for (const q of mates.values()) followMate(q, STEP);
    if (NET.online && keeps()) checkWipe(STEP);
    dummy.flash = Math.max(0, dummy.flash - STEP); dummy.shake = Math.max(0, dummy.shake - STEP);
    roomTick(STEP); shTick(STEP); ENCOUNTER.tick(STEP); ADMIRAL.tick(STEP); ENFORCER.tick(STEP); HAKUBA.tick(STEP); STORY.tick(); QUEST2.tick(); if (window.DEV && DEV.on) DEV.tick(); if (TESTER.tick) TESTER.tick(); folkTick(STEP); groveTick(STEP); TREASURE.tick(STEP, performance.now()); barks(STEP); updateProjectiles(STEP); zoneTick(STEP); FK.each('world', KW, STEP); SWORDS.world(KW, STEP); if (FK.online !== NET.online) { FK.online = NET.online; if (!FK.online) FK.each('leave', KW); } /* the room is gone: nothing of a fruit that belonged to it stays */ trialTick(STEP); for (const q of [player, ...mates.values()]) if (q.gear === 'gear5' && q.state !== 'dead') STEAM.emit(q, (q.scale || 1) * (1 + (q.ng || 0)), STEP, Math.hypot(q.vx, q.vy) > 100 ? 7 : 2, 1); else if (q.gear === 'snakeman' && q.state !== 'dead') STEAM.emit(q, q.scale || 1, STEP, q.state === 'attack' ? 9 : Math.hypot(q.vx, q.vy) > 120 ? 8 : 3, 1); for (const q of [player, ...mates.values()]) if (q.gear === 'gear2' && q.state !== 'dead') if (!(performance.now() - q.jetIdle < 60)) STEAM.emit(q, q.scale || 1, STEP, q.state === 'attack' ? 26 : q.state === 'dodge' ? 40 : Math.hypot(q.vx, q.vy) > 90 ? 22 : 13); STEAM.tick(STEP); GIANT.tick(STEP); SHIPFX.tick(STEP); VOYAGE.tick(STEP);
    for (const q of particles) { q.t += STEP; q.x += q.vx * STEP; q.y += q.vy * STEP; if (!q.smoke) q.vy += 120 * STEP; }
    for (let i = particles.length - 1; i >= 0; i--) if (particles[i].t > particles[i].life) particles.splice(i, 1);
    for (const f of floaters) f.t += STEP; for (let i = floaters.length - 1; i >= 0; i--) if (floaters[i].t > 1.1) floaters.splice(i, 1);
    for (const q of RING) q.t += STEP; for (let i = RING.length - 1; i >= 0; i--) if (RING[i].t > 0.4) RING.splice(i, 1);
    shake = Math.max(0, shake - STEP * 12);
  }
  // Screens that are not at 60 Hz (75, 144, 165…) show pictures in the middle of two steps. There bodies are drawn where they are in that very moment, between the step before and the last one: only drawn, the game never sees these positions.
  // LATE = how far into a step the last pictures were shown. On a screen at 60 Hz it is always the same, so everything is drawn exactly where it is and nothing is delayed
  const LATE = new Float64Array(24), MOVED = []; let lateI = 0, shown = 0;
  function eachBody(f) { f(player); for (const q of mates.values()) f(q); for (const e of enemies) f(e); for (const q of projectiles) f(q); }
  const mark = (b) => { b.wasX = b.x; b.wasY = b.y; b.wasZ = b.z; }, remember = () => eachBody(mark);
  function between(k) { eachBody((b) => { if (b.wasX === undefined) return; const dx = b.x - b.wasX, dy = b.y - b.wasY, dz = b.z === undefined || b.wasZ === undefined ? 0 : b.z - b.wasZ; if ((!dx && !dy && !dz) || dx * dx + dy * dy > 1600) return; MOVED.push(b, b.x, b.y, b.z); b.x -= dx * (1 - k); b.y -= dy * (1 - k); if (dz) b.z -= dz * (1 - k); }); } // more than 40 pixels in one step: it has been put somewhere else, it did not go there
  function putBack() { for (let i = MOVED.length - 4; i >= 0; i -= 4) { const b = MOVED[i]; b.x = MOVED[i + 1]; b.y = MOVED[i + 2]; if (MOVED[i + 3] !== undefined) b.z = MOVED[i + 3]; } MOVED.length = 0; }
  // Walking on a slant, the picture stepped sideways and up in turns and looked shaken. The pirate is drawn so that both steps fall together: never more than 2 pixels from the truth, and only drawn
  let slant = 0;
  function together(p) { const s = Math.hypot(p.vx, p.vy); if (p.state !== 'move' || s < 10 || Math.abs(Math.abs(p.vx) - Math.abs(p.vy)) > s * .04) return; const way = p.vx * p.vy > 0 ? 1 : -1, X = Math.round(Math.round(p.x) / 2) * 2, c = p.y - way * p.x; if (Math.abs(c - slant) > 2) slant = Math.round(c / 2) * 2; MOVED.push(p, p.x, p.y, p.z); p.y = way * X + slant; }
  // An unexpected error costs one picture, not the whole game: the next picture has already been asked for, and it starts with clean brushes. The error is still reported in the console
  let pictureOk = true; function cleanBrushes() { putBack(); for (const g of [ctx, ov]) { for (let i = 0; i < 60; i++) g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; PX.pen(g, true); } overUsed = true; }
  function frame(now) {
    requestAnimationFrame(frame); if (!pictureOk) cleanBrushes(); pictureOk = false;
    tick(now); PX.pace = even(clamp((now - shown) / 1000, 0, .1)) / STEP; shown = now; LATE[lateI = (lateI + 1) % 24] = acc; const k = 1 - (Math.max(...LATE) - acc) / STEP;
    if (k < .99) between(k); together(player); render(now); if (MOVED.length) putBack(); renderHUD(); prepare(); SHIPDECK.work(); pictureOk = true;
  }
  NET.on.tick = () => { if (document.hidden) tick(performance.now()); };
  const STUB = { isOpen: false, tick() {}, open() {} };
  const INVUI_ = () => window.INVUI || STUB, LV = () => window.LVUI || STUB;
  const UI = () => (LV().isOpen ? LV() : SHOP_UI().isOpen ? SHOP_UI() : CASINO_UI().isOpen ? CASINO_UI() : WINS.find((w) => w.isOpen) || (INVUI_().isOpen ? INVUI_() : { isOpen: false, tick() {}, open: (m) => INVUI_().open(m) }));
  // ---- leveling: buy attribute points with Doubloons. Only this function changes attributes. ----
  function levelUp(alloc) {
    const add = {}; let n = 0;
    for (const a of PROG.ATTRS) { const k = Math.floor(+(alloc && alloc[a.id]) || 0); if (k < 0) return { ok: false, why: 'Invalid selection' }; if (A0[a.id] + k > PROG.CONFIG.attrMax) return { ok: false, why: `${a.name} can't go above ${PROG.CONFIG.attrMax}` }; add[a.id] = k; n += k; }
    if (!n) return { ok: false, why: 'Nothing selected' };
    const level = PROG.levelOf(prog), cost = PROG.costRange(level, n);
    if (level + n > PROG.CONFIG.levelMax) return { ok: false, why: `The highest level is ${PROG.CONFIG.levelMax}` };
    if (!inv.spend(cost, `level ${level}→${level + n}`)) return { ok: false, why: `Not enough ${ITEMS.CURRENCY.name}` };
    for (const a of PROG.ATTRS) prog.bought[a.id] += add[a.id];
    Object.assign(A0, PROG.attrsOf(CREATION, prog));
    applyStats(); player.st = Math.min(player.maxSt, player.st + 999); rescale(); complete('levelup'); saveNow();
    return { ok: true, cost, levels: n, level: PROG.levelOf(prog) };
  }
  // ---- respec: hand out the bought points again. The level, the Berry and the points of creation stay as they are. Free while the game is being tested ----
  const respecWhy = () => (BF.running || TRIAL.q || window.GAME.danger() ? 'Not in the middle of a fight.' : player.state === 'dead' ? 'Not now.' : '');
  function respec(alloc) {
    const why = respecWhy(); if (why) return { ok: false, why };
    const next = {}; let n = 0;
    for (const a of PROG.ATTRS) { const k = Math.floor(+(alloc && alloc[a.id]) || 0); if (k < 0 || CREATION[a.id].total + k > PROG.CONFIG.attrMax) return { ok: false, why: `${a.name} is out of range` }; next[a.id] = k; n += k; }
    if (n !== PROG.levelOf(prog) - 1) return { ok: false, why: 'Place every point first' };
    const p = player, hp = p.hp / p.maxHp, st = p.st / p.maxSt;
    Object.assign(prog.bought, next); Object.assign(A0, PROG.attrsOf(CREATION, prog)); applyStats();
    p.hp = Math.max(1, Math.round(p.maxHp * hp)); p.st = p.maxSt * st; rescale(); saveNow(); // the same share of health as before: moving points back and forth never heals
    return { ok: true };
  }
  // how much Willpower and level multiply the blows of a Devil Fruit
  const fruitPower = (wil, level) => COMBAT.FRUIT_SCALE.base + wil * COMBAT.FRUIT_SCALE.wil + level * COMBAT.FRUIT_SCALE.lv;
  // the encounter and the developer tools borrow these. smash = what a blow of a boss does to the things around: need as in COMBAT.OBJECTS
  function smash(x, y, r, need) { let n = 0; for (const o of [...obstacles]) { const O = COMBAT.OBJECTS[o.kind]; if (!O || O.react || Math.hypot(o.x - x, o.y - y) > r + o.r) continue; if (need >= O.need) { breakObj(o, Math.atan2(o.y - y, o.x - x)); n++; } else o.qs = performance.now(); } return n; }
  function mend() { for (const o of BREAKS) if (o.gone) { const b = [player, ...mates.values(), ...enemies.filter((e) => e.alive)].some((q) => Math.hypot(q.x - o.x, q.y - o.y) < o.r + (q.r || 6) + 2); if (b) { o.gone = 1; continue; } /* somebody stands there: it comes back by itself once they step away */ o.gone = 0; obstacles.push(o); } tell({ k: 'mend' }); }
  ENCOUNTER.init({ on: (now, was) => { ADMIRAL.onState(now, was); ENFORCER.onState(now, was); HAKUBA.onState(now, was); }, place: () => PLACE, obstacles, bodies: () => [player, ...enemies.filter((e) => e.alive)], tell, sound: (k) => { tone(k === 'shut' ? 180 : 420, .5, 'sawtooth', .05, k === 'shut' ? 260 : -200); noise(.35, .07, 1800); } });
  // the Admiral of Light borrows these (admiral.js, admiral-view.js, admiral-sound.js)
  const LEND = { crew: () => [[0, player], ...[...mates].filter(([, q]) => q.seen && !q.away)], key: (id) => (!id ? KEY : mates.has(id) ? mates.get(id).u : null), nameOf: (id) => (!id ? PC.name : mates.has(id) ? mates.get(id).name : ''), whisper, flasks: giveFlasks, back: () => { respawn(false); player.face = -Math.PI / 2; player.lock = null; player.move = null; }, player, host: keeps, tell: (m) => { if (keeps()) tell(m); else askKeeper(m); }, enemies: () => enemies, breaks: () => BREAKS, spawn: spawnEnemy, remove: (e) => { e.alive = false; const i = enemies.indexOf(e); if (i >= 0) enemies.splice(i, 1); if (player.lock === e) player.lock = null; }, scale: enemyScale,
    party: () => [[0, player], ...mates].filter(([id, q]) => !id || (q.seen && !q.away)).map(([id, q]) => ({ id, x: q.x, y: q.y, vx: q.vx, vy: q.vy, face: q.face, r: q.r, hp: q.hp, maxHp: q.maxHp, state: q.state, t: q.t, move: q.move, lv: id ? q.lv : PROG.levelOf(prog), w: q.wb && q.wb.kind })), ranged: (q) => ['pistol', 'rifle', 'slingshot'].includes(q.w), wil: () => A0.wil, haki: () => HT,
    hit: (e, d, st) => hitPlayer(e, d, st), lightRes: () => ST.lightMul || 1, dazzle: (t) => { player.buffs.dazzle = { id: 'dazzle', t, speed: .72, atk: .75 }; if (player.lock) player.lock = null; }, floater, toast, shake: (v) => { shake = Math.max(shake, v); }, voice: () => { tone(520, .07, 'triangle', .035, 60); tone(640, .09, 'triangle', .03, -80, .08); }, near: (x, y) => clamp(1.25 - Math.hypot(x - player.x, y - player.y) / 520, 0, 1),
    clear: (a, b, c, d) => PLACES.clear(PLACE, a, b, c, d), stops: (x, y) => TILE[tileAt(x, y)].wall || obstacles.some((o) => o.r >= 9 && !o.gone && o.kind !== 'mirror' && Math.hypot(x - o.x, y - o.y) < o.r + 1), ground: (x, y) => !!TILE[tileAt(x, y)].walk, wet: (x, y) => !!TILE[tileAt(x, y)].water, solids: (x, y, r) => obstacles.filter((o) => o.r > 6 && Math.hypot(x - o.x, y - o.y) < r + o.r),
    covered: (a, b, c, d) => { const L = Math.hypot(c - a, d - b) || 1; if (!PLACES.clear(PLACE, a, b, c, d)) return true; return obstacles.some((o) => { if (o.r < 11 || o.gone) return false; const u = ((o.x - a) * (c - a) + (o.y - b) * (d - b)) / L; return u > 12 && u < L - 4 && Math.abs((o.x - a) * (d - b) - (o.y - b) * (c - a)) / L < o.r * .9; }); },
    settle: (x, y, r) => PLACES.settle({ ...PLACE, obstacles }, x, y, r), move: (e, dx, dy) => collide(e, e.x + dx, e.y + dy), smash, mend, obstacle: (o) => obstacles.push(o), clearWreck: () => { for (let i = obstacles.length - 1; i >= 0; i--) if (obstacles[i].wreck) obstacles.splice(i, 1); },
    pull: () => { const p = player; pullIn(p); if (p.state !== 'dead') { p.state = 'move'; p.t = 0; p.move = null; } p.face = -Math.PI / 2; p.blocking = false; p.sprinting = false; p.buffer = null; },
    flag: (id) => !!WORLD.flags[id], setFlag, reward: (mine) => { const pay = mine ? mine[2] : 0, again = !!WORLD.flags.admiral, R = ADMIRAL_DATA.CFG.reward, out = []; if (!again) { setFlag('admiral'); inv.earn(R.coins, 'boss:admiral'); for (const [id, n] of R.items) inv.add(id, n); complete('admiral'); out.push(`${R.coins.toLocaleString('en')} ${ITEMS.CURRENCY.name}`, ...R.items.map(([id, n]) => DB[id].name + (n > 1 ? ' ×' + n : ''))); } else toast('You have survived her again. No new treasure, but the Navy has counted every blow.'); if (pay) addBounty(pay); saveNow(); return out.join(' · '); }, // treasure: once for each pirate. Bounty: what this fight was worth to this pirate
    berry, view: () => ({ x: camX, y: camY, w: VW, h: VH }), skipKey: () => (IN.device === 'pad' ? 'A' : 'Enter or Space'), fallen: (x, y, l) => { const s = COMBAT.ENEMIES[l ? 'marine' : 'scamp'].sprite; drawChar(s, x, y, { dir: l ? 1 : 2, pose: 'hurt', t: 0 }, { rot: (l ? -1 : 1) * Math.PI / 2 }); }, ac: () => AC, on: () => soundOn, tone, noise };
  Object.assign(LEND, { kill: (e) => killEnemy(e), say: (m) => tell(m), ask: (m) => askKeeper(m), showHurt, banner, place: () => PLACE, online: () => NET.online, done: complete, save: () => saveNow(), busy: () => !!menu.open || UI().isOpen, level: () => PROG.levelOf(prog) });
  FOEAI.init({ place: () => PLACE, obstacles: () => obstacles, enemies: () => enemies, crew: () => [[0, player], ...[...mates].filter(([, q]) => q.seen && !q.away)], blow, swingNow, braced, floater, tell: (m) => tell(m), trial: () => !!TRIAL.q, tone, noise, dust: (x, y) => STEAM.dust(x, y, 4, .6), telegraph: () => SFX.telegraph(), sore: MIND.sore });
  ROOM.init(LEND); SHAMBLES.init(LEND); ENFORCER.init(LEND); ENFORCER_VIEW.init(LEND); HAKUBA.init(LEND); HAKUBA_VIEW.init(LEND); ADMIRAL.init(LEND); ADMIRAL_VIEW.init(LEND); ADMIRAL_SOUND.init(LEND);
  // the ship of the crew asks these things of the game (ship.js)
  const flagsNow = () => Object.keys(WORLD.flags), wherePid = (pid) => { if (pid === CREWSHIP.me.pid) return TRAVEL.on ? null : PLACE.id; const q = [...crewmates.values()].find((v) => v.pid === pid); return q ? q.place : undefined; }; // undefined = not in the room now
  // what the treasures need from the game (treasure.js)
  TREASURE.init({ inv, player, save: saveNow, toast, banner, herald: (t) => { banner(t, 'gold', 3400); }, notify: (d, n) => notify(`Obtained: ${esc(d.name)}${n > 1 ? ' ×' + n : ''}`, ITEMS.RARITY[d.rarity].color), place: () => PLACE.id, travelling: () => TRAVEL.on, flags: () => WORLD.flags, flagList: flagsNow, setFlag, done: complete, coinMul: () => ST.coinMul, sharp: () => bmax('gather'),
    crew: () => [...crewmates.keys()], who: (id) => crewmates.get(id), raw: (id) => { const q = crewmates.get(id), r = q && q.raw; return r && r.pl === book.at(id) && Number.isFinite(+r.x) && Number.isFinite(+r.y) ? { place: r.pl, x: +r.x, y: +r.y } : null; }, hurry: () => { if (NET.isGuest && !TRAVEL.on) { const m = { k: 'p', ...packMe(performance.now()) }; if (ZONE.n > 1 && keeps()) m.e = enemies.map(packEnemy); NET.send(0, m); } },
    reach: () => { player.reachT = performance.now(); }, spark: (x, y) => spark(x, y, '#ffe08a', 10, 50), sound: (k, a) => TREASUREUI.play(k, a), worn: (k) => ST.wear[k] || 0 });
  VOYAGE.init(LEND); CREWSHIP.init({ inv, save: saveNow, toast, notify: (d, n) => notify(`Obtained: ${esc(d.name)}${n > 1 ? ' ×' + n : ''}`, ITEMS.RARITY[d.rarity].color), crew: () => [...crewmates.keys()], placeOf: (id) => book.at(id), places: () => (NET.online ? [0, ...crewmates.keys()].map((id) => book.at(id)) : [PLACE.id]), flags: flagsNow, pids: () => [CREWSHIP.me.pid, ...[...crewmates.values()].map((q) => q.pid).filter(Boolean)], who: (id) => crewmates.get(id) });
  STORY.init({ enemies, spawn: spawnEnemy, keeps, obstacles, player, IN, NET, owner: OWNER, name: PC.name, toast, banner, tone, noise, props: () => props, place: () => PLACE.id, travelling: () => TRAVEL.on, travel: (to, at) => travel(to, at), renderQuest: () => renderQuest(), dirOf, view: () => ({ x: camX, y: camY, w: VW, h: VH }), keepsNow: keeps, floater, flasks: () => giveFlasks(COMBAT.BOSS_FLASKS), shake: (k) => { shake = Math.max(shake, k); }, spark,
    earn: (n) => { inv.earn(n, 'quest:story'); notify(`Obtained: ${n} ${ITEMS.CURRENCY.name}`, '#d2a94e'); saveNow(); }, give: (id, n = 1) => { if (inv.add(id, n)) notify(`Obtained: ${esc(DB[id].name)}${n > 1 ? ' ×' + n : ''}`, ITEMS.RARITY[DB[id].rarity].color); saveNow(); },
    crew: () => [{ id: 0, place: PLACE.id }, ...[...crewmates.keys()].map((id) => ({ id, place: book.at(id) }))] });
  QUEST2.init({ lend: LEND, enemies, spawn: spawnEnemy, keeps, floater, obstacles, player, IN, NET, owner: OWNER, name: PC.name, earn: (n) => { inv.earn(n, 'quest:story'); notify(`Obtained: ${n} ${ITEMS.CURRENCY.name}`, '#d2a94e'); saveNow(); }, give: (id, n = 1) => { if (inv.add(id, n)) notify(`Obtained: ${esc(DB[id].name)}${n > 1 ? ' ×' + n : ''}`, ITEMS.RARITY[DB[id].rarity].color); saveNow(); }, shake: (k) => { shake = Math.max(shake, k); }, toast, banner, tone, noise, props: () => props, place: () => PLACE.id, travelling: () => TRAVEL.on, travel: (to, at) => travel(to, at), renderQuest: () => renderQuest(), folk: (s, x, y, now) => { shadow({ x, y, z: 0 }); drawChar(s, x, y, { dir: 0, pose: 'idle', t: now / 1000 }); }, has: (id) => inv.items.some((x) => x.id === id), crew: () => [{ id: 0, place: PLACE.id }, ...[...crewmates.keys()].map((id) => ({ id, place: book.at(id) }))] });
  window.GAME = { profession: () => PC.profession, nearby, hand, openMenu: (id) => openMenu(id), notify: (d, n) => notify(`Obtained: ${esc(d.name)}${n > 1 ? ' ×' + n : ''}`, ITEMS.RARITY[d.rarity].color), screen: (x, y) => ({ x: clamp(x - camX, 20, VW - 20), y: clamp(y - camY, 20, VH - 20) }), danger: () => enemies.some((e) => e.alive && e.state !== 'idle' && Math.hypot(e.x - player.x, e.y - player.y) < 360), busy: () => !!(menu.open || UI().isOpen || TRAVEL.on), shake: (k) => { shake = Math.max(shake, k); }, flags: flagsNow, wherePid, placeName, tone, noise, props: () => props, painted: (id) => { const P = PLACES.get(id); if (P && !P.ground) paintPlace(P); return P; }, read: readBook, tellHere: (m) => tell(m), equipSlot, DEV: { spawn: spawnEnemy, enemies: () => enemies, clear: () => { for (const e of enemies) e.alive = false; enemies.length = 0; player.lock = null; }, smash, mend, refill: () => { const p = player; p.hp = p.maxHp; p.st = p.maxSt; p.poison = 0; p.exhausted = false; refillTonics(); if (p.state === 'dead') { p.state = 'move'; p.t = 0; } }, put: (b, x, y) => { b.x = x; b.y = y; b.vx = b.vy = 0; b.safe = null; if (b === player) snapCam(); } }, smash, inv, shop: shopNow, buy, NET, MARKET, get ONLINE() { return NET.online; }, get waiting() { return !!MARKET.wait; }, blip: (a, b = .1) => tone(a, b, 'triangle', .05), obstacles: () => obstacles, breaks: () => BREAKS, place: () => PLACE, travel: (to, at) => travel(to, at), setFlag, TRAVEL, CULL, WORLD, ITEMS, DB, PC, IN, player, get stats() { return ST; }, computeStats, weaponBuild, styleCompat, styleName: styleDef.name, equipSlot, useItem: useFromMenu, dropItem, itemIcon, toast, save: saveNow,
    canUseNow, levelUp, respec, respecWhy, fruitPower, PROG, CREATION, get prog() { return prog; }, A: A0, level: () => PROG.levelOf(prog), haki: () => haki, hakiLearn, hakiReset, blip: (a, b = .1) => tone(a, b, 'triangle', .05), look: () => playerSprite, styleDef, styleGroup, origin: byId(CC.ORIGINS, PC.origin), done,
    live: () => ({ regen: Math.round(ST.regen * (player.stamBuff > 0 ? 1.5 : 1)), atk: Math.round(ST.mb.atk * (player.hone > 0 ? 1.1 : 1)), buffs: [player.stamBuff > 0 && 'Stamina Tonic: recovery +50%', player.hone > 0 && 'Honed edge: damage +10%', player.poison > 0 && 'Poisoned', player.poisonImm > 0 && 'Poison immunity'].filter(Boolean) }),
    fruitName, hakiName, weaponMastery: famList, bounty: () => player.bounty, quick: () => player.quick, setQuick: (i) => { player.quick = i; renderEquip(); save(); }, complete };
  // what the Developer Testing Mode (devmode.js) needs from the game. It exists only in a developer session, which has its own save and no online play (dev-gate.js)
  if (window.MDSGATE && window.MDSGATE.isolated) window.GAME.TEST = {
    hooks: TESTER, openMenu, closeMenu, renderMenu, menu, keyOf, save: saveNow, enemies: () => enemies, inv,
    // fruits: the ways of the test chest, and the mastery set by hand
    fruit: (id) => testFruit(id), fruitForm: (id) => { testForm(id); closeMenu(); }, fruitCat: (k) => { testCat(k); closeMenu(); }, masteryLv, mastOf,
    mastery(n) { const p = player, id = p.fruit; if (!id) return; const X = mastOf(id).xp; n = clamp(n, X[0] ? 0 : 1, X.length); p.tf = Object.fromEntries(Object.keys(p.tf).map((k) => [k, false])); p.mastery[id] = n ? X[n - 1] : 0; if (p.gear) gearOff(); if (['hybrid', 'dragon', 'leopard'].includes(p.form) && !hybLv()) p.form = null; applyStats(); saveNow(); },
    gearWhy: (G) => gearWhy(G), gear(id) { const p = player; if (p.gear) gearOff(); p.gearCd = 0; if (id) { p.st = p.maxSt; p.exhausted = false; gearOn(id); } saveNow(); },
    shape(f) { const p = player; p.state = 'move'; p.t = 0; p.move = null; setForm(f); if (p.form !== 'dragon') p.z = p.zv = 0; saveNow(); },
    // weapons and clothes
    upgrade(e, n) { if (n > 0) e.up = n; else delete e.up; inv.changed(); saveNow(); },
    // the pirate
    level(n) { n = clamp(n, 1, PROG.CONFIG.levelMax); const room = (a) => PROG.CONFIG.attrMax - CREATION[a.id].total; let left = n - 1; for (const a of PROG.ATTRS) prog.bought[a.id] = 0; while (left > 0) { const free = PROG.ATTRS.filter((a) => prog.bought[a.id] < room(a)); if (!free.length) break; for (const a of free) { if (!left) break; prog.bought[a.id]++; left--; } } this.grown(); },
    attr(id, v) { const base = CREATION[id].total, others = PROG.levelOf(prog) - 1 - prog.bought[id]; prog.bought[id] = clamp(v - base, 0, Math.min(PROG.CONFIG.attrMax - base, PROG.CONFIG.levelMax - 1 - others)); this.grown(); },
    attrBase: (id) => CREATION[id].total,
    grown() { Object.assign(A0, PROG.attrsOf(CREATION, prog)); applyStats(); player.st = player.maxSt; rescale(); saveNow(); },
    berry(n) { inv.coins = Math.max(0, Math.min(999999999, Math.floor(n) || 0)); inv.changed('coins'); saveNow(); },
    haki(id, r) { const n = HAKITREE.NODES[id]; r = clamp(r, 0, n.ranks); if (r) haki[id] = r; else delete haki[id]; hakiChanged(); },
    hakiAll(branch) { for (const n of Object.values(HAKITREE.NODES)) if (!branch || n.branch === branch) haki[n.id] = n.ranks; hakiChanged(); },
    cooldowns() { const p = player; for (const L of [p.fcd, ...Object.values(p.gcds || {})]) L.fill(0); for (const k in p.cds) p.cds[k] = 0; p.gearCd = p.hakiCd = p.kingCd = p.formCd = p.fireCd = p.reload = p.futureCd = p.flameCd = p.wardCd = 0; },
    // enemies
    spawn(kind, count = 1) { if (COMBAT.ENEMIES[kind].chief) giveFlasks(COMBAT.BOSS_FLASKS); const p = player; for (let i = 0; i < count; i++) { const a = p.face + (i - (count - 1) / 2) * .7, s = PLACES.settle({ ...PLACE, obstacles }, p.x + Math.cos(a) * 90, p.y + Math.sin(a) * 90, 10) || p; const e = spawnEnemy(kind, s.x, s.y); e.cd = 1.5; } },
    foeLevel(n) { TESTER.foeLv = n; rescale(); }, hurtFoes(k) { for (const e of enemies) if (e.alive) e.hp = Math.max(1, Math.round(e.maxHp * k)); },
    resetFoes() { if (TRIAL.q) ringEnd('The trial is over.'); player.lock = null; projectiles.length = 0; if (ENCOUNTER.on) ENCOUNTER.reset(); spawnAll(); },
    // places
    travel(to, at) { if (TRIAL.q) ringEnd('The trial is over.'); closeMenu(); return travel(to, at); },
    at(x, y) { const s = PLACES.settle({ ...PLACE, obstacles }, x, y, 9) || { x, y }; window.GAME.DEV.put(player, s.x, s.y); },
    rest() { respawn(true); saveNow(); }, fall() { closeMenu(); player.hp = 0; die(); }, ring: () => RING0,
  };
  updateLook(); applyStats(); renderEquip(); renderPrompts(); renderQuest();
  // ---- the start of a journey (the main menu and the crew lobby: start.js, lobby.js) ----
  const isolated = !!(window.MDSGATE && window.MDSGATE.isolated), fresh = PC.voyage === 'new' && !PC.missing;
  const readSession = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const linked = NET.cleanCode(new URLSearchParams(location.search).get('room'));
  // the lobby comes first: on the way from the main menu or the creator, for a new journey not yet set out on, and for an invite link that is not just a page loaded again
  const gate = !SETTINGS_ONLY && !isolated && (readSession('mds.lobby') === '1' || (fresh && !embarked) || (!!linked && !PC.missing && readSession('mds.was') !== linked));
  // the journey begins: everybody stands aboard the ship of the crew, each on their own spot. A new journey finds her out on the open sea
  function setOut() {
    if (!NET.isGuest && fresh && !embarked) CREWSHIP.adrift();
    embarked = 1; if (fresh) done.add('board'); // being aboard from the first moment is not something this pirate did
    TRAVEL.on = false; if (LOAD.on) { LOAD.on = 0; $('#load').className = ''; }
    STAND = NET.online ? [...crewmates.keys()].map(wire).filter((i) => i < NET.id).length % 5 : 0; setPlace(SHIPDECK.ID, null); STAND = null; player.invuln = 1; saveNow();
    banner(CREWSHIP.doc.name, 'gold', 2400); toast(CREWSHIP.doc.dock === 'open-sea' ? 'Your crew is aboard. The wheel sets the course: Sabaody is waiting.' : `Your crew is aboard. ${IN.device === 'pad' ? 'Menu' : 'Esc'} opens the menu.`);
  }
  LOBBY.init({ NET, name: PC.name, sprite: () => playerSprite, mates: () => [...crewmates], wire, goHost, goJoin, netNote: () => netNote, hosting: () => !!readSession('mds.host'), copy, start: setOut,
    // the crew set out before I came: I am already with the host, wherever that is
    late: () => { embarked = 1; saveNow(); toast('The crew is already on its way. Welcome aboard.'); },
    leave: () => { if (!stopRejoin()) { BACK.host = ''; try { sessionStorage.removeItem('mds.host'); } catch (e) {} NET.leave(); } netNote = ''; history.replaceState(null, '', location.pathname); },
    home: () => { saveNow(); location.href = 'index.html'; } });
  updateLook();
  { const a = sv.at && typeof sv.at === 'object' ? sv.at : {}, d = typeof a.door === 'string' ? a.door : null; // saves from before places existed have no `at`: Dawn Island, at the campfire, as always
    if (gate) { LOBBY.open(); setPlace(SHIPDECK.ID, null); }
    else if (typeof a.place === 'string' && a.place !== 'dawn' && PLACES.has(a.place)) setPlace(a.place, d);
    else if (fresh && a.place !== 'dawn') setPlace(SHIPDECK.ID, null); // a new journey never begins on Dawn Island
    else { swapIn(props, [...props, ...doorProps('dawn')]); if (d && a.place === 'dawn' && PLACES.doorOf(d)) setPlace('dawn', d); } }
  document.body.classList.remove('boarding');
  if (SETTINGS_ONLY) { document.body.classList.add('settingsonly'); openMenu('settings'); }
  else {
    if (PC.missing) toast('No saved pirate found — playing a test character. Create one in the character menu.');
    else if (!gate) toast(`Welcome ${PLACE.id === 'dawn' ? 'to Dawn Island' : PLACE.ship ? 'aboard' : 'back to ' + PLACE.name}, ${PC.name}. ${IN.device === 'pad' ? 'Menu' : 'Esc'} opens the menu.`);
    invited();
  }
  requestAnimationFrame(frame);
  setTimeout(() => { try { indexedDB.deleteDatabase('mare-figures'); } catch (e) {} }, 5000); // the pictures of the forms that the game used to keep in the browser: nobody reads them any more
  window.__game = { crewmates, book, ZONE, keeps, mates, spawnPoint, killEnemy, addBounty, eatFruit, player, enemies, dummy, CFG, INPUT: IN, menu, openMenu, spawnBrute, spawnAll, hitPlayer, done, equip, targets, inv, pickups, get ST() { return ST; }, takePickup, interact };
}

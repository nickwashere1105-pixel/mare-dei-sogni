// Mare dei Sogni: the blades a shipwright forges. A forged blade is an ordinary weapon whose id says how it was made (colours, guard, scabbard, grade, black or not), so it is
// saved, kept in the chest and shown to friends like any other: whoever reads the id builds the same sword (ensure). Only its training travels beside it (e.xp in the bag).
// The id also holds the name the forger gave it and the two moves (F, Y) its holder chose among the moves of every blade in the game.
// The pictures in the menus are Nick's sword art, cut into parts by tools/make_forge_art.py and painted here. In the world it is a katana like the others (wear.js).
'use strict';
window.FORGE = (() => {
  // ---------- the choices. ramp = dark, shade, colour, light: how a grey part is painted · hex = the colour on the pirate in the world ----------
  const c = (name, hex, lo, ramp) => ({ name, hex, lo, ramp });
  const BLADES = [c('Steel', '#dfe8ee', '#8fa0b0', ['#10181c', '#3a525a', '#8fb0b4', '#f4ffff']), c('White', '#ffffff', '#b8c0cc', ['#3a3c46', '#9a9ea8', '#e4e6ee', '#ffffff']), c('Crimson', '#e06a6a', '#8a2430', ['#200406', '#601014', '#b83438', '#ffb0a0']), c('Blue', '#8ab4f0', '#2e4c94', ['#08142a', '#1c3a78', '#3a6ac8', '#cfe4ff']), c('Emerald', '#8ad8a8', '#2a6a48', ['#04180e', '#12543a', '#36966a', '#d0fff0']), c('Violet', '#c09af0', '#5a3290', ['#140a22', '#3c1a66', '#8a52c8', '#e6ccff']), c('Golden', '#f4d488', '#9a6a24', ['#241402', '#7a521a', '#d8aa48', '#fff4c8'])];
  const CLOTH = [c('White', '#f0f0ec', '#b8bcc4', ['#4a4a52', '#b8b8c0', '#eeeef2', '#ffffff']), c('Black', '#2a2a32', '#141418', ['#060608', '#16161c', '#32323e', '#9a9aae']), c('Red', '#a82a30', '#6a1620', ['#200406', '#62101a', '#b02c34', '#ffa898']), c('Blue', '#2e4c94', '#1a2c5c', ['#06102a', '#162c62', '#32569e', '#b8d0ff']), c('Green', '#2f6a40', '#1a4026', ['#04180a', '#14401e', '#347440', '#c0f0c0']), c('Violet', '#5a3290', '#361c58', ['#140a22', '#341a58', '#6c3ca8', '#dcc0ff']), c('Yellow', '#d8a030', '#8a621a', ['#2a1a02', '#805812', '#d29c30', '#ffeca0']), c('Brown', '#7a4a2a', '#4a2a16', ['#1a0c04', '#482410', '#80492a', '#e8c0a0'])];
  const METALS = [{ ...c('Gold', '#e8c040', '#9a7020', ['#2a1804', '#80591c', '#d4a440', '#fff0b8']), mat: { bronzefit: 3 } }, { ...c('Copper', '#c8784a', '#80442a', ['#200c04', '#70361c', '#c07048', '#ffd0b0']), mat: { copper: 3 } }, { ...c('Silver', '#d8dce8', '#808898', ['#181c24', '#5a6272', '#a8b0c0', '#ffffff']), mat: { steelplate: 1 } }, { ...c('Iron', '#6a6a76', '#3a3a44', ['#08080a', '#28282e', '#5c5c68', '#c8c8d4']), mat: { ironingot: 2 } }];
  const GUARDS = ['Notched', 'Eight-sided', 'Four petals', 'Crossed', 'Slotted', 'Square'];
  const SHEATHS = ['Plain', 'Ringed', 'Banded'];
  // what a part of the order can be: [key, its name in the menu, the list]
  const PARTS = [['bc', 'Blade', BLADES], ['g', 'Guard', GUARDS], ['gm', 'Fittings', METALS], ['w', 'Grip', CLOTH], ['s', 'Scabbard', SHEATHS], ['sc', 'Lacquer', CLOTH], ['cd', 'Cord', CLOTH]];
  // the grades of One Piece's swords. min = the score of the forging that gives it
  const GRADES = [
    { name: 'Ungraded', title: 'Katana', min: 0, dmg: 122, rarity: 'common' },
    { name: 'Grade', title: 'Graded Blade', min: 45, dmg: 134, rarity: 'uncommon' },
    { name: 'Skillful Grade', title: 'Skillful Grade Blade', min: 65, dmg: 144, rarity: 'rare' },
    { name: 'Great Grade', title: 'Great Grade Blade', min: 80, dmg: 154, rarity: 'epic' },
    { name: 'Supreme Grade', title: 'Supreme Grade Blade', min: 92, dmg: 162, rarity: 'legendary' },
  ];
  const BLACK = { need: 1500, dmg: 1.15, blade: c('Black', '#34303c', '#0c0a12', ['#000000', '#0c0a12', '#2c2838', '#9a8ac0']) };
  const gradeOf = (score) => GRADES.reduce((g, q, i) => (score >= q.min ? i : g), 0);

  // ---------- the moves a forged blade can learn: those of every blade in the game (swords.js, blades.js, blades2.js) ----------
  const SWORD_IDS = ['wado', 'kitetsu', 'shusui', 'enma', 'habakiri', 'yoru', 'murakumogiri', 'durandal', 'napoleon', 'shigure', 'ace', 'gryphon', 'kikoku', 'yubashiri', 'shodaikitetsu', 'nidaikitetsu', 'raiu', 'kazemachi', 'gabanaxes', 'shikiswords', 'vistaswords', 'soulsolid', 'kessui', 'punishers', 'pretzel', 'kingsword', 'smoothiesword', 'bamboo', 'sotomuso', 'shirauo', 'funkfreed', 'tsujishibai', 'kogatana', 'eclipse', 'cerberus', 'haraldsword', 'garlingsword'];
  // [{ id of the sword, moves: [F, Y] }]
  const blades = () => (window.SWORDS ? SWORD_IDS.map((id) => ({ id, moves: SWORDS.of(id) })).filter((b) => b.moves) : []);
  const isMove = (m) => blades().some((b) => b.moves.includes(m));

  // ---------- an id ----------
  const KEYS = PARTS.map((p) => p[0]), plain = () => ({ bc: 0, g: 0, gm: 0, w: 0, s: 0, sc: 0, cd: 0, q: 0, k: 0, f: '', y: '', n: '' });
  const NAME_MAX = 20, cleanName = (s) => String(s || '').normalize('NFC').replace(/[^\p{L}\p{N} '\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX).trim();
  const make = (o) => { const n = cleanName(o.n); return 'forge-' + KEYS.map((k) => o[k] | 0).join('') + '-' + (o.q | 0) + (o.k ? 'k' : '') + (o.f && o.y ? `~${o.f}.${o.y}` : '') + (n ? '~' + n.replace(/ /g, '_') : ''); };
  function parse(id) {
    const m = typeof id === 'string' && /^forge-(\d{7})-([0-4])(k?)(?:~([a-z0-9]{1,16})\.([a-z0-9]{1,16}))?(?:~([^~.]{1,20}))?$/i.exec(id); if (!m) return null;
    const o = { q: +m[2], k: m[3] ? 1 : 0, f: m[4] || '', y: m[5] || '', n: (m[6] || '').replace(/_/g, ' ') }; if (o.n !== cleanName(o.n)) return null;
    for (let i = 0; i < KEYS.length; i++) { const v = +m[1][i]; if (v >= PARTS[i][2].length) return null; o[KEYS[i]] = v; } return o;
  }
  // the item of an id, made the first time it is asked for. Anything that is not a forged blade is left alone
  function ensure(id) {
    const o = parse(id); if (!o) return false;
    if (o.f && window.SWORDS && SWORDS.give && o.f !== o.y && isMove(o.f) && isMove(o.y)) SWORDS.give(id, [o.f, o.y]);
    const G = GRADES[o.q], B = o.k ? BLACK.blade : BLADES[o.bc], grip = CLOTH[o.w], saya = CLOTH[o.sc], cord = CLOTH[o.cd], metal = METALS[o.gm];
    if (window.WEAR && !WEAR.LOOKS[id]) WEAR.LOOKS[id] = { id, slot: 'weapon', art: 'katana', carry: 'hip', len: 15, blade: B.hex, spine: B.lo, edge: o.k ? '#8a7ab0' : undefined, hilt: grip.hex, wrap: grip.lo, guard: metal.hex, saya: saya.hex, band: o.s ? metal.hex : cord.hex };
    if (window.ITEMS && !ITEMS.DB[id]) ITEMS.DB[id] = {
      id, name: o.n || (o.k ? `${G.name === 'Ungraded' ? '' : G.name + ' '}Black Blade` : `${B.name} ${G.title}`), cat: 'weapon', base: 'katana', kind: 'katana', cls: 'Sword', dmg: Math.round(G.dmg * (o.k ? BLACK.dmg : 1)), speed: 'Fast', stam: 17, weight: 4, scale: { str: 'B', dex: 'B', tec: 'B' }, rarity: G.rarity, upgrade: 0, hidden: true, forge: o, blade: B.hex, icon: ['sword'],
      desc: `${o.k ? 'Hardened by Haki until it turned black for good.' : 'Forged by a shipwright of the crew.'} ${G.name === 'Ungraded' ? 'An honest blade without a grade' : G.name + ' sword'}, ${GUARDS[o.g].toLowerCase()} guard in ${metal.name.toLowerCase()}, ${grip.name.toLowerCase()} grip, ${saya.name.toLowerCase()} scabbard.`,
    };
    return true;
  }

  // ---------- what it takes. The steel, the fittings of the chosen metal, the grip and the scabbard ----------
  function cost(o) { const out = { ironingot: 3, steelplate: 1 }; for (const part of [METALS[o.gm].mat, { leather: 2, rope: 1 }, { plank: 3, pitch: 1 }]) for (const [k, n] of Object.entries(part)) out[k] = (out[k] || 0) + n; return out; }

  // ---------- training. Only hits with Armament Haki on count; at BLACK.need the blade turns black ----------
  // e = the blade in the bag. Gives true when this hit turned it
  function train(e) {
    const o = e && parse(e.id); if (!o || o.k) return false; e.xp = Math.min(BLACK.need, (e.xp | 0) + 1); if (e.xp < BLACK.need) return false;
    e.id = make({ ...o, k: 1 }); ensure(e.id); return true;
  }

  // ---------- the pictures of the menus ----------
  const HERE = (typeof document !== 'undefined' && document.currentScript && document.currentScript.src || '').split('?')[0].replace(/[^/]*$/, 'art/forge/');
  const SIZE = 512, files = new Map(), tints = new Map(), done = new Map();
  const load = (name) => { if (!files.has(name)) files.set(name, new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => { files.delete(name); no(new Error('missing picture ' + name)); }; im.src = HERE + name + '.png?v=1'; })); return files.get(name); };
  const sheet = () => { const q = document.createElement('canvas'); q.width = q.height = SIZE; return q; };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  async function tinted(name, ramp) {
    const im = await load(name); if (!ramp) return im; const key = name + ramp.join(); if (tints.has(key)) return tints.get(key);
    const q = sheet(), g = q.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const D = g.getImageData(0, 0, SIZE, SIZE), p = D.data, stops = [0, .3, .65, 1], col = ramp.map(rgb), lut = [];
    for (let v = 0; v < 256; v++) { const t = v / 255, i = t < .3 ? 0 : t < .65 ? 1 : 2, k = (t - stops[i]) / (stops[i + 1] - stops[i]); lut.push([0, 1, 2].map((j) => col[i][j] + (col[i + 1][j] - col[i][j]) * k)); }
    for (let i = 0; i < p.length; i += 4) if (p[i + 3]) { const v = lut[p[i]]; p[i] = v[0]; p[i + 1] = v[1]; p[i + 2] = v[2]; }
    g.putImageData(D, 0, 0); tints.set(key, q); if (tints.size > 60) tints.delete(tints.keys().next().value); return q;
  }
  const layers = (o) => { const M = METALS[o.gm].ramp; return [['blade', (o.k ? BLACK.blade : BLADES[o.bc]).ramp], ['wrap', CLOTH[o.w].ramp], ['skin'], ['pommel', M], ['guard' + o.g, M], ['sheath' + o.s, CLOTH[o.sc].ramp], ['fit' + o.s, M], ['cord' + o.s, CLOTH[o.cd].ramp]]; };
  // the sword and its scabbard of an order, as a data address
  function art(o) {
    const id = make({ ...o, q: 0 }); if (!done.has(id)) done.set(id, Promise.all(layers(o).map(([n, r]) => tinted(n, r))).then((L) => { const q = sheet(), g = q.getContext('2d'); L.forEach((l) => g.drawImage(l, 0, 0)); return q.toDataURL(); }).catch((err) => { done.delete(id); throw err; }));
    if (done.size > 80) done.delete(done.keys().next().value); return done.get(id);
  }
  function picture(o) { const im = new Image(); im.className = 'pic'; im.alt = ''; im.draggable = false; art(o).then((u) => { im.src = u; }, () => {}); return im; }

  return { BLADES, CLOTH, METALS, GUARDS, SHEATHS, PARTS, GRADES, BLACK, NAME_MAX, cleanName, blades, gradeOf, plain, make, parse, ensure, cost, train, art, picture };
})();

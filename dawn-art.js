// The pictures of Dawn Island and of the things that stand in more than one place: the campfire, the rack, the bell, the training post, the old stones, the small boat.
// The island is painted by the painter of Sabaody (sabaody-art.js). Its shape, its stones and its palms are decided in game.js: here nothing is ever moved.
// The things are drawn by hand, one letter for each big pixel (2x2). They get a soft edge in their own colour (ART-STYLE.md: only who lives has a black one).
'use strict';
window.DAWNART = (() => {
  const { T, TS } = PLACES, A = SABAODYART, { Sheet, P, KIND, rnd, noise } = A, { round, floor, sin, max } = Math;

  // ================= pictures made of letters =================
  const INK = { k: '#3a2440', b: '#4e2c2c', B: '#744632', w: '#a06a40', W: '#c8925a', c: '#e8be84', // dark, bark, wood
    s: '#4a5878', S: '#7488a4', t: '#a0b2c4', T: '#d4e0e8', g: '#8a5420', G: '#d09a34', y: '#f4cc50', Y: '#fff0a0', // stone and iron, brass
    r: '#8c2c40', R: '#d4483c', o: '#f0862c', O: '#ffb640', p: '#e8d4a4', P: '#fff2cc', q: '#c4a474', // red, fire, paper and straw
    l: window.NEWLOOK && NEWLOOK.on ? '#4a6a38' : '#2f8a57', L: window.NEWLOOK && NEWLOOK.on ? '#8ca44a' : '#66b957', u: '#2a6a9a', U: '#58b0dc', m: '#6a4a94', M: '#a878d0', _: '#241628' };
  const dark = (c) => { const n = parseInt(c.slice(1), 16); return `rgb(${(n >> 16) * .5 + 10 | 0},${(n >> 8 & 255) * .44 + 6 | 0},${(n & 255) * .52 + 14 | 0})`; };
  // rows of letters → a canvas with an edge all around. The foot of the picture is the middle of its last row
  function still(rows, ink = INK, edge = true) {
    const h = rows.length, w = Math.max(...rows.map((r) => r.length)), c = document.createElement('canvas'), g = c.getContext('2d'), at = (x, y) => { const q = y >= 0 && y < h && rows[y][x]; return q && q !== '.' && q !== ' ' ? ink[q] : null; }; c.width = w * 2 + 4; c.height = h * 2 + 4;
    for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) { const v = at(x, y), n = v || !edge ? null : at(x, y + 1) || at(x, y - 1) || at(x + 1, y) || at(x - 1, y); if (!v && !n) continue; g.fillStyle = v || dark(n); g.fillRect(x * 2 + 2, y * 2 + 2, 2, 2); }
    return { c, ox: (w >> 1) * 2 + 2, oy: h * 2 };
  }
  const mirror = (rows) => rows.map((r) => r + [...r].reverse().join('')); // half a picture and its other half
  const MADE = new Map(), once = (k, f) => { let v = MADE.get(k); if (!v) MADE.set(k, v = f()); return v; }, even = (v) => round(v / 2) * 2, put = (g, q, x, y) => g.drawImage(q.c, even(x) - q.ox, even(y) - q.oy);

  const FIRE = [
    ['....O...', '...OO...', '..oOO.o.', '..oOYOo.', '.ooYYOo.', '.oOYYYOo', '.oOYPYOo', '..OYPPO.'],
    ['...O....', '...O..o.', '..OO.o..', '.oOYOo..', '.oOYYOo.', 'ooYYYYOo', '.oOPPYOo', '..OPPYO.'],
    ['.....o..', '..o.O...', '..oOO...', '..OYOoo.', '.oOYYOo.', 'oOYYYYoo', 'oOYPPYO.', '..OPPYO.'],
    ['..o.....', '....O...', '.o.OOo..', '..oOYOo.', '..OYYOo.', '.oOYYYO.', 'ooYPPYOo', '..OYPPO.']],
    HEARTH = ['..w..........w..', '..Ww........wW..', '...WwoOOOOowW...', '.TtbWwBBBBwWbTt.', 'TtSsbbwWWwbbsTtS', 'tSsTTtsTTtsTTtSs', '.sSttSsttSsttSs.', '...sss.ss.sss...'],
    RACK = ['....t...T...y......', '...tT...T..GTG..M..', '...tT..tT...W..mMm.', '...tT..tT...W...W..', 'b..tT..tT...W...W.b', 'wBBtTBBtTBBBWBBBWBw', 'WwwGGGwtTwwwWwwwWww', 'w...B..tT...W...W.w', 'w...B..GGG..W...W.w', 'w...g...B...W...W.w', 'wBBBBBBBBBBBWBBBWBw', 'WwwwwwwwwwwwwwwwwwW', 'w.................w', 'w.................w', 'B.................B'],
    BELL = ['wWWWWWWWWWWWw', 'bBBBBBBBBBBBb', '.w...gGg...w.', '.w...GyG...w.', '.w..GyYyG..w.', '.w..GyYyG..w.', '.w..GyYyG..w.', '.w.GGyYyyG.w.', '.w.ggGGGgg.w.', '.w....g....w.', '.w....R....w.', '.w....R....w.', '.w....r....w.', '.w.........w.', '.w.........w.', 'BwB.......BwB'],
    POST = ['.....yGg.....', '.....pqb.....', '.....WwB.....', '.....WwB.....', '.....pqb.....', 'cWwwwWwBwwwwB', '.....WwB.....', '.....pqb.....', '.....WwB.....', '.....pqb.....', '.cWwwWwBwwwB.', '.....WwB.....', '.....pqb.....', '.....WwB.....', '.....WwB.....', '....BWwBb....', '...lBBBbbl...'],
    DOLL = ['....pppq....', '...pPPpqq...', '...p_Pp_q...', '...pPPpqq...', '....pppq....', '....BBBb....', '...pPppqq...', 'cWwpPRRpqwwB', '...pRYRRq...', '...pPRRpq...', '...pPppqq...', '...BBBBbb...', '...pPpqqq...', '....pp.qq...', '.....WB.....', '.....WB.....', '.....WB.....', '....BWBb....', '...lBBbbl...'],
    STONE = mirror(['...tTT', '..tTtt', '.tTttt', '.Ttt**', '.Tt***', '.Ttt**', '.Ttttt', '.tttss', '.Tttts', '.ttstt', '.Tttss', '.ttttt', '.tttsS', '.ttSSS', 'ltSSSS', 'lLsSlS']).map((r) => r.slice(0, 7) + r.slice(7).replace(/T/g, 'S').replace(/t/g, 'S')),
    CHEST = ['.gwwwwwwwwwwg.', 'gWcccccccccWwg', 'gWwwwwwwwwwwBg', 'GyyyyyyyyyyyyG', 'b____________b', 'b____________b', 'GyyyyyyyyyyyyG', 'wWWGWWyyWWGWWB', 'wWWGWWyyWWGWWB', 'wwwGwwGGwwGwwB', 'BBBgBBBBBBgBBb'],
    BOAT = ['.........w..........', '.........wR.........', '.........wRR........', '.........wR.........', '........PwPPPPp.....', '........PwPPPPPp....', '........PwPPPPPp....', '........PwRRRRRr....', '........PwPPPPPp....', '........PwPPPPPp....', '........pwppPPp.....', '.........w..........', 'c........w........cW', 'WcWWWWWWWwWWWWWWWcWw', '.WWwWWWwWWWwWWWwWWw.', '.wwwBwwwBwwwBwwwBwB.', '..BBBBBBBBBBBBBBBB..', '...bbbbbbbbbbbbbb...'],
    DOOR = ['...BwwwwB...', '..wWWwWWwB..', '.BWcwWWwWwb.', '.wWWwWWwWwb.', '.GGgwWWwGGg.', '.wWWwWWwWwb.', '.wWWwWWwWwb.', '.wWWwWWwWyb.', '.wWWwWWwWyb.', '.wWWwWWwWwb.', '.GGgwWWwGGg.', '.wWWwWWwWwb.', '.wWWwWWwWwb.', '.BwwBwwBwBb.', 'tTTTTTTTTTTS'],
    ARROW = ['......yG....', '......WB....', '..cWWWWWWWWB', '.cWpppppppwB', 'cWpwwwwwwpwB', '.BwpppppppwB', '..BwwwwwwwwB', '......WB....', '......WB....', '......WB....', '......WB....', '......WB....', '....l.WB.l..', '...lLlBBlLl.'],
    LOCK = ['.tT.', 't..t', 'GyyG', 'Gy_G', 'gGGg'], PLANK = ['cWcWcWcWcWcW', 'WwWwWwWwWwWw', 'cWcWcWcWcWcW', 'WwWwWwWwWwWw', 'cWcWcWcWcWcW', 'WwWwWwWwWwWw', 'cWcWcWcWcWcW', 'WwWwWwWwWwWw', 'cWcWcWcWcWcW', 'BBBBBBBBBBBB'].map((r) => r.replace(/W(?=c)/g, 'w')),
    DRUM = ['...pPPPPPPp...', '.pPPPPPPPPPPp.', 'GpPPPPPPPPPPpG', 'gGyppPPPPppyGg', 'RrGGyyyyyyGGrR', 'RRrryRRrRyrrRR', 'RyrRRyRrRRyRRr', 'RRyRrRyrRyRRrr', 'rRRyRrRRRyRrRr', 'GyyyyyyyyyyyyG', '.gGGGGGGGGGGg.'],
    AIM = mirror(['....pP', '..pPPP', '.pPRRR', '.PRRRR', 'pPRRPP', 'PPRRPP']); // the target of Sister Wren: this half is turned upside down for the other

  // the light of a fire: rings of pixels, not a blur
  const glow = () => once('glow', () => { const n = 72, c = document.createElement('canvas'); c.width = c.height = n * 2; const g = c.getContext('2d'); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - n / 2 + .5, (y - n / 2 + .5) * 1.25); if (d > 27) continue; g.fillStyle = `rgba(255,196,96,${d < 11 ? .24 : d < 19 ? .15 : .08})`; g.fillRect(x * 2, y * 2, 2, 2); } return { c, ox: n, oy: n }; });
  const PIC = { rack: RACK, bell: BELL, trainer: POST };
  // draws the thing if it is one of these, and says so. o = what only the game knows: lit (an old stone that has been heard), shake and flash (the straw man), locked
  function prop(g, pr, now, o = {}) {
    const k = pr.kind, x = pr.x, y = pr.y, L = pr.door && pr.door.look;
    if (k === 'beacon') { put(g, once('hearth', () => still(HEARTH)), x, y + 4); put(g, glow(), x, y - 8); const f = floor(now / 130) & 3; put(g, once('fire' + f, () => still(FIRE[f], INK, false)), x, y - 4); const t = now / 900 % 1; g.fillStyle = '#ffd860'; g.fillRect(even(x + sin(now / 900 | 0) * 6), even(y - 20 - t * 18), 2, 2); return true; }
    if (PIC[k]) { put(g, once(k, () => still(PIC[k])), x, y + 2); return true; }
    if (k === 'sign' || k === 'post') { const q = A.thing(pr.text === 'CLOSED' ? 'shut' : 'post', x, y); g.drawImage(q.c, round(x) - q.ox, round(y) - q.oy); return true; }
    if (k === 'stele') { put(g, once('stele' + !!o.lit, () => still(STONE, { ...INK, '*': o.lit ? '#ffd860' : INK.s })), x, y + 2); if (o.near) { g.globalAlpha = .5 + .3 * sin(now / 300); g.fillStyle = '#ffe080'; for (const [a, b] of [[-18, -10], [16, -18], [-14, -34], [12, -38]]) g.fillRect(even(x + a), even(y + b), 2, 2); g.globalAlpha = 1; } return true; }
    if (k === 'dummy') { const q = once('doll' + (o.flash ? 1 : 0), () => still(DOLL, o.flash ? Object.fromEntries(Object.keys(INK).map((c) => [c, '#ffffff'])) : INK)); put(g, q, x + (o.shake || 0), y + 2); return true; }
    if (k === 'fruitchest' || k === 'weaponchest' || k === 'clothingchest') { put(g, once('chest', () => still(CHEST)), x, y + 2); return true; }
    if (k !== 'door') return false;
    if (L === 'boat') { put(g, once('boat', () => still(BOAT)), x - 34, y + 6 + (floor(now / 700) & 1) * 2); return true; }
    if (L === 'plank') { put(g, once('plank', () => still(PLANK)), x, y + 10); return true; }
    if (L === 'path') { put(g, once('arrow', () => still(ARROW)), x, y + 2); return true; }
    put(g, once('door', () => still(DOOR)), x, y + 2); if (o.locked) put(g, once('lock', () => still(LOCK)), x, y - 8); return true;
  }
  // what stands beside somebody
  const drum = (g, x, y) => put(g, once('drum', () => still(DRUM)), x, y + 4), target = (g, x, y) => { g.fillStyle = INK.B; g.fillRect(even(x) - 2, even(y) - 22, 4, 24); g.fillStyle = INK.W; g.fillRect(even(x) - 2, even(y) - 22, 2, 24); put(g, once('aim', () => still([...AIM, ...[...AIM].reverse()])), x, y - 20); };

  // ================= what breaks, falls or bends =================
  const STONES = A.tones('#a9a6b4', '#3c3a5c', '#f4f0ea');
  KIND.ruin = (v) => { const h = [20, 26, 15, 22][v], S = new Sheet(34, 40), y0 = 34 - h; for (let y = y0; y < 34; y++) { const row = floor((33 - y) / 6), off = row & 1 ? 6 : 0; for (let x = 6; x < 28; x++) { if (y < y0 + 6 && rnd(floor((x + off) / 12) + v * 7) < .4) continue; const e = (33 - y) % 6 === 5 || (x + off) % 12 === 0; S.tone(x, y, STONES, (e ? .3 : .74 - (x - 6) * .012 - (5 - (33 - y) % 6) * .03) + (rnd(row * 5 + floor((x + off) / 12) + v) - .5) * .14); } } A.mossy(S, v, 7, 26, y0 + 5); S.line([52, 48, 84]); return { c: S.canvas(), ox: 17, oy: 32 }; };
  // the palms of the cove, a little lower. In the wind a palm has three whole drawings: bent back, straight, bent forward
  const TRUNK = A.tones('#b58a62', '#4a2a3e'), LEAF = window.NEWLOOK && NEWLOOK.on ? A.P.leaf : A.tones('#55b04e', '#1c4f5c', '#f4ffc0');
  KIND.palm = (v, wind) => {
    const S = new Sheet(92, 92), by = 84, cx = 46, lean = [8, -9, 5, -6][v], h = 40 + v * 3, push = wind * 3, at = (t) => [cx + lean * t * t + push * t * t, by - h * t]; for (let i = 0; i <= h * 2; i++) { const t = i / (h * 2), [x, y] = at(t), w = 3.4 - 1.2 * t + max(0, .09 - t) * 26; for (let k = -w; k <= w; k++) S.tone(round(x + k), round(y), TRUNK, .78 - k / w * .27 - ((floor(t * h / 4) & 1) ? .14 : 0)); }
    const [hx, hy] = at(1), n = 9, L = Array.from({ length: n }, (_, j) => ({ a: j / n * 2 * Math.PI + v * .7, l: 25 + rnd(v * 13 + j) * 8 })).sort((a, b) => sin(a.a) - sin(b.a));
    for (const { a, l } of L) { const s = Math.cos(a), d = sin(a); for (let i = 0; i <= l; i += .5) { const t = i / l, x = hx + s * l * t + push * .5 * t, y = hy + d * l * .4 * t - sin(t * Math.PI * .75) * 9 + t * t * 13 - s * push * t, w = 8.5 * sin(Math.min(1, .1 + t * 1.02) * Math.PI) ** .6 + 1; for (let k = 0; k < w; k++) { if (k > w * .45 && (floor(i) + (k >> 1)) % 4 > 1) continue; S.tone(round(x + k * .34 * s), round(y + k * (.72 + .28 * Math.abs(s))), LEAF, .8 - k / w * .5 + d * .1 - (s > 0 ? .1 : -.04) + (k < 1.6 ? .14 : 0)); } } }
    for (const [x, y] of [[-2, 3], [3, 3], [0, 5]]) SABPARTS.ell(S, hx + x, hy + y, 2.4, 2.4, P.wood, .7); S.line([44, 58, 60]); return { c: S.canvas(), ox: cx, oy: by - 1 };
  };
  const sway = (now, x) => { const s = sin(now / 900 + x); return s > .5 ? 1 : s < -.5 ? -1 : 0; };

  // ================= the island =================
  // land = { w, h, tiles }. camp = [x, y], in tiles: there the grass is worn down to the sand
  const paint = (o) => (window.NEWLOOK ? NEWLOOK.during('dawn', () => paintNow(o)) : paintNow(o));
  function paintNow({ w, h, tiles, camp, trail = [], still: clear = [] }) {
    const n = w * h, own = Uint8Array.from(tiles, (t) => (t === T.DARK ? T.GRASS : t)), under = own.slice(), bare = (x, y, r) => { for (let j = -5; j < 6; j++) for (let i = -7; i < 8; i++) { const X = round(x) + i, Y = round(y) + j, k = Y * w + X; if (Math.hypot(i / 1.35, j) < r * (.78 + .44 * rnd(k * 2.3)) && under[k] === T.GRASS) under[k] = own[k] = T.SAND; } }; bare(camp[0], camp[1], 3.4); for (const [x, y] of trail) bare(x, y, 1.2);
    const D = { w, h, tiles: own, under, high: new Uint8Array(n), trunks: [], blocks: [], roots: [], arches: [], cast: clear }, c = document.createElement('canvas'); c.width = w * TS; c.height = h * TS; A.ground(c.getContext('2d'), D);
    // the darker grass of the old map: small thickets, with flowers. They only decorate, so they never stand where something else is
    const L = [], free = (x, y, r) => clear.every((q) => Math.hypot(q.x - x, q.y - y) > r + (q.r || 6)); for (let i = 0; i < n; i++) { if (tiles[i] !== T.DARK) continue; const x = (i % w) * TS + 8 + round(rnd(i * 5.3) * 18 - 9), y = floor(i / w) * TS + 8 + round(rnd(i * 7.9) * 14 - 7); if (rnd(i * 1.7) < .42 && free(x, y, 12)) L.push([() => once('tuft' + i % 5, () => tuft(i % 5)), x, y, y - 4]); }
    for (let i = 0; i < n; i++) if (tiles[i] === T.GRASS && rnd(i * 3.1 + 9) < .02) { const x = (i % w) * TS + 8, y = floor(i / w) * TS + 8; if (free(x, y, 14)) L.push([() => once('tuft' + (5 + i % 3), () => tuft(5 + i % 3)), x, y, y - 4]); }
    const S = A.scene(D, { horizon: 0, stones: [[20, 40], [58, 47], [71, 31], [35, 13], [15, 22]].filter(([x, y]) => free(x * TS, y * TS, 14)) }); S.sprites.push(...A.make(L)); return { ground: c, art: COVE.sunny(S) };
  }
  const TUFT = [['..L....L..', '.LlL..LlL.', '.lLl.LlLl.', '..lLlLLl..', '..llLlll..'], ['...L......', '.L.lL.L...', '.lLlLlL.L.', '..lLlLlLl.', '..llllll..'], ['.R....y...', 'RYR..yPyL.', '.RL.L.yl..', '.lLlLLl...', '..lllll...'], ['...M...M..', 'L.MYM.MYM.', 'lL.M.L.M..', '.lLlLlLl..', '..lllll...'], ['....LL....', '..LLlLLL..', '.LLlLLlLL.', '.lLLlLLlL.', '..llllll..'], ['..P...', '.PyP.L', '..PLl.', '..ll..'], ['.L..L.', '.lLLl.', '..ll..'], ['...U..', '.LUYU.', '.lLU..', '..ll..']];
  const tuft = (i) => still(TUFT[i], INK, false);
  return { still, mirror, INK, prop, drum, target, paint, sway, once };
})();

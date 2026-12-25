// Mare dei Sogni: the Zushi Zushi no Mi, gravity. Everything of this fruit goes in this file (and in files whose names begin with fruit-zushi-), through FRUITKIT.add: see docs/fruits/zushi.md
// Built one move at a time, each one shown to Nick before the next. So far: the first hit of M1.
// No weapon of its own: the strike is made with whatever is in the hand, or with the bare hand. Rules first, drawing below.
'use strict';
(() => {
  const K = window.FRUITKIT; if (!K) return;
  const { PI, sin, cos, round, min, max, abs, hypot } = Math, clamp = (v, a, b) => max(a, min(b, v)), rnd = (i) => { const v = sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

  // ================= rules =================
  // the first hit takes the numbers of the weapon's own first hit (strength, reach, and its speed made heavier): gravity changes how it looks and how the enemy takes it
  const CFG = { slow: 1.4, gunReach: 36, thud: .42, burning: 2 }; // slow = (Nick) heavier than the weapon's own: the whole blow, and the moment it lands, take this many times as long · gunReach = a gun or a sling strikes up close · thud = seconds an enemy sags under the blow
  function attack(kind, p) {
    if (kind !== 'light') return; // the other attacks of the chain are not built yet: the weapon's own
    const base = { ...p.wb.prof.light[0], ...p.wb.set.light[0].mv }, q = (p.wb.set.tempo || 1) * CFG.slow;
    const mv = { ...base, m: base.m ?? 1, wu: base.wu * q, act: base.act * q, rec: base.rec * q, stam: (base.stam || 0) * (p.wb.stamMul || 1), arc: max(90, base.arc || p.wb.prof.arc || 100), sweep: 1, zs: 'm1', jetBlow: 1 }; // jetBlow: the common white trail stays away, this blow leaves its own
    if (p.wb.prof.ranged) mv.range = CFG.gunReach;
    return { cast: 'zs_m1', mv, atk: p.wb.atk };
  }
  function hit(t, m, ang, dmg, W) {
    if (m.zs !== 'm1') return;
    // a status replaces the burn of a lit back (Lunarians): keep it, and let the mark last as long as the fire
    const F = window.COMBAT.RACE_FLAME[W.player.sprite && W.player.sprite.race], burn = W.player.flame && F && F.on.burn, time = burn ? CFG.burning : CFG.thud;
    return { k: 'zs_thud', time, v: time, ...(burn ? { burn } : {}) };
  }

  // ================= how an enemy takes the weight =================
  // five drawings: it is driven down and wide, stays there for a moment, comes back up a little too far, stands
  const SAG = [[0, 1.3, .68], [.1, 1.42, .56], [.24, 1.2, .78], [.31, .93, 1.1], [.37, 1, 1]];
  const since = (e, mark) => mark.v * (e.def.weak ? 1 : .55) - mark.t;
  function shape(e, now, mark) {
    const t = since(e, mark); let q = SAG[0]; for (const s of SAG) if (t >= s[0]) q = s; const k = e.def.weak ? 1 : .55; // the strong ones hold up better
    return t < 0 || q[1] === 1 ? null : { sx: 1 + (q[1] - 1) * k, sy: 1 + (q[2] - 1) * k };
  }

  // ================= drawing: big pixels (2x2), on even places =================
  // (Nick) what the fruit makes is edged in a darker shade of its own colour, never in black: black is for bodies
  const C = { deep: '#3b2a72', violet: '#7a5ac8', pale: '#c9b8f4', white: '#f4f0ff', rock: '#9a8468', rockD: '#5c4a3a', rockL: '#c4ae8c', dust: '#d8c8a8', dustD: '#a8946c' };
  const B = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(round(x / 2) * 2, round(y / 2) * 2, w * 2, h * 2); };
  // a pebble of one to three big pixels, edged in the darker shade of its own stone (things of the world have no black edge)
  function pebble(g, x, y, s) {
    if (s <= 1) { B(g, x, y, 1, 1, C.rockD); return; }
    B(g, x - 2, y, s + 2, s, C.rockD); B(g, x, y - 2, s, s + 2, C.rockD); B(g, x, y, s, s, C.rock); B(g, x, y, 1, 1, C.rockL);
  }
  // where the blow comes down, on the ground
  const spot = (q) => { const d = q.d; return [q.x + cos(q.face) * d, q.y + sin(q.face) * d * .8]; };

  // --- the marks a blow leaves: a dent that sinks, cracks, dust squeezed out flat, stones that drop hard ---
  const LAND = []; const LIFE = .9;
  function dent(g, L) {
    const k = L.t / LIFE, grow = min(1, L.t / .07), rx = 22 * grow, ry = 10 * grow; if (k > .8 && (round(L.t * 30) & 1)) return; // it blinks out, big pixels do not fade
    for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2; B(g, L.x + cos(a) * rx, L.y + sin(a) * ry, 1, 1, sin(a) < 0 ? C.rockD : C.dustD); } // the far edge is in shadow, the near one catches light: a hollow
    for (let j = 0; j < 6; j++) { const a = j * 1.05 + L.sd, l = (.9 + rnd(j + L.sd) * .6); for (let s = 3; s <= 8; s++) { const u = s / 8 * l * grow, w = (rnd(j * 9 + s) - .5) * 4; B(g, L.x + cos(a) * 24 * u + w, L.y + sin(a) * 12 * u, 1, 1, C.rockD); } }
  }
  function burst(g, L) {
    // dust: pressed outward along the ground, never upward
    if (L.t < .34) { const k = L.t / .34, r = 16 + 18 * (1 - (1 - k) * (1 - k)); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 + L.sd, s = k < .4 ? 3 : k < .75 ? 2 : 1, x = L.x + cos(a) * r, y = L.y + sin(a) * r * .45; B(g, x - s, y - s + 2, s, s, C.dustD); B(g, x - s, y - s, s, max(1, s - 1), C.dust); } }
    // stones: they barely leave the ground and are slammed back
    for (let i = 0; i < 6; i++) {
      const a = i * 1.1 + L.sd, out = 10 + 18 * rnd(i + L.sd), up = 8 + 8 * rnd(i + 3), dur = .2 + .08 * rnd(i + 7), u = min(1, L.t / dur); if (L.t > .6 && (round(L.t * 30 + i) & 1)) continue;
      const x = L.x + cos(a) * (8 + (out - 8 + 6) * u), y = L.y + sin(a) * (4 + out * .4 * u) - (u < .4 ? sin(u / .4 * PI / 2) * up : up * (1 - ((u - .4) / .6) ** 2)); pebble(g, x, y, i % 3 === 0 ? 2 : 1);
    }
  }
  // --- while the blow is on its way: stones lift from the ground (weight is taken away), then everything is pulled down (weight is given back) ---
  function gather(g, q) {
    const k = clamp(q.u / .75, 0, 1);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + .5, x = q.x + cos(a) * (18 - 5 * k), y0 = q.y + sin(a) * 7, h = clamp((k - i * .06) / .7, 0, 1) * (14 + 10 * rnd(i)); if (k < i * .06) continue;
      pebble(g, x, y0 - h, i % 3 === 0 ? 2 : 1); if (h > 6) { B(g, x, y0 - h + 8, 1, 1, C.pale); B(g, x, y0 - h + 12, 1, 1, C.violet); } // the short trail under a rising stone
    }
  }
  // lines that fall: thick at the leading end, thin behind. That is the direction of the force
  function fall(g, q) {
    const k = clamp((q.u - .72) / .5, 0, 1), [x, y] = spot(q); if (q.u < .72 || q.u > 1.9) return;
    for (let i = 0; i < 5; i++) {
      const X = x + (i - 2) * 9 + (i & 1 ? 2 : 0), top = y - 62 + abs(i - 2) * 6, head = top + (y - 4 - top) * min(1, k * 1.25 - abs(i - 2) * .06), tail = max(top, head - 30 * (1 - max(0, q.u - 1.45) * 2.2)); if (head <= top + 2 || tail >= head - 2) continue;
      B(g, X, tail, 1, max(1, round((head - tail) / 4)), C.deep); B(g, X, tail + (head - tail) * .45, 1, max(1, round((head - tail) / 4)), C.violet); B(g, X - 2, head - 6, 2, 3, C.violet); B(g, X, head - 4, 1, 2, C.white);
    }
  }
  // the path of the hand: a thick curve from high above the head down into the ground in front, in four drawings
  function arc(g, q) {
    const st = q.u < .8 ? -1 : q.u < .92 ? 0 : q.u < 1.2 ? 1 : q.u < 1.5 ? 2 : q.u < 1.8 ? 3 : -1; if (st < 0) return;
    const [from, to] = [[0, .5], [0, 1], [.35, 1], [.75, 1]][st], fx = cos(q.face), fy = sin(q.face), side = abs(fx) > .45 ? (fx > 0 ? 1 : -1) : 1;
    const at = (u) => { const a = -PI * .62 + u * PI * .86; // over the head, out and down
      const reach = cos(a) * q.d, high = sin(a) * 26; return abs(fx) > .45 ? [q.x + fx * reach, q.y - 26 + high + fy * reach * .6] : [q.x + side * (6 + cos(a) * 10), q.y - 26 + high + fy * reach * .55]; };
    for (let i = 0; i <= 18; i++) { const u = from + (to - from) * i / 18, v = i / 18, [x, y] = at(u), w = st === 3 ? 1 : v < .35 ? 1 : v < .7 ? 2 : 3; B(g, x - w, y - w, w + 1, w + 1, C.deep); }
    for (let i = 0; i <= 18; i++) { const u = from + (to - from) * i / 18, v = i / 18, [x, y] = at(u), w = st === 3 ? 1 : v < .35 ? 1 : v < .7 ? 2 : 3; B(g, x - w + 2, y - w + 2, max(1, w - 1), max(1, w - 1), v > .7 ? C.white : v > .4 ? C.pale : C.violet); }
  }

  // every pirate who is in the middle of this blow, mine and the friends'
  const moment = (m, t) => (t < m.wu ? t / m.wu : t < m.wu + m.act ? 1 + (t - m.wu) / m.act : min(3, 2 + (t - m.wu - m.act) / m.rec));
  function blows(W) {
    const L = [];
    for (const p of [W.player, ...W.mates.values()]) { const m = p.state === 'attack' && p.move; if (!m || m.clip !== 'cast:zs_m1' || p.away) continue; L.push({ p, x: p.x, y: p.y, face: p.face, u: moment(m, p.t), d: 26 }); }
    return L;
  }
  function world(W, dt) {
    for (let i = LAND.length - 1; i >= 0; i--) if ((LAND[i].t += dt) >= LIFE) LAND.splice(i, 1);
    const now = new Set();
    for (const q of blows(W)) if (q.u >= 1) { now.add(q.p); if (!q.p.zsLanded) { q.p.zsLanded = 1; const [x, y] = spot(q); LAND.push({ x, y, t: 0, sd: Math.random() * 9 }); if (hypot(x - W.player.x, y - W.player.y) < 320) { W.noise(.12, .14, 170); W.tone(92, .22, 'sine', .14, -46); W.shake(2); } } }
    for (const p of [W.player, ...W.mates.values()]) if (!now.has(p)) p.zsLanded = 0;
  }
  const paint = (g, fn) => { const P = window.PX.pen(g); fn(P); P.flush(); };
  const under = (g, now, W) => { if (LAND.length) paint(g, (P) => { for (const L of LAND) dent(P, L); }); };
  const over = (g, now, W) => { const L = blows(W); if (L.length || LAND.length) paint(g, (P) => { for (const l of LAND) burst(P, l); for (const q of L) { if (q.u < .85) gather(P, q); fall(P, q); arc(P, q); } }); };
  const reset = () => {}, leave = () => { LAND.length = 0; };

  K.add({
    id: 'zushi',
    // moves: Z, X and C come one at a time. (Until the first of them is here the fruit cannot be eaten in the game: the eating message needs one.)
    fruit: { name: 'Zushi Zushi no Mi', type: 'Paramecia', rarity: 'legendary', color: '#9a7ae0', dark: '#3b2a72', role: 'Gravity', passive: 'Your blows carry weight.', desc: 'A heavy, dark fruit that is hard to lift from the ground. They say whoever eats it decides which way things fall.', off: true },
    casts: {
      // M1, first hit, eight drawings: draw back, weightless at the top, over, contact as the wind-up ends, driven down, held there, settle, stance
      zs_m1: [[0, {}], [.35, { r: [0, 0], l: [3, 5], ang: -40, lean: -1, crouch: 2, wide: 2 }], [.68, { r: [-3, -10], l: [7, 0], ang: -120, lean: -3, crouch: 0, wide: 2, hop: 3 }], [.86, { r: [6, -7], l: [4, 3], ang: -65, lean: 1, crouch: 1, wide: 3, hop: 1 }], [1, { r: [12, 2], l: [-3, 5], ang: 15, lean: 5, crouch: 4, wide: 5 }], [1.3, { r: [9, 10], l: [-5, 4], ang: 68, lean: 6, crouch: 6, wide: 5 }], [2.35, { r: [8, 10], l: [-4, 5], ang: 72, lean: 4, crouch: 4, wide: 4 }], [3, {}]],
    },
    status: { zs_thud: { slow: .6, shape } },
    attack, hit, world, under, over, reset, leave, style: 'Gravity', icons: { fruit_zushi: window.PX && window.PX.ICONS.fruit },
  });
})();

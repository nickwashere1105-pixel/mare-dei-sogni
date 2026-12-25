// Mare dei Sogni: the Sea King that takes hold of the ship on a voyage. How it fights, what the cannons and the harpoon do to it, what it leaves behind. How it looks is in ship-king-art.js, its numbers are in ship-plan.js (KINGS).
// The record of the ship says when it comes and when it is over (ship-core.js: king). The fight itself is an enemy like the others: whoever runs the deck thinks for it (think), everybody else follows (unpack, follow), and everybody decides alone whether they have been hit (contact).
// While its head is up it can only be reached from far: shots, cannons, powers. When it has bitten into the deck, or something has stunned it, everybody can.
'use strict';
window.SHIPKING = (() => {
  const { hypot, abs, min, max, round, floor, sin, cos, PI, random } = Math, A = KINGART, S = SHIP, KIND = S.KINGS, D = S.DECK, CX = D.cx, ID = 'ship-deck', clamp = SABAODYART.clamp, half = D.half;
  const LIST = ['rise', 'watch', 'rear', 'strike', 'stuck', 'lift', 'stun', 'tailup', 'taildown', 'tailrest', 'dive', 'spout', 'roar', 'leave'], UP = new Set(['watch', 'rear', 'lift', 'tailup', 'taildown', 'tailrest', 'roar']), LOW = new Set(['stuck', 'stun']), WORD = { rear: 'windup', strike: 'attack', stuck: 'recover', stun: 'stagger', tailup: 'windup', taildown: 'attack' };
  let G = null; const M = { job: null, share: null, over: 0, guns: new Map(), load: new Map(), fly: [], drops: [], was: null, rope: 0 }; // share = how much life it had left when the last pirate left the deck · over = the voyage whose Sea King is beaten
  for (const [lv, K] of Object.entries(KIND)) COMBAT.ENEMIES['seaking' + lv] = { name: K.name, king: +lv, figure: true, hp: K.hp, dmg: K.dmg, poise: K.poise, poiseRegen: 1e9, speed: 0, detect: 900, attackRange: 0, windup: 1, active: .13, recover: 1, cooldown: 1, defense: K.def, reach: 40, arc: 360, r: K.r, mass: 99, loot: null, bounty: 0 };
  const trip = () => CREWSHIP.doc.trip, call = () => { const t = trip(); return t && t.king ? t.king : null; }, beast = () => G.enemies().find((e) => e.def.king && e.alive) || null, here = () => G.place().id === ID, art = (e) => A.get(e.def.king), size = (e) => A.KINDS[e.def.king].size;

  // ================= where everything of it is =================
  const lerp = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mixed = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  const base = (k) => [CX + k.side * (half(k.y) + 76), k.y], onDeck = (x, y, r = 16) => { y = clamp(y, 430, 850); const w = half(y) - r; return [clamp(x, CX - w, CX + w), y]; };
  // the joint between neck and head, and which picture of the head
  function shape(e) {
    const k = e.k, z = size(e), s = k.side, [bx, by] = base(k), w = performance.now() / 1000, H = art(e).head, rest = [bx - s * (34 + 5 * sin(w * 1.1)) * z, by - (124 + 5 * sin(w * 1.7)) * z], back = [bx + s * 6, by - 152 * z], under = [bx, by + 74 * z], tip = (n) => { const h = H[n + s]; return [h.tip[0] - h.jx, h.tip[1] - h.jy]; }, bite = (n) => { const q = tip(n); return [k.tx - q[0], k.ty - 9 - q[1]]; }, u = k.t / k.d;
    switch (k.s) {
      case 'rise': return u < .42 ? { j: mixed(under, back, ease(u / .42)), h: 'watch', wet: 1 } : u < .82 ? { j: [back[0] + sin(k.t * 60) * 1.6, back[1]], h: 'rear' } : { j: mixed(back, rest, ease((u - .82) / .18)), h: 'watch' };
      case 'rear': return { j: [lerp(rest[0], back[0], ease(u * 1.5)) + (u > .7 ? sin(k.t * 70) * 1.3 : 0), lerp(rest[1], back[1], ease(u * 1.5))], h: u < .26 ? 'watch' : 'rear' };
      case 'strike': return { j: mixed(back, bite('strike'), min(1, u) ** 1.7), h: 'strike' };
      case 'stuck': { const q = bite('stuck'), a = u > .62 ? sin(k.t * 24) * 2.2 : 0; return { j: [q[0] + a, q[1] - abs(a)], h: 'stuck' }; }
      case 'lift': return { j: mixed(k.from ? k.from : bite('stuck'), rest, ease(u)), h: u < .5 ? 'hurt' : 'watch' };
      case 'stun': { const fall = [CX + s * (half(k.y) + 26), by - 34], q = min(1, k.t / .26); return { j: [lerp(rest[0], fall[0], ease(q)), lerp(rest[1], fall[1], q * q) - (k.t > .26 && k.t < .46 ? sin((k.t - .26) / .2 * PI) * 7 : 0) + sin(w * 2.6) * 1.2], h: 'hurt' }; }
      case 'dive': case 'leave': return { j: mixed(rest, under, ease(u) ** 1.4), h: u < .3 ? 'rear' : 'watch', wet: 1 };
      case 'spout': return null;
      case 'roar': return { j: [back[0] + sin(k.t * 64) * 1.8, back[1]], h: 'rear' };
      case 'sink': { const a = k.from || rest; return u < .3 ? { j: [a[0] + sin(k.t * 50) * 2, a[1] - ease(u / .3) * 26], h: 'hurt', wet: 1 } : { j: mixed([a[0], a[1] - 26], under, ease((u - .3) / .7) ** 1.5), h: 'hurt', wet: 1 }; }
      default: return { j: rest, h: k.s === 'tailup' ? 'rear' : 'watch' };
    }
  }
  // its place for the rest of the game: where blows and shots find it. high = out of reach for a sword
  function settle(e) {
    const k = e.k, z = size(e), q = shape(e), s = k.side; e.high = !LOW.has(k.s); e.r = KIND[e.def.king].r; e.face = s > 0 ? PI : 0; if (!q) { [e.x, e.y] = base(k); return; }
    if (k.s === 'stuck') { e.x = q.j[0] - s * 26 * z; e.y = k.ty + 5; } else if (k.s === 'stun') { e.x = q.j[0] - s * 40 * z; e.y = q.j[1] + 34 * z; } else { e.x = q.j[0] - s * 26 * z; e.y = q.j[1] + 22; }
  }
  const spot = (e) => { const q = shape(e); return q ? [q.j[0] - e.k.side * 28 * size(e), q.j[1]] : null; };

  // ================= its mind: only where the deck is run =================
  const fresh = (side, y, d = 1.9) => ({ s: 'rise', t: 0, d, side, y, tx: CX, ty: y, n: 1, c: 0, rage: 0, sp: [], r: 0, turn: 0, hook: 0, done: 0, from: null, tg: 0 });
  const go = (k, s, d, news) => { k.s = s; k.t = 0; k.d = d; if (news) k.n++; }, bodies = () => G.party().filter((q) => q.state !== 'dead'), fury = (e) => (e.k.rage ? .78 : 1);
  function think(e, dt) {
    if (!e.alive) { e.deadT += dt; if (e.k) e.k.t += dt; return; } const K = KIND[e.def.king], k = e.k || (e.k = fresh(random() < .5 ? -1 : 1, 620)); e.t += dt; e.flash = max(0, e.flash - dt); e.flinch = max(0, e.flinch - dt); k.t += dt; if (e.state === 'parried' && !LOW.has(k.s)) return parried(e);
    const L = bodies(), p = L.find((q) => q.id === k.tg) || L[0] || null, f = fury(e);
    switch (k.s) {
      case 'rise': if (k.t >= k.d) go(k, 'watch', K.wait * f * .6); break;
      case 'watch': { const y = p ? clamp(p.y - 14, 500, 740) : 620; k.y += clamp(y - k.y, -80 * dt, 80 * dt); if (k.t >= k.d) choose(e, L); break; }
      case 'rear': if (k.t < k.d * .62 && p) { const [x, y] = onDeck(p.x + p.vx * .12, p.y + p.vy * .12); k.tx = k.side > 0 ? max(x, CX - 70) : min(x, CX + 70); k.ty = y; } if (k.t >= k.d) go(k, 'strike', .13); break;
      case 'strike': if (k.t >= k.d) { contact(e); if (e.state === 'parried') return parried(e); if (k.c > 0) { k.c--; k.tg = pick(L); go(k, 'rear', .56 * f, 1); } else go(k, 'stuck', K.stuck); } break;
      case 'stuck': if (k.t >= k.d) { k.from = null; go(k, 'lift', .55); } break;
      case 'stun': if (k.t >= k.d) { e.poise = e.def.poise; e.state = 'chase'; k.from = shape(e).j; go(k, 'lift', .6); } break;
      case 'lift': case 'roar': case 'tailrest': if (k.t >= k.d) go(k, 'watch', K.wait * f); break;
      case 'tailup': if (k.t < k.d * .55 && p) k.ty = clamp(p.y, 450, 820); if (k.t >= k.d) go(k, 'taildown', .15); break;
      case 'taildown': if (k.t >= k.d) { contact(e); go(k, 'tailrest', .85); } break;
      case 'dive': if (k.t >= k.d) { k.r = K.rounds + (k.rage ? 1 : 0); burst(e, L); } break;
      case 'spout': if (k.t >= k.d) { contact(e); if (--k.r > 0) burst(e, L); else { k.sp = []; k.side = -k.side; k.y = clamp(p ? p.y - 14 : 620, 500, 740); go(k, 'rise', 1.15); } } break;
      case 'leave': if (k.t >= k.d) { G.remove(e); return; } break;
    }
    e.state = e.state === 'parried' ? 'parried' : WORD[k.s] || 'chase'; settle(e);
  }
  const pick = (L) => (L.length ? L[floor(random() * L.length)].id : 0);
  function choose(e, L) {
    const K = KIND[e.def.king], k = e.k, f = fury(e), r = random(); k.tg = pick(L); const p = L.find((q) => q.id === k.tg), far = p && k.side * (p.x - CX) < -56; k.turn++;
    if (!k.rage && e.hp < e.maxHp * .5) { k.rage = 1; return go(k, 'roar', 1.5, 1); } if (k.turn > 4 || (far && r < .35)) { k.turn = 0; return go(k, 'dive', .8, 1); }
    if (far || r < K.tails) { k.ty = clamp(p ? p.y : 620, 450, 820); return go(k, 'tailup', K.tail * f, 1); } k.c = (e.def.king > 1 || k.rage) && r > .66 ? 2 : 0; go(k, 'rear', K.rear * f, 1);
  }
  // the water opens under everybody, and somewhere else too
  function burst(e, L) { const K = KIND[e.def.king], k = e.k, P = L.slice(0, 5).map((q) => onDeck(q.x + q.vx * .3, q.y + q.vy * .3, 10)); for (let i = 0; i < K.spouts; i++) { const y = 450 + random() * 370; P.push(onDeck(CX + (random() * 2 - 1) * half(y), y, 14)); } k.sp = P.slice(0, 9).map(([x, y]) => [round(x), round(y)]); go(k, 'spout', K.burst * fury(e), 1); }
  function stun(e, d) { const k = e.k; e.state = e.state === 'parried' ? 'parried' : 'stagger'; e.poise = 0; k.c = 0; k.sp = []; go(k, 'stun', d, 1); settle(e); G.floater(e.x, e.y - 58, 'STUNNED', '#ffd060', true); G.say({ k: 'kg', a: 'stun' }); play('thud'); }
  const parried = (e) => { const k = e.k; if (!k || k.s === 'stun' || !e.alive) return; stun(e, 2.9); e.state = 'parried'; };
  // a blow has reached it. ball = from a cannon
  function hit(e, dmg, stag, kb, ang, by, st, ball) {
    const k = e.k; if (!k || !e.alive) return; if (st && st.burn) dmg += round(st.burn * min(4, st.time || 1) * .5); const T = e.tally = e.tally || {}; T[by] = (T[by] || 0) + min(dmg, max(0, e.hp)); e.hp -= dmg; e.flinch = .16; if (e.state === 'parried') e.state = 'stagger'; if (e.hp <= 0) return G.kill(e);
    if (k.s !== 'stun' && (UP.has(k.s) || LOW.has(k.s))) { e.poise -= stag * (ball ? 1 : .55); if (e.poise <= 0 || (ball && k.s === 'rear')) stun(e, ball && e.poise > 0 ? 1.9 : 2.6); }
  }
  // can this blow do anything at all? Asked where the blow is struck
  function soften(e, m, dmg, stag, far) { const k = e.k; if (!k || ['spout', 'rise', 'dive', 'leave'].includes(k.s)) return null; if (e.high && !far && !m.ranged && !m.fruit) { const now = performance.now(); if (!(M.said > now)) { M.said = now + 1200; G.floater(e.x, e.y - 30, 'out of reach', '#9ac0e0'); } return null; } return [e.high && m.fruit ? max(1, round(dmg * .6)) : dmg, stag]; }

  // ================= the moment it strikes: everybody asks only about themselves =================
  let landed = 0; function contact(e) {
    const k = e.k; if (k.done === k.n) return; k.done = k.n; const K = KIND[e.def.king], p = G.player, power = 1 + S.KINGSIZE.dmg * level([{ lv: G.level() }]), hurt = (d, st, dx, slam) => { d *= power; const x = e.x, y = e.y, a = e.atk; e.x = p.x + dx; e.y = p.y - 8; e.atk = { name: slam ? 'slam' : 'swing', wu: 1, act: .1, rec: 1, dmg: d, stag: st, reach: 40 }; const r = G.hit(e, d, st); e.x = x; e.y = y; if (e.state !== 'parried') e.atk = a; else e.atk = null; return r; }, alive = p.state !== 'dead';
    if (['rear', 'strike', 'stuck'].includes(k.s)) { play('bite'); G.shake(6); chips(k.tx, k.ty, 16); if (alive && hypot(p.x - k.tx, (p.y - k.ty) * 1.3) < K.bite + p.r) hurt(K.dmg, 62, k.side * 60, false); hole(e); }
    else if (['tailup', 'taildown', 'tailrest'].includes(k.s)) { play('thud'); play('splash'); G.shake(8); for (let i = 0; i < 5; i++) chips(CX - k.side * (150 - i * 58), k.ty, 6); if (alive && abs(p.y - k.ty) < 19 + p.r && k.side * (p.x - CX) < 96) hurt(K.dmg * 1.15, 90, -k.side * 60, true); hole(e); }
    else if (k.s === 'spout') { play('splash'); G.shake(3); for (const [x, y] of k.sp) { M.fly.push({ a: 'spout', x, y, t: 0 }); if (alive && hypot(p.x - x, (p.y - y) * 1.35) < 25 + p.r && p.invuln <= 0) hurt(K.dmg * .6, 40, 30, true); } }
  }
  // every third blow that reaches the planks costs the hull something: whoever runs the deck counts
  const hole = () => { if (!G.host()) return; if (++landed % 3 === 0) CREWSHIP.kingSays({ bite: 1 }); };
  const chips = (x, y, n) => { for (let i = 0; i < n; i++) M.drops.push({ x, y, z: 2, vx: (random() - .5) * 130, vy: (random() - .5) * 60, vz: 60 + random() * 90, t: 0, c: ['#b9804e', '#8a5a3c', '#e2b27e'][i % 3], w: 2 + (i % 3) }); }, spray = (x, y, n, up = 120) => { for (let i = 0; i < n; i++) M.drops.push({ x: x + (random() - .5) * 60, y: y + (random() - .5) * 14, z: 0, vx: (random() - .5) * 120, vy: (random() - .5) * 40, vz: up * (.5 + random() * .7), t: 0, c: ['#ffffff', '#c8f4fa', '#8cd8ee'][i % 3], w: 2 + (i % 2) }); };
  const play = (n) => SHIPFX.play(n);

  // ================= cannons and harpoon =================
  const reach = (e, side, y) => e && e.k.side === side && UP.has(e.k.s) && abs(e.k.y - y) < 200, name = (side, y) => side + ':' + y, reload = () => (CREWSHIP.stats.quick ? 3 : 6) * 1000, muzzle = (side, y) => [CX + side * (half(y) + 14), y - 20];
  const loaded = (pr) => (M.guns.get(name(pr.side, pr.gy)) || 0) <= performance.now();
  function shot(side, y, at) { const [x, y0] = muzzle(side, y), T = at || [x + side * 260, y0 - 10 + random() * 40], n = performance.now(); M.guns.set(name(side, y), n + reload()); M.fly.push({ a: 'ball', x0: x, y0, x1: T[0], y1: T[1], t: 0, d: at ? .24 : .5, hit: !!at }); play('cannon'); G.shake(2); const o = G.place().art; if (o && o.B) for (const q of o.B) if (q.gun && q.side === side && abs(q.my - (y - 18)) < 3) q.kick = n; }
  function fire(pr) {
    const e = beast(); if (!e || !e.k) return false; if (!loaded(pr)) { G.toast('Still loading.'); return true; } const at = reach(e, pr.side, pr.gy) ? spot(e) : null; shot(pr.side, pr.gy, at); G.say({ k: 'kg', a: 'gun', s: pr.side, y: pr.gy, x: at ? round(at[0]) : 0, h: at ? round(at[1]) : 0 });
    if (!at) G.toast(e.k.side === pr.side ? 'Nothing to hit: wait until it lifts its head.' : 'It is on the other side.'); else setTimeout(() => G.ask({ k: 'kg', a: 'ball', s: pr.side, y: pr.gy }), 240); return true;
  }
  function hook() { const e = beast(); if (!e || !e.k) return false; if (e.k.hook) { G.toast('The harpoon is already in its hide.'); return true; } if (!UP.has(e.k.s)) { G.toast('Wait until it lifts its head.'); return true; } play('chain'); G.ask({ k: 'kg', a: 'hook' }); return true; }
  // what is said about it between the pirates on the deck. from = who
  function message(m, from) {
    const e = beast(), s = m.s < 0 ? -1 : 1, y = clamp(+m.y || 0, 0, 1200); if (m.a === 'gun') { if (from) shot(s, y, m.x ? [clamp(+m.x || 0, 0, 992), clamp(+m.h || 0, 0, 1152)] : null); return; } if (m.a === 'stun') { play('thud'); return; } if (m.a === 'hooked') { M.rope = performance.now(); play('chain'); play('roar'); return; }
    if (!G.host() || !e || !e.k) return; const n = performance.now(), P = CREWSHIP.stats;
    if (m.a === 'ball') { const id = name(s, y); if ((M.load.get(id) || 0) > n || !D.guns(P.guns, CREWSHIP.doc.look.mounts).some(([a, b]) => a === s && b === y)) return; M.load.set(id, n + reload() - 400); if (e.k.side !== s || !UP.has(e.k.s)) return; blow(e, round(P.power * (.92 + random() * .16)), 72, from); }
    if (m.a === 'hook' && P.harpoon && !e.k.hook && UP.has(e.k.s)) { e.k.hook = 1; G.say({ k: 'kg', a: 'hooked' }); message({ a: 'hooked' }, 0); blow(e, round(P.power * 1.4), 0, from); if (e.alive) { stun(e, 4.2); } }
  }
  function blow(e, d, stag, from) { const at = spot(e); G.showHurt(e.id, d); G.say({ k: 'hurt', i: e.id, d }); if (at) for (let i = 0; i < 12; i++) M.drops.push({ x: at[0], y: at[1] + 60, z: 60, vx: (random() - .5) * 160, vy: (random() - .5) * 50, vz: (random() - .3) * 120, t: 0, c: ['#ffd060', '#ff8a3a', '#fff4c8'][i % 3], w: 2 }); hit(e, d, stag, 0, 0, from, null, 1); }

  // ================= the net =================
  const pack = (e) => { const k = e.k; if (!k) return 0; return [LIST.indexOf(k.s), round(k.t * 100), round(k.d * 100), k.side, round(k.y), round(k.tx), round(k.ty), k.n, k.c, k.rage, k.hook, ...k.sp.flat()]; };
  function unpack(e, b) {
    if (!Array.isArray(b) || b.length < 11) return; const n = (i, a, c) => clamp(+b[i] || 0, a, c), s = LIST[n(0, 0, LIST.length - 1) | 0], first = !e.k, k = e.k || (e.k = fresh(1, 620)), t = n(1, 0, 1e4) / 100, num = n(7, 0, 1e6) | 0, c = n(8, 0, 5) | 0; if (first) k.done = num; // whoever comes in the middle of a blow is not hit by it
    if (!first && s !== 'stun' && (num !== k.n || s === 'stuck' || s === 'tailrest') && (['strike', 'taildown'].includes(k.s) || (['rear', 'tailup', 'spout'].includes(k.s) && k.t > k.d - .14))) contact(e); /* the news of what comes next is faster than my own clock: first the blow that was on its way */ k.d = max(.05, n(2, 1, 1e4) / 100); k.side = b[3] < 0 ? -1 : 1; k.y = n(4, 400, 900); k.rage = b[9] ? 1 : 0; k.hook = b[10] ? 1 : 0; k.sp = []; for (let i = 11; i + 1 < min(b.length, 29); i += 2) k.sp.push([n(i, 0, 992), n(i + 1, 0, 1152)]);
    if (s !== k.s || num !== k.n || abs(t - k.t) > .22) { if (s === 'lift' && k.s !== 'lift') k.from = k.s === 'stun' ? shape(e).j : null; k.s = s; k.t = t; k.n = num; k.c = c; } k.tx = n(5, 0, 992); k.ty = n(6, 0, 1152);
  }
  // between two messages it goes on by itself, so that a blow falls when it has to fall
  function follow(e, dt) { const k = e.k; if (!k) return; k.t += dt; if (k.s === 'rear' && k.t >= k.d) { k.s = 'strike'; k.t = 0; k.d = .13; } else if (k.s === 'strike' && k.t >= k.d) contact(e); else if (k.s === 'stuck' || k.s === 'tailrest') contact(e); else if (k.s === 'tailup' && k.t >= k.d) { k.s = 'taildown'; k.t = 0; k.d = .15; } else if (k.s === 'taildown' && k.t >= k.d) contact(e); else if (k.s === 'spout' && k.t >= k.d) contact(e); settle(e); }

  // ================= its end =================
  // for everybody on the deck: the parts of the animal, each their own. trophies = one more of the best with the harpoon, one more hide if the hull is nearly whole
  function down(e) {
    const lv = e.def.king, K = KIND[lv], k = e.k || (e.k = fresh(1, 620)), t = trip(), q = shape(e); k.from = q ? q.j : null; k.s = 'sink'; k.t = 0; k.d = 2.6; k.sp = []; M.over = t ? t.t0 : M.over; M.share = null; play('roar'); G.shake(7); const got = { ...K.loot }, more = (id) => { got[id] = (got[id] || 0) + 1; }; for (const [id, c] of Object.entries(K.luck)) if (random() < c) more(id); if (k.hook) more('skfang'); if (t && t.king && (t.king.bites || 0) < 2) more('skhide');
    for (const [id, n] of Object.entries(got)) CREWSHIP.gain(id, n); G.earn(K.coins); G.banner('VICTORY!', 'gold', 3000); G.toast(`${K.name}: ${Object.entries(got).map(([id, n]) => `${ITEMS.DB[id].name}${n > 1 ? ' ×' + n : ''}`).join(', ')} and ${K.coins} Berry.`); G.done('king'); G.save(); if (G.host()) CREWSHIP.kingSays({ s: 2, won: 1 });
  }
  // every step of the game, in every place
  function tick(dt) {
    const c = call(), t = trip(); if (c && c.s < 2 && !A.has(c.lv)) { M.job = M.job || A.steps(c.lv); const t0 = performance.now(); do if (M.job.next().done) { M.job = null; break; } while (performance.now() - t0 < 3); } // painted while the sea is still quiet
    for (let i = M.drops.length - 1; i >= 0; i--) { const q = M.drops[i]; q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vz -= 360 * dt; if (q.z < 0 || q.t > 1.6) M.drops.splice(i, 1); } for (let i = M.fly.length - 1; i >= 0; i--) { const q = M.fly[i]; q.t += dt; if (q.a === 'ball' && q.t >= q.d) { M.fly.splice(i, 1); if (!q.hit) { spray(q.x1, q.y1 + 20, 14); play('splash'); } } else if (q.a === 'spout' && q.t > .7) M.fly.splice(i, 1); }
    if (!here()) return; const e = beast(); if (e && e.k && e.hp > 0) flasks(t, e.k.rage ? 2 : 1); if (e && e.k) { if (e.hp > 0) M.share = { t0: t ? t.t0 : 0, k: e.hp / e.maxHp }; const k = e.k, p = G.player; if (LOW.has(k.s) && p.state !== 'dead') { const dx = p.x - e.x, dy = (p.y - e.y) * 1.5, r = hypot(dx, dy), R = e.r * .74; if (r < R) G.move(p, dx / (r || 1) * (R - r) * .3, dy / (r || 1) * (R - r) * .2); } // nobody stands inside its head
      const [bx, by] = base(k); if ((k.s === 'rise' && k.t < .7) || (k.s === 'dive' && k.t > .35)) { if (random() < .7) spray(bx, by + 6, 3, 130); } if (k.s === 'rise' && k.t >= k.d * .42 && M.cry !== k.n + 'a') { M.cry = k.n + 'a'; play('roar'); G.shake(4); } if (k.s === 'roar' && M.cry !== k.n + 'b') { M.cry = k.n + 'b'; play('roar'); G.shake(6); G.floater(bx, by - 170, 'FURIOUS', '#ff6a4a', true); }
      if (c && c.s === 2 && k.s !== 'leave' && G.host()) go(k, 'leave', 1.5, 1);
    } else if (c && c.s === 1 && t && G.host() && M.over !== t.t0) { const q = G.spawn('seaking' + c.lv, CX + 280, 620); q.maxHp = q.hp = round(hpFor(q) * G.scale()); q.k = fresh(random() < .5 ? -1 : 1, clamp(G.player.y - 14, 500, 740)); q.state = 'chase'; if (M.share && M.share.t0 === t.t0) q.hp = max(1, round(q.maxHp * M.share.k)); landed = 0; M.load.clear(); settle(q); } // somebody was here before and has wounded it: it has not forgotten
  }
  // each of its two phases (calm, then enraged) gives every pirate on the deck some flasks back, once a fight
  function flasks(t, n) { const t0 = t ? t.t0 : 0; if (!M.gave || M.gave.t0 !== t0) M.gave = { t0, n: 0 }; while (M.gave.n < n) { M.gave.n++; G.flasks(COMBAT.BOSS_FLASKS); } }
  // it is as strong as the crew it meets
  const level = (L) => min(S.KINGSIZE.levels, max(0, L.reduce((a, q) => a + q.lv, 0) / max(1, L.length) - 1)), hpFor = (e) => round(e.def.hp * (1 + S.KINGSIZE.hp * level(G.party())));
  const on = () => { const c = call(); return !!c && c.s === 1; };

  // ================= how it looks =================
  const L0 = `rgb(${A.LINE})`; function show(g, e, now) {
    const k = e.k; if (!k) return; const o = art(e), z = size(e), s = k.side, [bx, by] = base(k), q = k.s === 'sink' && k.t > k.d ? null : shape(e);
    // the rest of the body, far from the ship: a back that rises and sinks, and the end of the tail
    if (k.s !== 'spout' && !(k.s === 'sink' && k.t > 1.6)) { const u = .5 + .5 * sin(now / 900), X = bx + s * 74 * z, Y = by + 40, h = (14 + 16 * u) * z; g.save(); g.beginPath(); g.rect(X - 80, Y - 120, 170, 122); g.clip(); A.tube(g, o, A.curve([X - 34 * z, Y + 14, 20 * z], [X - 22 * z, Y - h * 1.5, 24 * z], [X + 22 * z, Y - h * 1.5, 22 * z], [X + 34 * z, Y + 14, 16 * z], 7), { fin: -1 }); g.restore(); const f = o.fluke[s > 0 ? 0 : 1], v = sin(now / 700 + 1) * 6; g.save(); g.beginPath(); g.rect(X + s * 64 - 60, Y - 80, 120, 96); g.clip(); g.drawImage(f.c, round(X + s * 62 * z - f.ox), round(Y + 14 + v - f.oy)); g.restore(); surf(g, X, Y + 1, 48 * z, now, 3); surf(g, X + s * 62 * z, Y + 15, 20 * z, now, 7); }
    if (['tailup', 'taildown', 'tailrest'].includes(k.s)) tail(g, e, o, z);
    if (!q) return; const [jx, jy] = q.j, wide = abs(bx - jx), hurt = e.flash > 0; g.save(); g.beginPath(); if (q.wet) g.rect(bx - 330, by - 420, 660, 428); else { g.rect(bx - 500, by - 500, 1000, 1000); g.rect(bx - 62 * z, by + 9, 124 * z, 80); } g.clip('evenodd'); /* what is under water is not seen */
    A.tube(g, o, A.curve([bx, by + 12, 33 * z], [bx + s * (26 - wide * .1) * z, by - (74 + wide * .22) * z, 31 * z], [jx + s * (44 + wide * .3) * z, jy - (6 + wide * .24) * z, 27 * z], [jx + s * 3, jy + 2, 24 * z], 10), { belly: [-s * .86, .26], fin: -s }); if (q.j[1] < by - 20) { g.restore(); surf(g, bx, by + 8, 36 * z, now, 0); g.save(); if (q.wet) { g.beginPath(); g.rect(bx - 330, by - 420, 660, 428); g.clip(); } }
    const h = o.head[q.h + s], x = round(jx - h.jx), y = round(jy - h.jy); if (k.hook && now - M.rope < 6000) rope(g, jx - s * 20, jy + 6); g.drawImage(h.c, x, y); if (hurt || k.rage) { g.globalAlpha = hurt ? .36 : .12 + .08 * sin(now / 90); g.drawImage(tinted(h, hurt ? '#ffffff' : '#ff3a2a'), x, y); g.globalAlpha = 1; } g.restore();
    if (k.s === 'rear' || k.s === 'tailup') { const c = k.s === 'tailup' ? '#ffa030' : '#ff4a3a'; g.font = 'bold 22px "Jersey 15"'; g.textAlign = 'center'; g.fillStyle = '#16110d'; g.fillText(k.s === 'tailup' ? '!!' : '!', round(jx) + 1, y + 13); g.fillStyle = c; g.fillText(k.s === 'tailup' ? '!!' : '!', round(jx), y + 12); }
    if (LOW.has(k.s)) for (let i = 0; i < 4; i++) { const a = now / 260 + i * PI / 2, X = jx - s * 14 * z + cos(a) * 24 * z, Y = y + 56 + sin(a) * 7; g.fillStyle = '#7a4a1a'; g.fillRect(round(X) - 3, round(Y) - 1, 7, 3); g.fillRect(round(X) - 1, round(Y) - 3, 3, 7); g.fillStyle = '#ffe07a'; g.fillRect(round(X) - 2, round(Y), 5, 1); g.fillRect(round(X), round(Y) - 2, 1, 5); }
  }
  // where a body comes out of the water: broken white lines that never stand still
  const surf = (g, x, y, r, now, n) => { for (let i = 0; i < 9; i++) { const a = i / 8 * PI, w = 5 + ((i * 5 + n) % 4) * 2; g.fillStyle = i % 3 === 1 ? '#c8f0fa' : '#ffffff'; g.fillRect(round(x + cos(a) * r + sin(now / 260 + i * 2 + n) * 1.6 - w / 2), round(y + sin(a) * r * .16 + sin(now / 340 + i + n)), w, 2); if (i % 2) g.fillRect(round(x + cos(a) * r * .82 - 3), round(y + 4 + sin(a) * r * .2), 6, 1); } };
  const TINT = new Map(); function tinted(h, c) { const k = c; let m = TINT.get(h); if (!m) TINT.set(h, m = {}); if (m[k]) return m[k]; const t = document.createElement('canvas'); t.width = h.c.width; t.height = h.c.height; const g = t.getContext('2d'); g.drawImage(h.c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = c; g.fillRect(0, 0, t.width, t.height); return (m[k] = t); }
  // the tail comes up on the other side and falls across the deck
  function tail(g, e, o, z) { const k = e.k, s = -k.side, bx = CX + s * (half(k.ty) + 34), by = k.ty + 12, len = (half(k.ty) + 120), u = k.s === 'tailup' ? 0 : k.s === 'taildown' ? min(1, k.t / k.d) ** 1.8 : 1, up = k.s === 'tailup' ? ease(k.t / .4) : 1, gone = k.s === 'tailrest' ? ease((k.t - k.d * .62) / (k.d * .38)) : 0, a = PI / 2 * (1 - u) + (k.s === 'tailup' ? .12 * sin(k.t * 9) + .16 * ease((k.t / k.d - .5) * 2) : 0), R = len * (.62 + .38 * u) * up * (1 - gone), tip = [bx - s * cos(a) * R, by - sin(a) * R * .74 - 6], mid = [bx - s * cos(a) * R * .45 + s * 12 * (1 - u), by - sin(a) * R * .4 - 26 * sin(u * PI) - 14 * u * (1 - gone)];
    g.save(); g.beginPath(); g.rect(CX - 330, by - 420, 660, 424 + (u > .5 ? 8 : 0)); g.clip(); const P = A.curve([bx + s * 6, by + 16, 19 * z], [bx - s * 2, by - 34 * up * (1 - gone), 18 * z], [mid[0], mid[1], 14 * z], [tip[0], tip[1], 9 * z], 9); const [ax, ay] = P[P.length - 2], dx = tip[0] - ax, dy = tip[1] - ay, n = hypot(dx, dy) || 1; P.push([tip[0] + dx / n * 10, tip[1] + dy / n * 10, 17 * z], [tip[0] + dx / n * 24, tip[1] + dy / n * 24, 13 * z], [tip[0] + dx / n * 36, tip[1] + dy / n * 36, 5]); A.tube(g, o, P, { fin: s }); g.restore(); }
  const rope = (g, x, y) => { const x0 = CX + 40, y0 = 880; g.strokeStyle = '#4a3428'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x + x0) / 2, max(y, y0) + 10, x, y); g.stroke(); g.strokeStyle = '#e0cfa4'; g.lineWidth = 1; g.stroke(); };
  // on the planks, under everybody: where the next blow falls, the shadow of the head, the water around its neck
  function ground(g, now) {
    const e = beast() || G.enemies().find((q) => q.def.king && q.k && q.k.s === 'sink'); if (!e || !e.k) return; const k = e.k, K = KIND[e.def.king], z = size(e), [bx, by] = base(k), u = clamp(k.t / k.d, 0, 1), blink = floor(now / 90) & 1;
    if (k.s !== 'spout' && !(k.s === 'sink' && k.t > 2)) { for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI + now / 2600, r = 40 * z + 4 * sin(now / 300 + i * 2); g.fillStyle = i % 3 ? 'rgba(240,253,255,.8)' : 'rgba(255,255,255,.95)'; g.fillRect(round(bx + cos(a) * r) - 3, round(by + 10 + sin(a) * r * .42), 6 + (i % 3) * 2, 2); } } else { const X = bx + sin(now / 800) * 20, Y = by + 20; g.fillStyle = 'rgba(12,30,60,.34)'; g.beginPath(); g.ellipse(X, Y, 62 * z, 24 * z, 0, 0, 7); g.fill(); }
    if (k.s === 'rear' || k.s === 'strike') { const v = k.s === 'strike' ? 1 : u; g.fillStyle = `rgba(20,8,20,${.18 + .26 * v})`; g.beginPath(); g.ellipse(k.tx, k.ty, K.bite * (.5 + .5 * v), K.bite * (.5 + .5 * v) * .72, 0, 0, 7); g.fill(); ring(g, k.tx, k.ty, K.bite + 2, u > .62 ? (blink ? '#fff0c0' : '#ff3a2a') : '#ff5a4a', now); }
    if (LOW.has(k.s)) { g.fillStyle = 'rgba(20,8,20,.36)'; g.beginPath(); g.ellipse(e.x, e.y + 3, 40 * z, 15 * z, 0, 0, 7); g.fill(); }
    if (k.s === 'tailup' || k.s === 'taildown') { const s = -k.side, x0 = CX + s * (half(k.ty) - 4), w = half(k.ty) + 92, X = s > 0 ? x0 - w : x0; g.fillStyle = `rgba(255,70,40,${.1 + .2 * u})`; g.fillRect(round(X), round(k.ty - 19), round(w), 38); g.fillStyle = u > .62 ? (blink ? '#fff0c0' : '#ff3a2a') : '#ff7a3a'; g.fillRect(round(X), round(k.ty - 20), round(w), 2); g.fillRect(round(X), round(k.ty + 18), round(w), 2); g.fillStyle = 'rgba(255,190,120,.6)'; for (let i = 0; i < 9; i++) { const q = ((i / 9 + now / 1400) % 1) * w, x = s > 0 ? x0 - q : x0 + q; for (let j = 0; j < 7; j++) g.fillRect(round(x + s * j), round(k.ty - 1 - j), 3, 1), g.fillRect(round(x + s * j), round(k.ty + 1 + j), 3, 1); } }
    if (k.s === 'spout') for (const [x, y] of k.sp) { g.fillStyle = `rgba(60,170,220,${.2 + .3 * u})`; g.beginPath(); g.ellipse(x, y, 25, 18, 0, 0, 7); g.fill(); ring(g, x, y, 25, u > .66 ? (blink ? '#ffffff' : '#3ad0ff') : '#7ae0ff', now); g.fillStyle = '#f2feff'; for (let i = 0; i < 7; i++) { const a = i * 2.4 + now / 200, r = 18 * ((i * .37 + now / 900) % 1); g.fillRect(round(x + cos(a) * r) - 1, round(y + sin(a) * r * .7) - round(u * 5), 3, 2); } }
  }
  const ring = (g, x, y, r, c, now) => { g.fillStyle = c; for (let i = 0; i < 22; i++) { if (i % 11 > 7) continue; const a = i / 22 * 2 * PI + now / 900; g.fillRect(round(x + cos(a) * r) - 2, round(y + sin(a) * r * .72) - 1, 4, 2); } };
  // over everybody: water, chips of wood, cannonballs
  function top(g) {
    for (const q of M.fly) if (q.a === 'ball') { const u = q.t / q.d, x = lerp(q.x0, q.x1, u), y = lerp(q.y0, q.y1, u) - sin(u * PI) * 12; g.fillStyle = '#16110d'; g.fillRect(round(x) - 4, round(y) - 4, 8, 8); g.fillStyle = '#5a5a6a'; g.fillRect(round(x) - 3, round(y) - 3, 3, 3); if (q.t < .1) { g.fillStyle = '#fff4c8'; g.fillRect(round(q.x0) - 9, round(q.y0) - 7, 18, 14); g.fillStyle = '#ffb040'; g.fillRect(round(q.x0) - 13, round(q.y0) - 3, 26, 6); } }
      else { const u = q.t / .7, h = 92 * sin(min(1, u * 1.5) * PI / 2) * (u > .5 ? 1 - (u - .5) * 2 : 1), w = 13 * (1 - u * .5); for (const [c, a, b] of [['#3a9ad0', 1, 0], ['#7ad4f0', .74, 2], ['#f2feff', .36, 4]]) { g.fillStyle = c; for (let y = 0; y < h - b; y += 3) { const v = w * a * (1 + .5 * (y / h) ** 2) + sin(y * .3 + q.t * 30) * 1.6; g.fillRect(round(q.x - v), round(q.y - y), round(v * 2), 3); } } g.fillStyle = '#f2feff'; for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; g.fillRect(round(q.x + cos(a) * (12 + u * 18)) - 2, round(q.y + sin(a) * (7 + u * 9)), 4, 2); } }
    for (const q of M.drops) { g.fillStyle = q.c; g.fillRect(round(q.x), round(q.y - q.z), q.w, q.w); }
  }
  const init = (lend) => { G = lend; };
  return { init, hpFor, think, hit, soften, parried, pack, unpack, follow, down, tick, show, ground, top, fire, hook, message, loaded, get on() { return on(); }, get beast() { return G ? beast() : null; }, shape, M };
})();

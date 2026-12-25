// The drawing table of the great expansion of Sabaody. A section is written grove by grove, each with its own centre: C.grove(52, 'The Great Slipway', x, y, () => { … }) and inside it every
// position is counted from that centre, in tiles. The table keeps what was asked and lays it down in the right order: land, squares, streets, terraces, trees, houses, things.
// It ends in SABAODYMAP.finish() like every other section, so doors, shops, people, enemies, paths, saves and online play are the ones that already existed.
'use strict';
window.SABKIT = (() => {
  const { T, TS } = PLACES, M = SABAODYMAP, A = SABAODYART, S = SABAODY, X = SABPARTS, { hypot, round, floor, max, min, abs } = Math, px = (v) => v * TS + 8;
  const STREET = (t) => (t < 2 ? T.BRIDGE : t === T.GRASS || t === T.SAND || t === T.FLOOR ? T.STREET : null), PLANK = (t) => (t < 2 ? T.DECK : null);
  // how the people of a district dress: the same people as elsewhere (see person in sabaody.js), other clothes
  const TASTE = {
    lawless: { hue: ['#4a4a5e', '#6a3a4a', '#3f5a5a', '#5a4a3a', '#7a3a3a', '#4a3a6a', '#2f3a4e'], cloth: ['jacket', 'coat', 'vest', 'rags', 'jacket'], legs: ['#2f2f3e', '#4a3a32', '#3a4450'], acc: ['headband', 'none', 'scarf', 'wide', 'none', 'patch'] },
    yard: { hue: ['#5b7ea8', '#c8a05a', '#a8643e', '#6f8f6a', '#e6dcc8', '#8a6a4a'], cloth: ['vest', 'shirt', 'tunic', 'vest'], legs: ['#3f5a86', '#5a4a3a', '#4a4a5a'], acc: ['headband', 'none', 'scarf', 'none'] },
    hotel: { hue: ['#f4efe2', '#c7a8e0', '#9fc6e8', '#f0c8d4', '#e8d08a', '#3f4f86'], cloth: ['coat', 'jacket', 'tunic', 'coat'], legs: ['#e6dcc8', '#4a4a6a', '#6a5a7a'], acc: ['wide', 'none', 'none', 'scarf'] },
  };
  const small = new Map(), picture = (name, v) => { const k = name + ':' + v; if (small.has(k)) return small.get(k); const o = X.PARTS[name].make(v); if (o.c.width * o.c.height < 9000) small.set(k, o); return o; }; // the little ones are painted once for the whole archipelago
  const reel = new Map(), film = (name, v) => A.finish(filmSteps(name, v)); function* filmSteps(name, v) { const k = name + ':' + v; if (!reel.has(k)) { const f = yield* X.PARTS[name].frames(v); reel.set(k, f); } return reel.get(k); }

  function city(id, w, h) {
    const B = M.board(w, h), Q = { land: [], water: [], floor: [], way: [], deck: [], late: [], tree: [], house: [], arch: [], put: [], shut: [], props: [], breaks: [], rocks: [], folk: [], decal: [], taste: null, groves: [], solid: [] }, D = { lamps: [], stalls: [], planters: [], benches: [], signs: [], bits: [], stones: [], islets: [], clusters: [], springs: [], ships: [] };
    let ox = 0, oy = 0; const at = ([x, y, ...r]) => [x + ox, y + oy, ...r], mv = (x, y) => [x + ox, y + oy], many = (K) => (...L) => { for (const q of L) D[K].push(at(q)); };
    const C = { B, Q, D,
      grove(n, name, cx, cy, make, r = 15) { ox = cx; oy = cy; Q.groves.push({ n, name, x: px(cx), y: px(cy), r: r * TS }); make(); ox = oy = 0; },
      // ground
      land(x, y, a, b, g = .88) { Q.land.push([...mv(x, y), a, b, g]); }, field(x, y, a, b, t = T.GRASS) { Q.land.push([...mv(x, y), a, b, null, t]); }, water(x, y, a, b, t = T.SHALLOW) { Q.water.push([...mv(x, y), a, b, t]); }, pond(x, y, r, t = T.SHALLOW) { Q.water.push([...mv(x, y), r, null, t]); },
      pool(x, y, a, b, t = T.SHALLOW) { Q.late.push([...mv(x, y), a, b, t]); }, disc(x, y, r) { Q.floor.push([...mv(x, y), r]); }, pave(x, y, a, b) { Q.floor.push([...mv(x, y), a, b]); },
      way(P, wide = 4) { Q.way.push([P.map(([x, y]) => mv(x, y)), wide, STREET]); }, pier(P, wide = 3) { Q.way.push([P.map(([x, y]) => mv(x, y)), wide, PLANK]); }, dock(x, y, a, b) { Q.deck.push([...mv(x, y), a, b, T.DECK, 0]); },
      // terraces: up(x, y, w, h, level) and the stairs that lead to them: stair(x, y, w, h, 'n', from which level)
      up(x, y, a, b, l = 1) { Q.deck.push([...mv(x, y), a, b, T.DECK, l]); }, span(x, y, a, b, l = 1) { Q.deck.push([...mv(x, y), a, b, T.BRIDGE, l]); }, stair(x, y, a, b, side, l = 0) { Q.deck.push([...mv(x, y), a, b, T['STAIR_' + side.toUpperCase()], l]); },
      // tall things
      tree(x, y, r, n = null, roots = []) { Q.tree.push([...mv(x, y), r, n, roots]); }, arch(x0, y0, x1, y1, tall = 150, thick = 15) { Q.arch.push(['arch', ...mv(x0, y0), ...mv(x1, y1), tall, thick]); }, bow(x0, y0, x1, y1, tall = 120, thick = 14) { Q.arch.push(['span', ...mv(x0, y0), ...mv(x1, y1), tall, thick]); },
      house(x, y, a, b, door, style = null, more = {}) { Q.house.push([...mv(x, y), a, b, door, style, more]); }, block(x, y, a, b) { Q.shut.push([...mv(x, y), a, b, T.BLOCK]); }, low(x, y, a, b) { Q.shut.push([...mv(x, y), a, b, T.HULL]); }, root(x, y, a, b) { Q.shut.push([...mv(x, y), a, b, T.ROOT]); },
      // things. put('derrick', x, y, v): its picture stands with its foot in the middle of that tile
      put(name, x, y, v = 0, more = {}) { if (!X.PARTS[name]) throw new Error(`${id}: no picture called ${name}`); Q.put.push([name, ...mv(x, y), v, more]); }, row(name, L, v = 0) { L.forEach(([x, y, k], i) => C.put(name, x, y, k ?? v + i)); }, stop(x, y, r) { Q.solid.push([...mv(x, y), r]); }, decal(f) { const a = ox, b = oy; Q.decal.push((g) => f(g, a * TS, b * TS)); },
      lamp: many('lamps'), stall: many('stalls'), plant: many('planters'), bench: many('benches'), sign: many('signs'), bit: many('bits'), pebble: many('stones'), islet: many('islets'), foam: many('clusters'), spring: many('springs'), ship: many('ships'),
      // people and words
      post(x, y, t) { Q.props.push(M.post(...mv(x, y), t)); }, look(x, y, t) { Q.props.push(M.look(...mv(x, y), t)); }, chest(x, y, wid, loot) { Q.props.push({ kind: 'chest', wid, ...M.mid(...mv(x, y)), r: 7, chest: { wid, ...loot }, label: 'Open the chest' }); }, fire(x, y) { Q.props.push({ kind: 'beacon', ...M.mid(...mv(x, y)), r: 7, label: 'Rest at the campfire' }); }, folk(...L) { for (const [a, b, c = a, d = b] of L) Q.folk.push([...mv(a, b), ...mv(c, d)]); }, box(...L) { for (const q of L) Q.breaks.push(at(q)); }, rock(...L) { for (const q of L) Q.rocks.push(at(q)); },
      // the work itself, in small steps: whoever asks for the section now runs them all at once
      *done(O = {}) {
        for (const [x, y, a, b, g, t] of Q.land) if (yield, g == null) { for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) if (B.at(x + i, y + j) < t) B.set(x + i, y + j, t); } else B.land(x, y, a, b, g);
        for (const [x, y, a, b, d, , more] of Q.house) for (let j = -1; j < b + (d == null ? 1 : 3); j++) for (let i = -1; i < a + 1; i++) if (!more.pier && B.at(x + i, y + j) < 3) B.set(x + i, y + j, T.GRASS);
        for (const [x, y, a, b, t] of Q.water) if (b == null) { for (let j = -ceil1(a); j <= a; j++) for (let i = -ceil1(a); i <= a; i++) if (hypot(i, j) <= a + .2) carve(B, floor(x + i), floor(y + j), t); } else for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) carve(B, x + i, y + j, t);
        for (const [x, y, a, b] of Q.floor) if (b == null) B.disc(x, y, a, T.FLOOR); else B.rect(x, y, a, b, T.FLOOR);
        yield; for (const [P, wide, over] of Q.way) B.road(P, wide, over); yield; for (const [x, y, r, n, roots] of Q.tree) B.trunk(x, y, r, n, roots);
        for (const [x, y, a, b, t] of Q.late) for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) carve(B, x + i, y + j, t); // pools: water in the middle of a paved court
        for (const [x, y, a, b, t, l] of Q.deck) B.rect(x, y, a, b, t, l); for (const [x, y, a, b, t] of Q.shut) B.rect(x, y, a, b, t);
        for (const [x, y, a, b, d, style, more] of Q.house) { B.block(x, y, a, b, d); const q = B.blocks[B.blocks.length - 1]; if (typeof style === 'number') q.look = style; else if (style) { q.style = X.STYLES[style]; if (!q.style) throw new Error(`${id}: no style called ${style}`); } if (more.icon) q.icon = more.icon; }
        yield; B.tidy(); yield; for (const [k, ...r] of Q.arch) B[k](...r);
        const put = Q.put.map(([name, x, y, v, more]) => ({ name, x: px(x), y: px(y), v, part: X.PARTS[name], more })), out = yield* M.finishSteps(id, B, { spawn: O.spawn, decor: { horizon: O.horizon ?? 6, gates: O.gates || [], ...D }, folk: Q.folk, props: Q.props, breaks: M.things(Q.breaks), stones: M.rocks(Q.rocks) });
        for (const q of put) for (const [a, b, r] of q.more.foot || q.part.foot) out.obstacles.push({ x: q.x + a, y: q.y + b, r, kind: 'decor' }); for (const [x, y, r] of Q.solid) out.obstacles.push({ x: px(x), y: px(y), r, kind: 'decor' });
        const K = TASTE[O.taste]; if (K) out.folk.forEach((f, i) => { const l = f.sprite.look, q = (L, k) => L[(i * k + (i >> 2)) % L.length]; l.clothHex = q(K.hue, 3); l.clothes = q(K.cloth, 5); l.pantsHex = q(K.legs, 3); l.acc = q(K.acc, 5); }); for (const f of out.folk) if (f.sprite.gender === 'fem' && f.sprite.look.clothes === 'vest') f.sprite.look.clothes = 'tunic';
        // some of these things have something to give (GATHER in ship-plan.js): the same thing, for everybody at their own hours. free = somebody can really stand next to it
        for (const q of put) { const w = SHIP.GATHER[q.name]; let free = 0; if (w) for (let i = 0; i < 16; i++) for (const r of [12, 18, 24]) if (PLACES.tile(out, q.x + Math.cos(i / 2.55) * r, q.y + 10 + Math.sin(i / 2.55) * r).walk) free++; if (free > 8) out.props.push({ kind: 'gather', g: q.name, key: `${id}:${q.name}:${round(q.x)},${round(q.y)}`, x: q.x, y: q.y + 10, r: 0, get label() { return Date.now() >= (CREWSHIP.mem.gather[this.key] || 0) ? w.label : null; } }); }
        for (const F of SHIP.FINDS) if (F.place === id) out.props.push(SHIPBERTH.once(F));
        out.groves = Q.groves; const still = put.filter((q) => !q.part.frames), moving = put.filter((q) => q.part.frames), steps = out.steps, paint = out.paint, more = still.map((q) => [() => picture(q.name, q.v), q.x, q.y, q.y + (q.more.base ?? q.part.base ?? 0), !!q.part.tall]);
        const films = function* () { for (const q of moving) { yield; yield* filmSteps(q.name, q.v); } };
        out.steps = function* () { yield* steps.call(this); this.more = yield* A.makeSteps(more); yield* films(); if (O.over) this.ride = yield* O.over(); };
        out.paint = function (g) { const L = this.more || A.make(more); this.more = null; paint.call(this, g); for (const f of Q.decal) f(g); this.art.sprites.push(...L); let ride = this.ride; this.ride = null; if (O.over && !ride) ride = A.finish(O.over()); this.art = alive(this.art, moving, ride, O.light); };
        return out;
      } };
    return C;
  }
  // the light of the lawless groves: later in the day than elsewhere, a violet veil, and warm rings around whatever burns
  let HALO = null; const halo = () => { if (HALO) return HALO; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); for (let y = 0; y < 128; y += 2) for (let x = 0; x < 128; x += 2) { const d = hypot(x - 63, y - 63) / 63, q = max(0, 1 - d) ** 1.6; if (q > .02) { g.fillStyle = `rgba(255,190,110,${(q * .5 + ((x + y) % 4 ? 0 : .02)).toFixed(3)})`; g.fillRect(x, y, 2, 2); } } return (HALO = c); };
  const WARM = { firebarrel: [0, -24, 1], bonfire: [0, -20, 1.5], lanterns: [0, -44, 1.6], still: [-12, -4, .8], anvil: [18, -8, .8], shipinn: [0, -50, 2.4] };
  function dusk(C, veil = 'rgba(46,26,92,.20)') { const L = [...C.D.lamps.map(([x, y]) => [px(x), px(y) - 42, .9]), ...C.Q.put.filter(([n]) => WARM[n]).map(([n, x, y]) => [px(x) + WARM[n][0], px(y) + WARM[n][1], WARM[n][2]])];
    return (g, cx, cy, VW, VH, now) => { g.fillStyle = veil; g.fillRect(0, 0, VW, VH); const H = halo(); g.globalCompositeOperation = 'lighter'; for (const [x, y, k] of L) { const r = round(64 * k), X = x - cx, Y = y - cy; if (X < -r || Y < -r || X > VW + r || Y > VH + r) continue; g.globalAlpha = .62 + .1 * Math.sin(now / 190 + x) * k; g.drawImage(H, round(X - r), round(Y - r), r * 2, r * 2); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }; }
  const ceil1 = (v) => Math.ceil(v), carve = (B, x, y, t) => { if (x < 0 || y < 0 || x >= B.w || y >= B.h) return; B.set(x, y, t); B.under[y * B.w + x] = t; };
  // what moves: pictures that change with the clock, rides that pass over the heads, and the light of a district. The rest of the scene stays as it was
  function alive(art, moving, ride, light) {
    if (!moving.length && !ride && !light) return art; const L = moving.map((q) => { const f = film(q.name, q.v), c = f.L[0]; return { f, ms: q.part.ms, off: f.free ? 0 : (q.x * 7 + q.y * 3) | 0, x: round(q.x - f.ox), y: round(q.y - f.oy), w: c.width, h: c.height, base: q.y + (q.more.base ?? q.part.base ?? 0), tall: q.part.tall, a: 1 }; });
    const seen = (q, cx, cy, VW, VH) => !(q.x > cx + VW || q.x + q.w < cx || q.y > cy + VH || q.y + q.h < cy);
    return { ...art,
      list(cx, cy, VW, VH, bodies, now) { const out = art.list(cx, cy, VW, VH, bodies, now); for (const q of L) { if (!seen(q, cx, cy, VW, VH)) continue; if (q.tall) { let hide = false; for (const b of bodies) if (b.y < q.base && b.y > q.y + 26 && b.x > q.x + 6 && b.x < q.x + q.w - 6) { hide = true; break; } q.a += ((hide ? .34 : 1) - q.a) * PX.ease(.14); } const n = q.f.L.length, c = q.f.L[floor((now + q.off) / q.ms) % n]; out.push({ y: q.base, f: (g) => { if (q.a < .98) g.globalAlpha = q.a; g.drawImage(c, q.x, q.y); g.globalAlpha = 1; } }); } return out; },
      over(g, cx, cy, VW, VH, bodies) { art.over(g, cx, cy, VW, VH, bodies); if (ride) ride.draw(g, cx, cy, VW, VH, bodies, performance.now()); },
      light(g, cx, cy, VW, VH, now) { art.light(g, cx, cy, VW, VH, now); if (light) light(g, cx, cy, VW, VH, now, art); } };
  }
  // people with a name, from SABAODY.PEOPLE: they stand, turn to whoever speaks to them, and say one thing after the other
  const HUMAN = { skin: 1, hair: 'short', hairColor: 0, eye: 0, face: 'soft', scar: 'none', tattoo: 'none', beard: 'none', clothes: 'shirt', clothColor: 0, clothHex: '#e6dcc8', trimHex: '#fff3d8', pantsHex: '#4a4a6a', acc: 'none' };
  const people = (section) => S.PEOPLE.filter((q) => q.section === section).map((q) => ({ kind: 'guard', id: q.id, npc: q.id, ...M.mid(q.x, q.y), r: 6, label: `Talk to ${q.name}`, name: q.name, face: q.face ?? 0, lines: q.talk, bark: q.bark, sprite: { gender: q.gender || 'masc', body: q.body || 'avg', age: q.age || 'adult', race: q.race || 'human', style: 'bare', weapon: q.weapon || 'unarmed', look: { ...HUMAN, ...q.look } } }));
  // hand a section over to the game
  function add(id, make) { const grow = function* () { yield; const O = yield* make(), N = people(id); O.props.push(...N); for (const n of N) O.obstacles.push({ x: n.x, y: n.y, r: n.r, kind: 'guard' }); return O; }; PLACES.add({ id, name: S.SECTIONS[id].name, grow, make: () => A.finish(grow()) }); M.BUILT.push(id); }
  return { dusk, city, add, people, TASTE, px };
})();

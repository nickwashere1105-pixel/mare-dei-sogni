// Mare dei Sogni: the rules of the treasures. No pictures, no net, no clock of its own: the machine that decides calls run(book, who, request, situation) and gets an answer.
// What is in a chest is not decided when somebody opens it: it follows from who the pirate is and which chest it is. Whoever asks, on whatever machine, after a restart, after a dropped line, a hundred times: the answer is always the same. So nobody can roll twice.
// book = what one pirate has found: { got: { id: [when, coins, [[item, n]…], fruit | 0] }, g: { key: [when it is full again, how many times taken] } }
'use strict';
window.TREASURECORE = (() => {
  const D = TREASURES, C = D.CONFIG, { floor, max, min, hypot, imul } = Math, DB = () => ITEMS.DB, HOUR = 3600e3;
  const px = (place, v) => v * 16 + (place === 'dawn' ? 0 : 8); // Dawn Island counts from the corner of a tile, everywhere else from its middle
  for (const q of [...D.CHESTS, ...D.ONCE]) { q.X = px(q.place, q.x); q.Y = px(q.place, q.y); }
  const table = (L) => Object.assign(Object.create(null), Object.fromEntries(L)), byId = (L) => table(L.map((q) => [q.id, q])); // tables without a past: a question about "constructor" finds nothing in them
  const CHEST = byId(D.CHESTS), ONCE = byId(D.ONCE), SECRET = byId(D.SECRETS), DEN = byId(D.DENS), MAP = byId(D.MAPS), PUZZLE = table(Object.entries(D.PUZZLES));
  const FILL = table([]); for (const [place, rows] of Object.entries(D.FILL)) rows.forEach(([kind, x, y], i) => { FILL[`${place}#${i}`] = { key: `${place}#${i}`, place, kind, x: x * 16 + 8, y: y * 16 + 8 }; }); // the piles, nets and gardens of the groves are added when their place is built: see grow
  // things written somewhere else that follow the same rules: learn = found once ({ id, place, X, Y, give: { item: n }, need: flag }) · grow = fills itself again
  const learn = (q) => { ONCE[q.id] = q; }, grow = (key, place, kind, x, y) => { FILL[key] = { key, place, kind, x, y }; }; for (const F of SHIP.FINDS) learn({ id: F.id, place: F.place, X: px(F.place, F.x), Y: px(F.place, F.y), give: F.give, need: F.need && F.need.flag, find: F });

  // ================= dice that remember =================
  // the same words always give the same dice (xmur3 + sfc32)
  function dice(words) {
    let h = 1779033703 ^ words.length; for (let i = 0; i < words.length; i++) { h = imul(h ^ words.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } const s = () => { h = imul(h ^ (h >>> 16), 2246822507); h = imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; };
    let a = s(), b = s(), c = s(), d = s(); const r = () => { a |= 0; b |= 0; c |= 0; d |= 0; const t = (((a + b) | 0) + d) | 0; d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); c = (c + t) | 0; return (t >>> 0) / 4294967296; }; for (let i = 0; i < 12; i++) r(); return r;
  }
  const between = (r, a, b) => a + floor(r() * (b - a + 1)), draw = (r, L, w = (v) => v[0]) => { let n = L.reduce((s, v) => s + w(v), 0) * r(); for (const v of L) if ((n -= w(v)) < 0) return v; return L[L.length - 1]; };

  // ================= what is inside =================
  const isGear = (id) => ['weapon', 'armor', 'accessory'].includes((DB()[id] || {}).cat), found = (B) => new Set(Object.values(B.got).flatMap((v) => (v[2] || []).map((q) => q[0]))), fruitsOf = (B) => new Set(Object.values(B.got).flatMap((v) => [v[3], ...(v[2] || []).filter((q) => String(q[0]).startsWith('fruit_')).map((q) => q[0].slice(6))]).filter(Boolean));
  // the Devil Fruits that may be in a chest: only the ones that exist, work and can be carried
  const fruits = () => Object.values(COMBAT.FRUITS).filter((f) => f && f.id && !f.off && Array.isArray(f.moves) && f.moves.length && DB()['fruit_' + f.id]);
  function fruit(r, B, top, not) { const R = ITEMS.RARITY, all = fruits().filter((f) => f.id !== not && (!top || R[f.rarity].order <= R[top].order)), had = fruitsOf(B), L = all.filter((f) => !had.has(f.id)), pool = L.length ? L : all; return pool.length ? draw(r, pool, (f) => C.FRUIT_WEIGHT[f.rarity] || 1).id : 0; }
  // the normal reward and the roll for the fruit have their own dice: neither knows about the other
  function reward(pid, q, B) {
    const r = dice(`${pid}|${q.id}|loot`), T = D.TABLES[q.table || D.CATS[q.cat].table], give = q.give || {}, items = [], had = found(B), put = (id, n) => { if (!DB()[id] || !(n > 0)) return; const e = items.find((v) => v[0] === id); if (e && !isGear(id)) e[1] += n; else if (!e) items.push([id, n]); };
    const coins = (T.coins[1] ? between(r, T.coins[0], T.coins[1]) : 0) + (give.coins || 0); for (const [id, n] of give.items || []) put(id, n);
    for (const s of T.slots) for (let i = 0; i < (s.n || 1); i++) { const luck = r(), v = draw(r, D.POOLS[s.from]), n = between(r, v[2], v[3]), spare = s.spare ? draw(r, D.POOLS[s.spare]) : null, m = spare ? between(r, spare[2], spare[3]) : 0; if (luck >= (s.chance ?? 1)) continue; if (isGear(v[1]) && (had.has(v[1]) || items.some((e) => e[0] === v[1]))) { if (spare) put(spare[1], m); } else put(v[1], n); } // the dice always fall the same number of times, so one slot never changes the next
    const f = dice(`${pid}|${q.id}|fruit`), won = f() < C.DEVIL_FRUIT_CHEST_DROP_CHANCE, one = give.fruit || won ? fruit(f, B, give.fruit) : 0; if (give.fruit && won) put('fruit_' + fruit(f, B, null, one), 1); return { coins, items, fruit: one, won }; // a chest that always holds a fruit is rolled like all the others: once in a hundred times there are two
  }
  // containers: every time has its own dice too (how many times this pirate has already taken it), so a dropped line gives back the same handful
  function handful(pid, key, kind, n) { const F = D.FILLS[kind], r = dice(`${pid}|${key}|${n}`), got = { ...F.one[floor(r() * F.one.length)] }; for (const [k, c] of Object.entries(F.luck || {})) if (r() < c) got[k] = (got[k] || 0) + 1; return Object.entries(got).filter(([k]) => DB()[k]); }
  const hours = (kind) => C.RESPAWN_HOURS[D.FILLS[kind].tier];

  // ================= what a pirate has =================
  const blank = () => ({ got: table([]), g: table([]) }), mark = { solved: (id) => 'pz-' + id, secret: (id) => 'se-' + id, door: (id) => 'do-' + id };
  const has = (B, id) => !!B.got[id], solved = (B, id) => has(B, mark.solved(id));
  // keys and maps: found somewhere in the book, and not used up yet
  const spent = (B, item) => D.CHESTS.some((q) => (q.key === item || (q.dig && D.MAPS.some((m) => m.id === item && m.dig === q.id))) && has(B, q.id)) || D.DENS.some((d) => d.key === item && has(B, mark.door(d.id))), holds = (B, item) => Object.values(B.got).some((v) => (v[2] || []).some((q) => q[0] === item)) && !spent(B, item);
  const mapsOf = (q) => D.MAPS.filter((m) => m.dig === q.id).map((m) => m.id), glass = (B) => D.ANIMALS.filter((a) => has(B, 'on-' + a.id)).length;
  // can this chest be seen by this pirate? A hidden one only after its puzzle, a buried one never
  const shown = (B, q) => has(B, q.id) || (!q.dig && !(q.hidden && !solved(B, q.solve)));
  const NAME = (id) => (DB()[id] || { name: id }).name;
  // why this chest does not open for this pirate, or null. The words are the ones the player reads
  function why(B, q) {
    if (q.hidden && !solved(B, q.solve)) return 'There is nothing here.'; if (q.solve && !solved(B, q.solve)) return 'Three rings with pictures hold the lid. They have to stand in the right order.';
    if (q.key && !holds(B, q.key)) return known(B, q.key) ? `It is locked. It needs the ${NAME(q.key)}.` : 'It is locked. Somewhere there must be a key.';
    if (q.dig && !mapsOf(q).every((m) => holds(B, m))) return 'There is nothing here but earth.'; return null;
  }
  const known = (B, key) => has(B, 'on-' + key) || Object.values(B.got).some((v) => (v[2] || []).some((e) => e[0] === key));

  // ================= the one way in =================
  // q = { r: the number of the request, t: what, id }. S = { now, at: { place, x, y } | null, slack, flags(id) } — at is where the machine that decides sees this pirate; null: that has already been checked
  // It changes nothing. The answer says what has to be written in the book: add = [[id, entry]…] (found once), fill = [key, entry] (grows back), used = the keys and maps that are finished now. enter() writes it.
  // old: it had already been found. The answer is the one of the first time, entry included: whoever lost it on the way can still write it down, whoever has it already takes nothing
  const near = (S, place, x, y, far = C.RANGE) => !S.at || (S.at.place === place && hypot(S.at.x - x, S.at.y - y) <= far + (S.slack || 0));
  function run(B, who, q, S) {
    const id = String(q.id || ''), now = S.now, no = (w, more) => ({ r: q.r, t: q.t, id, ok: 0, why: w, ...more }), yes = (add, more) => ({ r: q.r, t: q.t, id, ok: 1, add, ...more }), far = () => no('You are too far away.', { far: 1 }), note = (m) => [[m, [now, 0, [], 0]]];
    if (!who || !/^[a-z0-9]{8,24}$/.test(who.pid || '')) return no('Nobody knows who you are.');
    if (q.t === 'open') { // a chest, also one that has to be dug up
      const T = CHEST[id]; if (!T) return no('There is no such chest.'); if (has(B, id)) return yes([[id, B.got[id]]], { old: 1 }); if (!near(S, T.place, T.X, T.Y)) return far(); const w = why(B, T); if (w) return no(w);
      const v = reward(who.pid, T, B); return yes([[id, [now, v.coins, v.items, v.fruit]]], { used: [...(T.key ? [T.key] : []), ...(T.dig ? mapsOf(T) : [])] });
    }
    if (q.t === 'pick') { // found once
      const T = ONCE[id]; if (!T) return no('There is nothing here.'); if (has(B, id)) return yes([[id, B.got[id]], ...(has(B, 'glass') && T.look === 'glass' ? [['glass', B.got.glass]] : [])], { old: 1 }); if (!near(S, T.place, T.X, T.Y)) return far(); if (T.need && !(S.flags && S.flags(T.need))) return no('There is nothing here.');
      const add = [[id, [now, 0, (T.give ? Object.entries(T.give) : [[T.item, 1]]).filter(([k]) => DB()[k]), 0]]]; if (T.look === 'glass' && !has(B, 'glass') && glass(B) + 1 === D.ANIMALS.length) add.push(['glass', [now, 0, [[D.GLASS.prize, 1]], 0]]); return yes(add);
    }
    if (q.t === 'fill') { // fills itself again
      const T = FILL[id]; if (!T || !D.FILLS[T.kind]) return no('There is nothing here.'); const g = B.g[id] || [0, 0], long = hours(T.kind) * HOUR, next = min(g[0], now + long); // a clock that was wrong never locks something away for longer than it takes
      if (q.r && g[2] === q.r) return yes([], { old: 1, fill: [id, g], v: handful(who.pid, id, T.kind, g[1] - 1) }); if (next > now) return no('There is nothing good here at the moment.', { next }); if (!near(S, T.place, T.x, T.y, C.RANGE + 6)) return far();
      return yes([], { fill: [id, [now + long, g[1] + 1, q.r || 0]], v: handful(who.pid, id, T.kind, g[1]) });
    }
    if (q.t === 'solve') { // a puzzle
      const T = PUZZLE[id]; if (!T) return no('There is nothing here.'); const m = mark.solved(id); if (has(B, m)) return yes([[m, B.got[m]]], { old: 1 }); if (!near(S, T.place, T.center[0] * 16 + 8, T.center[1] * 16 + 8, T.near * 16)) return far(); const w = Array.isArray(q.w) ? q.w : [];
      if (T.kind === 'run') { const at = w.filter((v) => Array.isArray(v)).map((v) => +v[1]); if (w.length !== T.nodes.length || at.length !== w.length || !at.every(Number.isFinite) || !T.nodes.every((n) => w.some((v) => v[0] === n[0])) || max(...at) - min(...at) > T.time * 1000 + 400) return no('Not yet.'); } else if (w.length !== T.answer.length || !T.answer.every((v, i) => v === w[i])) return no('Not like this.');
      return yes(note(m));
    }
    if (q.t === 'door') { // a hidden door with a lock: the key stays in it
      const T = DEN[id]; if (!T || !T.key) return no('There is nothing here.'); const m = mark.door(id); if (has(B, m)) return yes([[m, B.got[m]]], { old: 1 }); if (!near(S, T.from[0], T.from[1] * 16 + 8, T.from[2] * 16 + 8)) return far(); if (!holds(B, T.key)) return no(known(B, T.key) ? `It is locked. It needs the ${NAME(T.key)}.` : 'It is locked. Somewhere there must be a key.'); return yes(note(m), { used: [T.key] });
    }
    if (q.t === 'secret') { const T = SECRET[id]; if (!T) return no('There is nothing here.'); const m = mark.secret(id); if (has(B, m)) return yes([[m, B.got[m]]], { old: 1 }); if (T.solve && !solved(B, T.solve)) return no('There is nothing here.'); if (T.at ? !near(S, T.place, T.at[0] * 16 + 8, T.at[1] * 16 + 8, T.at[2] * 16) : S.at && S.at.place !== T.place) return far(); return yes(note(m)); }
    return no('There is nothing here.');
  }
  // write an answer into a book. Returns only what was not there before: that, and nothing else, may be handed over
  function enter(B, a) { const fresh = []; for (const [id, v] of a.add || []) if (!B.got[id]) { B.got[id] = v; fresh.push([id, v]); } if (a.fill) B.g[a.fill[0]] = a.fill[1]; return fresh; }

  // ================= saves and the net: only what makes sense gets in =================
  const int = (v, a, b) => max(a, min(b, floor(+v) || 0)), real = (id) => !!(CHEST[id] || ONCE[id] || id === 'glass' || /^(pz|se|do)-[a-z0-9]{1,12}$/.test(id));
  function clean(o) {
    const B = blank(); if (!o || typeof o !== 'object') return B; for (const [id, v] of Object.entries(o.got && typeof o.got === 'object' ? o.got : {}).slice(0, 600)) if (real(id) && Array.isArray(v)) B.got[id] = [int(v[0], 0, 9e15), int(v[1], 0, 1e6), (Array.isArray(v[2]) ? v[2] : []).filter((e) => Array.isArray(e) && DB()[e[0]] && e[1] > 0).slice(0, 12).map((e) => [e[0], int(e[1], 1, 999)]), v[3] && COMBAT.FRUITS[v[3]] ? v[3] : 0];
    for (const [k, v] of Object.entries(o.g && typeof o.g === 'object' ? o.g : {}).slice(0, 900)) if (typeof k === 'string' && k.length < 60 && Array.isArray(v)) B.g[k] = [int(v[0], 0, 9e15), int(v[1], 0, 1e6), typeof v[2] === 'string' ? v[2].slice(0, 24) : 0]; return B;
  }
  // two books of the same pirate: nothing that was found in one of them is forgotten, and of two times the later one counts, so nobody can bring a book in which everything is ripe again
  function merge(A, B) { const news = []; for (const [id, v] of Object.entries(B.got)) if (!A.got[id]) { A.got[id] = v; news.push(id); } for (const [k, v] of Object.entries(B.g)) { const a = A.g[k], w = !a || v[1] > a[1] ? v : a; A.g[k] = a ? [max(a[0], v[0]), w[1], w[2]] : v; } return news; }

  // ================= numbers for the journal =================
  function count(B) {
    const n = { opened: 0, by: {}, boxes: 0, maps: 0, keys: 0, docs: 0, secrets: 0, puzzles: 0, glass: glass(B), unique: 0, fruits: 0 }; for (const k in D.CATS) n.by[k] = 0; const items = found(B); for (const id in B.got) { const q = CHEST[id]; if (q) { n.opened++; n.by[q.cat]++; if (B.got[id][3] && !(q.give && q.give.fruit)) n.fruits++; } else if (id.startsWith('se-')) n.secrets++; else if (id.startsWith('pz-')) n.puzzles++; else if (id.startsWith('on-')) n.unique++; }
    for (const k in B.g) n.boxes += B.g[k][1]; n.maps = D.MAPS.filter((m) => items.has(m.id)).length; n.keys = D.KEYS.filter((m) => items.has(m.id)).length; n.docs = D.DOCS.filter((m) => items.has(m.id)).length; return n;
  }
  return { CHEST, ONCE, SECRET, DEN, MAP, FILL, learn, grow, real, dice, reward, handful, fruits, hours, run, enter, clean, merge, blank, has, holds, known, solved, shown, why, count, mark, mapsOf, glass, draw };
})();

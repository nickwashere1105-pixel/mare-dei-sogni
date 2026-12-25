// Mare dei Sogni: the treasures, alive. Who decides, who asks, what is saved, what stands in the world.
// The machine that decides is the host's, wherever the host's own pirate is; whoever plays alone decides for themselves with the same rules (treasure-core.js). A friend only sends "I press this chest here": the host knows who they are, looks where they stand, looks into their book, works out the answer, writes it down, and only then sends it.
// The answer goes into the bag and into the pirate's own book in one single save. If the line drops in between, the same question is asked again and the answer is the same: nothing is lost and nothing comes twice.
'use strict';
window.TREASURE = (() => {
  const C = TREASURECORE, D = TREASURES, K = D.CONFIG, KEY = 'mds.treasure.v1', PIECE = 8000, { max, min, hypot, floor, round } = Math, TS = 16;
  let G = null, guest = false, me = { pid: '', name: 'Pirate' }, ledger = {};
  const mem = { ...C.blank(), seen: [], pend: [], read: [], seal: '' }; // the book of this pirate, the chests they have noticed, the questions still without an answer, the papers they have opened, the seal that only they and the hosts know
  const waits = new Map(), parts = new Map(), busy = new Map(), seats = new Map(), trail = new Map(), hush = new Map(); // waits: question → who waits for the answer · busy: how many questions a friend has asked in this second · seats: line → whose notes · trail: where a friend can really be by now · hush: not to be asked again before

  // ================= saves =================
  const store = { get: () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }, set: () => { try { localStorage.setItem(KEY, JSON.stringify(ledger)); return true; } catch (e) { return false; } } };
  // called by game.js as soon as it knows who is playing. o = the book in their save · picked, flags, hours = what older saves had written down in other places
  function begin(who, o, picked = [], flags = {}, hours = {}) {
    me = { pid: who.pid, name: who.name }; const q = o && typeof o === 'object' ? o : {}, b = C.clean(q), words = (L, n) => (Array.isArray(L) ? L.filter((v) => typeof v === 'string').slice(-n) : []); Object.assign(mem, { got: b.got, g: b.g, seen: words(q.seen, 400), read: words(q.read, 60), pend: (Array.isArray(q.pend) ? q.pend : []).filter((p) => p && typeof p.r === 'string' && typeof p.id === 'string').slice(-30), seal: /^[a-z0-9]{16,24}$/.test(q.seal || '') ? q.seal : SHIPCORE.newId(20) });
    for (const id of picked) if (C.real(id) && !mem.got[id]) mem.got[id] = [0, 0, [], 0]; for (const F of SHIP.FINDS) if (flags[F.id] && !mem.got[F.id]) mem.got[F.id] = [0, 0, [], 0]; for (const [k, t] of Object.entries(hours || {})) if (!mem.g[k] && t > 0) mem.g[k] = [t, 1, 0];
    ledger = {}; for (const [pid, v] of Object.entries(store.get())) if (/^[a-z0-9]{8,24}(~[a-z0-9]{8})?$/.test(pid) && v) ledger[pid] = { t: +v.t || 0, s: typeof v.s === 'string' ? v.s.slice(0, 24) : '', ...C.clean(v) };
  }
  const toJSON = () => ({ got: mem.got, g: mem.g, seen: mem.seen, pend: mem.pend, read: mem.read, seal: mem.seal });
  // the host's own notes about somebody. The pirates who have not been here for the longest time make room
  function bookOf(pid, seal = '') { const b = ledger[pid] || (ledger[pid] = { t: 0, s: seal, ...C.blank() }); b.t = Date.now(); const L = Object.keys(ledger); if (L.length > K.LEDGER) { L.sort((a, c) => ledger[a].t - ledger[c].t); delete ledger[L[0]]; } return b; }

  // ================= asking =================
  const listeners = [], on = (f) => { listeners.push(f); }, tell = (what, more) => { for (const f of listeners) try { f(what, more); } catch (e) { console.error(e); } };
  const mine = () => ({ now: Date.now(), at: { place: G.place(), x: G.player.x, y: G.player.y }, slack: 0, flags: (f) => !!G.flags()[f] });
  // ask({ t: 'open', id }) → a promise of { ok, … }. The same question twice at the same time is one question
  function ask(q) {
    const k = q.t + ':' + q.id; if (waits.has(k)) return waits.get(k).p; const p = { ...q, r: SHIPCORE.newId(14) };
    if (!guest) { const a = C.run(mem, me, p, mine()); return Promise.resolve(take(a)); }
    mem.pend.push(p); G.save(); let done; const w = { q: p, p: new Promise((f) => { done = f; }), t: performance.now(), n: 0 }; w.done = done; waits.set(k, w); send(p); return w.p;
  }
  // first where I am, then the question: the line keeps the order, so the host already sees me here
  function send(p) { G.hurry(); post(0, { t: 'ask', q: { ...p, fl: G.flagList() } }); }
  // An answer. Only what is not yet in my book is handed over, and book and bag are saved together
  function take(a, quiet) {
    if (!a.ok) return a; const fresh = C.enter(mem, a), out = { ...a, fresh: fresh.length > 0 || !!a.v, coins: 0, items: [], fruit: 0 };
    for (const [id, v] of fresh) { if (v[1]) out.coins += G.inv.earn(round(v[1] * G.coinMul()), 'treasure'); for (const [k, n] of v[2] || []) { CREWSHIP.gain(k, n, true); out.items.push([k, n]); } if (v[3]) { G.inv.add('fruit_' + v[3]); out.fruit = v[3]; } if (/^(c|sab-c|w)-?/.test(id) && !G.inv.picked.includes(id)) G.inv.picked.push(id); if ((C.ONCE[id] || {}).find) G.setFlag(id); }
    if (a.v) for (const [k, n] of a.v) { CREWSHIP.gain(k, n, true); out.items.push([k, n]); } // grows back: the answer is taken only once, because the question is crossed out (see answered)
    if (fresh.length) for (const k of a.used || []) for (const e of [...G.inv.items]) if (e.id === k) G.inv.remove(e.uid, 1);
    G.save(); if (fresh.length || a.v) tell('found', { a: out, fresh, quiet }); return out;
  }
  // the answer to one of my questions has arrived
  function answered(a) {
    if (!a || typeof a.r !== 'string') return; const i = mem.pend.findIndex((p) => p.r === a.r), k = a.t + ':' + a.id, w = waits.get(k); if (a.again) { if (w && w.n++ < 8) setTimeout(() => { if (guest && waits.get(k) === w) send(w.q); }, 260); return; }
    if (i < 0) { if (a.ok && a.add) take({ ...a, v: null, fill: null }, true); return; } mem.pend.splice(i, 1); const out = take(a, !w); if (!a.ok) G.save(); if (w) { waits.delete(k); w.done(out); }
  }
  // nobody has answered for a while: the same question again. After a longer while whoever is waiting is told, but the question stays in the save
  function patience(now) { if (!guest) return; for (const [k, w] of waits) { const s = now - w.t; if (s > 2600 && !w.twice) { w.twice = 1; send(w.q); } if (s > 9000) { waits.delete(k); w.done({ ok: 0, slow: 1, why: 'The line is very slow. Whatever is in it is yours: it will come.' }); } } }
  // questions nobody answered, once this pirate decides for themselves again
  function settle() { const L = mem.pend.splice(0); let n = 0; for (const p of L) { const a = C.run(mem, me, p, { ...mine(), at: null }); const o = take(a, true); if (o.ok && o.fresh) n++; } if (L.length) G.save(); if (n) G.toast('What you had just found is in your bag.'); }

  // ================= the net =================
  let ticket = 0; function post(id, o) { const s = JSON.stringify(o); if (s.length <= PIECE) return NET.send(id, { k: 'tr', j: o }); const c = ++ticket, n = Math.ceil(s.length / PIECE); for (let i = 0; i < n; i++) NET.send(id, { k: 'tr', c, i, n, s: s.slice(i * PIECE, (i + 1) * PIECE) }); }
  function whole(from, m) { if (m.j && typeof m.j === 'object') return m.j; if (typeof m.s !== 'string' || !(m.n > 0 && m.n < 40) || !(m.i >= 0 && m.i < m.n)) return null; const k = from + ':' + m.c, q = parts.get(k) || { n: m.n, got: 0, L: [] }; if (q.L[m.i] == null) { q.L[m.i] = m.s.slice(0, PIECE); q.got++; } parts.set(k, q); if (parts.size > 12) parts.delete(parts.keys().next().value); if (q.got < q.n) return null; parts.delete(k); try { return JSON.parse(q.L.join('')); } catch (e) { return null; } }
  function message(from, m) {
    const o = whole(from, m); if (!o) return;
    if (!NET.isHost) { if (o.t === 'ans' && o.a) answered(o.a); if (o.t === 'owe') { const a = { t: 'owe', ok: 1, add: (Array.isArray(o.add) ? o.add : []).filter((v) => Array.isArray(v) && C.real(v[0])).map(([id, v]) => [id, C.clean({ got: { [id]: v } }).got[id]]).filter((v) => v[1]) }; if (a.add.length) { take(a, true); } for (const p of [...mem.pend]) send(p); } return; }
    const w = G.who(from); if (!w || !w.pid || w.pid === me.pid) return;
    // a friend has come into the room with their own book. What one of the two books does not know, it learns from the other. The seal tells whether this really is the pirate they say they are: whoever comes with the name of somebody else, but without their seal, gets notes of their own and cannot touch the others
    if (o.t === 'hi') { const s = typeof o.s === 'string' ? o.s.slice(0, 24) : '', L = ledger[w.pid], key = L && L.s && L.s !== s ? `${w.pid}~${(s.replace(/[^a-z0-9]/g, '') + 'strangers').slice(0, 8)}` : w.pid; seats.set(from, key); const B = bookOf(key, s); if (!B.s) B.s = s; const b = C.clean(o.b), owed = Object.entries(B.got).filter(([id]) => !b.got[id]); C.merge(B, b); store.set(); post(from, { t: 'owe', add: owed }); return; }
    if (o.t === 'ask' && o.q && typeof o.q === 'object' && seats.has(from)) { const a = decide(from, w, bookOf(seats.get(from)), o.q); if (a) post(from, { t: 'ans', a }); }
  }
  // the host looks: who, where, what they have, whether it has already been settled. Only then the answer is written down, and only then it is sent
  function decide(from, w, B, q) {
    const s = floor(performance.now() / 1000), n = busy.get(from); if (n && n[0] === s) { if (++n[1] > 24) return null; } else busy.set(from, [s, 1]); if (typeof q.r !== 'string' || typeof q.id !== 'string' || typeof q.t !== 'string') return null;
    const ask1 = { r: q.r.slice(0, 24), t: q.t.slice(0, 12), id: q.id.slice(0, 60), w: Array.isArray(q.w) ? q.w.slice(0, 12) : undefined }; if (ask1.t === 'fill' && !C.FILL[ask1.id]) { const pl = ask1.id.split(':')[0]; if (PLACES.has(pl)) PLACES.get(pl); } // the gardens of a grove where the host has never been
    const at = follow(from, performance.now()), fl = Array.isArray(q.fl) ? q.fl : []; if (!at) { const old = C.run(B, w, ask1, { now: Date.now(), at: { place: '?', x: 0, y: 0 }, slack: 0, flags: () => false }); return old.ok && old.old ? old : { r: ask1.r, t: ask1.t, id: ask1.id, ok: 0, again: 1 }; }
    const a = C.run(B, w, ask1, { now: Date.now(), at, slack: K.HOST_SLACK, flags: (f) => fl.includes(f) }); if (a.far && at.late) return { r: ask1.r, t: ask1.t, id: ask1.id, ok: 0, again: 1 }; if (a.ok) { C.enter(B, a); if (!a.old) store.set(); if (!a.old && a.t === 'open' && a.add[0][1][3] && K.FRUIT_TELLS_FRIENDS) shout(w.name, from); } return a;
  }
  // Where a friend is, as far as the host believes it. What their machine says is followed at the pace of the fastest pirate there is: whoever claims to be at the other end of the island all of a sudden has to wait as long as the way would take
  function follow(id, now) { const at = G.raw(id), t = trail.get(id); if (!at) return null; if (!t || t.place !== at.place) { const v = { place: at.place, x: at.x, y: at.y, t: now, late: false }; trail.set(id, v); return v; } const d = hypot(at.x - t.x, at.y - t.y), m = K.FASTEST * (now - t.t) / 1000 + 6, k = d > m ? m / d : 1; t.x += (at.x - t.x) * k; t.y += (at.y - t.y) * k; t.t = now; t.late = k < 1; return t; }
  // everybody else in the room hears that somebody has found a Devil Fruit. Not which one: that is theirs to tell
  function shout(name, not) { const t = `${name} has found a Devil Fruit!`; if (not !== 0) G.herald(t); for (const id of G.crew()) if (id !== not) NET.send(id, { k: 'trs', t }); }
  const heard = (m) => { if (typeof m.t === 'string') G.herald(m.t.slice(0, 80)); };
  // into a room, my room is open, out of the room
  const small = (b) => ({ got: b.got, g: Object.fromEntries(Object.entries(b.g).filter(([, v]) => v[0] > Date.now() - 864e5)) });
  function joined() { guest = true; parts.clear(); post(0, { t: 'hi', s: mem.seal, b: small(mem) }); }
  const left = (id) => { for (const m of [busy, seats, trail]) m.delete(id); for (const k of parts.keys()) if (k.startsWith(id + ':')) parts.delete(k); };
  function opened() { guest = false; for (const m of [parts, busy, seats, trail]) m.clear(); }
  function alone() { guest = false; for (const m of [parts, busy, seats, trail]) m.clear(); for (const [, w] of waits) w.done({ ok: 0, slow: 1, why: 'The line has dropped. What you found is not lost.' }); waits.clear(); settle(); }

  // ================= what stands in the world =================
  // for every place, once, when it is made: chests, things to find, containers, hidden doors, the parts of the puzzles. What each of them shows, and to whom, is asked again at every picture
  const lid = new Map(), rattled = new Map(); // chest → when its lid began to move, when it was shaken in vain
  const open = (id) => C.has(mem, id), solved = (id) => C.solved(mem, id), shown = (q) => C.shown(mem, q);
  const digging = (q) => q.dig && !open(q.id) && C.mapsOf(q).every((m) => C.holds(mem, m));
  const fillAt = (k) => (mem.g[k] ? mem.g[k][0] : 0), ripe = (k) => Date.now() >= fillAt(k);
  function dress(P) {
    const put = (o) => { o.r = 0; P.props.push(o); }, stop = (x, y, r) => P.obstacles.push({ x, y, r, kind: 'chest' });
    for (const q of D.CHESTS) if (q.place === P.id) { put({ kind: 'chest', tre: q, wid: q.id, x: q.X, y: q.Y, get label() { return open(q.id) ? null : q.dig ? (digging(q) ? 'Dig here' : null) : shown(q) ? (q.key && !C.holds(mem, q.key) ? 'Try the lock' : q.solve && !solved(q.solve) ? 'Look at the three rings' : 'Open the chest') : null; } }); if (!q.hidden && !q.dig && !q.old) stop(q.X, q.Y - 3, 7); }
    for (const q of Object.values(C.ONCE)) if (q.place === P.id && q.item) put({ kind: 'once', tre: q, x: q.X, y: q.Y, get label() { return open(q.id) ? null : `Pick up: ${ITEMS.DB[q.item].name}`; } });
    for (const q of Object.values(C.FILL)) if (q.place === P.id && q.key.includes('#')) { const F = D.FILLS[q.kind]; put({ kind: 'fill', tre: q, key: q.key, x: q.x, y: q.y, get label() { return ripe(q.key) ? F.label : null; } }); if (!F.ground) stop(q.x, q.y - 3, 7); }
    for (const d of D.DENS) if (d.from[0] === P.id) put({ kind: 'den', tre: d, x: d.from[1] * TS + 8, y: d.from[2] * TS + 7, label: null });
    for (const [id, z] of Object.entries(D.PUZZLES)) if (z.place === P.id) {
      if (z.kind === 'order' || z.kind === 'run') for (const [s, x, y] of z.nodes) put({ kind: 'node', tre: z, pz: id, sign: s, x: x * TS + 8, y: y * TS + 8, get label() { return solved(id) ? null : z.kind === 'run' ? (RUN.lit.has(s) ? null : 'Light the lamp') : 'Ring the little bell'; } });
      if (z.kind === 'dial') put({ kind: 'dial', tre: z, pz: id, x: z.center[0] * TS + 8, y: z.center[1] * TS + 2, get label() { return solved(id) ? null : 'Turn the hands of the clock'; } });
      for (const [s, x, y, say] of z.marks || []) put({ kind: 'mark', tre: z, sign: s, x: x * TS + 8, y: y * TS + 8, label: 'Look at the chalk', say });
    }
  }
  if (window.PLACES) PLACES.dressers.push(dress);
  // the hidden doors themselves (the rooms behind them are in treasure-dens.js)
  const passable = (d) => (!d.solve || solved(d.solve)) && (!d.key || open(C.mark.door(d.id)));

  // ================= pressing the button =================
  const turn = (pr) => { const p = G.player; p.face = Math.atan2(pr.y - p.y, pr.x - p.x); };
  function use(pr) {
    const q = pr.tre, now = performance.now();
    if (pr.kind === 'chest') { if (lid.has(q.id) || waits.has('open:' + q.id)) return; turn(pr); if (q.solve && !solved(q.solve)) return TREASUREUI.rings(q.solve); const w = C.why(mem, q); if (w) { rattled.set(q.id, now); G.sound('locked'); return G.toast(w); } G.reach(); G.sound(q.dig ? 'dig' : 'latch', q.cat);
      return ask({ t: 'open', id: q.id }).then((a) => { if (a.ok) { if (!a.fresh) return; lid.set(q.id, performance.now()); return; } rattled.set(q.id, performance.now()); G.sound('locked'); G.toast(a.why); }); }
    if (pr.kind === 'once') { turn(pr); G.reach(); return ask({ t: 'pick', id: q.id }).then((a) => { if (!a.ok) G.toast(a.why); }); }
    if (pr.kind === 'fill') return fill(pr); if (pr.kind === 'mark') { G.sound('chalk'); return G.toast(pr.say); }
    if (pr.kind === 'node') return q.kind === 'run' ? light(pr) : ring(pr); if (pr.kind === 'dial') return TREASUREUI.dial(pr.pz);
  }
  // what grows back: containers, and the piles, nets and gardens of the groves
  function fill(pr) { const T = C.FILL[pr.key]; if (!T || waits.has('fill:' + pr.key)) return; if (!ripe(pr.key)) return G.toast('There is nothing good here at the moment.'); turn(pr); G.reach(); ask({ t: 'fill', id: pr.key }).then((a) => { if (!a.ok) { if (a.next > Date.now()) mem.g[pr.key] = [a.next, (mem.g[pr.key] || [0, 0])[1], 0]; return G.toast(a.why); }
    const more = G.sharp(); if (more && a.v && a.v[0] && C.dice(`${me.pid}|${pr.key}|${mem.g[pr.key][1]}|eyes`)() < more) { CREWSHIP.gain(a.v[0][0], 1, true); G.save(); G.toast('Sharp eyes: you find one piece more.'); } }); }
  // things written elsewhere that are found only once (the ship's hidden finds, the loose items of Dawn Island)
  const pick = (id) => ask({ t: 'pick', id });
  // a hidden door: true = it stays closed for now
  function knock(id) { const d = C.DEN[id]; if (!d || passable(d)) return false; if (d.key) { const w = C.holds(mem, d.key) ? null : C.known(mem, d.key) ? `It is locked. It needs the ${ITEMS.DB[d.key].name}.` : 'It is locked. Somewhere there must be a key.'; if (w) { G.sound('locked'); G.toast(w); return true; } ask({ t: 'door', id }).then((a) => { if (a.ok) { G.sound('unlock'); G.toast(`The ${ITEMS.DB[d.key].name} turns, and stays in the lock.`); } else G.toast(a.why); }); return true; } return true; }

  // ================= puzzles =================
  // bells in the right order: a wrong one, and everything is quiet again
  const ORDER = { id: null, L: [], t: 0 }, RUN = { id: null, lit: new Map(), t: 0 }, PATH = { id: null, L: [], was: null };
  function ring(pr) {
    const z = pr.tre, n = ORDER.id === pr.pz ? ORDER.L.length : 0; if (ORDER.id !== pr.pz) { ORDER.id = pr.pz; ORDER.L = []; } pr.swing = performance.now(); G.sound('bell', z.nodes.findIndex((v) => v[0] === pr.sign)); if (z.answer[n] !== pr.sign) { const had = ORDER.L.length; ORDER.L = z.answer[0] === pr.sign ? [pr.sign] : []; if (had || !ORDER.L.length) setTimeout(() => G.sound('dull'), 260); if (had) G.toast('The bells fall silent.'); return; }
    ORDER.L.push(pr.sign); if (ORDER.L.length === z.answer.length) solve(pr.pz, ORDER.L.splice(0));
  }
  const rung = (id, sign) => ORDER.id === id && ORDER.L.includes(sign);
  // six lamps, and the first one does not wait
  function light(pr) { const now = performance.now(); if (RUN.id !== pr.pz || !RUN.lit.size) { RUN.id = pr.pz; RUN.lit.clear(); RUN.t = now; } RUN.lit.set(pr.sign, now); G.sound('lamp', RUN.lit.size); G.toast(RUN.lit.size === 1 ? `One lamp burns. It will not burn for long: ${pr.tre.time} seconds.` : `${RUN.lit.size} of ${pr.tre.nodes.length} lamps are burning.`); if (RUN.lit.size === pr.tre.nodes.length) { const w = [...RUN.lit].map(([k, t]) => [k, round(t - RUN.t)]); RUN.lit.clear(); solve(pr.pz, w); } }
  function solve(id, w) { const z = D.PUZZLES[id]; return ask({ t: 'solve', id, w }).then((a) => { if (a.ok) { if (a.fresh) { G.sound('solved'); G.banner('SOLVED', 'gold', 2200); G.toast(z.done); G.done('puzzle'); } } else if (!a.slow) { G.sound('dull'); G.toast(a.why); } return a; }); }
  // walking through the arches of the garden
  function walk(place) { for (const [id, z] of Object.entries(D.PUZZLES)) { if (z.kind !== 'path' || z.place !== place || solved(id)) continue; const p = G.player; let in1 = null; for (const [n, x, y] of z.nodes) if (Math.abs(p.x - (x * TS + 8)) < z.wide * TS && Math.abs(p.y - (y * TS + 8)) < 9) in1 = n; if (in1 && in1 !== PATH.was) { const n = PATH.L.length; if (z.answer[n] === in1) { PATH.L.push(in1); G.sound('leaf', n); if (PATH.L.length === z.answer.length) solve(id, PATH.L.splice(0)); else G.toast(n ? 'The leaves are listening now.' : 'The leaves of the arch move, although there is no wind.'); } else { if (PATH.L.length) { G.sound('dull'); G.toast('The garden looks away.'); } PATH.L = z.answer[0] === in1 ? [in1] : []; } } PATH.was = in1; } }

  // ================= while you walk =================
  let beat = 0, felt = null, ticks = 0;
  function tick(dt, now) {
    if (!G) return; beat -= dt; if (RUN.lit.size && now - RUN.t > D.PUZZLES[RUN.id].time * 1000) { RUN.lit.clear(); G.sound('out'); G.toast('The first lamp has gone out, and the others with it.'); } if (beat > 0) return; beat = .18; ticks++; patience(now); if (NET.isHost) for (const id of G.crew()) follow(id, now); const pl = G.place(), p = G.player; if (p.state === 'dead' || G.travelling()) return; walk(pl);
    if (ticks % 2) return; let near = null, nd = 1e9; for (const q of D.CHESTS) { if (q.place !== pl || open(q.id)) continue; const d = hypot(q.X - p.x, q.Y - p.y); if (q.dig) { if (d < K.HINT && felt !== q.id && digging(q)) { felt = q.id; G.toast('The ground is softer here than anywhere else.'); } continue; } if (!shown(q)) continue; if (d < nd) { nd = d; near = q; } if (d < K.SEE && !mem.seen.includes(q.id)) { mem.seen.push(q.id); G.save(); } }
    TREASUREUI.rattle(G.worn('rattle') && near && nd < G.worn('rattle') ? nd / G.worn('rattle') : null);
    for (const s of D.SECRETS) { if (s.place !== pl || open(C.mark.secret(s.id)) || waits.has('secret:' + s.id) || now < (hush.get(s.id) || 0) || (s.solve && !solved(s.solve)) || (s.at && hypot(s.at[0] * TS + 8 - p.x, s.at[1] * TS + 8 - p.y) > s.at[2] * TS)) continue; ask({ t: 'secret', id: s.id }).then((a) => { if (!a.ok) hush.set(s.id, performance.now() + 5000); if (a.ok && a.fresh) { G.sound('secret'); G.banner('A SECRET PLACE', 'gold', 2600); G.toast(`${s.name}. ${s.text}`); G.done('secret'); } }); }
  }
  // what the pirate reads when something has been found
  on((what, m) => {
    if (what !== 'found') return; const { a, fresh, quiet } = m; if (quiet) { for (const [id, v] of fresh) if (C.CHEST[id] || C.ONCE[id]) for (const [k, n] of v[2] || []) G.notify(ITEMS.DB[k], n); if (a.fruit) TREASUREUI.fruit(a.fruit); return; }
    if (a.t === 'open') { const q = C.CHEST[a.id]; G.done('chest'); if (q.cat === 'secret' || q.cat === 'legendary') G.done('great'); if (q.key) G.done('lock'); if (q.dig) G.done('map'); if (count().opened >= 25) G.done('chests25'); TREASUREUI.show(q, a); if (a.fruit) { if (!NET.isGuest && K.FRUIT_TELLS_FRIENDS && NET.online) shout(me.name, 0); } }
    if (a.t === 'pick') { const q = C.ONCE[a.id]; if (q.item) { const d = ITEMS.DB[q.item]; TREASUREUI.once(q, d, C.glass(mem)); if (d.glass && fresh.some(([id]) => id === 'glass')) TREASUREUI.prize(); } }
    if (a.t === 'fill') { for (const [k, n] of a.items) G.notify(ITEMS.DB[k], n); G.sound('grab', D.FILLS[C.FILL[a.id].kind].tier); const T = C.FILL[a.id]; G.spark(T.x, T.y - 12); }
  });
  const count = () => ({ ...C.count(mem), seen: mem.seen.length });
  const init = (lend) => { G = lend; if (mem.pend.length && !NET.online) setTimeout(() => { if (!guest && !NET.online) settle(); }, 1500); };
  return { begin, init, toJSON, on, ask, message, heard, joined, opened, alone, left, use, fill, pick, knock, passable, tick, dress, solve, open, solved, shown, digging, ripe, fillAt, count, lid, rattled, rung, RUN, mem, book: bookOf, get guest() { return guest; }, get me() { return me; }, get ledger() { return ledger; } };
})();

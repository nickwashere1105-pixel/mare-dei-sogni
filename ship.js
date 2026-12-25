// Mare dei Sogni: the ship of the crew, alive. Whose record is the true one, who asks and who answers, what is saved, what the others are told.
// In a room the machine of the host keeps the record, wherever the host's own pirate is. Everybody else asks (ask), gets one answer, and receives the parts of the ship that have changed, only while they are aboard or in its harbour.
// Things on the way are never lost and never doubled: what you pay leaves your bag together with a note (pend) in the same save; the host answers every request once and remembers the answer; if the line drops, the same question is asked again.
'use strict';
window.CREWSHIP = (() => {
  const C = SHIPCORE, S = SHIP, KEY = 'mds.ship.v1', COPIES = 'mds.ship.copies.v1', PIECE = 8000, { max, min, floor, abs } = Math;
  const ABOARD = new Set(Object.keys(S.PLACES)), BERTH = Object.fromEntries(Object.keys(S.PORTS).map((id) => [id, id]));
  let G = null, me = { pid: 'nobody00', name: 'Pirate' }, mine = null, doc = null, copies = {}, using = null, guest = false; // mine = my own ship · doc = the ship I see now · using = the id of a friend's ship I have chosen to keep for tonight · guest = the true record is on another machine
  const mem = { chest: [], pend: [], seen: [], gather: {}, sets: [null, null, null], signed: [], small: null }; // what belongs to this pirate and is in their own save
  let skew = 0; const clock = () => Date.now() + (guest ? skew : 0); // the hours of a voyage are those of the machine that keeps the record: two computers never agree on what time it is
  const at = {}, known = new Map(), asked = new Map(), parts = new Map(), listeners = []; // at[part] = when it last changed · known: guest → what they have already received
  const PART = Object.keys(C.PARTS);

  // ================= saves =================
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const saveMine = () => write(KEY, { owner: me.pid, doc: mine }); let copyT = null; const saveCopies = () => { clearTimeout(copyT); copyT = null; write(COPIES, copies); };
  // called by game.js as soon as it knows who is playing. old = what this pirate had in their save
  function begin(who, old) {
    me = { pid: /^[a-z0-9]{8,24}$/.test(who.pid || '') ? who.pid : C.newId(12), name: who.name || 'Pirate' }; const o = old && typeof old === 'object' ? old : {}, arr = (v) => (Array.isArray(v) ? v : []);
    mem.chest = arr(o.chest).filter((e) => e && ITEMS.DB[e.id] && e.qty > 0).map((e) => ({ uid: String(e.uid || C.newId(8)), id: e.id, qty: max(1, min(9999, e.qty | 0)), ...(e.up ? { up: min(9, e.up | 0) } : {}) })); mem.pend = arr(o.pend).filter((p) => p && p.q && typeof p.q.r === 'string'); mem.seen = arr(o.seen).filter((v) => typeof v === 'string').slice(-60); mem.gather = o.gather && typeof o.gather === 'object' ? o.gather : {}; mem.sets = [0, 1, 2].map((i) => arr(o.sets)[i] || null); mem.signed = arr(o.signed).filter((v) => typeof v === 'string'); mem.small = o.small || null;
    const box = read(KEY) || {}, d = C.clean(box.doc); copies = {}; for (const [k, v] of Object.entries(read(COPIES) || {})) { const c = C.clean(v); if (c) copies[k] = c; }
    if (!d) mine = C.create(me, Date.now()); else { mine = d; if (box.owner && box.owner !== me.pid && d.crew[box.owner] && !d.crew[me.pid]) { d.crew[me.pid] = { ...d.crew[box.owner], name: me.name }; delete d.crew[box.owner]; d.berth[me.pid] = d.berth[box.owner]; delete d.berth[box.owner]; } /* a new pirate has been created on this computer: the ship, and the place of whoever had it, pass to them */ C.join(mine, me, Date.now()); }
    doc = mine; settleTrip(true); saveMine();
  }
  const toJSON = () => ({ chest: mem.chest, pend: mem.pend, seen: mem.seen, gather: mem.gather, sets: mem.sets, signed: mem.signed, small: mem.small });
  const init = (lend) => { G = lend; setInterval(watch, 500); for (const p of [...mem.pend]) if (p.ship === doc.id && !guest) resolve(p); }; // something was on its way when the game was closed
  const tell = (what, more) => { for (const f of listeners) try { f(what, more); } catch (e) { console.error(e); } }, on = (f) => { listeners.push(f); };

  // ================= the record changes =================
  // d = the new record, list = its parts that are different, quiet = nobody has to be told in words
  let stamp = 0;
  function adopt(d, list, extra = {}) {
    doc = d; if (!guest) { if (using) { copies[using] = d; saveCopies(); } else { mine = d; saveMine(); } } stamp++; for (const p of list) at[p] = stamp; at.meta = stamp; tell('ship', { parts: list, ...extra });
    if (NET.isHost) for (const id of G.crew()) feed(id, extra.done, extra.all);
  }
  // who has to know: whoever is aboard receives everything; in the harbour only what can be seen from outside; elsewhere nothing, until they come back
  const wants = (pl) => (ABOARD.has(pl) ? PART : pl === BERTH[doc.dock] || BERTH[pl] ? ['meta', 'look'] : []);
  // all = everybody has to know, wherever they are: she has set sail, she has arrived
  function feed(id, done, all) { const K = known.get(id); if (!K) return; const W = wants(G.placeOf(id)), L = (all && !W.length ? ['meta'] : W).filter((p) => (K[p] || 0) < (at[p] || 0)); if (!L.length) return; for (const p of L) K[p] = stamp; post(id, { t: 'new', now: Date.now(), d: C.pack(doc, L), p: L, ...(done ? { done } : {}) }); }
  // long messages travel in pieces: a direct line does not take more than 16 KB at a time
  let ticket = 0;
  function post(id, o) { const s = JSON.stringify(o); if (s.length <= PIECE) return NET.send(id, { k: 'sh', j: o }); const c = ++ticket, n = Math.ceil(s.length / PIECE); for (let i = 0; i < n; i++) NET.send(id, { k: 'sh', c, i, n, s: s.slice(i * PIECE, (i + 1) * PIECE) }); }
  function whole(from, m) { if (m.j && typeof m.j === 'object') return m.j; if (typeof m.s !== 'string' || !(m.n > 0 && m.n < 200) || !(m.i >= 0 && m.i < m.n)) return null; const k = from + ':' + m.c, q = parts.get(k) || { n: m.n, got: 0, L: [] }; if (q.L[m.i] == null) { q.L[m.i] = m.s.slice(0, PIECE); q.got++; } parts.set(k, q); if (parts.size > 12) parts.delete(parts.keys().next().value); if (q.got < q.n) return null; parts.delete(k); try { return JSON.parse(q.L.join('')); } catch (e) { return null; } }

  // ================= asking =================
  // ask({ t: 'put', … }, { pay: { plank: 3 }, coin: 60 }) → a promise of the answer { ok, say | why, give }. What is paid leaves the bag now, and comes back if the answer is no
  function ask(q, { pay = null, coin = 0 } = {}) {
    if (!G) return Promise.resolve({ ok: 0, why: 'Not yet.' }); const inv = G.inv, need = pay || {}; for (const k in need) if (countOf(k) < need[k]) return Promise.resolve({ ok: 0, why: `You need ${need[k]} ${(ITEMS.DB[k.split('+')[0]] || {}).name}, and you have ${countOf(k)}.` }); if (coin && !inv.canAfford(coin)) return Promise.resolve({ ok: 0, why: `Not enough Berry: ${(coin - inv.coins).toLocaleString('en-US')} more.` });
    const p = { ship: doc.id, q: { ...q, r: C.newId(14), fl: G.flags(), ...(C.none(need) ? {} : { pay: C.toList(need) }), ...(coin ? { coin } : {}) } }; mem.pend.push(p); for (const k in need) remove(k, need[k]); if (coin) inv.spend(coin, 'ship: ' + q.t); G.save();
    return new Promise((done) => { asked.set(p.q.r, done); if (!guest) resolve(p); else { post(0, { t: 'ask', q: p.q }); setTimeout(() => { if (asked.has(p.q.r) && guest) post(0, { t: 'ask', q: p.q }); }, 2500); } });
  }
  // here the true record is mine: the answer comes at once
  function resolve(p) { const o = C.run(doc, me, p.q, { now: Date.now(), flags: p.q.fl || [], online: G.pids() }); if (o.parts.length || o.d !== doc) adopt(o.d, o.parts, { by: me.name, say: o.a.say, quiet: o.quiet, built: o.a.built, done: [o.a.r, o.a], all: o.a.sail }); answered(o.a); C.heard(doc, me.pid, o.a.r); }
  // the answer to one of my requests, once
  function answered(a) {
    if (!a || typeof a.r !== 'string') return; if (mem.seen.includes(a.r)) return; const i = mem.pend.findIndex((p) => p.q.r === a.r), p = i >= 0 ? mem.pend[i] : null; if (p) mem.pend.splice(i, 1); if (p && a.ok) tell('did', p.q.t); mem.seen.push(a.r); if (mem.seen.length > 60) mem.seen.shift();
    if (a.ok) { for (const [k, n] of Array.isArray(a.give) ? a.give : []) gain(k, n); if (p && p.q.t === 'forge') { const e = G.inv.get(p.q.uid) || mem.chest.find((c) => c.uid === p.q.uid); if (e) { e.up = p.q.step; G.inv.changed(); } } } else if (p) { for (const [k, n] of p.q.pay || []) gain(k, n, true); if (p.q.coin) G.inv.earn(p.q.coin, 'returned'); } G.save(); const f = asked.get(a.r); asked.delete(a.r); if (f) f(a); else if (p && a.ok && a.say) G.toast(a.say);
  }
  // things with a grade travel as 'katana+2'
  const split = (k) => { const [id, up] = String(k).split('+'); return { id, up: +up || 0 }; }, countOf = (k) => { const { id, up } = split(k); return G.inv.items.filter((e) => e.id === id && (e.up || 0) === up && !worn(e)).reduce((a, e) => a + e.qty, 0); }, worn = (e) => { const s = G.inv.slotOf(e.uid); return !!s && !s.startsWith('q'); };
  function remove(k, n) { const { id, up } = split(k); for (const e of [...G.inv.items]) { if (n <= 0) break; if (e.id !== id || (e.up || 0) !== up || worn(e)) continue; const t = min(n, e.qty); n -= t; G.inv.remove(e.uid, t); } }
  let full = 0; function gain(k, n, back) { const { id, up } = split(k), d = ITEMS.DB[id]; if (!d || !(n > 0)) return; n = min(9999, floor(n)); if (up) for (let i = 0; i < n; i++) { const e = G.inv.add(id, 1); if (e) e.up = up; } else { const room = ITEMS.isStack(d) ? d.stack - G.inv.count(id) : n; if (room > 0) G.inv.add(id, min(n, room)); if (n > room && ITEMS.isStack(d)) { stow({ id, qty: n - max(0, room) }); if (Date.now() - full > 4000) { full = Date.now(); setTimeout(() => G.toast('Your bag is full. What did not fit is in your private chest aboard.'), 900); } } } if (!back) G.notify(d, n); } // what the bag cannot hold any more goes into the private chest, whatever its size: nothing is thrown away

  // ================= the private chest: it never leaves this machine =================
  const slots = () => C.stats(doc).slots; function stow({ id, qty, up }) { const d = ITEMS.DB[id], st = ITEMS.isStack(d), e = st && mem.chest.find((c) => c.id === id); if (e) e.qty += qty; else if (st) mem.chest.push({ uid: C.newId(8), id, qty }); else for (let i = 0; i < qty; i++) mem.chest.push({ uid: C.newId(8), id, qty: 1, ...(up ? { up } : {}) }); }
  function chestPut(uid, n) { const e = G.inv.get(uid), d = e && ITEMS.DB[e.id]; if (!d) return { ok: 0, why: 'It is not there.' }; if (d.noDrop || d.cat === 'quest') return { ok: 0, why: 'You keep this with you.' }; if (worn(e)) return { ok: 0, why: 'You are wearing it. Take it off first.' }; const st = ITEMS.isStack(d), old = st && mem.chest.find((c) => c.id === e.id); if (!old && mem.chest.length >= slots()) return { ok: 0, why: `The chest is full: ${slots()} places. Better storage makes room for more.` }; const q = min(n, e.qty), item = { id: e.id, qty: q, up: e.up }; G.inv.remove(uid, q); stow(item); G.save(); return { ok: 1 }; }
  function chestTake(uid, n) { const i = mem.chest.findIndex((c) => c.uid === uid), e = mem.chest[i], d = e && ITEMS.DB[e.id]; if (!d) return { ok: 0, why: 'It is not there.' }; const st = ITEMS.isStack(d), q = min(n, e.qty, st ? d.stack - G.inv.count(e.id) : e.qty); if (q <= 0) return { ok: 0, why: `You cannot carry more than ${d.stack} of these.` }; e.qty -= q; if (e.qty <= 0) mem.chest.splice(i, 1); const a = G.inv.add(e.id, q); if (a && e.up) a.up = e.up; G.inv.changed(); G.save(); return { ok: 1 }; }

  // ================= the net =================
  // the host: somebody has come into the room (after their hello). They go on the list of the crew and receive the ship as it is
  function joined(id, who) { if (!NET.isHost || !who || !/^[a-z0-9]{8,24}$/.test(who.pid || '')) return; const d = JSON.parse(JSON.stringify(doc)), news = C.join(d, { pid: who.pid, name: who.name }, Date.now()), K = Object.fromEntries(PART.map((p) => [p, 0])); if (news) adopt(d, ['meta', 'berth']); known.set(id, K); for (const p of PART) K[p] = stamp; post(id, { t: 'all', now: Date.now(), d: { ...C.pack(doc), done: doc.done }, owed: doc.owed[who.pid] || [] }); }
  const left = (id) => { known.delete(id); }, moved = (id) => { if (NET.isHost && known.has(id)) feed(id); };
  function message(from, m) {
    const o = whole(from, m); if (!o) return;
    if (NET.isHost) {
      const w = G.who(from); if (!w || !w.pid) return;
      if (o.t === 'ask' && o.q) { const near = ABOARD.has(G.placeOf(from)) || BERTH[G.placeOf(from)]; const r = near || (doc.done.some((v) => v[0] === o.q.r)) || ['put', 'give'].includes(o.q.t) ? C.run(doc, w, o.q, { now: Date.now(), flags: Array.isArray(o.q.fl) ? o.q.fl : [], online: G.pids() }) : { d: doc, a: { r: String(o.q.r).slice(0, 24), ok: 0, why: 'You are not aboard.' }, parts: [] }; if (r.d !== doc) adopt(r.d, r.parts, { by: w.name, say: r.a.say, quiet: r.quiet, built: r.a.built, done: [r.a.r, r.a], all: r.a.sail }); post(from, { t: 'ans', a: r.a }); }
      if (o.t === 'ok' && typeof o.r === 'string' && C.heard(doc, w.pid, o.r)) { if (using) saveCopies(); else saveMine(); }
      if (o.t === 'copy' && o.id === doc.id && C.compare(doc, o.tip, o.trail) === 'newer') post(from, { t: 'send' }); // this friend sailed with our ship on another evening, and their page of the diary is the later one
      if (o.t === 'diary' && o.d) { const d = C.clean(o.d); if (d && d.id === doc.id && C.compare(doc, d.tip, d.trail) === 'newer') { d.owed = { ...d.owed, ...doc.owed }; const seen = new Set(d.done.map((v) => v[0])); d.done = [...doc.done.filter((v) => !seen.has(v[0])), ...d.done].slice(-160); C.join(d, me, Date.now()); adopt(d, PART); G.toast(`${w.name} brought the latest news of your ship.`); } }
      if (o.t === 'king' && ABOARD.has(G.placeOf(from))) kingSays({ bite: o.bite ? 1 : 0, s: o.s === 2 ? 2 : 0, won: o.won ? 1 : 0 }); // who runs the fight on the deck says how it goes
      return;
    }
    if (Number.isFinite(o.now)) { const k = o.now - Date.now(); skew = guest && abs(k - skew) < 1500 ? max(k, skew) : k; } // a message can only be late, never early: the earliest one is the right one
    if (o.t === 'all' && o.d) { const d = C.clean(o.d); if (!d) return; const own = d.id === mine.id && C.compare(mine, d.tip, d.trail); const old = copies[d.id], c = d.id === mine.id ? mine : old; if (own === 'newer') { mine = d; saveMine(); } guest = true; doc = d; stamp++; for (const p of PART) at[p] = stamp; if (d.id !== mine.id) keepCopy(d); tell('ship', { parts: PART, first: 1 }); for (const a of Array.isArray(o.owed) ? o.owed : []) { answered(a); post(0, { t: 'ok', r: a.r }); } for (const p of [...mem.pend]) if (p.ship === d.id) post(0, { t: 'ask', q: p.q }); if (c && c.tip !== d.tip) post(0, { t: 'copy', id: d.id, tip: c.tip, trail: c.trail }); return; }
    if (!guest) return;
    if (o.t === 'new' && o.d && Array.isArray(o.p)) { const d = C.clean({ ...doc, ...o.d, done: o.done ? [...doc.done.filter((v) => v[0] !== o.done[0]), o.done].slice(-160) : doc.done }); if (!d) return; doc = d; stamp++; for (const p of o.p) at[p] = stamp; if (d.id === mine.id) { mine = d; saveMine(); } else keepCopy(d); tell('ship', { parts: o.p, built: o.done && o.done[1] && o.done[1].built }); }
    if (o.t === 'ans' && o.a) { answered(o.a); post(0, { t: 'ok', r: o.a.r }); }
    if (o.t === 'send') { const c = doc.id === mine.id ? mine : copies[doc.id]; if (c) post(0, { t: 'diary', d: c }); }
  }
  // every sailor keeps a copy of the ship they sail with: if one evening somebody else opens the room, she can be there too
  function keepCopy(d) { copies[d.id] = d; const L = Object.keys(copies); if (L.length > 3) delete copies[L.find((k) => k !== d.id)]; if (!copyT) copyT = setTimeout(saveCopies, 1500); }
  addEventListener('pagehide', () => { if (copyT) saveCopies(); });
  // the room is open, or over
  function opened() { guest = false; known.clear(); parts.clear(); if (using && copies[using]) doc = copies[using]; else { using = null; doc = mine; } tell('ship', { parts: PART, first: 1 }); }
  function alone() { known.clear(); parts.clear(); for (const [r, f] of asked) f({ r, ok: 0, why: 'The line dropped before the answer came. It will be settled when you sail together again.' }); asked.clear(); const was = doc; guest = false; if (using && copies[using]) saveCopies(); using = null; doc = mine; if (was !== doc) tell('ship', { parts: PART, first: 1 }); }
  // which ship lies in the harbour while I am the host: my own, or the copy of a friend's
  const fleet = () => [{ id: mine.id, name: mine.name, mine: 1, on: doc.id === mine.id }, ...Object.values(copies).filter((c) => c.id !== mine.id && c.crew[me.pid]).map((c) => ({ id: c.id, name: c.name, captain: (Object.values(c.crew).find((v) => v.role === 'captain') || {}).name, on: doc.id === c.id }))];
  function choose(id) { if (guest) return false; if (doc.trip) return false; if (id === mine.id) { using = null; doc = mine; } else if (copies[id]) { using = id; doc = copies[id]; C.join(doc, me, Date.now()); } else return false; stamp++; for (const p of PART) at[p] = stamp; tell('ship', { parts: PART, first: 1 }); if (NET.isHost) for (const g of G.crew()) { const w = G.who(g); if (w && w.pid) joined(g, w); } return true; }

  // ================= at sea =================
  const sea = () => !!doc.trip, left1 = () => (doc.trip ? max(0, doc.trip.dur - C.elapsed(doc.trip, clock())) : 0);
  // the voyage ends: only on the machine that keeps the record. first = the game has just been opened, so whatever happened at sea is over
  function settleTrip(first) { if (guest || !doc.trip) return false; const t = doc.trip, k = t.king, over = C.elapsed(t, Date.now()) >= t.dur; if (!first && (!over || (k && k.s < 2))) return false; if (first && !over && !k) return false; const d = C.land(doc, Date.now()); if (first) { doc = mine = d; return true; } adopt(d, ['meta'], { land: 1, all: 1 }); return true; }
  function kingSays(o) { if (guest) return post(0, { t: 'king', ...o }); const d = C.king(doc, o, Date.now()); if (d !== doc) adopt(d, ['meta'], { quiet: 1 }); }
  // twice a second, where the record is kept: the Sea King comes when its moment has come; if nobody goes up to meet it, it eats what it finds and leaves; and the voyage ends when it is over
  let idle = 0; function watch() {
    if (guest || !doc.trip) { idle = 0; return; } const k = doc.trip.king, t = C.elapsed(doc.trip, Date.now()); if (k && k.s === 0 && t >= k.at) { idle = 0; return kingSays({ s: 1 }); }
    if (k && k.s === 1) { const V = S.VOYAGE, long = (Date.now() - k.t1) / 1000; idle = G.places().includes('ship-deck') ? 0 : idle + .5; if (idle >= V.hungry) { idle = 0; kingSays({ bite: 1 }); if ((doc.trip.king.bites || 0) >= V.full) return kingSays({ s: 2 }); } if (long > V.patience) kingSays({ s: 2 }); return; }
    settleTrip();
  }

  return { begin, init, toJSON, on, ask, message, joined, left, moved, opened, alone, fleet, choose, chestPut, chestTake, countOf, gain, settleTrip, kingSays, mem, ABOARD, BERTH,
    get me() { return me; }, get doc() { return doc; }, get guest() { return guest; }, get sea() { return sea(); }, get secs() { return left1(); }, clock, get stats() { return C.stats(doc); }, slots, can: (perm) => C.can(doc, me.pid, perm), get role() { return C.role(doc, me.pid); }, isAboard: (pl) => ABOARD.has(pl), get sleeping() { return mem.pend.length; }, get using() { return using; }, get stamp() { return stamp; } };
})();

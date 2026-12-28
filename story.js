// The story in the game: who stands where, what you can talk to, the scenes, the journal, the save and the crew. The words are in story-data.js, the rules in story-core.js.
// In a room the host keeps the record: a friend sends what they did ({ k: 'st', q: 'ev' }), the host runs it through the rules and sends the record to everybody ({ q: 's' }).
'use strict';
window.STORY = (() => {
  const D = STORY_DATA, C = STORYCORE, A = () => STORYART, UI = () => window.STORYUI, TS = 16, KEY = 'mds.story.v1:';
  const at = (tx, ty) => ({ x: tx * TS + 8, y: ty * TS + 8 });
  // Shakky's bar: the house was already standing in grove 13, shut. Its door opens when somebody has sent you there
  ROOMS.add({ id: 'shakky', name: 'Shakky’s Rip-off Bar', look: 'tavern', looks: [[3, 9, 'A price list. Every price has been crossed out and written again, higher.'], [20, 9, 'Old wanted posters, one over the other. The ones at the bottom are brown with smoke.']] });
  ROOMS.house({ id: 'shakky', from: 'sab-grove13', at: [99, 85], label: 'Enter Shakky’s Rip-off Bar', lock: { flag: 'story.bar', why: 'A paper on the door: “Closed. Even I know when to leave.”' } });

  // Rayleigh as Nick drew him: a pale grey cloak over the shoulders with its green hood, a mustard shirt buttoned down, round dark-rimmed glasses
  if (window.WEAR) Object.assign(WEAR.LOOKS, {
    raycloak: { slot: 'body', cut: 'cape', c: '#c6ccd6', sleeve: 99, arm: '#c6ccd6', under: '#d0902c', tie: '#7a4a1c', trim: '#e8ecf2', cuff: '#c6ccd6', word: '#c6ccd6', collar: '#46602f', tail: .8 },
    raylegs: { slot: 'legs', ...WEAR.LOOKS.trousers, id: 'raylegs', pants: '#5a4636', roll: '#7a6248' },
    rayglasses: { slot: 'acc', at: 'eyes', cut: 'round', rim: '#2a1c18', lens: '#dff4fa' },
  });
  if (D.CAST.rayleigh) D.CAST.rayleigh.sprite.look.wear = [null, null, null, null, 'raycloak', 'raylegs', 'rayglasses', null];

  let H = null, S = C.fresh(), mirrored = false, built = [], builtKey = '', cine = null, talking = null, sceneDone = {}, sentAt = 0, shownRank = -1;
  const read = () => { try { const q = JSON.parse(localStorage.getItem(KEY + H.owner)); return q ? C.clean(q) : C.fresh(); } catch (e) { return C.fresh(); } };
  const store = () => { try { if (mirrored && C.rank(S) < C.rank(read())) return; localStorage.setItem(KEY + H.owner, JSON.stringify(S)); } catch (e) {} };
  const guest = () => H.NET.online && H.NET.isGuest, host = () => H.NET.online && H.NET.isHost;

  function init(api) { H = api; S = read(); shownRank = C.rank(S); reward(); }
  function forget() { try { localStorage.removeItem(KEY + H.owner); localStorage.removeItem(EYE()); localStorage.removeItem(PAID()); } catch (e) {} known = new Set(); S = C.fresh(); builtKey = ''; }

  // ---------- what happens ----------
  function emit(ev) {
    if (guest()) { H.NET.send(0, { k: 'st', q: 'ev', ev }); return; }
    const was = S.on, r = C.apply(S, ev); if (!r) return;
    if (!was && S.on && host()) H.NET.all({ k: 'st', q: 'gather' });
    changed();
  }
  function changed() { store(); tell(); announce(); }
  const tell = (to) => { if (!host()) return; const m = { k: 'st', q: 's', s: S }; if (to != null) H.NET.send(to, m); else H.NET.all(m); };
  // the words on the screen when the journal turns a page
  function announce() {
    const r = C.rank(S); if (S.on && r > shownRank && shownRank >= 0) { const q = C.quest(S), was = Math.floor(shownRank / 100); if (C.num(S.q) > was) { const done = D.QUESTS.find((v) => C.num(v.id) === was); if (done) H.banner(done.title, 'gold', 2400); H.tone(520, .2, 'triangle', .06); H.tone(780, .35, 'triangle', .05, 0, .16); if (q) setTimeout(() => H.toast(`New quest: ${q.title}`), 2500); else setTimeout(() => H.toast('The story goes on in the next part.'), 2500); } else { H.tone(660, .12, 'triangle', .045); H.toast('Journal updated.'); } }
    shownRank = r; mirrorFlags(); reward(); H.renderQuest();
  }
  function mirrorFlags() { if (S.on && C.num(S.q) >= 6 && !H.flags()['story.bar']) H.setFlag('story.bar'); }

  // ---------- the crew ----------
  function message(from, m) {
    if (!H) return;
    if (m.q === 'say') { if (typeof m.text !== 'string' || typeof m.who !== 'string') return; const pl = String(m.pl || ''); if (host()) for (const c of H.crew()) if (c.id && c.id !== from && c.place === pl) H.NET.send(c.id, m); if (pl === H.place() && !(cine && cine.on)) UI().overhear(speakerName(m.who, String(m.name || '')), m.text.slice(0, 400)); return; }
    if (host()) { const e = m.q === 'ev' && m.ev; if (e && ['land', 'do', 'enter', 'choice', 'flag', 'scene', 'won'].includes(e.t) && !(e.t === 'scene' && e.id === 'arrival')) emit({ t: e.t, id: String(e.id || '').slice(0, 24), key: String(e.key || '').slice(0, 24), i: e.i | 0 }); return; }
    if (!guest()) return;
    if (m.q === 's') { const n = C.clean(m.s); if (!mirrored) { mirrored = true; shownRank = -1; } S = n; store(); announce(); builtKey = ''; }
    if (m.q === 'gather' && H.place() !== 'sab-shore') H.travel('sab-shore', 'shore-ship');
  }
  const joined = (id) => tell(id);
  // what I am hearing, so that a friend who stands near reads it too
  function said(who, text) { if (!H.NET.online) return; const m = { k: 'st', q: 'say', who, text, name: who === 'you' ? H.name : '', pl: H.place() }; if (host()) { for (const c of H.crew()) if (c.id && c.place === m.pl) H.NET.send(c.id, m); } else H.NET.send(0, m); }

  // ---------- who speaks ----------
  const speakerName = (who, name) => (who === 'you' ? name || H.name : who === 'board' || who === 'act' ? '' : D.CAST[who] ? D.CAST[who].name : who);
  const PIC = new Map(), DRAWN = {};
  const drawnPic = (src) => { if (!DRAWN[src]) { const im = new Image(); im.src = src; DRAWN[src] = im; } return DRAWN[src]; };
  const spriteOf = (id) => (D.CAST[id].marine ? COMBAT.ENEMIES.marine.sprite : D.CAST[id].sprite);
  // the face in the talking window: Nick's drawing when there is one, otherwise the big figure of the menus
  function picture(who) { // the pirates speak by name alone: no face
    if (who === 'board' || who === 'act' || who === 'you') return null; const c = D.CAST[who];
    if (c && c.pic) return drawnPic(c.pic);
    if (!PIC.has(who)) { let p = null; try { p = BUST.paint(spriteOf(who)); if (c && c.marine) { const q = document.createElement('canvas'); q.width = 160; q.height = 192; const g = q.getContext('2d'); g.drawImage(p, 0, 0); A().dress(g); p = q; } } catch (e) { p = null; console.error(e); } PIC.set(who, p); }
    return PIC.get(who);
  }
  const speaker = (who) => ({ name: speakerName(who), picture: picture(who) });

  // ---------- talking and looking ----------
  const wants = (id) => { const st = C.step(S); return !!st && S.on && ((st.do || []).includes(id) || (st.also || []).includes(id)) && !S.got[id]; };
  // o = { back: the picture behind a scene, deed(word) → the lines that follow, or nothing }
  function talk(who, lines, after, o = {}) {
    const I = H.IN; talking = { who, scene: o.back || null, i: 0, n: lines.length };
    UI().talk({ lines, speaker, said, top: !!o.back, hint: () => (I.device === 'pad' ? 'A · next    B · step away' : 'E or click · next    Esc · step away'), choose: (key, i, deed) => { if (key[0] !== '_') emit({ t: 'choice', key, i }); return deed && o.deed ? o.deed(deed) : null; }, line: (i, n) => { if (talking) { talking.i = i; talking.n = n; } }, end: (done) => { talking = null; if (done && after) after(); } });
  }
  const flag = (id) => emit({ t: 'flag', id });
  const bark = (pr, id, L) => { pr.n = ((pr.n ?? -1) + 1) % L.length; H.toast(`${D.CAST[id].name}: ${L[pr.n].replace(/^“|”$/g, '')}`); H.tone(300, .07, 'triangle', .04, 50); H.tone(250, .09, 'triangle', .035, 30, .09); };
  function use(pr) {
    const { kind, id } = pr.story; const q = S.q, st = C.step(S), done = () => emit({ t: 'do', id });
    if (kind === 'thing') { const T = D.THINGS[id]; if (T.stop) return stop(T.stop); if (T.valve != null) return valve(T); if (T.goto) { const [pl, x, y] = T.goto; if (T.flag) flag(T.flag); landing = { place: pl, x, y: y - 2 }; H.travel(pl); return; } talk(id, T.lines, () => { if (T.flag) flag(T.flag); if (wants(id)) done(); }, { back: T.back }); return; }
    const P = D.SCRIPTS[id] || {}; if (D.CAST[id].marine !== true && pr.act !== 'sit') pr.turn = { a: Math.atan2(H.player.y - pr.y, H.player.x - pr.x), t: performance.now() + 60000 };
    const asked = !!st && ((st.do || []).includes(id) || (st.also || []).includes(id)), key = P[q + '.' + S.s] ? q + '.' + S.s : q;
    if (asked && P[key]) { talk(id, P[key], () => { if (id === 'pappag') flag('PAPPAG_FIRST_MET'); if (wants(id)) done(); if (id === 'pappag' && st.set) setTimeout(() => { if (!talking && H.place() === 'sab-tourist') shipment(); }, 500); }); return; }
    if (id === 'pappag') { if (!S.flags.PAPPAG_FIRST_MET) { talk(id, P.first, () => flag('PAPPAG_FIRST_MET')); return; } if (shipment() || pappagEye(pr)) return; }
    const idle = (P.idle || []).filter((e) => (e.flag ? S.flags[e.flag] : C.num(q) >= C.num(e.from))).pop();
    if (id === 'shakky' && S.flags.SHAKKY_MET) { pr.turns = (pr.turns || 0) + 1; if (pr.turns % 2 === 0 || !idle || !idle.talk) return drink(); }
    if (!idle) { bark(pr, id, ['…']); return; }
    if (idle.talk) talk(id, idle.talk, null); else bark(pr, id, idle.bark);
  }

  // ---------- the side stories ----------
  // Pappag's Eye: what you wore when you said yes is remembered on this machine, and compared when you come back
  const EYE = () => KEY + H.owner + ':eye';
  const memo = { get: () => { try { return localStorage.getItem(EYE()); } catch (e) { return null; } }, set: (v) => { try { localStorage.setItem(EYE(), v); } catch (e) {} } };
  function pappagEye(pr) {
    const Q = D.SIDE.pappag;
    if (S.flags.PAPPAG_QUEST_COMPLETED) { bark(pr, 'pappag', Q.after); return true; }
    if (S.flags.PAPPAG_QUEST_STARTED) {
      if (memo.get() == null) memo.set(H.outfit());
      if (H.outfit() === memo.get()) talk('pappag', Q.again, null); else talk('pappag', Q.done, () => { if (S.flags.PAPPAG_QUEST_COMPLETED) return; flag('PAPPAG_QUEST_COMPLETED'); });
      return true;
    }
    pr.turns = (pr.turns || 0) + 1; if (pr.turns % 2 === 0) return false;
    talk('pappag', Q.offer, null, { deed: () => { memo.set(H.outfit()); flag('PAPPAG_QUEST_STARTED'); } }); return true;
  }
  // A Missing Shipment: Pappag asks once the way to Shakky is known; the clues are on the street, the thieves at the end of them
  function shipment() {
    const Q = D.SIDE.shipment, F = S.flags; if (!F.SHAKKY_DISCOVERED || F.PAPPAG_SHIPMENT_RECOVERED) return false;
    if (!F.SHIPMENT_TAKEN) talk('pappag', Q.offer, null, { deed: () => flag('SHIPMENT_TAKEN') }); else if (!F.SHIPMENT_FIGHT_WON) talk('pappag', Q.waiting, null); else talk('pappag', Q.done, () => flag('PAPPAG_SHIPMENT_RECOVERED'));
    return true;
  }
  function valve(T) {
    const W = window.STORYPLACES; if (!W) return; const words = W.turn(T, S.flags, flag); talk('act', [['act', words]], null);
  }
  function drink() {
    const Q = D.SIDE.drink;
    talk('shakky', S.flags.DRINK_PAID ? [...Q.after, ...Q.offer.slice(0)].slice(Q.after.length) : Q.offer, null, { deed: () => { if (!H.pay(Q.price)) return Q.short; flag('DRINK_PAID'); H.tone(880, .09, 'square', .04); H.tone(1320, .16, 'square', .035, 0, .08); return Q.paid; } });
  }
  // the bubble transport: choose where to, watch the ride, get off at the other post
  function stop(from) {
    const R = D.SIDE.ride; let to = null; const others = Object.entries(D.STOPS).filter(([k, v]) => k !== from && have(D.THINGS[v.thing]));
    const lines = [...(S.flags.BUBBLE_TRANSPORT_DISCOVERED ? [] : R.first), { ask: '_ride', say: [...others.map(([k, v]) => [`Ride to ${v.name}.`, [], k]), ['Stay here.', [['act', 'You stay on the ground.']]]] }];
    flag('BUBBLE_TRANSPORT_DISCOVERED');
    talk('stop' + from, lines, () => { if (to) startCine('ride', { to }); }, { deed: (k) => { to = k; return R.dry; } });
  }

  // ---------- who stands where ----------
  const have = (o) => (!o.need || o.need.every((f) => S.flags[f])) && (!o.not || !o.not.some((f) => S.flags[f]));
  const spotOf = (c) => c.spots.find((s) => C.within(S, s.from, s.to) && (!s.steps || s.steps.includes(S.s)) && (s.step == null || S.s === s.step) && have(s));
  const follows = () => { const st = C.step(S); return S.on && st ? st.follow || null : null; };
  function cast() {
    const out = [], here = H.place(); if (!S.on) return out;
    for (const [id, c] of Object.entries(D.CAST)) { if (follows() === id) continue; const s = spotOf(c); if (!s || s.place !== here) continue; const p = at(s.x, s.y); out.push({ kind: 'story', story: { kind: 'person', id }, r: 0, x: p.x, y: p.y, face: s.face || 0, act: s.act || c.act, label: c.marine ? 'Talk to the Marine' : `Talk to ${c.name}` }); }
    for (const [id, t] of Object.entries(D.THINGS)) { if (t.place !== here || !C.within(S, t.from, t.to) || (t.step != null && t.step !== S.s) || !have(t)) continue; const p = at(t.x, t.y); out.push({ kind: 'story', story: { kind: 'thing', id }, r: 0, x: p.x, y: p.y, look: t.kind, label: t.label }); }
    return out;
  }
  function place() {
    const L = H.props(), key = H.place() + ':' + S.on + ':' + S.q + ':' + S.s + ':' + S.n; if (key === builtKey && (!built.length || L.includes(built[0]))) return;
    for (let i = L.length - 1; i >= 0; i--) if (L[i].story) L.splice(i, 1); built = cast(); L.push(...built); builtKey = key;
  }
  // the one who walks with you: he treads where the leading pirate (the host of the room) has just trodden
  let trail = null;
  const leader = () => (guest() ? H.crew().slice(1).find((c) => c.id === 0) || H.crew()[0] : H.crew()[0]);
  function follow(now) {
    const id = follows(); if (!id) { if (trail) { drop(trail.pr); trail = null; } return; }
    const L = leader(), here = H.place(), P = H.props();
    if (!L || L.place !== here) { if (trail) { drop(trail.pr); trail = null; } return; }
    if (!trail || trail.place !== here) {
      if (trail) drop(trail.pr);
      const c = D.CAST[id], first = c.spots[0], bench = first.place === here && !rose ? at(first.x, first.y) : null, from = bench || { x: L.x - 22, y: L.y + 4 };
      trail = { place: here, path: [from], pr: { kind: 'story', story: { kind: 'person', id }, r: 0, x: from.x, y: from.y, face: 0, act: 'walk', label: `Talk to ${c.name}`, rise: bench ? now : 0 } }; rose = true;
    }
    if (!P.includes(trail.pr)) P.push(trail.pr);
    const T = trail, pr = T.pr, end = T.path[T.path.length - 1]; if (Math.hypot(L.x - end.x, L.y - end.y) > 6) T.path.push({ x: L.x, y: L.y }); if (T.path.length > 400) T.path.shift();
    if (pr.rise && now - pr.rise < RISE) return; pr.rise = 0;
    let left = Math.hypot(L.x - pr.x, L.y - pr.y) - 30, stepped = 0; const pace = Math.min(6, Math.max(1.6, left / 30));
    while (left > 0 && stepped < pace && T.path.length) { const n = T.path[0], d = Math.hypot(n.x - pr.x, n.y - pr.y); if (d < .5) { T.path.shift(); continue; } const k = Math.min(1, (pace - stepped) / d); pr.face = H.dirOf(Math.atan2(n.y - pr.y, n.x - pr.x)); pr.x += (n.x - pr.x) * k; pr.y += (n.y - pr.y) * k; stepped += d * k; left -= d * k; if (k >= 1) T.path.shift(); }
    pr.walking = stepped > .4 ? now : pr.walking || 0;
  }
  const RISE = 1300; let rose = false;
  const drop = (pr) => { const L = H.props(), i = L.indexOf(pr); if (i >= 0) L.splice(i, 1); };
  const inZone = (z, x, y, pl) => pl === z.place && (!z.at || Math.hypot(x / TS - z.at[0], y / TS - z.at[1]) <= z.at[2]);
  const zoneOf = (id) => D.ZONES[id];

  // ---------- every step of the game ----------
  const retry = {}; let landing = null;
  function tick() {
    if (!H) return;
    if (mirrored && !H.NET.online) { mirrored = false; S = read(); shownRank = C.rank(S); builtKey = ''; H.renderQuest(); }
    if (H.travelling()) return;
    const here = H.place(), p = H.player, now = performance.now();
    if (landing && here === landing.place) { const q = at(landing.x, landing.y + 2); p.x = q.x; p.y = q.y; p.safe = null; landing = null; }
    if (!S.on && here === 'sab-shore' && now - sentAt > 1500) { sentAt = now; emit({ t: 'land' }); }
    if (!S.on) { if (built.length) place(); return; }
    place(); mirrorFlags(); follow(now); ambient(here, now); world(here, p, now);
    if (window.STORYFIGHTS && !cine) STORYFIGHTS.tick(H, S, (id) => emit({ t: 'won', id }));
    if (window.STORYPLACES) STORYPLACES.tick(H, S, now, !talking && !cine);
    if (cine) p.invuln = Math.max(p.invuln, .5);
    const st = C.step(S); if (!st) return;
    if (!cine && !talking && p.state === 'move') {
      if (st.scene) { const sc = D.SCENES[st.scene]; if (sc.place === here && now > (retry[st.scene] || 0)) scenePlay(st.scene, sc, now); }
      else if (S.q === 'M07' && S.s === 2 && here === 'sab-park' && !sceneDone.found) { const s = D.CAST.rayleigh.spots[0], q = at(s.x, s.y); if (Math.hypot(p.x - q.x, p.y - q.y) < 11 * TS) { sceneDone.found = true; startCine('pan', { id: 'found' }); H.tone(196, 1.8, 'sine', .03); H.tone(247, 1.8, 'sine', .025, 0, .3); } }
    }
    if (now - sentAt < 1000) return;
    if (st.go && !(st.follow && guest()) && inZone(zoneOf(st.go), p.x, p.y, here)) { sentAt = now; emit({ t: 'enter', id: st.go }); }
    else if (st.regroup && !guest()) { const z = zoneOf(st.regroup), L = H.crew(); if (L.every((c) => inZone(z, c.x, c.y, c.place))) { sentAt = now; emit({ t: 'regroup' }); } }
  }

  // ---------- the street itself ----------
  // the Marines' checkpoint: walk into it and you are turned back, without a blow. The patrol walks its round
  const NOGO = { place: 'sab-yard', at: [103, 30], r: 5.5, from: 'M02' };
  let warned = 0;
  function world(here, p, now) {
    if (here === NOGO.place && C.within(S, NOGO.from) && p.state === 'move') {
      const q = at(NOGO.at[0], NOGO.at[1]), dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy), r = NOGO.r * TS;
      if (d < r) { p.x = q.x + (dx / (d || 1)) * r; p.y = q.y + (dy / (d || 1)) * r; if (now - warned > 3500) { warned = now; H.toast('Marine: Restricted. Move along.'); H.tone(220, .12, 'square', .04, -60); } }
    }
    for (const pr of built) { const c = pr.story.kind === 'person' && D.CAST[pr.story.id]; if (!c || !c.walk || (pr.turn && pr.turn.t > now)) continue; const W = c.walk, T = (Date.now() / 1000 * W.pace) % 2, k = T < 1 ? T : 2 - T, q = at(W.a[0] + (W.b[0] - W.a[0]) * k, W.a[1] + (W.b[1] - W.a[1]) * k); pr.face = H.dirOf(Math.atan2((W.b[1] - W.a[1]) * (T < 1 ? 1 : -1), (W.b[0] - W.a[0]) * (T < 1 ? 1 : -1))); pr.x = q.x; pr.y = q.y; pr.act = 'walk'; pr.walking = now; }
    hints(here, p);
  }
  // how to play, one line at a time, when it first matters
  const seen = new Set();
  const hint = (id, text) => { if (!seen.has(id)) { seen.add(id); H.toast(text); } };
  function hints(here, p) {
    if (cine || talking) return; const pad = H.IN.device === 'pad';
    if (S.q === 'M01' && here === 'sab-shore') { hint('move', pad ? 'Left stick to walk.' : 'W A S D to walk.'); if (Math.hypot(p.x - at(75, 52).x, p.y - at(75, 52).y) > 7 * TS) hint('run', pad ? 'Hold the sprint button to run.' : 'Hold Shift to run.'); }
    if (S.q === 'M01' && built.some((pr) => pr.story.kind === 'person' && Math.hypot(p.x - pr.x, p.y - pr.y) < 60)) hint('talk', pad ? 'Press A to talk or look.' : 'Press E to talk or look.');
    if (H.enemies.some((e) => e.alive && e.def.story && Math.hypot(p.x - e.x, p.y - e.y) < 220)) hint('fight', pad ? 'Fight: attack, block and dodge. Watch for the wind-up, and for the red aim line of a gunner.' : 'Click to attack, right click for a heavy blow, Q to block, Space to roll. A red line means a gunner is aiming.');
  }
  // what each pirate is given, once, for what was done while they were here
  const PAID = () => KEY + H.owner + ':paid';
  let known = null;
  function reward() {
    const now = Object.keys(D.REWARDS).filter((f) => S.flags[f]); if (known == null) { known = new Set(now); return; }
    let paid; try { paid = new Set(JSON.parse(localStorage.getItem(PAID())) || []); } catch (e) { paid = new Set(); }
    for (const f of now) { if (known.has(f) || paid.has(f)) continue; const r = D.REWARDS[f]; paid.add(f); if (r.pay) H.earn(r.pay); if (r.item) H.give(r.item); }
    known = new Set(now); try { localStorage.setItem(PAID(), JSON.stringify([...paid])); } catch (e) {}
  }

  // ---------- scenes: the arrival, a look around the place, a talk in front of a picture, a moving picture ----------
  function scenePlay(id, sc, now) {
    if (sc.kind === 'arrival') { if (!sceneDone.arrival) startCine('arrival', { id }); return; }
    retry[id] = now + 12000;
    if (sc.kind === 'talk') talk(sc.who || 'rayleigh', sc.lines, () => { retry[id] = performance.now() + 20000; emit({ t: 'scene', id }); }, { back: sc.back }); else startCine(sc.kind, { id });
  }
  function startCine(kind, o = {}) { cine = { on: true, kind, t0: null, t: 0, ...o }; UI().close(); document.body.classList.add('cine'); if (kind === 'movie' && D.SCENES[o.id].draw === 'ending') for (const [i, f] of [392, 330, 294, 262, 330, 392, 523].entries()) H.tone(f, 1.6, 'triangle', .035, 0, 1 + i * 1.7); }
  const lenOf = () => (cine.kind === 'arrival' ? A().LEN : cine.kind === 'ride' ? 5.5 : cine.kind === 'pan' ? D.SCENES[cine.id].path.reduce((n, v) => n + v[2], 0) : D.SCENES[cine.id].len);
  function skip() { if (cine && cine.t > .8) endCine(); }
  function endCine() {
    const c = cine; cine = null; document.body.classList.remove('cine');
    if (c.kind === 'ride') { const T = D.THINGS[D.STOPS[c.to].thing]; landing = { place: T.place, x: T.x, y: T.y }; if (H.place() !== T.place) H.travel(T.place); return; }
    if (c.kind === 'arrival') { sceneDone.arrival = true; if (!guest()) emit({ t: 'scene', id: 'arrival' }); return; }
    if (c.id !== 'found') { retry[c.id] = performance.now() + 20000; emit({ t: 'scene', id: c.id }); }
  }
  const CAPTIONS = [[1.2, 6, 'The Grand Line, at the foot of the Red Line'], [10, 14.5, 'Sabaody Archipelago, a forest standing in the sea'], [15.5, 19.5, 'Every ship bound for the New World stops here'], [23, 29, 'Two years after Wano. There are no Straw Hats any more']];
  // where a look around is just now: the camera goes from one point of the path to the next
  function panAt() { const P = D.SCENES[cine.id].path; let t = cine.t, i = 0; while (i < P.length - 1 && t >= P[i][2]) t -= P[i++][2]; const [x, y, secs, words] = P[i], from = i ? P[i - 1] : cine.from, k = Math.min(1, t / Math.min(1.2, secs)), e = k * k * (3 - 2 * k), q = at(x, y), f = from.x != null ? from : at(from[0], from[1]); return { x: f.x + (q.x - f.x) * e, y: f.y + (q.y - f.y) * e, words, t, secs }; }
  function lens(x, y) { if (!cine || cine.kind !== 'pan') return null; if (!cine.from) cine.from = { x, y }; const q = panAt(); return [q.x, q.y]; }
  function scene(ctx, VW, VH, now) {
    if (cine.t0 == null) cine.t0 = now; cine.t = (now - cine.t0) / 1000; const t = cine.t, len = lenOf();
    if (t >= len) { endCine(); return; }
    const crew = H.crew().slice(0, 4).map((c) => ({ sprite: c.id ? c.sprite : H.sprite }));
    let words = null, fade = 1;
    if (cine.kind === 'arrival') { A().arrival(ctx, t, H.ship(), H.figure, crew, now); const c = CAPTIONS.find(([a, b]) => t >= a && t < b); if (c) { words = c[2]; fade = Math.min(1, (t - c[0]) * 2, (c[1] - t) * 2); } }
    else if (cine.kind === 'ride') { A().ride(ctx, t / len, H.figure, H.sprite, now); words = `On the way to ${D.STOPS[cine.to].name}`; }
    else if (cine.kind === 'movie') { const sc = D.SCENES[cine.id]; A()[sc.draw](ctx, t / len, H.ship(), H.figure, D.CAST.rayleigh.sprite, now); const c = sc.captions.find(([a, b]) => t >= a && t < b); if (c) { words = c[2]; fade = Math.min(1, (t - c[0]) * 2, (c[1] - t) * 2); } }
    else { const q = panAt(); words = q.words; fade = Math.min(1, q.t * 2.5, (q.secs - q.t) * 2.5); }
    ctx.fillStyle = '#05070b'; ctx.fillRect(0, 0, VW, 26); ctx.fillRect(0, VH - 40, VW, 40);
    if (words) { ctx.globalAlpha = Math.max(0, fade); ctx.font = '18px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#f8ecd4'; ctx.fillText(words, VW / 2, VH - 16); ctx.globalAlpha = 1; }
    ctx.font = '13px "Pixelify Sans", monospace'; ctx.textAlign = 'right'; ctx.fillStyle = '#8a8478'; ctx.fillText(`${H.IN.device === 'pad' ? 'A' : 'Enter or Space'}: skip`, VW - 8, 17); ctx.textAlign = 'left';
    if (cine.kind !== 'pan') { const edge = Math.min(1, t / .8, (len - t) / .8); if (edge < 1) { ctx.fillStyle = `rgba(5,7,11,${1 - Math.max(0, edge)})`; ctx.fillRect(0, 0, VW, VH); } }
  }

  // ---------- the sound of each district, made of the game's two little instruments ----------
  let soundAt = 0, beat = 0;
  function ambient(here, now) {
    if (cine || now < soundAt) return; beat++; const r = Math.random, T = H.tone, N = H.noise, pop = (d) => T(700 + r() * 500, .06, 'sine', .014, 600, d);
    if (here === 'sab-shore') { soundAt = now + 2300 + r() * 900; N(1.6, .012, 380); if (beat % 2) N(1.1, .006, 900, .6); pop(.4); if (r() < .5) pop(.9); if (beat % 5 === 0) { T(1500, .18, 'sine', .008, -500); T(1650, .14, 'sine', .007, -500, .25); } }
    else if (here === 'sab-tourist') { soundAt = now + 1500 + r() * 900; for (let i = 0; i < 4; i++) T(240 + r() * 220, .07, 'triangle', .008, r() * 60 - 30, i * .11); if (r() < .4) pop(.5); if (beat % 6 === 0) { T(1320, .2, 'sine', .012); T(1760, .3, 'sine', .01, 0, .16); } }
    else if (here === 'sab-yard') { soundAt = now + 1100 + r() * 800; const k = beat % 4; if (k === 0) for (let i = 0; i < 3; i++) { N(.04, .03, 2400, i * .24); T(190, .05, 'square', .01, -60, i * .24); } else if (k === 1) for (let i = 0; i < 6; i++) N(.09, .012, i & 1 ? 1500 : 1100, i * .09); else if (k === 2) { N(1.2, .01, 420); } else if (C.num(S.q) >= 3) for (let i = 0; i < 4; i++) N(.035, .02, 260, i * .32); }
    else if (here === 'shakky') { soundAt = now + 1700 + r() * 1600; N(.9, .004, 300); if (r() < .5) { T(2300 + r() * 500, .14, 'sine', .01); T(3100, .1, 'sine', .006, 0, .05); } else for (let i = 0; i < 3; i++) T(150 + r() * 80, .09, 'triangle', .008, 0, i * .13); }
    else if (here === 'sab-park') { soundAt = now + 2600 + r() * 800; const tune = [523, 659, 784, 659, 587, 698, 880, 698]; for (let i = 0; i < 4; i++) T(tune[(beat * 4 + i) % 8], .22, 'triangle', .008, 0, i * .26); pop(1.2); }
    else soundAt = now + 4000;
  }

  // ---------- where the journal points ----------
  // the way there: the first door on the shortest road from here to that place
  function doorToward(from, to) { const seen = new Set([from]); let edge = PLACES.doorsOf(from).filter((d) => d.open && PLACES.has(d.to)).map((d) => [d.to, d]); for (let n = 0; n < 40 && edge.length; n++) { const hit = edge.find(([q]) => q === to); if (hit) return hit[1]; const next = []; for (const [q, first] of edge) { if (seen.has(q)) continue; seen.add(q); for (const d of PLACES.doorsOf(q)) if (d.open && PLACES.has(d.to) && !seen.has(d.to)) next.push([d.to, first]); } edge = next; } return null; }
  function goals() {
    const st = C.step(S); if (!S.on || !st) return []; const here = H.place(), out = [], doors = new Set();
    const toward = (pl) => {
      const way = (id) => { const t = D.THINGS[id]; if (t.place === here) { const q = at(t.x, t.y); out.push({ x: q.x, y: q.y - 40 }); } else toward(t.place); };
      if (pl === 'skywalk') return way('skyIn'); if (here === 'skywalk') return way('skyOut'); if (pl === 'underyard') return way('hatch'); if (here === 'underyard') return way('ladder');
      const d = doorToward(here, pl); if (d && !doors.has(d.id)) { doors.add(d.id); out.push({ x: d.x, y: d.y - 20 }); } };
    if (st.fight) { const F = D.FIGHTS[st.fight]; if (F.place !== here) toward(F.place); else if (!H.enemies.some((e) => e.def.story && e.alive)) { const p = at(F.at[0], F.at[1]); out.push({ x: p.x, y: p.y - 30 }); } }
    if (st.do && !st.hide) for (const id of st.do) { if (S.got[id]) continue; const c = D.CAST[id], s = c ? spotOf(c) : D.THINGS[id]; if (!s) continue; if (s.place === here) { const p = at(s.x, s.y); out.push({ x: p.x, y: p.y - (c ? 58 : 46) }); } else toward(s.place); }
    const z = st.go ? zoneOf(st.go) : st.regroup ? zoneOf(st.regroup) : st.at ? zoneOf(st.at) : null;
    if (z) { if (z.place !== here) toward(z.place); else if (z.at) { const p = at(z.at[0], z.at[1]); if (Math.hypot(H.player.x - p.x, H.player.y - p.y) > z.at[2] * TS * .8) out.push({ x: p.x, y: p.y - 30 }); } }
    return out;
  }

  // ---------- drawing ----------
  function draw(ctx, pr, now) {
    const x = Math.round(pr.x), y = Math.round(pr.y), { kind, id } = pr.story;
    if (kind === 'thing') { A().thing(ctx, pr.look, x, y, now); if (wants(id)) A().glint(ctx, x + 6, y - 24, now); return; }
    const c = D.CAST[id], me = talking && talking.who === id;
    if (pr.act === 'sit') { A().seated(ctx, H.figure, spriteOf(id), x, y, 0, now, me); return; }
    if (pr.act === 'walk') { if (pr.rise) { A().seated(ctx, H.figure, spriteOf(id), x, y, (now - pr.rise) / RISE, now); return; } H.figure(spriteOf(id), x, y, { dir: pr.face, pose: now - pr.walking < 140 ? 'walk' : 'idle', t: now }); return; }
    const dir = pr.turn && pr.turn.t > now ? H.dirOf(pr.turn.a) : pr.face; if (pr.turn && Math.hypot(H.player.x - pr.x, H.player.y - pr.y) > 70) pr.turn = null;
    A().person(ctx, H.figure, { id, act: pr.act, x, y, dir, sprite: spriteOf(id) }, now, me && !c.marine);
  }
  // over the world: the arrows of the journal, the picture behind a scene, the moving pictures
  function screen(ctx, VW, VH, now) {
    if (!H) return;
    if (cine) { scene(ctx, VW, VH, now); return; }
    if (talking && talking.scene) { A().hull(ctx, talking.n > 1 ? talking.i / (talking.n - 1) : 0, H.ship(), H.figure, D.CAST.rayleigh.sprite, now, talking.scene === 'coating'); return; }
    if (window.STORYFIGHTS && H.enemies.length) STORYFIGHTS.lines(ctx, H, VW, VH);
    if (window.STORYPLACES) STORYPLACES.over(ctx, H, VW, VH, now);
    const V = H.view(); for (const g of goals()) { const sx = g.x - V.x, sy = g.y - V.y; if (sx > 10 && sx < V.w - 10 && sy > 16 && sy < V.h - 8) A().marker(ctx, sx * VW / V.w, sy * VH / V.h, now); else edge(ctx, sx - V.w / 2, sy - V.h / 2, VW, VH, now); }
  }
  // off the screen: a golden wedge at the rim, on the side where it is
  function edge(ctx, dx, dy, VW, VH, now) { const k = Math.min((VW / 2 - 22) / (Math.abs(dx) || 1), (VH / 2 - 22) / (Math.abs(dy) || 1)), x = VW / 2 + dx * k, y = VH / 2 + dy * k, a = Math.atan2(dy, dx), b = Math.sin(now / 240) * 2; ctx.save(); ctx.translate(Math.round(x + Math.cos(a) * b), Math.round(y + Math.sin(a) * b)); ctx.rotate(a); ctx.fillStyle = '#16101a'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-8, -10); ctx.lineTo(-8, 10); ctx.fill(); ctx.fillStyle = '#f4cc64'; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-6, -7); ctx.lineTo(-6, 7); ctx.fill(); ctx.restore(); }

  // ---------- the journal ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const extraOf = (st) => { if (!st.also) return ''; const L = st.also.filter((id) => D.THINGS[id]); return L.length ? `${st.extra} ${L.filter((id) => S.got[id]).length}/${L.length}` : st.extra; };
  // one line for the corner of the screen; null when there is no story to tell
  function line() {
    if (!H || !S.on) return null; const q = C.quest(S), st = C.step(S); if (!q) return null;
    const n = st.do && C.need(st) > 1 ? ` (${C.have(S, st)}/${C.need(st)})` : '';
    return { title: q.title, text: st.text + n };
  }
  // the journal page: what is being done now and what lies behind. Nothing that has not happened yet
  function journal() {
    if (!H || !S.on) return ''; const q = C.quest(S), small = (t) => `<div style="font-size:15px;padding-left:14px;color:var(--dim)">${esc(t)}</div>`, row = (text, ok) => `<div style="font-size:18px;padding:2px 0 2px 14px;color:${ok ? 'var(--good)' : 'var(--txt)'}">${ok ? '◆' : '◇'} ${esc(text)}</div>`;
    let h = '';
    if (q) { const st = C.step(S); h += `<p style="font-size:20px;color:var(--gold);margin:4px 0 0">${esc(D.ACTS[q.act])}</p><p style="font-size:22px;margin:2px 0">${esc(q.title)}</p><p style="font-size:16px;margin:2px 0 6px">${esc(q.steps.slice(0, S.s + 1).reduce((d, v) => v.desc || d, q.desc))}</p>`; h += q.steps.slice(0, S.s).map((v) => row(v.text, true)).join('') + row(line().text, false); if (st.note) h += small(st.note); if (st.also && st.extra) h += small(extraOf(st)); }
    else h += '<p style="font-size:18px">The story goes on in the next part.</p>';
    if (C.num(S.q) <= 5) for (const [k, v] of Object.entries(D.NOTES)) if (S.flags[k]) h += `<p style="font-size:15px;margin:8px 0 0;color:var(--dim)">${esc(v)}</p>`;
    if (S.flags.SHIPMENT_TAKEN) h += `<p style="font-size:18px;margin:12px 0 2px">A Missing Shipment</p>` + row(S.flags.PAPPAG_SHIPMENT_RECOVERED ? 'Pappag has his parcels back' : S.flags.SHIPMENT_FIGHT_WON ? 'Take the parcels back to Pappag' : S.flags.SHIPMENT_CLUE_3 ? 'Take the parcels off the thieves (south-east of the district)' : S.flags.SHIPMENT_CLUE_1 ? 'Follow the trail east' : 'Look at Pappag’s storeroom door', !!S.flags.PAPPAG_SHIPMENT_RECOVERED);
    if (S.flags.UNDER_FOUND) h += `<p style="font-size:18px;margin:12px 0 2px">Beneath the Walkways</p>` + row(S.flags.UNDER_STORE_OPENED ? 'You have been through the old maintenance passage' : S.flags.UNDER_CLEARED ? 'Open the storage' : S.flags.UNDER_FLOW ? 'Cross to the far platforms' : 'Send the bubble flow to the lift: two valves', !!S.flags.UNDER_STORE_OPENED);
    if (S.flags.PAPPAG_QUEST_STARTED) h += `<p style="font-size:18px;margin:12px 0 2px">Pappag’s Eye</p>` + row(S.flags.PAPPAG_QUEST_COMPLETED ? 'Pappag has seen your new look' : 'Change something you wear, then show Pappag', !!S.flags.PAPPAG_QUEST_COMPLETED);
    const past = D.QUESTS.filter((v) => S.done[v.id]); if (past.length) h += `<p style="font-size:18px;color:var(--dim);margin:12px 0 2px">Done</p>` + past.reverse().map((v) => row(v.title, true)).join('');
    return h;
  }

  return { get host() { return H; }, init, forget, tick, use, draw, screen, picture, lens, message, joined, journal, line, skip, emit, get frozen() { return !!cine; }, get state() { return S; }, set state(v) { S = C.clean(v); builtKey = ''; shownRank = C.rank(S); mirrorFlags(); if (H) { store(); H.renderQuest(); } }, get talking() { return talking; }, get cine() { return cine; }, get built() { return built; }, goals, holdsAdmiral: () => S.on && !S.done.M25 && D.QUESTS.some((q) => q.id === 'M25') && C.num(S.q) < 25 };
})();

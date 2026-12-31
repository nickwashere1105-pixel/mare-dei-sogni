// The first quest in the game: who stands where, what you can look at, the talks, the recording, the valves, the journal, the save and the crew.
// The words are in story-data.js, the rules in story-core.js, the pictures in story-art.js, the salvage crew in story-fights.js.
// In a room the host keeps the record: a friend sends what they did ({ k: 'st', q: 'ev' }), the host runs it through the rules and sends the record to everybody ({ q: 's' }).
'use strict';
window.STORY = (() => {
  const D = STORY_DATA, C = STORYCORE, A = () => STORYART, UI = () => window.STORYUI, F = () => window.STORYFIGHTS, TS = 16, KEY = 'mds.quest1.v1:';
  const px = (s) => ({ x: s.x * TS + 8, y: s.y * TS + 8 });
  let H = null, S = C.fresh(), mirrored = false, talking = null, built = [], builtKey = '', extra = [];
  const read = () => { try { const q = JSON.parse(localStorage.getItem(KEY + H.owner)); return q ? C.clean(q) : C.fresh(); } catch (e) { return C.fresh(); } };
  const store = () => { try { if (mirrored && C.rank(S) < C.rank(read())) return; localStorage.setItem(KEY + H.owner, JSON.stringify(S)); } catch (e) {} };
  const guest = () => H.NET.online && H.NET.isGuest, host = () => H.NET.online && H.NET.isHost;
  // what this pirate alone remembers: how often they looked at something, what they heard, what was paid out to them
  let mine = { reads: {}, heard: 0, hello: 0, paid: {} };
  const MINE = () => KEY + H.owner + ':mine';
  const recall = () => { try { mine = { reads: {}, heard: 0, hello: 0, paid: {}, ...JSON.parse(localStorage.getItem(MINE())) }; } catch (e) {} };
  const keep = () => { try { localStorage.setItem(MINE(), JSON.stringify(mine)); } catch (e) {} };
  const read1 = (id) => { const n = mine.reads[id] || 0; mine.reads[id] = n + 1; keep(); return n; };

  function init(api) { H = api; A().load(); S = read(); recall(); settle(); H.renderQuest(); }
  function forget() { try { localStorage.removeItem(KEY + H.owner); localStorage.removeItem(MINE()); } catch (e) {} S = C.fresh(); mine = { reads: {}, heard: 0, hello: 0, paid: {} }; builtKey = ''; }

  // ---------- what happens ----------
  function emit(ev) {
    if (guest()) { H.NET.send(0, { k: 'st', q: 'ev', ev }); return; }
    const was = JSON.parse(JSON.stringify(S)); if (!C.apply(S, ev)) return;
    store(); tell(); react(was);
  }
  const tell = (to) => { if (!host()) return; const m = { k: 'st', q: 's', s: S }; if (to != null) H.NET.send(to, m); else H.NET.all(m); };
  const stepId = () => C.at(S), done = () => S.s >= C.N, got = (id) => !!S.got[id], past = (id) => C.past(S, id);
  const clue = (id) => past('clues') || got(id);
  const taken = (id) => past('recover') || (stepId() === 'recover' && got(id));

  // the record changed: what every pirate of the crew hears and sees of it
  let lastValve = null, lastClue = null, wave = 1;
  function react(was) {
    const now = performance.now(), here = H.place();
    for (const id of ['rope', 'log', 'snail']) if (!(C.past(was, 'clues') || was.got[id]) && clue(id)) { lastClue = id; H.toast(`Clue found: ${D.CLUES[id]}`); chime(); }
    if (S.miss > was.miss) { H.tone(150, .25, 'square', .05, -40); if (lastValve && now - lastValve.t < 3000) UI().overhear('', D.VALVE[lastValve.i].wrong); else H.toast('The sequence is wrong.'); if (S.miss === 2) setTimeout(() => playKnocks(.5), 700); if (S.miss >= 3 && here === 'sab-yard' && near(D.SPOTS.den, 460)) setTimeout(() => UI().overhear(D.CAST.den, D.HINT3[0][1]), 1600); }
    if (S.v3 > was.v3 && S.v3 < 3) { note(S.v3); if (lastValve && now - lastValve.t < 3000) UI().overhear('', D.VALVE[lastValve.i].turn); }
    if (!C.past(was, 'valves') && past('valves')) opened();
    for (const id of ['pin', 'frag']) if (!(C.past(was, 'recover') || was.got[id]) && taken(id)) { const T = D.ITEMS_TEXT['q1_' + id]; H.toast(`Quest item acquired: ${T.name}.`); chime(); }
    if (was.s !== S.s) { wave = 0; setTimeout(() => (wave = 1), 0); if (done()) finished(); else if (S.s > 0) { H.tone(660, .1, 'triangle', .04); H.tone(880, .14, 'triangle', .035, 0, .09); } }
    if (!was.flags.ALARM_OFF && S.flags.ALARM_OFF) { H.toast('The warning line falls silent. No reinforcements will be called.'); H.tone(220, .3, 'sine', .05, -120); }
    if (!was.flags.ANIMAL && S.flags.ANIMAL) H.toast('Glass Animal added to Explorer’s Journal collection.');
    settle(); builtKey = ''; H.renderQuest();
  }
  const chime = () => { H.tone(720, .09, 'triangle', .045); H.tone(1080, .16, 'triangle', .035, 0, .08); };
  const note = (n) => { for (let i = 0; i < n; i++) H.tone(330 + n * 90, .14, 'sine', .06, 0, i * .13); };
  function finished() { H.banner(D.QUEST.title, 'gold', 3200); H.tone(520, .2, 'triangle', .06); H.tone(660, .2, 'triangle', .055, 0, .18); H.tone(880, .5, 'triangle', .05, 0, .36); setTimeout(() => H.toast(D.QUEST.done), 3000); setTimeout(() => H.toast(`Journal entry unlocked: ${D.JOURNAL.title}.`), 6000); setTimeout(() => H.toast(`Next objective: ${D.QUEST.next}`), 9000); }
  // the hidden panel gives way
  let openedAt = null;
  function opened() {
    openedAt = performance.now(); H.tone(70, 1.4, 'sine', .12, -20); H.tone(105, 1.1, 'triangle', .06, -30, .1); H.noise(.5, .05, 500, 1.3); setTimeout(() => { H.tone(900, .05, 'square', .05); H.noise(.08, .08, 2600); }, 1300); setTimeout(() => H.toast('A concealed mechanism has unlocked.'), 1600);
    setTimeout(() => { if (H.place() === 'sab-yard' && !talking && near(D.SPOTS.den, 600)) talk('den', D.OPENED); }, 4200);
  }

  // what each pirate is given, once, for what was done while they were here (or before they could be given it)
  function settle() {
    const once = (key, when, give) => { if (!when || mine.paid[key]) return; mine.paid[key] = 1; keep(); give(); };
    const R = D.REWARD;
    for (const id of ['pin', 'frag']) once(id, taken(id), () => H.give('q1_' + id, 1));
    once('done', done(), () => { H.earn(R.pay); for (const [id, n] of R.mats) H.give(id, n); });
    once('stash', !!S.flags.FALSEBOTTOM, () => { H.earn(R.stash.pay); for (const [id, n] of R.stash.mats) H.give(id, n); });
    once('alarm', !!(S.flags.ALARM_OFF && !S.flags.ALARM_RUNG && past('boss')), () => H.earn(R.alarm));
  }

  // ---------- the crew ----------
  function message(from, m) {
    if (!H) return;
    if (m.q === 'say') { if (typeof m.text !== 'string' || typeof m.who !== 'string') return; const pl = String(m.pl || ''); if (host()) for (const c of H.crew()) if (c.id && c.id !== from && c.place === pl) H.NET.send(c.id, m); if (pl === H.place() && !talking) UI().overhear(speakerName(m.who, String(m.name || '')), m.text.slice(0, 400)); return; }
    if (host()) { const e = m.q === 'ev' && m.ev; if (e && ['do', 'valve', 'enter', 'scene', 'flag', 'won'].includes(e.t)) emit({ t: e.t, id: e.t === 'valve' ? e.id | 0 : String(e.id || '').slice(0, 24) }); return; }
    if (!guest()) return;
    if (m.q === 's') { const n = C.clean(m.s), was = S; const first = !mirrored; mirrored = true; S = n; store(); if (first) { settle(); builtKey = ''; H.renderQuest(); } else react(was); }
  }
  const joined = (id) => tell(id);
  // what I am hearing, so that a friend who stands near reads it too
  function said(who, text) { if (!H.NET.online) return; const m = { k: 'st', q: 'say', who, text, name: who === 'you' ? H.name : '', pl: H.place() }; if (host()) { for (const c of H.crew()) if (c.id && c.place === m.pl) H.NET.send(c.id, m); } else H.NET.send(0, m); }

  // ---------- talking and looking ----------
  const speakerName = (who, name) => (who === 'you' ? name || H.name : who === 'act' ? '' : D.CAST[who] || who);
  const PIC = new Map();
  function picture(who) {
    if (who === 'act' || who === 'you' || who === 'voice' || who === 'log' || who === 'paper') return null;
    if (who === 'den') return A().denPortrait();
    if (who === 'dockA' || who === 'dockB') return A().dockPortrait(who.slice(4));
    if (!PIC.has(who)) { let p = null; try { const sp = F() && F().sprite(who); if (sp) p = sp.boss ? ENFORCER_VIEW.portrait() : sp.sheet ? MOBS.portrait(sp) : BUST.paint(sp); } catch (e) { console.error(e); } PIC.set(who, p); }
    return PIC.get(who);
  }
  const speaker = (who) => ({ name: speakerName(who), picture: picture(who), square: who === 'dockA' || who === 'dockB' });
  // after = when it was heard to the end · o = { deed(word), line(i) }
  function talk(who, lines, after, o = {}) {
    const I = H.IN; talking = { who };
    UI().talk({ lines, speaker, said, hint: () => (I.device === 'pad' ? 'A · next    B · step away' : 'E or click · next    Esc · step away'), choose: (key, i, deed) => { if (deed && o.deed) o.deed(deed); return null; }, line: (i) => o.line && o.line(i), end: (finished) => { talking = null; if (finished && after) after(); } });
  }
  const flag = (id) => emit({ t: 'flag', id }), did = (id) => emit({ t: 'do', id });

  // the recording: one knock, two, three. It is heard and it is seen
  let knocks = null;
  function playKnocks(vol = 1) {
    knocks = { t0: performance.now() };
    for (const g of D.KNOCKS) for (const t of g) { H.tone(196, .09, 'square', .07 * vol, -90, t); H.tone(92, .16, 'sine', .11 * vol, -30, t); H.noise(.05, .05 * vol, 1800, t); }
  }

  function den(pr) {
    pr.stand = performance.now() + 9000;
    const st = stepId();
    if (st === 'meet') {
      const accept = { deed: (d) => { if (d === 'accept') did('den'); } };
      const heard = mine.hello; mine.hello = 1; keep();
      talk('den', heard ? [...D.AFTER.meet, ...D.OFFER] : D.FIRST, null, accept); return;
    }
    if (st === 'clues') { if (lastClue) { const L = D.AFTER[lastClue]; lastClue = null; talk('den', L); return; } talk('den', ['rope', 'log', 'snail'].some(got) ? D.AFTER.some : D.AFTER.clues); return; }
    if (st === 'report') { talk('den', mine.reads.report ? [...D.AFTER.ready, ...D.REPORT] : D.REPORT, () => did('den')); mine.reads.report = 1; keep(); return; }
    if (st === 'return') { talk('den', D.RETURN, () => did('den')); return; }
    if (st === 'valves') return talk('den', D.AFTER.valves);
    if (st === 'enter' || st === 'confront') return talk('den', D.AFTER.enter);
    if (st === 'crew' || st === 'arrive' || st === 'boss') return talk('den', D.AFTER.combat);
    if (st === 'fallen' || st === 'recover') return talk('den', got('pin') ? D.AFTER.havepin : D.AFTER.recover);
    talk('den', read1('after') % 2 ? D.AFTER.done2 : D.AFTER.done1);
  }

  const USE = {
    den,
    mooring: () => { if (!clue('rope')) talk('act', D.ROPE, () => did('rope')); else talk('act', read1('rope') ? D.ROPE3 : D.ROPE2); },
    plank: () => H.travel('q1-cabin', 'q1-gang'),
    exit: () => H.travel('sab-yard', 'q1-plank'),
    log: () => { if (!clue('log')) talk('log', D.LOG, () => did('log')); else talk('log', read1('log') ? D.LOG3 : D.LOG2); },
    desk: () => { const n = read1('desk'); if (S.flags.FALSEBOTTOM) return talk('act', D.DESK); if (!S.flags.DESK_TWICE && !n) return talk('act', D.DESK, () => flag('DESK_TWICE')); talk('act', D.FALSE1, () => { flag('FALSEBOTTOM'); chime(); }); },
    snail: () => {
      if (!clue('snail')) return talk('act', [...D.SNAIL, D.SNAIL_AFTER], () => did('snail'), { deed: (d) => { if (d === 'play') playKnocks(); }, line: (i) => { if (i === 2) { playKnocks(); mine.heard = 1; keep(); } } });
      if (!S.flags.SNAIL_PETTED) return talk('act', D.PET, () => flag('SNAIL_PETTED'));
      mine.heard = 1; keep(); playKnocks(); talk('act', D.SNAIL_REPEAT);
    },
    valve1: (pr) => valve(0, pr), valve2: (pr) => valve(1, pr), valve3: (pr) => valve(2, pr),
    hatch: () => H.travel('q1-hold', 'q1-ladder'),
    ladder: () => H.travel('sab-yard', 'q1-hatch'),
    paper: () => talk('paper', D.PAPER, () => flag('PAPER')),
    animal: () => talk('act', D.ANIMAL, () => flag('ANIMAL')),
    prints: () => talk('act', D.LOOKS.prints), frames: () => talk('act', D.LOOKS.frames), pulley: () => talk('act', D.LOOKS.pulley), passage: () => talk('act', D.LOOKS.passage), anchor: () => talk('act', D.LOOKS.anchor), beam: () => talk('act', D.LOOKS.beam),
    bell: () => talk('act', read1('bell') ? D.LOOKS.bell2 : D.LOOKS.bell),
    alarm: () => { flag('ALARM_OFF'); },
    mech: () => { if (!taken('pin') && stepId() === 'recover') return talk('act', D.LOOKS.mech, () => did('pin')); talk('act', taken('pin') ? D.LOOKS.mechDone : D.LOOKS.mech); },
    frag: () => talk('act', D.LOOKS.frag, () => did('frag')),
  };
  function valve(i, pr) {
    if (past('valves')) return UI().overhear('', D.LOCKED);
    if (i < S.v3) return note(i + 1);
    lastValve = { i, t: performance.now() }; H.noise(.06, .08, 1400); H.tone(420, .05, 'square', .04, -200);
    if (!mine.reads['valve' + i]) { mine.reads['valve' + i] = 1; keep(); H.toast(D.VALVE[i].first); }
    emit({ t: 'valve', id: i });
  }
  function use(pr) { const f = USE[pr.story.id]; if (f && !talking) f(pr); }

  // ---------- what stands where ----------
  // the mooring rope is looked at where its post stands
  const SPOT = (id) => (id === 'mooring' ? D.SPOTS.rope : D.SPOTS[id]);
  // the label a thing has just now: '' = it is only there to be seen, null = it is not there at all
  function label(id) {
    const s = SPOT(id), st = S.s, on = st > 0;
    switch (id) {
      case 'den': return 'Talk to Den';
      case 'mooring': return on ? s.label : '';
      case 'plank': return on ? s.label : '';
      case 'valve1': case 'valve2': case 'valve3': return st >= C.index('valves') ? s.label : '';
      case 'hatch': return past('valves') ? s.label : null;
      case 'animal': return S.flags.ANIMAL ? '' : s.label;
      case 'frag': return taken('frag') ? null : stepId() === 'recover' ? s.label : '';
      case 'mech': return s.label;
      case 'alarm': return S.flags.ALARM_OFF ? '' : stepId() === 'crew' ? s.label : '';
      case 'anchor': return past('boss') || ENFORCER.S.rest ? s.label : null;
      case 'beam': return past('boss') || (F() && F().broken()) ? s.label : '';
      default: return s.label || '';
    }
  }
  const IDS = ['den', 'mooring', 'plank', 'valve1', 'valve2', 'valve3', 'hatch', 'animal', 'paper', 'exit', 'log', 'desk', 'snail', 'ladder', 'prints', 'frames', 'bell', 'pulley', 'mech', 'frag', 'alarm', 'anchor', 'beam', 'passage'];
  const SCENERY = { 'sab-yard': [{ id: 'dockA', ...px(D.SPOTS.dockA) }, { id: 'dockB', ...px(D.SPOTS.dockB) }, { id: 'ship', y: D.SHIP.y - 1, x: D.SHIP.x, far: 1 }, { id: 'bench', ...px({ x: 163.9, y: 50.5 }) }], 'q1-hold': [{ id: 'cargo', ...px({ x: 14, y: 26.5 }) }] };
  function cast() {
    const here = H.place(), out = [];
    for (const q of SCENERY[here] || []) out.push({ kind: 'story', story: { id: q.id }, r: 0, x: q.x, y: q.y, far: q.far });
    for (const id of IDS) {
      const s = SPOT(id); if (!s || s.place !== here || label(id) === null) continue;
      const p = (id === 'anchor' && ENFORCER.S.rest) || px(s); out.push({ kind: 'story', story: { id }, r: 0, x: p.x, y: p.y, get label() { return label(id) || null; } });
    }
    return out;
  }
  // things that stop the feet
  const solid = () => (H.place() === 'sab-yard' ? ['den', 'dockA', 'dockB'].map((n) => ({ x: D.SPOTS[n].x * TS + 8, y: D.SPOTS[n].y * TS + 6, r: 8 })) : []);
  function place() {
    const L = H.props(), key = H.place() + ':' + S.s + ':' + S.n + ':' + wave + ':' + (F() && F().broken() ? 1 : 0) + ':' + (ENFORCER.S.rest ? 1 : 0);
    if (key === builtKey && (!built.length || L.includes(built[0]))) return;
    const old = built.find((p) => p.story.id === 'den');
    for (let i = L.length - 1; i >= 0; i--) if (L[i].story) L.splice(i, 1); built = cast(); L.push(...built); builtKey = key;
    const den2 = built.find((p) => p.story.id === 'den'); if (den2 && old) den2.stand = old.stand;
    for (let i = H.obstacles.length - 1; i >= 0; i--) if (H.obstacles[i].story) H.obstacles.splice(i, 1); extra = solid().map((o) => ({ ...o, story: 1, kind: 'decor' })); H.obstacles.push(...extra);
  }
  const near = (s, r) => H.place() === s.place && Math.hypot(H.player.x - px(s).x, H.player.y - px(s).y) < r;

  // ---------- every step of the game ----------
  let chat = null, docked = false, tokAt = 0, lensT = null, seenShip = false, sentAt = 0;
  function tick() {
    if (!H) return;
    if (mirrored && !H.NET.online) { mirrored = false; S = read(); builtKey = ''; H.renderQuest(); }
    if (H.travelling()) return;
    const here = H.place(), p = H.player, now = performance.now();
    place();
    if (here === 'sab-yard') {
      const atDock = near(D.SPOTS.den, 300);
      if (!seenShip && S.s === 0 && near(D.SPOTS.den, 330) && !talking) { seenShip = true; lensT = now; H.tone(98, 2.4, 'sine', .035); H.tone(147, 2.2, 'sine', .02, 0, .3); }
      if (atDock && now > tokAt && !talking) { tokAt = now + 4200; if (!clue('rope')) for (let i = 0; i < 3; i++) { H.tone(150, .06, 'triangle', .035, -40, i * .55); H.noise(.03, .02, 700, i * .55); } }
      // the two dockworkers: the first time somebody walks up to them, they are heard in the talk window, as Den is
      if (!docked && !talking && p.state === 'move' && S.s <= C.index('clues') && near(D.SPOTS.dockB, 130)) { docked = true; const L = D.BARKS_DOCK.map(([w, t]) => ['dock' + w, t]); talk(L[0][0], L, null, { line: (i) => { chat = L[i] ? { who: L[i][0].slice(4), until: performance.now() + 2600 } : null; } }); }
    }
    if (F()) F().tick(H, S, now, !talking, emit);
    const st = C.step(S); if (!st) return;
    if (!talking && p.state === 'move' && st.scene && st.place === here && now - sentAt > 1500) {
      const ok = !st.near || Math.hypot(p.x / TS - st.near[0], p.y / TS - st.near[1]) <= st.near[2];
      if (ok && F() && F().sceneReady(H, S, st.scene, now)) { sentAt = now; const L = st.scene === 'crew' ? D.CREW : st.scene === 'boss' ? D.BOSS : D.FALLEN; talk(st.scene === 'crew' ? 'g1' : 'boss', L, () => emit({ t: 'scene', id: st.scene })); }
    }
    if (st.go === here && now - sentAt > 800) { sentAt = now; emit({ t: 'enter', id: here }); }
  }

  // ---------- drawing ----------
  function draw(ctx, pr, now) {
    const x = Math.round(pr.x / 2) * 2, y = Math.round(pr.y / 2) * 2, id = pr.story.id, Art = A(), foot = y; // on the grid of the art pixels: between two of them a drawing smears
    switch (id) {
      case 'ship': Art.ship(ctx, now, { opened: openedAt ? now - openedAt : past('valves') ? 1e9 : null }); return;
      case 'den': {
        const p = H.player, d = Math.hypot(p.x - pr.x, p.y - pr.y), up = (talking && talking.who === 'den') || (pr.stand || 0) > now || d < 62;
        Art.den(ctx, x, foot, !up, false, now); return;
      }
      case 'dockA': case 'dockB': { const who = id.slice(4); return Art.dockworker(ctx, who, x, foot, !!chat && chat.who === who && chat.until > now, now); }
      case 'bench': return Art.bench(ctx, x, y, stepId() === 'return' || done());
      case 'mooring': return Art.mooring(ctx, x, y, now);
      case 'plank': return Art.gangplank(ctx, x);
      case 'valve1': case 'valve2': case 'valve3': { const i = +id[5] - 1; return Art.valve(ctx, x, D.SHIP.y + 8, i + 1, past('valves') || i < S.v3, now); }
      case 'hatch': return Art.hatch(ctx, x, y, openedAt ? now - openedAt : 1e9, now);
      case 'animal': return Art.animal(ctx, x, y, now, !S.flags.ANIMAL);
      case 'paper': return Art.crate(ctx, x, y);
      case 'log': return Art.logbook(ctx, x, y - 22);
      case 'snail': return Art.snail(ctx, x, y - 16, now, (talking && talking.who === 'act' && near(D.SPOTS.snail, 60)) || (knocks && now - knocks.t0 < 4600), knocks && now - knocks.t0 < 4600);
      case 'bell': return Art.bell(ctx, x, y - 4, false);
      case 'mech': return Art.mech(ctx, x, y, !taken('pin'), now);
      case 'frag': return Art.frag(ctx, x, y - 4);
      case 'alarm': return Art.alarm(ctx, x, y, S.flags.ALARM_OFF ? 2 : (F() && F().pulsing(now)) ? 1 : 0, now);
      case 'anchor': return ENFORCER_VIEW.fallen(ctx, x, y);
      case 'beam': return Art.beam(ctx, x, y, past('boss') || !!(F() && F().broken()));
      case 'cargo': { const k = past('boss') ? 1 : F() ? F().slide(now) : 0; Art.cargo(ctx, x - k * 30, y + k * 54); Art.cargo(ctx, x + 30 - k * 12, y + 4 + k * 40); Art.cargo(ctx, x + 14 - k * 22, y - 22 + k * 62); return; }
    }
  }
  // over the world: the recording's knocks, and whatever the fight shows
  function screen(ctx, VW, VH, now) {
    if (!H) return;
    if (F()) F().screen(ctx, H, VW, VH, now);
    if (knocks) {
      const t = (now - knocks.t0) / 1000; if (t > 5.6) { knocks = null; return; }
      const W = 196, X = Math.round(VW / 4 - W / 4) * 2, Y = 44;
      ctx.fillStyle = '#16101a'; ctx.fillRect(X - 4, Y - 4, W + 8, 36); ctx.fillStyle = '#4a2a26'; ctx.fillRect(X - 2, Y - 2, W + 4, 32); ctx.fillStyle = '#2a1a1e'; ctx.fillRect(X, Y, W, 28);
      let i = 0, x = X + 14;
      for (const g of D.KNOCKS) { for (const k of g) { const on = t >= k, hit = on && t - k < .28; ctx.fillStyle = on ? '#f4cc64' : '#6a5460'; ctx.fillRect(x, Y + 8, 12, 12); ctx.fillStyle = on ? '#fff4c8' : '#806a74'; ctx.fillRect(x, Y + 8, 12, 2); if (hit) { ctx.fillStyle = 'rgba(255,244,200,.8)'; const r = 2 + Math.round((t - k) * 20) * 2; ctx.fillRect(x - r, Y + 13, 2, 2); ctx.fillRect(x + 10 + r, Y + 13, 2, 2); ctx.fillRect(x + 5, Y + 8 - r, 2, 2); ctx.fillRect(x + 5, Y + 18 + r, 2, 2); } x += 18; i++; } x += 22; if (g !== D.KNOCKS[2]) { ctx.fillStyle = '#806a74'; ctx.fillRect(x - 17, Y + 6, 2, 16); } }
    }
  }
  // the first sight of the ship: the eye is led toward her for a moment, without taking the controls away
  function lens(x, y) {
    if (lensT == null) return null; const t = (performance.now() - lensT) / 1000; if (t > 3.4 || H.place() !== 'sab-yard') { lensT = null; return null; }
    const k = Math.min(1, t, (3.4 - t) / 1), e = k * k * (3 - 2 * k); return [x + (D.SHIP.x - x) * e, y + (D.SHIP.y - 90 - y) * e];
  }

  // ---------- the journal ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function goals() {
    switch (stepId()) {
      case 'meet': return [['Speak to Den.']];
      case 'clues': return [['Examine the damaged mooring rope.', got('rope')], ['Search the captain’s cabin.', got('log')], ['Inspect the damaged Den Den Mushi.', got('snail')]];
      case 'report': return [['Report your findings to Den.']];
      case 'valves': return [[S.v3 || S.miss ? 'Activate the valves in the order of the recording.' : 'Find the three pressure valves.']];
      case 'enter': return [['Enter the concealed compartment.']];
      case 'confront': return [['Look for the signal mechanism.']];
      case 'crew': return [['Defeat the salvage crew.']];
      case 'arrive': case 'boss': case 'fallen': return [['Defeat the Salvage Enforcer.']];
      case 'recover': return [['Recover the three-groove signal pin.', got('pin')], ['Recover the water-stained route fragment.', got('frag')]];
      case 'return': return [['Return to Den.']];
    }
    return [[D.QUEST.next]];
  }
  // one line for the corner of the screen; null when there is nothing to tell here
  function line() {
    if (!H) return null; if (S.s === 0 && H.place() !== 'sab-yard') return null;
    const open = goals().filter((g) => !g[1]); return { title: done() ? 'Next objective' : D.QUEST.title, text: (open[0] || goals()[0])[0] };
  }
  function journal() {
    if (!H || (S.s === 0 && !mine.hello)) return '';
    const small = (t, c = 'var(--dim)') => `<div style="font-size:16px;padding:2px 0 2px 14px;color:${c}">${esc(t)}</div>`, row = (text, ok) => `<div style="font-size:18px;padding:2px 0 2px 14px;color:${ok ? 'var(--good)' : 'var(--txt)'}">${ok ? '◆' : '◇'} ${esc(text)}</div>`;
    let h = `<p style="font-size:22px;margin:4px 0 2px;color:var(--gold)">${esc(D.QUEST.title)}</p><p style="font-size:16px;margin:2px 0 6px">${esc(D.QUEST.desc)}</p>`;
    if (done()) h += `<p style="font-size:18px;margin:4px 0;color:var(--good)">${esc(D.QUEST.done)}</p>` + row(D.QUEST.next, false) + `<p style="font-size:19px;margin:10px 0 2px;color:var(--gold)">${esc(D.JOURNAL.title)}</p>` + D.JOURNAL.text.map((t) => small(t, 'var(--txt)')).join('');
    else h += goals().map((g) => row(g[0], g[1])).join('');
    const clues = ['rope', 'log', 'snail'].filter(clue); if (clues.length && !done()) h += `<p style="font-size:18px;margin:10px 0 2px">Clues</p>` + clues.map((id) => small(D.CLUES[id])).join('');
    if (clue('snail') || mine.heard) h += small('The recording: ● · ● ● · ● ● ●  (one knock, two knocks, three). Voice: “Keep the bell silent. They are listening.”');
    if (S.flags.ALARM_OFF) h += small('You stopped the salvage crew from signalling the tunnel.');
    if (S.flags.ANIMAL) h += `<p style="font-size:18px;margin:10px 0 2px">Glass Animal</p>` + small('A tiny glass creature recovered beneath the dock. It has no maker’s mark. Someone must have dropped it while the shipyard was busy.');
    return h;
  }

  return { get host() { return H; }, init, forget, tick, use, draw, screen, lens, message, joined, journal, line, emit, picture, playKnocks, get frozen() { return false; }, skip() {}, get state() { return S; }, set state(v) { S = C.clean(v); builtKey = ''; openedAt = null; if (H) { store(); settle(); H.renderQuest(); } }, get talking() { return talking; }, get built() { return built; }, get mine() { return mine; }, goals };
})();

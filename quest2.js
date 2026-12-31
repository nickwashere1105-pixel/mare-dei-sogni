// Quest 02 in the game: who stands where, what can be looked at, the talks, the puzzles, the journal, the rewards, the save and the crew.
// The words are in quest2-data.js, the rules in quest2-core.js, the rooms in quest2-places.js and quest2-under.js, the enemies in quest2-fights.js, the boss in hakuba.js. It works the way story.js does.
// In a room the host keeps the record: a friend sends what they did ({ k: 'st2', q: 'ev' }), the host runs it through the rules and sends the record to everybody ({ q: 's' }).
// Its props carry `story2`, not `story`: quest 1 clears away everything marked `story` when it lays out its own.
'use strict';
window.QUEST2 = (() => {
  const D = QUEST2_DATA, C = QUEST2CORE, UI = () => window.STORYUI, TS = 16, KEY = 'mds.quest2.v1:';
  // where everything is, in tiles. The witnesses are in the Waterside, the theatre is in the lawless groves
  const SPOTS = {
    cav: { place: 'sab-town', x: 72.5, y: 54.5 }, cavTheatre: { place: 'sab-auction', x: 93, y: 75 },
    poster: { place: 'sab-town', x: 68, y: 51.5 }, feather: { place: 'sab-town', x: 75, y: 55.8 }, lamp: { place: 'sab-town', x: 82.5, y: 53.5 }, stall: { place: 'sab-town', x: 66, y: 55 },
    fountain: { place: 'sab-town', x: 79, y: 55.2 }, roof: { place: 'sab-town', x: 48.6, y: 86.8 }, diner: { place: 'sab-town', x: 117.2, y: 93.6 },
    glass1: { place: 'sab-auction', x: 85.5, y: 74.5 }, glass2: { place: 'sab-auction', x: 103, y: 74 }, glass3: { place: 'sab-auction', x: 109.5, y: 68 },
    lock: { place: 'sab-auction', x: 96.5, y: 72.4 },
    // inside the theatre
    cavInside: { place: 'q2-theatre', x: 26, y: 13.4 }, exit: { place: 'q2-theatre', x: 19.5, y: 23.4 },
    schedule: { place: 'q2-theatre', x: 7, y: 6.6 }, propmirror: { place: 'q2-theatre', x: 11.5, y: 8 }, recording: { place: 'q2-theatre', x: 29, y: 7.6 }, mirror: { place: 'q2-theatre', x: 33.5, y: 6.4 },
    plate0: { place: 'q2-theatre', x: 17, y: 9 }, plate1: { place: 'q2-theatre', x: 19.5, y: 9 }, plate2: { place: 'q2-theatre', x: 22, y: 9 }, balcony: { place: 'q2-theatre', x: 4.5, y: 8 },
    // beneath: the broken lift, the mirror room, the pressure chamber, the Mirror Gallery, the counterweights, the costume room
    ladder: { place: 'q2-house', x: 6, y: 19.6 }, lift: { place: 'q2-house', x: 3, y: 20.4 }, oddmirror: { place: 'q2-house', x: 4, y: 8 }, slate: { place: 'q2-house', x: 25, y: 13 },
    sketch: { place: 'q2-house', x: 39.5, y: 6.6 }, m0: { place: 'q2-house', x: 42.5, y: 8 }, m1: { place: 'q2-house', x: 46, y: 8 }, m2: { place: 'q2-house', x: 49.5, y: 8 },
    jam: { place: 'q2-house', x: 39, y: 22 }, one: { place: 'q2-house', x: 43, y: 22 }, two: { place: 'q2-house', x: 47, y: 22 }, three: { place: 'q2-house', x: 51, y: 22 }, costume: { place: 'q2-house', x: 23, y: 22.4 }, stairs: { place: 'q2-house', x: 51.5, y: 26.5 },
    // the Rootstage
    climb: { place: 'q2-root', x: 3, y: 8 }, drop: { place: 'q2-root', x: 45.5, y: 25.2 }, dressing: { place: 'q2-root', x: 55, y: 20.4 }, coat: { place: 'q2-root', x: 61, y: 20.4 }, chair: { place: 'q2-root', x: 54, y: 24 },
    lever: { place: 'q2-root', x: 33.5, y: 30.8 }, pin: { place: 'q2-root', x: 27, y: 32 }, counterweight: { place: 'q2-root', x: 35, y: 32 }, striker: { place: 'q2-root', x: 45, y: 32 }, bellsign: { place: 'q2-root', x: 40, y: 30.4 }, rdoor: { place: 'q2-root', x: 37, y: 38.4 }, snail: { place: 'q2-root', x: 8, y: 29.4 },
    // the Rehearsal Floor
    recorder: { place: 'q2-floor', x: 22, y: 9.6 }, measure: { place: 'q2-floor', x: 22, y: 18 }, leave: { place: 'q2-floor', x: 21.5, y: 30.4 }, up: { place: 'q2-floor', x: 8, y: 8.8 },
  };
  // Cavendish walks ahead: where he waits at each step, in each place
  const COMPANY = {
    'q2-house': { operators: [10, 21], gallery: [40.5, 12], weights: [38.5, 26], rootstage: [49, 26] },
    'q2-root': { rootstage: [28.5, 13], bell: [31.5, 35], rehearsal: [40.5, 36] },
    'q2-floor': { rehearsal: [18, 12], after: [22, 15], plate: [25, 16], farewell: [25, 16] },
  };
  // the gates: tiles they close, and what opens them
  const GATES = [
    { place: 'q2-house', x0: 35, y0: 10, x1: 35, y1: 12, open: () => past('operators') }, { place: 'q2-house', x0: 44, y0: 17, x1: 46, y1: 17, open: () => past('gallery') }, { place: 'q2-house', x0: 15, y0: 23, x1: 15, y1: 25, open: () => past('weights') },
    { place: 'q2-root', x0: 30, y0: 17, x1: 32, y1: 17, open: () => !!S.flags.SHORTCUT_GATE }, { place: 'q2-root', x0: 36, y0: 39, x1: 38, y1: 39, open: () => past('bell') },
  ];
  // words of the game itself for the things by the fountain (the script only names them)
  const LOOKS = {
    poster: [['act', 'A wanted poster, torn across. What is left shows white hair, a long blade and half of a smile.']],
    feather: [['act', 'A white feather, cut cleanly in two. Both halves lie where they fell.']],
    lamp: [['act', 'Three notches in the lamp post, evenly spaced. The metal inside them is still bright.']],
    stall: [['act', 'A mirror seller’s stall, shuttered. A card says: closed until the gentleman stops visiting.']],
  };
  // the witnesses look like anybody else in the street: townsfolk, built the same way as the game's own
  const townsfolk = (gender, body, age, skin, hair, hairColor, clothes, clothHex, pantsHex, acc = 'none') => ({ gender, body, age, race: 'human', style: 'bare', weapon: 'unarmed', look: { skin, hair, hairColor, eye: 1, face: 'soft', scar: 'none', tattoo: 'none', beard: 'none', clothes, clothColor: 0, clothHex, trimHex: '#fff3d8', pantsHex, acc } });
  const FOLKS = { fountain: townsfolk('fem', 'slim', 'young', 1, 'ponytail', 5, 'tunic', '#6fb7e0', '#e6dcc8'), roof: townsfolk('fem', 'avg', 'seasoned', 3, 'bun', 2, 'shirt', '#c79be0', '#8a6a9a', 'headband'), diner: townsfolk('masc', 'broad', 'adult', 2, 'short', 1, 'vest', '#f2e6cf', '#4a4a6a') };
  // Cavendish in the world is built like a pirate (the same head, body and arms, dressed piece by piece), then made a quarter bigger, as Den is. His pieces are no items: nobody can wear them
  Object.assign(WEAR.LOOKS, {
    q2_cavhat: { id: 'q2_cavhat', slot: 'head', cut: 'plumed', c: '#26222e', band: '#c89a38', plume: ['#8fc4ee', '#e4f4ff', '#5a8ac0'], flat: 1 },
    q2_cavcoat: { id: 'q2_cavcoat', slot: 'acc', at: 'coat', coat: 1, cut: 'coat', c: '#eeeaf2', sleeve: 99, under: '#f0c9a0', trim: '#6a3a9a', cuff: '#6a3a9a', tail: .96, sash: '#a8243a' },
    q2_cavlegs: { id: 'q2_cavlegs', slot: 'legs', pants: '#2a2c56', hem: 1, boot: '#5a3424', cuff: '#8a5634', top: .6, sole: '#2a1810' },
  });
  const CAV = { gender: 'masc', body: 'slim', age: 'adult', race: 'human', style: 'bare', weapon: 'katana', look: { skin: 1, hair: 'wavy', hairColor: 5, eye: 3, face: 'soft', scar: 'none', tattoo: 'none', beard: 'none', clothes: 'vest', clothColor: 0, acc: 'none', wear: ['wado', null, null, 'q2_cavhat', null, 'q2_cavlegs', 'q2_cavcoat', null] } };
  const MODEL = new Map();
  // one art pixel for every two of the pirate's picture, then a row or a column doubled here and there: a quarter bigger on the same pixel grid
  function model(dir, breath) {
    const key = dir * 2 + breath; let m = MODEL.get(key); if (m) return m;
    const full = document.createElement('canvas'); full.width = 160; full.height = 150; const f = full.getContext('2d', { willReadFrequently: true });
    PX.place(f, PX.paint(CAV, { dir, pose: 'idle', t: breath * .9 }), { x: 56, y: 47 });
    const d = f.getImageData(0, 0, 160, 150).data, at = (x, y) => (y * 2 * 160 + x * 2) * 4;
    let x0 = 80, y0 = 75, x1 = 0, y1 = 0;
    for (let y = 0; y < 75; y++) for (let x = 0; x < 80; x++) if (d[at(x, y) + 3] > 128) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const w = x1 - x0 + 1, h = y1 - y0 + 1, grow = (n, dbl) => { const out = []; for (let i = 0; i < n; i++) { out.push(i); if (dbl.includes(i)) out.push(i); } return out; };
    const W = Math.round(w * .25), Hn = Math.round(h * .25), spread = (n, k) => Array.from({ length: k }, (_, i) => Math.floor((i + .5) * n / k));
    const cols = grow(w, spread(w, W)), rows = grow(h, spread(h, Hn));
    const c = document.createElement('canvas'); c.width = cols.length * 2; c.height = rows.length * 2; const g = c.getContext('2d');
    rows.forEach((sy, y) => cols.forEach((sx, x) => { const k = at(x0 + sx, y0 + sy); if (d[k + 3] > 128) { g.fillStyle = `rgb(${d[k]},${d[k + 1]},${d[k + 2]})`; g.fillRect(x * 2, y * 2, 2, 2); } }));
    // the middle of the pirate (x = 80 of the big picture) stays the middle
    const mx = cols.findIndex((v) => x0 + v >= 40);
    MODEL.set(key, (m = { c, ax: (mx < 0 ? cols.length / 2 : mx) * 2 })); return m;
  }
  const px = (s) => ({ x: s.x * TS + 8, y: s.y * TS + 8 });
  let H = null, S = C.fresh(), mirrored = false, talking = null, built = [], builtKey = '';
  const read = () => { try { const q = JSON.parse(localStorage.getItem(KEY + H.owner)); return q ? C.clean(q) : C.fresh(); } catch (e) { return C.fresh(); } };
  const store = () => { try { if (mirrored && C.rank(S) < C.rank(read())) return; localStorage.setItem(KEY + H.owner, JSON.stringify(S)); } catch (e) {} };
  const guest = () => H.NET.online && H.NET.isGuest, host = () => H.NET.online && H.NET.isHost;
  let sentAt = 0, greeted = false, pending = null, on = -1, openedAt = 0, heard = {};
  // what this pirate alone was given and has seen
  let mine = { paid: {}, seen: {} };
  const MINE = () => KEY + H.owner + ':mine';
  const recall = () => { try { mine = { paid: {}, seen: {}, ...JSON.parse(localStorage.getItem(MINE())) }; } catch (e) {} };
  const keep = () => { try { localStorage.setItem(MINE(), JSON.stringify(mine)); } catch (e) {} };
  // rewards: once for each pirate, for what was done while they were here (or before they could be given it)
  function settle() {
    const once = (key, when, give) => { if (!when || mine.paid[key]) return; mine.paid[key] = 1; keep(); give(); };
    once('sword', !!S.flags.SWORDMASTER, () => H.give('steelplate', 3));
    once('plate', past('plate'), () => H.give('q2_plate', 1));
    once('pay', S.s >= C.N, () => { H.earn(2500); H.give('steelplate', 2); H.give('leather', 3); });
  }
  let face = null;
  const cavFace = () => { if (!face) { face = new Image(); face.src = 'art/quest2/cavendish.png'; } return face; };

  function init(api) { H = api; cavFace(); S = read(); recall(); settle(); H.renderQuest(); }
  function forget() { try { localStorage.removeItem(KEY + H.owner); localStorage.removeItem(MINE()); } catch (e) {} S = C.fresh(); mine = { paid: {}, seen: {} }; heard = {}; builtKey = ''; greeted = false; pending = null; }
  // the first quest is finished: nothing of this one is in the world before that
  const open = () => !!window.STORY && STORY.state.s >= STORYCORE.N;
  const stepId = () => C.at(S), past = (id) => S.s > D.STEPS.findIndex((s) => s.id === id), got = (id) => !!S.got[id];
  const seen = (id) => past('witnesses') || got(id);

  // ---------- what happens ----------
  function emit(ev) {
    if (guest()) { H.NET.send(0, { k: 'st2', q: 'ev', ev }); return; }
    if (ev.t === 'turn') ev.at = performance.now() / 1000; // one clock for the plates: the host's
    const was = JSON.parse(JSON.stringify(S)); if (!C.apply(S, ev)) return;
    store(); tell(); react(was);
  }
  const tell = (to) => { if (!host()) return; const m = { k: 'st2', q: 's', s: S }; if (to != null) H.NET.send(to, m); else H.NET.all(m); };
  const chime = () => { H.tone(720, .09, 'triangle', .045); H.tone(1080, .16, 'triangle', .035, 0, .08); };
  function react(was) {
    for (const id of ['fountain', 'roof', 'diner']) if (stepId() !== 'meet' && !was.got[id] && D.STEPS[was.s] && was.s <= 1 && seen(id) && (got(id) || was.s !== S.s)) { H.toast(`Clue noted: ${D.WITNESS[id].note}`); chime(); }
    if (S.miss > was.miss && stepId() === 'plates') { H.tone(150, .25, 'square', .05, -40); H.toast(S.miss === 2 ? 'Listen to the knocks: one alone, a wait, then the last two close together.' : 'The plates rise again.'); if (S.miss >= 2) knock([0, 1.3, 1.65]); if (S.miss === 4 && H.place() === 'q2-theatre') UI().overhear(D.CAST.cav, D.PLATE_HINT[0][1]); }
    if (stepId() === 'plates' && S.k > was.k) knock([0]);
    if (C.at(was) === 'stage' && stepId() === 'backstage') pending = D.CLICK;
    if (C.at(was) === 'plates' && stepId() === 'descend') { openedAt = performance.now(); knock([0, .2, .4]); H.tone(70, 1.4, 'sine', .12, -20); H.noise(.5, .05, 500, 1.3); H.toast('The trapdoor gives way.'); }
    if (was.s === 0 && S.s > 0) H.banner(D.QUEST.title, 'gold', 3200);
    else if (was.s !== S.s) { H.tone(660, .1, 'triangle', .04); H.tone(880, .14, 'triangle', .035, 0, .09); }
    if (S.s === was.s && S.n !== was.n && stepId() === 'gallery') { H.noise(.12, .05, 1600); H.tone(240, .12, 'triangle', .04, 80); }
    if (stepId() === 'weights' && S.k > was.k) { H.noise(.4, .12, 240); H.tone(80, .5, 'sine', .1, -30); }
    if (stepId() === 'weights' && S.miss > was.miss) { H.tone(150, .25, 'square', .05, -40); H.toast('The weights rise again.'); }
    if (C.at(was) === 'gallery' && stepId() === 'weights') { H.noise(.8, .1, 400); H.toast('A passage opens in the glass.'); }
    if (C.at(was) === 'weights' && past('weights')) { H.noise(1, .12, 260); H.tone(60, 1, 'sine', .12, -20); H.toast('The counterweights settle. Something heavy slides open, and a gate by the lift with it.'); }
    if (stepId() === 'bell' && S.k > was.k) { H.tone(520 + S.k * 90, .5, 'triangle', .06); }
    if (stepId() === 'bell' && S.miss > was.miss) { H.tone(150, .25, 'square', .05, -40); H.toast('Nothing moves. Start again at the pin.'); }
    if (C.at(was) === 'bell' && stepId() === 'rehearsal') { for (const t of [0, .5, 1]) { H.tone(392, 1.2, 'triangle', .09, -6, t); H.tone(262, 1.4, 'sine', .08, -4, t); } pending = D.BELL; }
    if (!was.flags.SHORTCUT_GATE && S.flags.SHORTCUT_GATE) { H.noise(.6, .1, 300); H.toast('A gate opens on the stair back to the hall.'); }
    if (!was.flags.SWORDMASTER && S.flags.SWORDMASTER) H.banner('Masked Swordmaster defeated', 'gold', 2600);
    settle(); builtKey = ''; H.renderQuest();
  }

  // ---------- the crew ----------
  function message(from, m) {
    if (!H) return;
    if (m.q === 'say') { if (typeof m.text !== 'string' || typeof m.who !== 'string') return; const pl = String(m.pl || ''); if (host()) for (const c of H.crew()) if (c.id && c.id !== from && c.place === pl) H.NET.send(c.id, m); if (pl === H.place() && !talking) UI().overhear(speakerName(m.who, String(m.name || '')), m.text.slice(0, 400)); return; }
    if (host()) { const e = m.q === 'ev' && m.ev; if (e && e.t === 'do') emit({ t: 'do', id: String(e.id || '').slice(0, 24) }); else if (e && e.t === 'turn') emit({ t: 'turn', id: typeof e.id === 'number' ? e.id | 0 : String(e.id || '').slice(0, 16) }); else if (e && ['enter', 'scene', 'won', 'flag'].includes(e.t)) emit({ t: e.t, id: String(e.id || '').slice(0, 24) }); return; }
    if (guest() && m.q === 's') { const n = C.clean(m.s), was = S; const first = !mirrored; mirrored = true; S = n; store(); if (first) { builtKey = ''; settle(); H.renderQuest(); } else react(was); }
  }
  const joined = (id) => tell(id);
  function said(who, text) { if (!H.NET.online) return; const m = { k: 'st2', q: 'say', who, text, name: who === 'you' ? H.name : '', pl: H.place() }; if (host()) { for (const c of H.crew()) if (c.id && c.place === m.pl) H.NET.send(c.id, m); } else H.NET.send(0, m); }

  // ---------- talking and looking ----------
  const speakerName = (who, name) => (who === 'you' ? name || H.name : who === 'act' ? '' : D.CAST[who] || who);
  const FACES = {};
  // a small picture of a person for the square beside the box: their standing frame
  function picture(who) {
    if (who === 'cav') return cavFace();
    if (!FOLKS[who]) return null; // the two who only whisper are not seen
    if (!FACES[who]) FACES[who] = BUST.paint(FOLKS[who]);
    return FACES[who];
  }
  const speaker = (who) => ({ name: speakerName(who), picture: picture(who), square: who !== 'cav' });
  function talk(who, lines, after) {
    const I = H.IN; talking = { who };
    UI().talk({ lines, speaker, said, hint: () => (I.device === 'pad' ? 'A · next    B · step away' : 'E or click · next    Esc · step away'), choose: () => null, end: (finished) => { talking = null; if (finished && after) after(); } });
  }
  const did = (id) => emit({ t: 'do', id });
  // a knock on wood, at each of these seconds
  const knock = (times) => { for (const t of times) { H.tone(196, .09, 'square', .06, -90, t); H.tone(92, .16, 'sine', .1, -30, t); H.noise(.05, .045, 1800, t); } };

  const flag = (id) => emit({ t: 'flag', id }), say = (lines, after) => talk('act', lines, after);
  const BELOW = {
    operators: [['cav', 'Stay close. Somebody down here has been counting.']], gallery: D.GALLERY, weights: D.WEIGHTS,
    rootstage: [['cav', 'Roots above, black water below. Whoever built this did not expect guests.']],
    bell: [['cav', 'A pin, a weight and a striker. In that order, I would wager.']],
    rehearsal: [['cav', 'Behind that door. I can feel it.']],
  };
  function cav() {
    const st = stepId(), under = H.place() === 'q2-house' || H.place() === 'q2-root' || H.place() === 'q2-floor';
    if (under) { if (st === 'farewell') return talk('cav', D.FAREWELL, () => did('cav')); if (st === 'after') return; return talk('cav', BELOW[st] || [['cav', 'Lead on.']]); }
    if (st === 'meet') return talk('cav', D.MEET, () => did('cav'));
    if (st === 'witnesses') return talk('cav', [D.MEET_AGAIN || ['cav', 'Three witnesses. Find them. I shall wait here and suffer beautifully.']]);
    if (st === 'theatre') return talk('cav', D.THEATRE, () => did('cav'));
    if (st === 'plates') return talk('cav', D.PLATE_HINT);
    if (H.place() === 'q2-theatre') return talk('cav', D.ENTER);
    talk('cav', [['cav', 'The theatre. Its reflections, and then its door.']]);
  }
  const witness = (id) => () => {
    if (stepId() === 'meet') return talk(id, [[id, 'Not now. Not while he is over there.']]);
    talk(id, D.WITNESS[id].say, () => did(id));
  };
  const USE = {
    cav,
    fountain: witness('fountain'), roof: witness('roof'), diner: witness('diner'),
    poster: () => talk('act', LOOKS.poster), feather: () => talk('act', LOOKS.feather), lamp: () => talk('act', LOOKS.lamp), stall: () => talk('act', LOOKS.stall),
    glass1: () => talk('cav', D.GLASS.glass1, () => did('glass1')), glass2: () => talk('cav', D.GLASS.glass2, () => did('glass2')), glass3: () => talk('cav', D.GLASS.glass3, () => did('glass3')),
    exit: () => H.travel('sab-auction', 'q2-front'),
    schedule: () => talk('act', D.STAGE.schedule, () => did('schedule')), propmirror: () => talk('act', D.STAGE.propmirror, () => did('propmirror')),
    recording: () => { knock([0, .35, .7]); talk('act', D.STAGE.recording, () => did('recording')); },
    mirror: () => (stepId() === 'backstage' ? talk('cav', D.MIRROR, () => did('mirror')) : talk('act', [['act', 'A tall mirror. Its frame stands a hand’s width off the wall.']])),
    lock: () => { if (past('lock')) return H.travel('q2-theatre', 'q2-back'); if (!H.has('q1_pin')) return talk('act', [['act', 'A lock with three grooves. Something with three grooves would fit it.']]); talk('act', D.LOCK, () => did('lock')); },
    plate1: () => { if (past('plates')) H.travel('q2-house', 'q2-ladder'); }, balcony: () => say(D.SIDE.balcony, () => flag('BALCONY')),
    // beneath
    ladder: () => H.travel('q2-theatre', 'q2-trap'), lift: () => say([['act', 'A wanted poster, pinned where nobody would look.'], ['act', D.SIDE.poster]], () => flag('POSTER')),
    oddmirror: () => say(D.SIDE.rooms, () => flag('ROOM_MIRROR')), slate: () => say(D.SLATE.say, () => flag('SLATE')),
    sketch: () => say([['act', 'A sketch on the wall, in chalk: three mirrors in a row. The first lies flat, the second stands upright, the third leans like a falling door.']]),
    m0: () => emit({ t: 'turn', id: 0 }), m1: () => emit({ t: 'turn', id: 1 }), m2: () => emit({ t: 'turn', id: 2 }),
    jam: () => emit({ t: 'turn', id: 'jam' }), one: () => emit({ t: 'turn', id: 'one' }), two: () => emit({ t: 'turn', id: 'two' }), three: () => emit({ t: 'turn', id: 'three' }),
    costume: () => say(D.COSTUME, () => flag('COSTUME')), stairs: () => H.travel('q2-root', 'q2-climb'),
    climb: () => H.travel('q2-house', 'q2-stairs'), drop: () => { const p = H.player, q = px({ x: 45.5, y: 31.5 }); p.x = q.x; p.y = q.y; p.vx = p.vy = 0; p.safe = null; H.noise(.3, .12, 200); H.tone(90, .3, 'sine', .1, -40); },
    dressing: () => say(D.DRESSING, () => flag('DRESSING')), coat: () => talk('cav', D.COAT, () => flag('COAT')), chair: () => say(D.SIDE.rooms, () => flag('ROOM_CHAIR')), snail: () => say(D.SIDE.rooms, () => flag('ROOM_SNAIL')),
    lever: () => flag('SHORTCUT_GATE'), pin: () => emit({ t: 'turn', id: 'pin' }), counterweight: () => emit({ t: 'turn', id: 'counterweight' }), striker: () => emit({ t: 'turn', id: 'striker' }),
    bellsign: () => say([['act', 'Scratched under the bell: a pin, then a weight, then a hammer.']]), rdoor: () => H.travel('q2-floor', 'q2-leave'),
    recorder: () => { knock([0, .5, 1]); talk('act', D.REHEARSAL, () => emit({ t: 'scene', id: 'rehearsal' })); },
    measure: () => say(D.MEASURE.say, () => did('measure')), leave: () => H.travel('q2-root', 'q2-stage'), up: () => H.travel('q2-theatre', 'q2-trap'),
    den: () => say(D.DEN_AFTER, () => flag('DEN_AFTER')),
  };
  function use(pr) { const f = USE[pr.story2]; if (f && !talking) f(pr); }

  // ---------- what stands where ----------
  // label: what the button says · '' = only there to be seen · null = not there
  function label(id) {
    const st = stepId(), met = S.s > 0;
    switch (id) {
      case 'cav': return ['meet', 'witnesses'].includes(st) ? 'Talk to Cavendish' : st === 'theatre' ? 'Talk to Cavendish' : null;
      case 'cavTheatre': return ['reflections', 'lock'].includes(st) ? 'Talk to Cavendish' : null;
      case 'fountain': case 'roof': case 'diner': return !met ? '' : 'Talk to the witness';
      case 'poster': case 'feather': case 'lamp': case 'stall': return 'Look';
      case 'glass1': case 'glass2': case 'glass3': return st === 'reflections' && D.STEPS[S.s].order[S.k] === id ? 'Look into the glass' : '';
      case 'lock': return st === 'lock' ? 'Fit the signal pin' : past('lock') ? 'Enter the theatre' : null;
      case 'cavInside': return past('lock') && !past('plates') ? 'Talk to Cavendish' : null;
      case 'exit': return 'Leave the theatre';
      case 'schedule': case 'propmirror': case 'recording': return st === 'stage' && !got(id) ? (id === 'recording' ? 'Listen to the Den Den Mushi' : 'Look') : '';
      case 'mirror': return st === 'backstage' ? 'Look behind the mirror' : '';
      case 'plate1': return past('plates') ? 'Climb down' : '';
      case 'plate0': case 'plate2': return '';
      case 'balcony': return past('lock') && !S.flags.BALCONY ? 'Look behind the curtain' : null;
      case 'ladder': return 'Climb back up';
      case 'lift': return S.flags.POSTER ? null : 'Look';
      case 'oddmirror': return S.flags.ROOM_MIRROR ? '' : 'Look';
      case 'slate': return past('operators') && !S.flags.SLATE ? 'Pick up the slate' : null;
      case 'sketch': return 'Look at the chalk';
      case 'm0': case 'm1': case 'm2': return st === 'gallery' ? 'Turn the mirror' : '';
      case 'jam': return st === 'weights' && S.k === 0 ? 'Free the jammed weight' : st === 'weights' ? '' : past('weights') ? '' : 'Look at the weight';
      case 'one': case 'two': case 'three': return st === 'weights' && D.PUZZLES.weights.order.indexOf(id) >= S.k ? 'Let this weight down' : '';
      case 'costume': return 'Look';
      case 'stairs': return past('weights') ? 'Go down the stairs' : '';
      case 'climb': return 'Climb back up';
      case 'drop': return 'Drop down';
      case 'dressing': case 'coat': return 'Look';
      case 'chair': case 'snail': return 'Look';
      case 'lever': return S.flags.SHORTCUT_GATE ? '' : 'Pull the lever';
      case 'pin': case 'counterweight': case 'striker': return st === 'bell' ? { pin: 'Set the pin', counterweight: 'Drop the counterweight', striker: 'Swing the striker' }[id] : '';
      case 'bellsign': return 'Look';
      case 'rdoor': return past('bell') ? 'Enter the rehearsal room' : null;
      case 'recorder': return st === 'rehearsal' ? 'Play the recording' : '';
      case 'measure': return st === 'plate' ? 'Look at the plate' : null;
      case 'leave': return st === 'hakuba' ? null : 'Leave';
      case 'up': return st === 'hakuba' || !past('after') ? null : 'Climb back up';
      case 'den': return H.has('q2_plate') && !S.flags.DEN_AFTER && S.s >= C.N ? 'Show Den the plate' : null;
    }
    return null;
  }
  const PEOPLE = ['cav', 'cavTheatre', 'cavInside', 'cavDown', 'fountain', 'roof', 'diner'];
  function cast() {
    if (!open()) return [];
    const here = H.place(), out = [];
    for (const [id, s] of Object.entries(SPOTS)) {
      if (s.place !== here || label(id) === null) continue;
      const p = px(s); out.push({ kind: 'story', story2: id === 'cavTheatre' || id === 'cavInside' ? 'cav' : id, at: id, r: 0, x: p.x, y: id.startsWith('plate') ? p.y - 14 : p.y, get label() { return label(id) || null; } });
    }
    const below = COMPANY[here] && COMPANY[here][stepId()];
    if (below) { const p = px({ x: below[0], y: below[1] }); out.push({ kind: 'story', story2: 'cav', at: 'cavDown', r: 0, x: p.x, y: p.y, get label() { return stepId() === 'after' ? null : 'Talk to Cavendish'; } }); }
    // Den hears about the plate, where he stands for the first quest
    const den = window.STORY_DATA && STORY_DATA.SPOTS.den;
    if (den && here === den.place && label('den')) { const p = px({ x: den.x + 2.2, y: den.y + .4 }); out.push({ kind: 'story', story2: 'den', at: 'den', r: 0, x: p.x, y: p.y, get label() { return label('den'); } }); }
    for (const [i, g] of GATES.entries()) if (g.place === here && !g.open()) out.push({ kind: 'story', story2: 'gate', at: 'gate', i, r: 0, x: (g.x0 + g.x1 + 1) / 2 * TS, y: (g.y1 + 1) * TS, label: null });
    return out;
  }
  function place() {
    const L = H.props(), key = H.place() + ':' + S.s + ':' + S.k + ':' + Object.keys(S.got).length + ':' + Object.keys(S.flags).length + ':' + (open() ? 1 : 0);
    if (key === builtKey && (!built.length || L.includes(built[0]))) return;
    for (let i = L.length - 1; i >= 0; i--) if (L[i].story2) L.splice(i, 1); built = cast(); L.push(...built); builtKey = key;
    for (let i = H.obstacles.length - 1; i >= 0; i--) if (H.obstacles[i].story2) H.obstacles.splice(i, 1);
    H.obstacles.push(...built.filter((p) => PEOPLE.includes(p.at)).map((p) => ({ x: p.x, y: p.y - 2, r: 8, kind: 'decor', story2: 1 })));
    for (const p of built) if (p.at === 'gate') { const g = GATES[p.i]; for (let ty = g.y0; ty <= g.y1; ty++) for (let tx = g.x0; tx <= g.x1; tx++) H.obstacles.push({ x: tx * TS + 8, y: ty * TS + 8, r: 10, kind: 'decor', story2: 1 }); }
  }
  function tick() {
    if (!H) return;
    if (mirrored && !H.NET.online) { mirrored = false; S = read(); builtKey = ''; H.renderQuest(); }
    if (H.travelling()) return;
    place(); if (!open() || talking) return;
    const st = C.step(S), here = H.place(), p = H.player, now = performance.now();
    if (st && st.go === here && now - sentAt > 800) { sentAt = now; emit({ t: 'enter', id: here }); }
    QUEST2FIGHTS.tick(H, S, stepId(), emit);
    if (pending && p.state === 'move') { const L = pending; pending = null; return talk('cav', L); }
    // what is said on the way, once: each time it is where you are that brings it up
    const x = p.x / TS, y = p.y / TS, once = (key, when, lines, after) => { if (!when || heard[key] || p.state !== 'move') return false; heard[key] = 1; talk('cav', lines, after); return true; };
    if (here === 'q2-house') { if (once('descent', stepId() === 'operators' && x < 14 && y < 14, D.DESCENT) || once('gallery', stepId() === 'gallery' && x > 38 && y < 16, D.GALLERY) || once('weights', stepId() === 'weights' && x > 36 && y > 20, D.WEIGHTS)) return; }
    if (here === 'q2-root') { if (once('overlook', stepId() === 'bell' || stepId() === 'rootstage' ? x > 42 && x < 50 && y > 19 && y < 26 : false, D.OVERLOOK)) return; }
    if (here === 'q2-floor') {
      if (stepId() === 'hakuba' && window.HAKUBA) { if (HAKUBA.beaten) { if (H.keeps()) emit({ t: 'won', id: 'hakuba' }); } else HAKUBA.call(); }
      if (stepId() === 'after' && p.state === 'move' && !(window.HAKUBA && HAKUBA.frozen)) { heard.after = (heard.after || 0) || now; if (now - heard.after > 900 && !heard.afterTalk) { heard.afterTalk = 1; return talk('cav', D.AFTER, () => emit({ t: 'scene', id: 'after' })); } }
    }
    if (S.s >= C.N && !mine.seen.stinger && heard.fought && p.state === 'move') { mine.seen.stinger = 1; keep(); return talk('act', D.STINGER); }
    if (stepId() === 'farewell') heard.fought = 1;
    if (here !== 'q2-theatre') { on = -1; return; }
    // what Cavendish says on coming in, and after the click from backstage
    if (stepId() === 'stage' && !greeted && p.state === 'move') { greeted = true; return talk('cav', D.ENTER); }
    // the three plates are worked with the feet
    let under = -1; for (let i = 0; i < 3; i++) { const q = px(SPOTS['plate' + i]); if (Math.hypot(p.x - q.x, p.y - q.y) < 13) under = i; }
    if (under !== on) { on = under; if (under >= 0 && stepId() === 'plates') { H.noise(.06, .08, 1400); emit({ t: 'turn', id: under }); } }
  }

  // ---------- drawing ----------
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const shadow = (g, x, y, w) => { g.fillStyle = 'rgba(20,12,28,.3)'; g.fillRect(x - w, y - 2, w * 2, 4); g.fillRect(x - w + 4, y - 4, w * 2 - 8, 8); };
  function prop(g, id, x, y, now) {
    if (id === 'poster') { R(g, '#4a2a22', x - 2, y - 30, 4, 30); R(g, '#8a5a3a', x - 14, y - 46, 28, 24); R(g, '#efdcae', x - 12, y - 44, 24, 20); R(g, '#8a2a2a', x - 8, y - 42, 16, 2); R(g, '#f8f4ea', x - 6, y - 38, 10, 8); R(g, '#3a2430', x - 4, y - 34, 2, 2); R(g, '#3a2430', x - 8, y - 28, 14, 2); R(g, '#8a5a3a', x + 4, y - 30, 8, 6); R(g, '#8a5a3a', x + 8, y - 36, 4, 6); }
    else if (id === 'feather') { R(g, 'rgba(20,12,28,.25)', x - 10, y - 1, 22, 3); R(g, '#f8f8ff', x - 10, y - 5, 8, 4); R(g, '#f8f8ff', x - 8, y - 7, 6, 2); R(g, '#b8c8e8', x - 10, y - 1, 8, 2); R(g, '#f8f8ff', x + 2, y - 4, 8, 4); R(g, '#f8f8ff', x + 4, y - 6, 6, 2); R(g, '#b8c8e8', x + 2, y, 8, 2); R(g, '#d8b868', x + 10, y - 3, 4, 2); }
    else if (id === 'lamp') { shadow(g, x, y, 10); R(g, '#141820', x - 4, y - 56, 8, 56); R(g, '#3a4458', x - 2, y - 56, 2, 54); R(g, '#141820', x - 8, y - 6, 16, 6); R(g, '#141820', x - 8, y - 70, 16, 16); R(g, '#f4cc64', x - 6, y - 68, 12, 12); R(g, '#fff4c8', x - 4, y - 66, 4, 8); R(g, '#141820', x - 10, y - 74, 20, 4); for (const k of [0, 6, 12]) { R(g, '#d8e4f0', x - 4, y - 34 + k, 6, 2); R(g, '#d8e4f0', x - 6, y - 36 + k, 2, 2); } }
    else if (id === 'stall') { shadow(g, x, y, 26); R(g, '#2a1a1e', x - 24, y - 46, 4, 46); R(g, '#2a1a1e', x + 20, y - 46, 4, 46); R(g, '#2a1a1e', x - 22, y - 30, 44, 30); R(g, '#8a5a3a', x - 20, y - 28, 40, 26); for (let k = 0; k < 5; k++) R(g, '#5a3626', x - 20, y - 24 + k * 6, 40, 2); R(g, '#efdcae', x - 6, y - 20, 12, 8); R(g, '#3a2430', x - 4, y - 18, 8, 2); R(g, '#2a1a1e', x - 28, y - 58, 56, 14); for (let k = 0; k < 7; k++) R(g, k % 2 ? '#efdcae' : '#a8324a', x - 26 + k * 8, y - 56, k === 6 ? 4 : 8, 10); }
    else if (id[0] === 'g') { shadow(g, x, y, 14); R(g, '#2a1a1e', x - 14, y - 58, 28, 56); R(g, '#c89a48', x - 12, y - 56, 24, 52); R(g, '#2a1a1e', x - 10, y - 54, 20, 46); R(g, '#6a8ab0', x - 8, y - 52, 16, 42); R(g, '#a8c8e0', x - 8, y - 52, 16, 12); const t = Math.floor(now / 90) % 60; if (t < 12) for (let k = 0; k < 3; k++) R(g, '#f8fcff', x - 8 + t + k * 2, y - 24 - k * 8 - t, 2, 8); R(g, '#c89a48', x - 16, y - 6, 8, 6); R(g, '#c89a48', x + 8, y - 6, 8, 6); }
    else if (id === 'lock') { R(g, '#f4cc64', x - 1, y - 44, 2, 2 + (Math.floor(now / 300) % 2) * 2); }
  }
  // inside the theatre: what is looked at, and the trapdoor's three plates
  function stageProp(g, id, x, y, now) {
    if (id === 'schedule') { R(g, '#2a1a1e', x - 18, y - 38, 36, 30); R(g, '#8a5a3a', x - 16, y - 36, 32, 26); R(g, '#efdcae', x - 12, y - 34, 24, 22); for (let k = 0; k < 4; k++) R(g, '#6a4a50', x - 8, y - 30 + k * 4, 16 - (k % 2) * 4, 2); for (const k of [0, 6, 12]) R(g, '#a8324a', x - 6 + k, y - 16, 2, 4); R(g, '#f4cc64', x - 2, y - 36, 4, 4); }
    else if (id === 'propmirror') { shadow(g, x, y, 14); R(g, '#2a1a1e', x - 12, y - 44, 24, 44); R(g, '#8a5a3a', x - 10, y - 42, 20, 36); R(g, '#7a98b8', x - 6, y - 38, 12, 28); R(g, '#b8d0e4', x - 6, y - 38, 12, 8); R(g, '#2a1a1e', x - 2, y - 32, 2, 8); R(g, '#2a1a1e', x, y - 24, 2, 10); R(g, '#c89a48', x - 4, y - 6, 8, 6); }
    else if (id === 'recording') { shadow(g, x, y, 14); R(g, '#2a1a1e', x - 12, y - 14, 24, 4); R(g, '#8a5a3a', x - 10, y - 14, 20, 2); R(g, '#5a3626', x - 8, y - 10, 4, 10); R(g, '#5a3626', x + 4, y - 10, 4, 10);
      const k = stepId() === 'stage' && !got('recording') && Math.floor(now / 500) % 4 === 0 ? 2 : 0; R(g, '#2a1a1e', x - 12, y - 24, 24, 10); R(g, '#d8b890', x - 10, y - 22, 14, 6); R(g, '#2a1a1e', x - 2, y - 32 - k, 14, 16); R(g, '#c86a4a', x, y - 30 - k, 10, 12); R(g, '#8a3a32', x + 2, y - 26 - k, 4, 4); R(g, '#2a1a1e', x - 10, y - 30 - k, 2, 8); R(g, '#f8f4ea', x - 11, y - 32 - k, 4, 4); R(g, '#2a1a1e', x - 9, y - 30 - k, 2, 2); R(g, '#8a8a9a', x - 12, y - 12, 2, 8); }
    else if (id === 'mirror') { shadow(g, x, y, 22); R(g, '#2a1a1e', x - 22, y - 76, 44, 76); R(g, '#c89a48', x - 20, y - 74, 40, 70); R(g, '#f4cc64', x - 20, y - 74, 40, 4); R(g, '#2a1a1e', x - 16, y - 68, 32, 60); R(g, '#587090', x - 14, y - 66, 28, 56); R(g, '#8aa8c8', x - 14, y - 66, 28, 14); const t = Math.floor(now / 110) % 70; if (t < 20) for (let k = 0; k < 5; k++) R(g, '#e8f4ff', x - 12 + t + k * 2 - (k > 2 ? 4 : 0), y - 20 - k * 8, 2, 6);
      if (past('backstage')) { R(g, '#141018', x - 14, y - 66, 10, 56); R(g, '#c89a48', x - 4, y - 66, 2, 56); } }
    else { const i = +id[5];
      if (past('plates')) { const k = openedAt ? Math.min(1, (now - openedAt) / 700) : 1; R(g, '#2a1a1e', x - 16, y - 14, 32, 26); R(g, '#0c0812', x - 14, y - 12, 28, 22); R(g, '#8a5a3a', x - 14, y - 12, 28, Math.round(22 * (1 - k) / 2) * 2); if (i === 1) { R(g, '#5a3626', x - 8, y - 8, 2, 18); R(g, '#5a3626', x + 6, y - 8, 2, 18); for (let j = 0; j < 4; j++) R(g, '#8a5a3a', x - 6, y - 6 + j * 4, 12, 2); } return; }
      const d = on === i || (S.k > i && stepId() === 'plates') ? 2 : 0;
      R(g, '#2a1a1e', x - 16, y - 12, 32, 24); R(g, '#1c121c', x - 14, y - 10, 28, 20); R(g, d ? '#8a7a5a' : '#b0a078', x - 12, y - 10 + d, 24, 16); R(g, d ? '#a89870' : '#d8c898', x - 12, y - 10 + d, 24, 2); R(g, '#5a4a3a', x - 12, y + 4 + d, 24, 2);
      for (let k = 0; k <= i; k++) R(g, '#4a2a26', x - i * 3 + k * 6 - 1, y - 6 + d, 2, 8); } // one notch, two, three
  }
  function draw(ctx, pr, now) {
    const x = Math.round(pr.x / 2) * 2, y = Math.round(pr.y / 2) * 2, id = pr.story2;
    if (pr.at === 'exit' || pr.at === 'den' || pr.at === 'leave') return;
    if (pr.at === 'gate') return QUEST2ART.gate(ctx, GATES[pr.i], now);
    if (H.place() === 'q2-house' || H.place() === 'q2-root' || H.place() === 'q2-floor' || pr.at === 'balcony') { if (!PEOPLE.includes(pr.at)) return QUEST2ART.thing(ctx, pr.at, x, y, now, S, stepId(), past, got); }
    if (['schedule', 'propmirror', 'recording', 'mirror'].includes(pr.at)) return stageProp(ctx, pr.at, x, y, now);
    if (pr.at.startsWith('plate')) return stageProp(ctx, pr.at, x, y + 14, now);
    if (!PEOPLE.includes(pr.at)) return prop(ctx, pr.at, x, y, now);
    if (FOLKS[id]) return H.folk(FOLKS[id], pr.x, pr.y, now);
    shadow(ctx, x, y, 14);
    // people turn to whoever comes near
    // they turn to whoever comes near
    const dx = H.player.x - pr.x, dy = H.player.y - pr.y, dir = Math.hypot(dx, dy) > 90 ? 0 : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy < -12 ? 2 : 0;
    const m = model(dir, Math.floor(now / 900) % 2); ctx.drawImage(m.c, x - m.ax, y - m.c.height + 2);
  }

  // ---------- the journal and the corner of the screen ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function line() {
    if (!H || !open() || (S.s === 0 && H.place() !== 'sab-town') || !D.STEPS[S.s]) return null;
    return { title: D.QUEST.title, text: D.STEPS[S.s].obj };
  }
  function journal() {
    if (!H || !open() || S.s === 0) return '';
    const row = (text, ok) => `<div style="font-size:18px;padding:2px 0 2px 14px;color:${ok ? 'var(--good)' : 'var(--txt)'}">${ok ? '◆' : '◇'} ${esc(text)}</div>`;
    let h = `<p style="font-size:22px;margin:4px 0 2px;color:var(--gold)">${esc(D.QUEST.title)}</p>` + (D.STEPS[S.s] ? row(D.STEPS[S.s].obj, false) : '');
    const clues = ['fountain', 'roof', 'diner'].filter(seen);
    if (clues.length) h += `<p style="font-size:18px;margin:10px 0 2px">Witnesses</p>` + clues.map((id) => `<div style="font-size:16px;padding:2px 0 2px 14px"><b>${esc(D.CAST[id])}.</b> ${esc(D.WITNESS[id].note)}</div>`).join('');
    return h;
  }

  return { init, forget, tick, use, draw, message, joined, journal, line, emit, SPOTS, get state() { return S; }, set state(v) { S = C.clean(v); builtKey = ''; if (H) { store(); H.renderQuest(); } }, get built() { return built; }, get talking() { return talking; } };
})();

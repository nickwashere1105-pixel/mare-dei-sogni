// Quest 02 in the game: who stands where, what can be looked at, the talks, the journal, the save and the crew. Built so far: up to the theatre's lock.
// The words are in quest2-data.js, the rules in quest2-core.js, the people's frames (Nick's sheets) in quest2-frames.js. It works the way story.js does.
// In a room the host keeps the record: a friend sends what they did ({ k: 'st2', q: 'ev' }), the host runs it through the rules and sends the record to everybody ({ q: 's' }).
// Its props carry `story2`, not `story`: quest 1 clears away everything marked `story` when it lays out its own.
'use strict';
window.QUEST2 = (() => {
  const D = QUEST2_DATA, C = QUEST2CORE, F = QUEST2_FRAMES, UI = () => window.STORYUI, TS = 16, KEY = 'mds.quest2.v1:';
  // where everything is, in tiles. The witnesses are in the Waterside, the theatre is in the lawless groves
  const SPOTS = {
    cav: { place: 'sab-town', x: 72.5, y: 54.5 }, cavTheatre: { place: 'sab-auction', x: 121, y: 81 },
    civ1: { place: 'sab-town', x: 74.4, y: 57.6 }, civ2: { place: 'sab-town', x: 76, y: 58.1 },
    poster: { place: 'sab-town', x: 68, y: 51.5 }, feather: { place: 'sab-town', x: 75, y: 55.8 }, lamp: { place: 'sab-town', x: 82.5, y: 53.5 }, stall: { place: 'sab-town', x: 66, y: 55 },
    fountain: { place: 'sab-town', x: 79, y: 55.2 }, roof: { place: 'sab-town', x: 48.6, y: 86.8 }, diner: { place: 'sab-town', x: 117.2, y: 93.6 },
    glass1: { place: 'sab-auction', x: 113.5, y: 80.5 }, glass2: { place: 'sab-auction', x: 136.5, y: 80.5 }, glass3: { place: 'sab-auction', x: 134.5, y: 72 },
    lock: { place: 'sab-auction', x: 124.5, y: 78.4 },
  };
  // words of the game itself for the things by the fountain (the script only names them)
  const LOOKS = {
    poster: [['act', 'A wanted poster, torn across. What is left shows white hair, a long blade and half of a smile.']],
    feather: [['act', 'A white feather, cut cleanly in two. Both halves lie where they fell.']],
    lamp: [['act', 'Three notches in the lamp post, evenly spaced. The metal inside them is still bright.']],
    stall: [['act', 'A mirror seller’s stall, shuttered. A card says: closed until the gentleman stops visiting.']],
  };
  const px = (s) => ({ x: s.x * TS + 8, y: s.y * TS + 8 });
  let H = null, S = C.fresh(), mirrored = false, talking = null, built = [], builtKey = '';
  const read = () => { try { const q = JSON.parse(localStorage.getItem(KEY + H.owner)); return q ? C.clean(q) : C.fresh(); } catch (e) { return C.fresh(); } };
  const store = () => { try { if (mirrored && C.rank(S) < C.rank(read())) return; localStorage.setItem(KEY + H.owner, JSON.stringify(S)); } catch (e) {} };
  const guest = () => H.NET.online && H.NET.isGuest, host = () => H.NET.online && H.NET.isHost;
  let sheet = null;
  const atlas = () => { if (!sheet) { sheet = new Image(); sheet.src = 'art/quest2/quest2.png'; } return sheet; };
  let face = null;
  const cavFace = () => { if (!face) { face = new Image(); face.src = 'art/quest2/cavendish.png'; } return face; };

  function init(api) { H = api; atlas(); cavFace(); S = read(); H.renderQuest(); }
  function forget() { try { localStorage.removeItem(KEY + H.owner); } catch (e) {} S = C.fresh(); builtKey = ''; }
  // the first quest is finished: nothing of this one is in the world before that
  const open = () => !!window.STORY && STORY.state.s >= STORYCORE.N;
  const stepId = () => C.at(S), past = (id) => S.s > D.STEPS.findIndex((s) => s.id === id), got = (id) => !!S.got[id];
  const seen = (id) => past('witnesses') || got(id);

  // ---------- what happens ----------
  function emit(ev) {
    if (guest()) { H.NET.send(0, { k: 'st2', q: 'ev', ev }); return; }
    const was = JSON.parse(JSON.stringify(S)); if (!C.apply(S, ev)) return;
    store(); tell(); react(was);
  }
  const tell = (to) => { if (!host()) return; const m = { k: 'st2', q: 's', s: S }; if (to != null) H.NET.send(to, m); else H.NET.all(m); };
  const chime = () => { H.tone(720, .09, 'triangle', .045); H.tone(1080, .16, 'triangle', .035, 0, .08); };
  function react(was) {
    for (const id of ['fountain', 'roof', 'diner']) if (stepId() !== 'meet' && !was.got[id] && D.STEPS[was.s] && was.s <= 1 && seen(id) && (got(id) || was.s !== S.s)) { H.toast(`Clue noted: ${D.WITNESS[id].note}`); chime(); }
    if (was.s === 0 && S.s > 0) H.banner(D.QUEST.title, 'gold', 3200);
    else if (was.s !== S.s) { H.tone(660, .1, 'triangle', .04); H.tone(880, .14, 'triangle', .035, 0, .09); }
    builtKey = ''; H.renderQuest();
  }

  // ---------- the crew ----------
  function message(from, m) {
    if (!H) return;
    if (m.q === 'say') { if (typeof m.text !== 'string' || typeof m.who !== 'string') return; const pl = String(m.pl || ''); if (host()) for (const c of H.crew()) if (c.id && c.id !== from && c.place === pl) H.NET.send(c.id, m); if (pl === H.place() && !talking) UI().overhear(speakerName(m.who, String(m.name || '')), m.text.slice(0, 400)); return; }
    if (host()) { const e = m.q === 'ev' && m.ev; if (e && e.t === 'do') emit({ t: 'do', id: String(e.id || '').slice(0, 24) }); return; }
    if (guest() && m.q === 's') { const n = C.clean(m.s), was = S; const first = !mirrored; mirrored = true; S = n; store(); if (first) { builtKey = ''; H.renderQuest(); } else react(was); }
  }
  const joined = (id) => tell(id);
  function said(who, text) { if (!H.NET.online) return; const m = { k: 'st2', q: 'say', who, text, name: who === 'you' ? H.name : '', pl: H.place() }; if (host()) { for (const c of H.crew()) if (c.id && c.place === m.pl) H.NET.send(c.id, m); } else H.NET.send(0, m); }

  // ---------- talking and looking ----------
  const speakerName = (who, name) => (who === 'you' ? name || H.name : who === 'act' ? '' : D.CAST[who] || who);
  const FACES = {};
  // a small picture of a person for the square beside the box: their standing frame
  function picture(who) {
    if (who === 'cav') return cavFace();
    const set = F.sets[who], a = atlas(); if (!set || !a.complete || !a.width) return null;
    if (!FACES[who]) { const [x, y, w, h] = F.rects[set.idle[0]], c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(a, x, y, w, h, 0, 0, w, h); FACES[who] = c; }
    return FACES[who];
  }
  const speaker = (who) => ({ name: speakerName(who), picture: picture(who), square: who !== 'cav' });
  function talk(who, lines, after) {
    const I = H.IN; talking = { who };
    UI().talk({ lines, speaker, said, hint: () => (I.device === 'pad' ? 'A · next    B · step away' : 'E or click · next    Esc · step away'), choose: () => null, end: (finished) => { talking = null; if (finished && after) after(); } });
  }
  const did = (id) => emit({ t: 'do', id });

  function cav() {
    const st = stepId();
    if (st === 'meet') return talk('cav', D.MEET, () => did('cav'));
    if (st === 'witnesses') return talk('cav', [D.MEET_AGAIN || ['cav', 'Three witnesses. Find them. I shall wait here and suffer beautifully.']]);
    if (st === 'theatre') return talk('cav', D.THEATRE, () => did('cav'));
    talk('cav', [['cav', 'The theatre. Its reflections, and then its door.']]);
  }
  const witness = (id) => () => {
    if (stepId() === 'meet') return talk(id, [[id, 'Not now. Not while he is over there.']]);
    talk(id, D.WITNESS[id].say, () => did(id));
  };
  const USE = {
    cav,
    civ1: () => talk('civ1', [['civ1', 'That’s him. The one from the reports.']]),
    civ2: () => talk('civ2', [['civ2', 'Don’t stare. He’ll hear you.']]),
    fountain: witness('fountain'), roof: witness('roof'), diner: witness('diner'),
    poster: () => talk('act', LOOKS.poster), feather: () => talk('act', LOOKS.feather), lamp: () => talk('act', LOOKS.lamp), stall: () => talk('act', LOOKS.stall),
    glass1: () => talk('cav', D.GLASS.glass1, () => did('glass1')), glass2: () => talk('cav', D.GLASS.glass2, () => did('glass2')), glass3: () => talk('cav', D.GLASS.glass3, () => did('glass3')),
    lock: () => { if (!H.has('q1_pin')) return talk('act', [['act', 'A lock with three grooves. Something with three grooves would fit it.']]); talk('act', D.LOCK, () => did('lock')); },
  };
  function use(pr) { const f = USE[pr.story2]; if (f && !talking) f(pr); }

  // ---------- what stands where ----------
  // label: what the button says · '' = only there to be seen · null = not there
  function label(id) {
    const st = stepId(), met = S.s > 0;
    switch (id) {
      case 'cav': return ['meet', 'witnesses'].includes(st) ? 'Talk to Cavendish' : st === 'theatre' ? 'Talk to Cavendish' : null;
      case 'cavTheatre': return ['reflections', 'lock'].includes(st) ? 'Talk to Cavendish' : null;
      case 'civ1': case 'civ2': return 'Listen';
      case 'fountain': case 'roof': case 'diner': return !met ? '' : 'Talk to the witness';
      case 'poster': case 'feather': case 'lamp': case 'stall': return 'Look';
      case 'glass1': case 'glass2': case 'glass3': return st === 'reflections' && D.STEPS[S.s].order[S.k] === id ? 'Look into the glass' : '';
      case 'lock': return st === 'lock' ? 'Fit the signal pin' : null;
    }
    return null;
  }
  const PEOPLE = ['cav', 'cavTheatre', 'civ1', 'civ2', 'fountain', 'roof', 'diner'];
  function cast() {
    if (!open()) return [];
    const here = H.place(), out = [];
    for (const [id, s] of Object.entries(SPOTS)) {
      if (s.place !== here || label(id) === null) continue;
      const p = px(s); out.push({ kind: 'story', story2: id === 'cavTheatre' ? 'cav' : id, at: id, r: 0, x: p.x, y: p.y, get label() { return label(id) || null; } });
    }
    return out;
  }
  function place() {
    const L = H.props(), key = H.place() + ':' + S.s + ':' + S.k + ':' + (open() ? 1 : 0);
    if (key === builtKey && (!built.length || L.includes(built[0]))) return;
    for (let i = L.length - 1; i >= 0; i--) if (L[i].story2) L.splice(i, 1); built = cast(); L.push(...built); builtKey = key;
    for (let i = H.obstacles.length - 1; i >= 0; i--) if (H.obstacles[i].story2) H.obstacles.splice(i, 1);
    H.obstacles.push(...built.filter((p) => PEOPLE.includes(p.at)).map((p) => ({ x: p.x, y: p.y - 2, r: 8, kind: 'decor', story2: 1 })));
  }
  function tick() {
    if (!H) return;
    if (mirrored && !H.NET.online) { mirrored = false; S = read(); builtKey = ''; H.renderQuest(); }
    if (!H.travelling()) place();
  }

  // ---------- drawing ----------
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const shadow = (g, x, y, w) => { g.fillStyle = 'rgba(20,12,28,.3)'; g.fillRect(x - w, y - 2, w * 2, 4); g.fillRect(x - w + 4, y - 4, w * 2 - 8, 8); };
  // one frame of Nick's sheets, its feet on x, y; flip turns it the other way
  function figure(g, who, move, i, x, y, flip) {
    const a = atlas(); if (!a.complete || !a.width) return;
    const ids = F.sets[who][move], [sx, sy, w, h, ax] = F.rects[ids[i % ids.length]];
    g.save(); g.imageSmoothingEnabled = false; g.translate(x, y); if (flip) g.scale(-1, 1); g.drawImage(a, sx, sy, w, h, -ax, -h, w, h); CHUNK.sharp(g, a, sx, sy, w, h, -ax, -h); g.restore();
  }
  function prop(g, id, x, y, now) {
    if (id === 'poster') { R(g, '#4a2a22', x - 2, y - 30, 4, 30); R(g, '#8a5a3a', x - 14, y - 46, 28, 24); R(g, '#efdcae', x - 12, y - 44, 24, 20); R(g, '#8a2a2a', x - 8, y - 42, 16, 2); R(g, '#f8f4ea', x - 6, y - 38, 10, 8); R(g, '#3a2430', x - 4, y - 34, 2, 2); R(g, '#3a2430', x - 8, y - 28, 14, 2); R(g, '#8a5a3a', x + 4, y - 30, 8, 6); R(g, '#8a5a3a', x + 8, y - 36, 4, 6); }
    else if (id === 'feather') { R(g, 'rgba(20,12,28,.25)', x - 10, y - 1, 22, 3); R(g, '#f8f8ff', x - 10, y - 5, 8, 4); R(g, '#f8f8ff', x - 8, y - 7, 6, 2); R(g, '#b8c8e8', x - 10, y - 1, 8, 2); R(g, '#f8f8ff', x + 2, y - 4, 8, 4); R(g, '#f8f8ff', x + 4, y - 6, 6, 2); R(g, '#b8c8e8', x + 2, y, 8, 2); R(g, '#d8b868', x + 10, y - 3, 4, 2); }
    else if (id === 'lamp') { shadow(g, x, y, 10); R(g, '#141820', x - 4, y - 56, 8, 56); R(g, '#3a4458', x - 2, y - 56, 2, 54); R(g, '#141820', x - 8, y - 6, 16, 6); R(g, '#141820', x - 8, y - 70, 16, 16); R(g, '#f4cc64', x - 6, y - 68, 12, 12); R(g, '#fff4c8', x - 4, y - 66, 4, 8); R(g, '#141820', x - 10, y - 74, 20, 4); for (const k of [0, 6, 12]) { R(g, '#d8e4f0', x - 4, y - 34 + k, 6, 2); R(g, '#d8e4f0', x - 6, y - 36 + k, 2, 2); } }
    else if (id === 'stall') { shadow(g, x, y, 26); R(g, '#2a1a1e', x - 24, y - 46, 4, 46); R(g, '#2a1a1e', x + 20, y - 46, 4, 46); R(g, '#2a1a1e', x - 22, y - 30, 44, 30); R(g, '#8a5a3a', x - 20, y - 28, 40, 26); for (let k = 0; k < 5; k++) R(g, '#5a3626', x - 20, y - 24 + k * 6, 40, 2); R(g, '#efdcae', x - 6, y - 20, 12, 8); R(g, '#3a2430', x - 4, y - 18, 8, 2); R(g, '#2a1a1e', x - 28, y - 58, 56, 14); for (let k = 0; k < 7; k++) R(g, k % 2 ? '#efdcae' : '#a8324a', x - 26 + k * 8, y - 56, k === 6 ? 4 : 8, 10); }
    else if (id[0] === 'g') { shadow(g, x, y, 14); R(g, '#2a1a1e', x - 14, y - 58, 28, 56); R(g, '#c89a48', x - 12, y - 56, 24, 52); R(g, '#2a1a1e', x - 10, y - 54, 20, 46); R(g, '#6a8ab0', x - 8, y - 52, 16, 42); R(g, '#a8c8e0', x - 8, y - 52, 16, 12); const t = Math.floor(now / 90) % 60; if (t < 12) for (let k = 0; k < 3; k++) R(g, '#f8fcff', x - 8 + t + k * 2, y - 24 - k * 8 - t, 2, 8); R(g, '#c89a48', x - 16, y - 6, 8, 6); R(g, '#c89a48', x + 8, y - 6, 8, 6); }
    else if (id === 'lock') { R(g, '#f4cc64', x - 1, y - 44, 2, 2 + (Math.floor(now / 300) % 2) * 2); }
  }
  function draw(ctx, pr, now) {
    const x = Math.round(pr.x / 2) * 2, y = Math.round(pr.y / 2) * 2, id = pr.story2, f = Math.floor(now / 420);
    if (!PEOPLE.includes(pr.at)) return prop(ctx, pr.at, x, y, now);
    shadow(ctx, x, y, id === 'civ2' ? 10 : 14);
    // people turn to whoever comes near
    const near = Math.hypot(H.player.x - pr.x, H.player.y - pr.y) < 90, flip = near && H.player.x > pr.x && id === 'cav';
    const still = id === 'civ1' || id === 'civ2' ? f + (id === 'civ2' ? 1 : 0) : id === 'diner' ? Math.floor(now / 600) : Math.floor(now / 520);
    figure(ctx, id, 'idle', still, x, y, flip);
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

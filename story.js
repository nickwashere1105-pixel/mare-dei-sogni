// The story in the game: who stands where, what you can talk to, the scenes, the journal, the save and the crew. The words are in story-data.js, the rules in story-core.js.
// In a room the host keeps the record: a friend sends what they did ({ k: 'st', q: 'ev' }), the host runs it through the rules and sends the record to everybody ({ q: 's' }).
'use strict';
window.STORY = (() => {
  const D = STORY_DATA, C = STORYCORE, A = () => STORYART, UI = () => window.STORYUI, TS = 16, KEY = 'mds.story.v1:';
  const at = (tx, ty) => ({ x: tx * TS + 8, y: ty * TS + 8 });
  // Shakky's bar: the house was already standing in grove 13, shut. Its door opens when somebody has sent you there
  ROOMS.add({ id: 'shakky', name: 'Shakky’s Rip-off Bar', look: 'tavern', looks: [[3, 9, 'A price list. Every price has been crossed out and written again, higher.'], [20, 9, 'Old wanted posters, one over the other. The ones at the bottom are brown with smoke.']] });
  ROOMS.house({ id: 'shakky', from: 'sab-grove13', at: [99, 85], label: 'Enter Shakky’s Rip-off Bar', lock: { flag: 'story.bar', why: 'A paper on the door: “Closed. Even I know when to leave.”' } });

  let H = null, S = C.fresh(), mirrored = false, built = [], builtKey = '', cine = null, talking = null, sceneDone = {}, sentAt = 0, shownRank = -1;
  const read = () => { try { const q = JSON.parse(localStorage.getItem(KEY + H.owner)); return q ? C.clean(q) : C.fresh(); } catch (e) { return C.fresh(); } };
  const store = () => { try { if (mirrored && C.rank(S) < C.rank(read())) return; localStorage.setItem(KEY + H.owner, JSON.stringify(S)); } catch (e) {} };
  const guest = () => H.NET.online && H.NET.isGuest, host = () => H.NET.online && H.NET.isHost;

  function init(api) { H = api; S = read(); shownRank = C.rank(S); }
  function forget() { try { localStorage.removeItem(KEY + H.owner); } catch (e) {} S = C.fresh(); builtKey = ''; }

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
    shownRank = r; mirrorFlags(); H.renderQuest();
  }
  function mirrorFlags() { if (S.on && C.num(S.q) >= 4 && !H.flags()['story.bar']) H.setFlag('story.bar'); }

  // ---------- the crew ----------
  function message(from, m) {
    if (!H) return;
    if (m.q === 'say') { if (typeof m.text !== 'string' || typeof m.who !== 'string') return; const pl = String(m.pl || ''); if (host()) for (const c of H.crew()) if (c.id && c.id !== from && c.place === pl) H.NET.send(c.id, m); if (pl === H.place() && !(cine && cine.on)) UI().overhear(speakerName(m.who, String(m.name || '')), m.text.slice(0, 400)); return; }
    if (host()) { const e = m.q === 'ev' && m.ev; if (e && ['land', 'do', 'enter', 'choice'].includes(e.t)) emit({ t: e.t, id: String(e.id || '').slice(0, 24), key: String(e.key || '').slice(0, 24), i: e.i | 0 }); return; }
    if (!guest()) return;
    if (m.q === 's') { const n = C.clean(m.s); if (!mirrored) { mirrored = true; shownRank = -1; } S = n; store(); announce(); builtKey = ''; }
    if (m.q === 'gather' && H.place() !== 'sab-shore') H.travel('sab-shore', 'shore-ship');
  }
  const joined = (id) => tell(id);
  // what I am hearing, so that a friend who stands near reads it too
  function said(who, text) { if (!H.NET.online) return; const m = { k: 'st', q: 'say', who, text, name: who === 'you' ? H.name : '', pl: H.place() }; if (host()) { for (const c of H.crew()) if (c.id && c.place === m.pl) H.NET.send(c.id, m); } else H.NET.send(0, m); }

  // ---------- who speaks ----------
  const speakerName = (who, name) => (who === 'you' ? name || H.name : who === 'board' ? 'The board' : D.CAST[who] ? D.CAST[who].name : who);
  const PIC = new Map();
  const bigOf = (id) => { const s = spriteOf(id), o = D.CAST[id].marine ? { hair: 'buzz' } : D.CAST[id].big; return o ? { ...s, look: { ...s.look, ...o } } : s; }; // the big figure may differ: what is painted on it afterwards
  const spriteOf = (id) => (D.CAST[id].marine ? COMBAT.ENEMIES.marine.sprite : D.CAST[id].sprite);
  function picture(who) { if (who === 'board') return null; if (!PIC.has(who)) { let p = null; try { p = who === 'pappag' ? A().portrait() : BUST.paint(who === 'you' ? H.sprite : bigOf(who)); const c = document.createElement('canvas'); c.width = 160; c.height = 192; const g = c.getContext('2d'); g.drawImage(p, 0, 0); if (D.CAST[who]) A().dress(g, who, D.CAST[who].marine); p = c; } catch (e) { p = null; console.error(e); } PIC.set(who, p); } return PIC.get(who); }
  const speaker = (who) => ({ name: who === 'board' ? '' : speakerName(who), picture: picture(who) });

  // ---------- talking and looking ----------
  const wants = (id) => { const st = C.step(S); return !!st && S.on && ((st.do || []).includes(id) || (st.also || []).includes(id)) && !S.got[id]; };
  function talk(who, lines, after, scene) {
    const I = H.IN; talking = { who, scene: scene || null, i: 0, n: lines.length };
    UI().talk({ lines, speaker, said, top: !!scene, hint: () => (I.device === 'pad' ? 'A · next    B · step away' : 'E or click · next    Esc · step away'), choose: (key, i) => emit({ t: 'choice', key, i }), line: (i, n) => { if (talking) { talking.i = i; talking.n = n; } }, end: (done) => { talking = null; if (done && after) after(); } });
  }
  function use(pr) {
    const { kind, id } = pr.story; const q = S.q, st = C.step(S), doneIt = () => emit({ t: 'do', id });
    if (kind === 'thing') { const T = D.THINGS[id]; if (T.scene) { if (wants(id)) talk(id, D.SCENES[T.scene], doneIt, T.scene); else H.toast('Not now.'); return; } talk(id, T.lines, wants(id) ? doneIt : null); return; }
    const P = D.SCRIPTS[id] || {}; if (D.CAST[id].marine !== true) pr.turn = { a: Math.atan2(H.player.y - pr.y, H.player.x - pr.x), t: performance.now() + 60000 };
    const asked = !!st && ((st.do || []).includes(id) || (st.also || []).includes(id));
    if (asked && P[q]) { talk(id, P[q], wants(id) ? doneIt : null); return; }
    if (!asked && P.first && S.ch[P.first.find((l) => l.ask).ask] == null) { talk(id, P.first, null); return; }
    if (asked && wants(id)) { doneIt(); }
    const idle = (P.idle || []).filter(([from]) => C.num(q) >= C.num(from)).pop(); const L = idle ? idle[1] : ['…']; pr.n = ((pr.n ?? -1) + 1) % L.length;
    H.toast(`${D.CAST[id].name}: ${L[pr.n].replace(/^“|”$/g, '')}`); H.tone(300, .07, 'triangle', .04, 50); H.tone(250, .09, 'triangle', .035, 30, .09);
  }

  // ---------- who stands where ----------
  const spotOf = (c) => c.spots.find((s) => C.within(S, s.from, s.to) && (s.step == null || S.s === s.step) && (s.after == null || S.s >= s.after));
  function cast() {
    const out = [], here = H.place(); if (!S.on) return out;
    for (const [id, c] of Object.entries(D.CAST)) { const s = spotOf(c); if (!s || s.place !== here) continue; const p = at(s.x, s.y); out.push({ kind: 'story', story: { kind: 'person', id }, r: 0, x: p.x, y: p.y, face: s.face || 0, act: s.act || c.act, label: id === 'watch1' || id === 'watch2' ? 'Talk to the Marine' : `Talk to ${c.name}` }); }
    for (const [id, t] of Object.entries(D.THINGS)) { if (t.place !== here || !C.within(S, t.from, t.to)) continue; const p = at(t.x, t.y); out.push({ kind: 'story', story: { kind: 'thing', id }, r: 0, x: p.x, y: p.y, look: t.kind, label: t.label }); }
    return out;
  }
  function place() {
    const L = H.props(), key = H.place() + ':' + S.on + ':' + S.q + ':' + S.s; if (key === builtKey && (!built.length || L.includes(built[0]))) return;
    for (let i = L.length - 1; i >= 0; i--) if (L[i].story) L.splice(i, 1); built = cast(); L.push(...built); builtKey = key;
  }
  const inZone = (z, x, y, pl) => pl === z.place && (!z.at || Math.hypot(x / TS - z.at[0], y / TS - z.at[1]) <= z.at[2]);
  const zoneOf = (id) => D.ZONES[id];

  // ---------- every step of the game ----------
  function tick() {
    if (!H) return;
    if (mirrored && !H.NET.online) { mirrored = false; S = read(); shownRank = C.rank(S); builtKey = ''; H.renderQuest(); }
    if (H.travelling()) return;
    const here = H.place(), p = H.player, now = performance.now();
    if (!S.on && here === 'sab-shore' && now - sentAt > 1500) { sentAt = now; emit({ t: 'land' }); }
    if (!S.on) { if (built.length) place(); return; }
    place(); mirrorFlags();
    const st = C.step(S); if (!st) return;
    if (st.scene === 'arrival' && here === 'sab-shore' && !cine && !sceneDone.arrival && p.state === 'move') startArrival();
    if (cine) p.invuln = Math.max(p.invuln, .5);
    if (now - sentAt < 1000) return;
    if (st.go && inZone(zoneOf(st.go), p.x, p.y, here)) { sentAt = now; emit({ t: 'enter', id: st.go }); }
    else if (st.regroup && !guest()) { const z = zoneOf(st.regroup), L = H.crew(); if (L.every((c) => inZone(z, c.x, c.y, c.place))) { sentAt = now; emit({ t: 'regroup' }); } }
  }

  // ---------- the arrival ----------
  function startArrival() { cine = { on: true, t0: null, t: 0 }; UI().close(); document.body.classList.add('cine'); }
  function skip() { if (cine && cine.t > .8) endArrival(); }
  function endArrival() { cine = null; sceneDone.arrival = true; document.body.classList.remove('cine'); if (!guest()) emit({ t: 'scene', id: 'arrival' }); }
  const CAPTIONS = [[1.2, 5.5, 'The Grand Line, at the foot of the Red Line'], [7, 11.5, 'Sabaody Archipelago, a forest standing in the sea'], [13, 17.5, 'Two years after Wano. There are no Straw Hats any more'], [19.5, 24.5, 'Every ship bound for the New World stops here']];
  function scene(ctx, VW, VH, now) {
    if (cine.t0 == null) cine.t0 = now; cine.t = (now - cine.t0) / 1000; const t = cine.t;
    if (t >= A().LEN) { endArrival(); return; }
    const crew = H.crew().slice(0, 4).map((c) => ({ sprite: c.id ? c.sprite : H.sprite }));
    A().arrival(ctx, t, H.ship(), H.figure, crew, now);
    ctx.fillStyle = '#05070b'; ctx.fillRect(0, 0, VW, 26); ctx.fillRect(0, VH - 40, VW, 40);
    const c = CAPTIONS.find(([a, b]) => t >= a && t < b); if (c) { ctx.globalAlpha = Math.min(1, (t - c[0]) * 2, (c[1] - t) * 2); ctx.font = '18px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#f8ecd4'; ctx.fillText(c[2], VW / 2, VH - 16); ctx.globalAlpha = 1; }
    ctx.font = '13px "Pixelify Sans", monospace'; ctx.textAlign = 'right'; ctx.fillStyle = '#8a8478'; ctx.fillText(`${H.IN.device === 'pad' ? 'A' : 'Enter or Space'}: skip`, VW - 8, 17); ctx.textAlign = 'left';
    const edge = Math.min(1, t / .8, (A().LEN - t) / .8); if (edge < 1) { ctx.fillStyle = `rgba(5,7,11,${1 - edge})`; ctx.fillRect(0, 0, VW, VH); }
  }

  // ---------- where the journal points ----------
  // the way there: the first door on the shortest road from here to that place
  function doorToward(from, to) { const seen = new Set([from]); let edge = PLACES.doorsOf(from).filter((d) => d.open && PLACES.has(d.to)).map((d) => [d.to, d]); for (let n = 0; n < 40 && edge.length; n++) { const hit = edge.find(([q]) => q === to); if (hit) return hit[1]; const next = []; for (const [q, first] of edge) { if (seen.has(q)) continue; seen.add(q); for (const d of PLACES.doorsOf(q)) if (d.open && PLACES.has(d.to) && !seen.has(d.to)) next.push([d.to, first]); } edge = next; } return null; }
  function goals() {
    const st = C.step(S); if (!S.on || !st) return []; const here = H.place(), out = [], doors = new Set();
    const toward = (pl) => { const d = doorToward(here, pl); if (d && !doors.has(d.id)) { doors.add(d.id); out.push({ x: d.x, y: d.y - 20 }); } };
    if (st.do) for (const id of st.do) { if (S.got[id]) continue; const c = D.CAST[id], s = c ? spotOf(c) : D.THINGS[id]; if (!s) continue; if (s.place === here) { const p = at(s.x, s.y); out.push({ x: p.x, y: p.y - (c ? 58 : 46) }); } else toward(s.place); }
    const z = st.go ? zoneOf(st.go) : st.regroup ? zoneOf(st.regroup) : st.at ? zoneOf(st.at) : null;
    if (z) { if (z.place !== here) toward(z.place); else if (z.at) { const p = at(z.at[0], z.at[1]); if (Math.hypot(H.player.x - p.x, H.player.y - p.y) > z.at[2] * TS * .8) out.push({ x: p.x, y: p.y - 30 }); } }
    return out;
  }

  // ---------- drawing ----------
  function draw(ctx, pr, now) {
    const x = Math.round(pr.x), y = Math.round(pr.y), { kind, id } = pr.story;
    if (kind === 'thing') { A().thing(ctx, pr.look, x, y, now); if (wants(id)) A().glint(ctx, x + 6, y - 24, now); return; }
    const c = D.CAST[id], me = talking && talking.who === id; if (pr.act === 'fish') A().fishing(ctx, x, y, now);
    const dir = pr.turn && pr.turn.t > now ? H.dirOf(pr.turn.a) : pr.face; if (pr.turn && Math.hypot(H.player.x - pr.x, H.player.y - pr.y) > 70) pr.turn = null;
    A().person(ctx, H.figure, { id, act: pr.act, x, y, dir, sprite: spriteOf(id) }, now, me && !c.marine);
  }
  // over the world: the arrows of the journal, the scene at the hull, the arrival
  function screen(ctx, VW, VH, now) {
    if (!H) return;
    if (cine) { scene(ctx, VW, VH, now); return; }
    if (talking && talking.scene === 'hull') { A().hull(ctx, talking.n > 1 ? talking.i / (talking.n - 1) : 0, H.ship(), H.figure, D.CAST.rayleigh.sprite, now); return; }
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
    if (!H || !S.on) return ''; const q = C.quest(S), row = (text, ok) => `<div style="font-size:18px;padding:2px 0 2px 14px;color:${ok ? 'var(--good)' : 'var(--txt)'}">${ok ? '◆' : '◇'} ${esc(text)}</div>`;
    let h = '';
    if (q) { const st = C.step(S); h += `<p style="font-size:20px;color:var(--gold);margin:4px 0 0">${esc(D.ACTS[q.act])}</p><p style="font-size:22px;margin:2px 0">${esc(q.title)}</p>`; h += q.steps.slice(0, S.s).map((v) => row(v.text, true)).join('') + row(line().text, false); if (st.note) h += `<div style="font-size:15px;padding-left:14px;color:var(--dim)">${esc(st.note)}</div>`; if (st.also) h += `<div style="font-size:15px;padding-left:14px;color:var(--dim)">${esc(extraOf(st))}</div>`; }
    else h += '<p style="font-size:18px">The story goes on in the next part.</p>';
    const past = D.QUESTS.filter((v) => S.done[v.id]); if (past.length) h += `<p style="font-size:18px;color:var(--dim);margin:12px 0 2px">Done</p>` + past.reverse().map((v) => row(v.title, true)).join('');
    return h;
  }

  return { init, forget, tick, use, draw, screen, message, joined, journal, line, skip, emit, get frozen() { return !!cine; }, get state() { return S; }, set state(v) { S = C.clean(v); builtKey = ''; shownRank = C.rank(S); mirrorFlags(); if (H) { store(); H.renderQuest(); } }, get talking() { return talking; }, get cine() { return cine; }, get built() { return built; }, goals, holdsAdmiral: () => S.on && !S.done.M25 && D.QUESTS.some((q) => q.id === 'M25') && C.num(S.q) < 25 };
})();

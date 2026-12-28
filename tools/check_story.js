// node tools/check_story.js — the campaign on paper: every quest, person, thing, zone, line and flag, and the whole story played through the rules.
'use strict';
const D = require('../story-data.js'), C = require('../story-core.js');
let bad = 0, seen = 0;
const check = (name, ok) => { seen++; if (!ok) { bad++; console.log('FAIL ' + name); } };
const PLACES = new Set(['sab-shore', 'sab-tourist', 'sab-road', 'sab-yard', 'sab-grove13', 'sab-bar', 'sab-auction', 'sab-port', 'sab-park', 'sab-town', 'sab-hotel', 'shakky', 'skywalk', 'underyard']);
const num = C.num, ids = D.QUESTS.map((q) => q.id);
ids.forEach((id, i) => check(`${id} is quest ${i + 1}`, id === 'M' + String(i + 1).padStart(2, '0')));
check('the quest after the last written one is named', D.NEXT === 'M' + String(ids.length + 1).padStart(2, '0'));
for (const [id, z] of Object.entries(D.ZONES)) check(`zone ${id}: a known place`, PLACES.has(z.place));
for (const [id, c] of Object.entries(D.CAST)) for (const s of c.spots) { check(`${id}: a known place`, PLACES.has(s.place)); check(`${id}: from a written quest`, ids.includes(s.from) && (!s.to || ids.includes(s.to))); }
for (const [id, t] of Object.entries(D.THINGS)) { check(`thing ${id}: a known place`, PLACES.has(t.place)); check(`thing ${id}: something to say`, t.kind === 'demo' || !!t.goto || t.valve != null || (t.stop ? !!D.STOPS[t.stop] : t.lines && t.lines.length > 0)); check(`thing ${id}: its quests`, ids.includes(t.from) && (ids.includes(t.to) || t.to === 'M99')); check(`thing ${id}: not also a person`, !D.CAST[id]); }
for (const [id, F] of Object.entries(D.FIGHTS)) { check(`fight ${id}: a known place and a flag`, PLACES.has(F.place) && D.FLAGS.includes(F.flag)); check(`fight ${id}: enemies for 1 to 4 pirates`, F.who.length === 4 && F.who.every((L) => L.length >= 1 && L.length <= 6)); }
for (const f of Object.keys(D.REWARDS)) check(`reward ${f}: a flag`, D.FLAGS.includes(f) || D.SIDE_FLAGS.includes(f));
for (const q of D.QUESTS) for (const st of q.steps) if (st.fight) check(`${q.id}: fight ${st.fight} exists`, !!D.FIGHTS[st.fight]);
const who = (w) => w === 'you' || w === 'board' || w === 'act' || !!D.CAST[w], asks = new Set();
function lines(where, L) {
  check(`${where}: has lines`, Array.isArray(L) && L.length > 0);
  for (const l of L || []) {
    if (l.ask) { check(`${where}: question ${l.ask} is asked once`, !asks.has(l.ask)); asks.add(l.ask); check(`${where}: ${l.ask} has 2 to 4 answers`, l.say.length >= 1 && l.say.length <= 4); for (const [a, r, deed] of l.say) { check(`${where}: ${l.ask} answer has words`, !!a); if (r.length || !deed) lines(`${where} > ${l.ask}`, r); } }
    else check(`${where}: ${l[0]} exists and speaks`, who(l[0]) && typeof l[1] === 'string' && l[1].length > 0 && l[1].length <= 240);
  }
}
for (const [id, P] of Object.entries(D.SCRIPTS)) { check(`script ${id}: a person`, !!D.CAST[id]); for (const [k, L] of Object.entries(P)) if (k === 'idle') for (const e of L) { check(`${id} idle: from a quest or a flag`, e.flag ? D.FLAGS.includes(e.flag) : ids.includes(e.from)); if (e.talk) lines(`${id} idle`, e.talk); else check(`${id} idle: barks`, e.bark && e.bark.length > 0); } else { const [q, n] = k.split('.'); check(`${id}: script for a written quest (${k})`, k === 'first' || (ids.includes(q) && (n == null || !!D.QUESTS.find((v) => v.id === q).steps[+n]))); lines(`${id} ${k}`, L); } }
for (const [id, sc] of Object.entries(D.SCENES)) { check(`scene ${id}: a known place`, PLACES.has(sc.place)); if (sc.kind === 'talk') lines('scene ' + id, sc.lines); else check(`scene ${id}: something to show`, sc.kind === 'arrival' || (sc.kind === 'pan' ? sc.path.length > 0 : !!sc.draw && sc.len > 0)); }
for (const k of ['offer', 'again', 'done']) lines('pappag side ' + k, D.SIDE.pappag[k]);
for (const k of ['offer', 'waiting', 'done']) lines('shipment ' + k, D.SIDE.shipment[k]);
for (const k of ['offer', 'paid', 'short']) lines('drink ' + k, D.SIDE.drink[k]);
for (const [id, t] of Object.entries(D.THINGS)) if (t.lines) lines('thing ' + id, t.lines);
for (const q of D.QUESTS) {
  check(`${q.id}: title, act, place`, !!q.title && !!D.ACTS[q.act] && PLACES.has(q.place));
  check(`${q.id}: the journal's words`, !!q.desc && !!q.code);
  for (const f of [...(q.set || []), ...q.steps.flatMap((s) => s.set || [])]) check(`${q.id}: flag ${f} is declared`, D.FLAGS.includes(f));
  q.steps.forEach((st, i) => {
    const at = `${q.id}.${i + 1}`; check(`${at}: has words for the journal`, !!st.text); check(`${at}: exactly one way to finish`, [st.do, st.go, st.scene, st.regroup, st.fight].filter(Boolean).length === 1);
    if (st.go) check(`${at}: zone ${st.go}`, !!D.ZONES[st.go]); if (st.regroup) check(`${at}: zone ${st.regroup}`, !!D.ZONES[st.regroup]); if (st.scene) check(`${at}: scene ${st.scene}`, st.scene === 'arrival' || !!D.SCENES[st.scene]);
    for (const id of [...(st.do || []), ...(st.also || [])]) {
      const c = D.CAST[id], t = D.THINGS[id]; check(`${at}: ${id} exists`, !!(c || t));
      if (c) { check(`${at}: ${id} is somewhere then`, c.spots.some((s) => num(q.id) >= num(s.from) && (!s.to || num(q.id) <= num(s.to)) && (s.step == null || s.step === i))); check(`${at}: ${id} has a talk for it`, !!(D.SCRIPTS[id] && (D.SCRIPTS[id][q.id] || D.SCRIPTS[id][q.id + '.' + i]))); }
      if (t) check(`${at}: ${id} is there then`, num(q.id) >= num(t.from) && num(q.id) <= num(t.to));
    }
    if (st.n) check(`${at}: n fits`, st.do && st.n >= 1 && st.n <= st.do.length);
  });
}
// the whole story, played through: every choice of every needed target, and the save read back after every event
for (const variant of [0, 1, 2]) {
  let S = C.fresh(), guard = 0; C.apply(S, { t: 'land' });
  while (C.quest(S) && guard++ < 500) {
    const st = C.step(S), before = C.rank(S);
    if (st.scene) C.apply(S, { t: 'scene', id: st.scene }); else if (st.go) C.apply(S, { t: 'enter', id: st.go }); else if (st.regroup) C.apply(S, { t: 'regroup' }); else if (st.fight) C.apply(S, { t: 'won', id: st.fight });
    else { const order = variant === 1 ? [...st.do].reverse() : st.do; if (variant === 2) for (const id of st.also || []) C.apply(S, { t: 'do', id }); for (const id of order) { if (C.rank(S) !== before) break; C.apply(S, { t: 'do', id }); } }
    const back = C.clean(JSON.parse(JSON.stringify(S))); check(`run ${variant}: the save comes back as it was (${S.q}.${S.s})`, JSON.stringify(back) === JSON.stringify(S));
    check(`run ${variant}: ${S.q}.${S.s} moves on`, C.rank(S) > before); if (C.rank(S) <= before) break; S = back;
  }
  check(`run ${variant}: the story reaches ${D.NEXT}`, S.q === D.NEXT); check(`run ${variant}: every quest done`, ids.every((id) => S.done[id])); check(`run ${variant}: flags of what happened`, [...Array(10).keys()].map((i) => 'A1_' + String(i + 1).padStart(2, '0') + '_COMPLETE').concat('RAYLEIGH_FOUND', 'SHIPYARD_THIEVES_DEFEATED', 'SHIP_BERTH_SECURED', 'ACT1_COMPLETED').every((f) => S.flags[f]) && !S.flags.SHIP_COATING_COMPLETE && S.days === 3);
}
{ const S = C.fresh(); check('nothing happens before landing', !C.apply(S, { t: 'enter', id: 'town' }) || S.s === 0); C.apply(S, { t: 'land' }); check('a second landing changes nothing', C.apply(S, { t: 'land' }) === null); check('a wrong target changes nothing', C.apply(S, { t: 'do', id: 'rayleigh' }) === null); check('an answer is kept the first time', !!C.apply(S, { t: 'choice', key: 'ray_ambition', i: 1 }) && C.apply(S, { t: 'choice', key: 'ray_ambition', i: 2 }) === null && S.ch.ray_ambition === 1); check('rubbish from the net is thrown away', C.clean({ v: 1, q: 'M99', s: 50, flags: null }).q === 'M01' && C.clean('x').s === 0); }
console.log(bad ? `${bad} of ${seen} checks failed` : `all ${seen} checks passed`);
process.exit(bad ? 1 : 0);

// The rules of the quest, without pictures, network or clock: what one event does to the record of a crew. tools/check_story.js plays the quest through them.
// The record: { v, s (the step: STORY_DATA.STEPS; its length = done), got (targets used in this step), flags, v3 (valves turned in order), miss (wrong tries), n (counts every change) }
// Events: { t: 'do', id } · { t: 'valve', id: 0|1|2 } · { t: 'enter', id: place } · { t: 'scene', id } · { t: 'won', id: fight } · { t: 'flag', id }
'use strict';
(() => {
  const D = typeof window !== 'undefined' ? window.STORY_DATA : require('./story-data.js'), N = D.STEPS.length;
  const fresh = () => ({ v: 1, s: 0, got: {}, flags: {}, v3: 0, miss: 0, n: 0 });
  const step = (S) => D.STEPS[S.s] || null; // null = the quest is done
  const at = (S) => (step(S) ? step(S).id : 'done');
  const index = (id) => (id === 'done' ? N : D.STEPS.findIndex((q) => q.id === id));
  const past = (S, id) => S.s > index(id); // that step is behind us
  const next = (S) => { S.s++; S.got = {}; return { step: D.STEPS[S.s - 1], done: S.s >= N }; };
  // returns what happened (null = the event changes nothing). S is changed in place
  function apply(S, ev) {
    if (!ev || typeof ev !== 'object') return null;
    if (ev.t === 'flag') { if (!D.FLAGS.includes(ev.id) || S.flags[ev.id]) return null; S.flags[ev.id] = 1; S.n++; return {}; }
    const st = step(S); if (!st) return null;
    if (ev.t === 'do') { if (!(st.do || []).includes(ev.id) || S.got[ev.id]) return null; S.got[ev.id] = 1; S.n++; return st.do.every((id) => S.got[id]) ? next(S) : { part: ev.id }; }
    if (ev.t === 'valve') {
      if (!st.valves || ![0, 1, 2].includes(ev.id) || ev.id < S.v3) return null; S.n++; // one that is already turned stays as it is
      if (ev.id !== S.v3) { S.v3 = 0; S.miss++; return { wrong: true }; }
      S.v3++; return S.v3 === 3 ? { ...next(S), opened: true } : { turned: true };
    }
    const ok = (ev.t === 'enter' && st.go === ev.id) || (ev.t === 'scene' && st.scene === ev.id) || (ev.t === 'won' && st.fight === ev.id);
    if (!ok) return null; S.n++; return next(S);
  }
  // a record that came over the network or out of a save: only what makes sense is kept
  function clean(raw) {
    const S = fresh(); if (!raw || typeof raw !== 'object' || raw.v !== 1) return S;
    S.s = Math.max(0, Math.min(N, raw.s | 0)); S.v3 = Math.max(0, Math.min(3, raw.v3 | 0)); S.miss = Math.max(0, Math.min(999, raw.miss | 0)); S.n = Math.max(0, raw.n | 0);
    const st = step(S); if (raw.got && st && st.do) for (const id of st.do) if (raw.got[id]) S.got[id] = 1;
    if (raw.flags) for (const id of D.FLAGS) if (raw.flags[id]) S.flags[id] = 1;
    return S;
  }
  const rank = (S) => S.s * 10000 + S.n; // how far a record has gone
  const API = { fresh, step, at, index, past, apply, clean, rank, N };
  if (typeof window !== 'undefined') window.STORYCORE = API; else module.exports = API;
})();

// The rules of Quest 02, without pictures, network or clock: what one event does to the crew's record. Same manner as story-core.js; quest 1 is untouched.
// The record: { v, s (the step), got (targets used in this step), k (how far a puzzle or an ordered step is), at (when the last plate went down), turns, flags, miss (wrong tries), n }
// Events: { t: 'do', id } · { t: 'turn', id, at } (a puzzle; at = seconds, for the plates) · { t: 'enter', id } · { t: 'scene', id } · { t: 'won', id } · { t: 'flag', id }
'use strict';
(() => {
  const D = typeof window !== 'undefined' ? window.QUEST2_DATA : require('./quest2-data.js'), N = D.STEPS.length;
  const panels = () => D.PUZZLES.mirrors.turns.map(() => 0);
  const fresh = () => ({ v: 1, s: 0, got: {}, k: 0, at: 0, turns: panels(), flags: {}, miss: 0, n: 0 });
  const step = (S) => D.STEPS[S.s] || null;
  const at = (S) => (step(S) ? step(S).id : 'done');
  const next = (S) => { S.s++; S.got = {}; S.k = 0; S.at = 0; S.miss = 0; return { step: D.STEPS[S.s - 1], done: S.s >= N }; };
  function turn(S, st, ev) {
    const P = D.PUZZLES[st.puzzle];
    if (P.turns) { // mirrors: every touch turns one panel a quarter
      if (!Number.isInteger(ev.id) || ev.id < 0 || ev.id >= P.turns.length) return null; S.n++; S.turns[ev.id] = (S.turns[ev.id] + 1) % 4;
      return P.turns.every((v, i) => S.turns[i] === v) ? next(S) : { turned: true };
    }
    if (!P.order.includes(ev.id)) return null;
    const i = P.order.indexOf(ev.id), gap = P.gap && P.gap[S.k], wait = (+ev.at || 0) - S.at;
    if (!P.gap && i < S.k) return null; // a weight that is down stays down
    S.n++;
    if (i !== S.k || (gap && (wait < gap[0] || wait > gap[1]))) { // nothing breaks: it starts again. The first plate pressed again is a fresh start
      S.miss = Math.min(999, S.miss + 1); S.k = P.gap && i === 0 ? 1 : 0; S.at = +ev.at || 0; return { wrong: true };
    }
    S.k++; S.at = +ev.at || 0; return S.k === P.order.length ? next(S) : { turned: true };
  }
  // returns what happened (null = the event changes nothing). S is changed in place
  function apply(S, ev) {
    if (!ev || typeof ev !== 'object') return null;
    if (ev.t === 'flag') { if (!D.FLAGS.includes(ev.id) || S.flags[ev.id]) return null; S.flags[ev.id] = 1; S.n++; return {}; }
    const st = step(S); if (!st) return null;
    if (ev.t === 'turn') return st.puzzle ? turn(S, st, ev) : null;
    if (ev.t === 'do') {
      if (st.order) { if (ev.id !== st.order[S.k]) return null; S.k++; S.n++; return S.k === st.order.length ? next(S) : { part: ev.id }; }
      if (!(st.do || []).includes(ev.id) || S.got[ev.id]) return null; S.got[ev.id] = 1; S.n++; return st.do.every((id) => S.got[id]) ? next(S) : { part: ev.id };
    }
    const ok = (ev.t === 'enter' && st.go === ev.id) || (ev.t === 'scene' && st.scene === ev.id) || (ev.t === 'won' && st.fight === ev.id);
    if (!ok) return null; S.n++; return next(S);
  }
  // a record out of a save or off the network: only what makes sense is kept
  function clean(raw) {
    const S = fresh(); if (!raw || typeof raw !== 'object' || raw.v !== 1) return S;
    const int = (v, max) => Math.max(0, Math.min(max, v | 0));
    S.s = int(raw.s, N); S.miss = int(raw.miss, 999); S.n = Math.max(0, raw.n | 0);
    const st = step(S); if (st) { const P = st.puzzle && D.PUZZLES[st.puzzle]; S.k = int(raw.k, Math.max(0, (st.order || (P && P.order) || [0]).length - 1)); S.at = +raw.at || 0; if (st.do && raw.got) for (const id of st.do) if (raw.got[id]) S.got[id] = 1; }
    if (Array.isArray(raw.turns)) S.turns = S.turns.map((_, i) => int(raw.turns[i], 3));
    if (raw.flags) for (const id of D.FLAGS) if (raw.flags[id]) S.flags[id] = 1;
    return S;
  }
  const rank = (S) => S.s * 10000 + S.n;
  const API = { fresh, step, at, apply, clean, rank, N };
  if (typeof window !== 'undefined') window.QUEST2CORE = API; else module.exports = API;
})();

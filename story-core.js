// The rules of the story, without pictures, network or clock: what one event does to the record of a crew. tools/check_story.js plays the whole campaign through them.
// The record: { v, on, q (the quest we are in), s (its step), got (targets done in this step), done, flags, ch (answers given), n (counts every change) }
// Events: { t: 'flag', id } (side stories) · { t: 'land' } · { t: 'scene', id } · { t: 'won', id: fight } · { t: 'regroup' } · { t: 'enter', id: zone } · { t: 'do', id: target } · { t: 'choice', key, i }
'use strict';
(() => {
  const D = typeof window !== 'undefined' ? window.STORY_DATA : require('./story-data.js');
  const IDS = D.QUESTS.map((q) => q.id), num = (id) => +String(id).slice(1) || 0;
  const fresh = () => ({ v: 2, on: 0, q: IDS[0], s: 0, got: {}, done: {}, flags: {}, ch: {}, n: 0 });
  const quest = (S) => D.QUESTS.find((q) => q.id === S.q) || null; // null = everything written so far is done
  const step = (S) => { const q = quest(S); return q ? q.steps[S.s] : null; };
  // from one quest to another, both included. to left out = for ever
  const within = (S, from, to) => num(S.q) >= num(from) && (to == null || num(S.q) <= num(to));
  const need = (st) => (st.do ? st.n || st.do.length : 0), have = (S, st) => (st.do || []).filter((id) => S.got[id]).length;

  function advance(S) {
    const q = quest(S), st = step(S); for (const f of st.set || []) S.flags[f] = 1; S.got = {}; S.s++;
    if (S.s < q.steps.length) return { step: st };
    for (const f of q.set || []) S.flags[f] = 1; if (q.days) S.days = q.days; S.done[q.id] = 1; S.q = 'M' + String(num(q.id) + 1).padStart(2, '0'); S.s = 0; return { step: st, quest: q };
  }
  // returns what happened ({ step, quest } when something was completed), or null when the event changes nothing. S is changed in place
  function apply(S, ev) {
    const st = step(S); if (!ev || typeof ev !== 'object') return null;
    if (ev.t === 'choice') { if (typeof ev.key !== 'string' || !/^\w{1,24}$/.test(ev.key) || S.ch[ev.key] != null) return null; S.ch[ev.key] = Math.max(0, Math.min(9, ev.i | 0)); S.n++; return {}; }
    if (ev.t === 'flag') { if (!D.SIDE_FLAGS.includes(ev.id) || S.flags[ev.id]) return null; S.flags[ev.id] = 1; S.n++; return {}; }
    // a fight won: the step that asked for it goes on; a fight of a side story leaves its flag behind
    if (ev.t === 'won') { const F = D.FIGHTS[ev.id]; if (!F) return null; const fresh = F.flag && !S.flags[F.flag]; if (fresh) S.flags[F.flag] = 1; if (st && st.fight === ev.id) { S.n++; return advance(S); } if (!fresh) return null; S.n++; return {}; }
    if (!st) return null;
    if (ev.t === 'land') { if (S.on) return null; S.on = 1; S.n++; return { cue: st.scene || null }; }
    let ok = false, part = false;
    if (ev.t === 'scene') ok = st.scene === ev.id; else if (ev.t === 'regroup') ok = !!st.regroup; else if (ev.t === 'enter') ok = st.go === ev.id;
    else if (ev.t === 'do') { const wanted = (st.do || []).includes(ev.id) || (st.also || []).includes(ev.id); if (!wanted || S.got[ev.id]) return null; S.got[ev.id] = 1; part = true; ok = !!st.do && have(S, st) >= need(st); }
    if (!ok) { if (!part) return null; S.n++; return {}; }
    S.n++; return advance(S);
  }
  // a record that came over the network or out of a save: only what makes sense is kept
  function clean(raw) {
    const S = fresh(); if (!raw || typeof raw !== 'object' || raw.v !== 2) return S;
    S.on = raw.on ? 1 : 0; if (typeof raw.q === 'string' && /^M\d\d$/.test(raw.q) && num(raw.q) >= 1 && num(raw.q) <= num(IDS[IDS.length - 1]) + 1) S.q = raw.q;
    const q = quest(S); S.s = q ? Math.max(0, Math.min(q.steps.length - 1, raw.s | 0)) : 0;
    for (const k of ['got', 'done', 'flags']) if (raw[k] && typeof raw[k] === 'object') for (const id of Object.keys(raw[k]).slice(0, 80)) if (/^\w{1,32}$/.test(id) && raw[k][id]) S[k][id] = 1;
    if (raw.ch && typeof raw.ch === 'object') for (const id of Object.keys(raw.ch).slice(0, 80)) if (/^\w{1,24}$/.test(id)) S.ch[id] = Math.max(0, Math.min(9, raw.ch[id] | 0));
    S.n = Math.max(0, raw.n | 0); if (raw.days > 0) S.days = Math.min(9, raw.days | 0); return S;
  }
  const rank = (S) => num(S.q) * 100 + S.s; // how far a record has gone
  const API = { fresh, quest, step, within, need, have, apply, clean, rank, num };
  if (typeof window !== 'undefined') window.STORYCORE = API; else module.exports = API;
})();

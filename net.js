// Mare dei Sogni — online rooms. Only the connection lives here (codes, joining, leaving, timeouts); what the messages mean is in game.js, section CO-OP.
// Two roads to the same room. Direct: the browsers talk to each other (WebRTC), and the free PeerJS server only finds the host from the code. Relay: through a public server (relay.js), slower, but it works where networks forbid the direct one.
// The host waits on both. A guest tries the direct road first and rings on the other a moment later; the first that answers is kept.
'use strict';
window.NET = (() => {
  const VERSION = 115; // raise it whenever a message changes: different versions cannot share a room
  const PREFIX = 'mare-dei-sogni-isle-', LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', CODE_LEN = 5;
  const SILENCE = 9000, JOIN_WAIT = 25000, OPEN_WAIT = 12000, HEAD_START = 4000, RELAY_GAP = 80, LAST_CALL = 10000; // ms. HEAD_START = how long the direct road runs alone · LAST_CALL = how long the relay may still ring once the direct road has failed · RELAY_GAP = positions pass the relay at most this often
  const now = () => performance.now(); // never the clock of the computer: when that one is put right in the middle of a game, everybody would look silent for hours
  const on = { open() {}, msg() {}, peer() {}, leave() {}, end() {} };
  let role = null, peer = null, station = null, stop = null, code = '', myId = 0, nextId = 1, busy = false, timer = null, ticker = null, session = 0;
  const conns = new Map(); // host: id -> { conn, last } · guest: 0 -> { conn, last }

  const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LEN);
  const newCode = () => [...crypto.getRandomValues(new Uint8Array(CODE_LEN))].map((n) => LETTERS[n % LETTERS.length]).join('');
  let lib = null;
  const loadLib = () => lib || (lib = new Promise((ok, no) => { if (window.Peer) return ok(); const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = ok; s.onerror = () => { lib = null; no(new Error('The online part of the game could not be loaded.')); }; document.head.appendChild(s); }));
  const makePeer = (id) => { const o = { debug: 0, ...(window.MDS_BROKER || {}) }; return id ? new Peer(id, o) : new Peer(o); };
  const WHY = { 'peer-unavailable': 'No open room with that code. Check it with the host.', network: 'Can’t reach the online service. Check your connection and try again.', 'server-error': 'The online service is not answering. Try again in a minute.', 'socket-error': 'Can’t reach the online service. Try again.', 'socket-closed': 'Can’t reach the online service. Try again.', 'browser-incompatible': 'This browser can’t play online. Try Chrome, Edge or Firefox.', webrtc: 'The direct connection failed. One of the two networks may be blocking it.', relay: 'Can’t reach the online service. Check your connection, or an ad blocker or firewall that stops it.' };
  const explain = (e) => new Error(WHY[e && e.type] || (e && e.message) || 'The connection failed.');

  const raw = (c, m) => { try { if (c && c.open) c.send(m); } catch (e) {} };
  const backlog = (c) => (c.dataChannel ? c.dataChannel.bufferedAmount : 0) > 60000; // slow line: skip position updates, never events
  const send = (id, m, skippable) => { const k = conns.get(id); if (!k || (skippable && backlog(k.conn))) return; if (skippable && k.conn.relay) { const t = performance.now(); if (t - (k.pos || 0) < RELAY_GAP) return; k.pos = t; } raw(k.conn, m); };
  const all = (m, except, skippable) => { for (const id of conns.keys()) if (id !== except) send(id, m, skippable); };

  // a worker keeps the shared island alive while the tab is in the background (normal timers almost stop there)
  function startTicker() { try { const u = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'], { type: 'text/javascript' })); ticker = new Worker(u); URL.revokeObjectURL(u); ticker.onmessage = () => on.tick && on.tick(); } catch (e) { ticker = null; } }
  function watch() { timer = setInterval(() => { const t = now(); for (const [id, k] of [...conns]) if (t - k.last > SILENCE) drop(id, 'timeout'); }, 1000); startTicker(); }
  function drop(id, why) {
    const k = conns.get(id); if (!k) return; conns.delete(id); try { k.conn.close(); } catch (e) {}
    if (role === 'host') on.leave(id, why); else finish('The host left or the connection dropped.', why !== 'closed' && code); // the second word of on.end: the room to knock on again, nothing when the host has closed it for good
  }
  function shut() { session++; clearInterval(timer); if (ticker) ticker.terminate(); ticker = null; const p = peer, r = station; peer = station = null; role = null; code = ''; busy = false; conns.clear(); if (p) try { p.destroy(); } catch (e) {} if (r) r.close(); }
  function finish(reason, again) { if (!role) return; shut(); on.end(reason, again || ''); }
  const feed = (id, conn) => (m) => { const k = conns.get(id); if (!k || k.conn !== conn || !m || typeof m !== 'object') return; k.last = now(); if (m.k === 'bye') return drop(id, m.closed ? 'closed' : 'left'); on.msg(id, m); };

  function accept(conn, max) {
    conn.on('open', () => {
      const M = conn.metadata || {}, v = M.v, twin = [...conns].filter(([, k]) => k.tab && k.tab === M.tab); let no = null;
      const ghost = (id, k) => { if (conns.get(id) === k && now() - k.last > 700) drop(id, 'left'); }; // the same tab, loaded again: its old self is only a ghost. A quick reload is looked at once more a moment later, or friends would see it stand there for nine seconds
      for (const [id, k] of twin) if (k.ring !== M.ring) { ghost(id, k); setTimeout(ghost, 1500, id, k); }
      const others = [...conns.values()].filter((k) => (!k.ring || k.ring !== M.ring) && !(k.tab && k.tab === M.tab)).length; // the same guest arriving by both roads counts once, and a ghost takes nobody's place
      if (v !== VERSION) no = v > VERSION ? 'The host has an older version of the game: they should reload the page and open a new room.' : 'The host has a newer version of the game. Reload the page.'; else if (others + 1 >= max) no = `That room is full (${max} pirates).`;
      if (no) { raw(conn, { k: 'no', why: no, v: VERSION }); setTimeout(() => conn.close(), 800); return; }
      const id = nextId++; conns.set(id, { conn, last: now(), tab: M.tab, ring: M.ring });
      conn.on('data', feed(id, conn)); conn.on('close', () => { if ((conns.get(id) || {}).conn === conn) drop(id, 'left'); }); conn.on('error', () => {});
      raw(conn, { k: 'you', id }); on.peer(id);
    });
  }

  // want = the code this host had before the page was loaded again: that room or none, so that friends who are knocking find it
  const DEVONLY = () => { if (window.MDSGATE && window.MDSGATE.isolated) throw new Error('Developer Testing Mode is offline only. Leave it to play with friends.'); };

  async function host(max, want) {
    DEVONLY();
    if (role || busy) throw new Error('Already online.'); busy = true; const s = ++session, gone = () => { if (s !== session) throw new Error('Cancelled.'); };
    try {
      let c = '', first = null;
      for (let tries = 0; ; tries++) {
        c = want || newCode(); const direct = loadLib().then(() => new Promise((ok, no) => {
          const p = peer = makePeer(PREFIX + c), t = setTimeout(() => no({ type: 'network' }), OPEN_WAIT);
          p.on('open', () => { clearTimeout(t); ok('direct'); }); p.on('error', (e) => { clearTimeout(t); no(e); });
          p.on('connection', (conn) => accept(conn, max));
          p.on('disconnected', () => setTimeout(() => { if (peer === p && !p.destroyed) try { p.reconnect(); } catch (e) {} }, 2500)); // keeps the code valid for late friends
        }));
        const r = await RELAY.open(c, 'host').catch(() => null); if (s !== session) { if (r) r.close(); gone(); } station = r; if (r) r.listen((conn) => accept(conn, max));
        // one road is enough to open the room. The other keeps trying by itself
        first = await Promise.any([direct, r ? r.up(OPEN_WAIT).then(() => 'relay') : Promise.reject({ type: 'relay' })]).catch((e) => e.errors[0]); direct.catch(() => {});
        const taken = first !== 'direct' && await Promise.race([direct.then(() => 0, (e) => e && e.type === 'unavailable-id'), new Promise((q) => setTimeout(q, 2500))]); if (want && s === session && (taken || (first && first.type === 'unavailable-id'))) throw { type: 'unavailable-id' }; /* somebody still answers to that code: try again in a moment */ if (s === session && (taken || (first && first.type === 'unavailable-id')) && tries < 4) { if (peer) peer.destroy(); peer = null; if (r) r.close(); station = null; continue; } break;
      }
      gone(); if (typeof first !== 'string') throw first; role = 'host'; code = c; myId = 0; nextId = 1; busy = false; on.open(); watch(); return c;
    } catch (e) { if (s === session) { if (peer) try { peer.destroy(); } catch (q) {} if (station) station.close(); busy = false; peer = station = null; } throw e instanceof Error && !e.type ? e : explain(e); }
  }

  const TAB = (() => { try { const v = sessionStorage.getItem('mds.tab') || Math.random().toString(36).slice(2, 12); sessionStorage.setItem('mds.tab', v); return v; } catch (e) { return Math.random().toString(36).slice(2, 12); } })();
  async function join(raws) {
    DEVONLY();
    const c = cleanCode(raws); if (c.length !== CODE_LEN) throw new Error(`A room code has ${CODE_LEN} letters or numbers.`);
    if (role || busy) throw new Error('Already online.'); busy = true; const s = ++session, meta = { v: VERSION, tab: TAB, ring: Math.random().toString(36).slice(2, 12) }; let p = null, r = null, ring = null, done = false; const tried = []; let soon = 0; const why = { direct: null, relay: null };
    try {
      await new Promise((ok, no) => {
        const end = (f, v) => { if (done) return; done = true; clearTimeout(limit); clearTimeout(late); clearTimeout(soon); if (ring) ring.stop(); f(v); }, limit = setTimeout(() => end(no, verdict()), JOIN_WAIT); stop = () => end(no, new Error('Cancelled.'));
        const verdict = () => (why.direct === 'peer-unavailable' && r && r.ready ? { type: 'peer-unavailable' } : why.direct && why.direct !== 'webrtc' && why.direct !== 'peer-unavailable' && !(r && r.ready) ? { type: 'relay' } : why.direct === 'peer-unavailable' ? { type: 'peer-unavailable' } : { type: 'webrtc' });
        const greet = (conn) => { // whoever says "you" first wins
          tried.push(conn); const first = (m) => { if (!m) return; if (m.k === 'no') return end(no, Object.assign(new Error(m.why), { version: m.v })); if (m.k !== 'you') return; conn.off('data', first); if (done || s !== session) return conn.close(); conns.set(0, { conn, last: now() }); conn.on('data', feed(0, conn)); myId = m.id; role = 'guest'; code = c; busy = false; end(ok); };
          conn.on('data', first); conn.on('close', () => { if (role === 'guest' && (conns.get(0) || {}).conn === conn) drop(0, 'left'); });
        };
        const knock = () => { clearTimeout(late); if (ring || done || !r) return; ring = r.call(meta); ring.on(greet); }, late = setTimeout(knock, HEAD_START);
        RELAY.open(c, 'guest').then((q) => { if (done || s !== session) return q.close(); r = station = q; if (why.direct) knock(); }, () => { why.relay = 'relay'; });
        loadLib().then(() => { if (done || s !== session) return; p = peer = makePeer(); const bad = (e) => { why.direct = (e && e.type) || 'webrtc'; knock(); clearTimeout(soon); soon = setTimeout(() => end(no, verdict()), why.direct === 'peer-unavailable' && r && r.ready ? LAST_CALL / 2 : LAST_CALL); // both roads work and nobody answers: a wrong code, say it soon
          }; p.on('error', bad); p.on('open', () => { if (done) return; const conn = p.connect(PREFIX + c, { reliable: true, serialization: 'json', metadata: meta }); conn.on('error', bad); greet(conn); }); }, () => { why.direct = 'network'; knock(); });
      });
      const won = conns.get(0).conn; for (const q of tried) if (q !== won) try { q.close(); } catch (e) {} if (won.relay) { if (p) p.destroy(); peer = null; } else if (r) { r.close(); station = null; } watch(); return c;
    } catch (e) { done = true; if (s === session) { busy = false; peer = station = null; } if (p) try { p.destroy(); } catch (q) {} if (r) r.close(); throw e instanceof Error && !e.type ? e : explain(e); }
  }

  function leave() { if (!role && !busy) return; all({ k: 'bye', closed: 1 }); /* leaving on purpose. A page that is only closed or loaded again says a plain bye */ const p = peer, r = station; peer = station = null; const was = role; session++; clearInterval(timer); if (ticker) ticker.terminate(); ticker = null; role = null; code = ''; busy = false; conns.clear(); if (stop) stop(); stop = null; setTimeout(() => { if (p) try { p.destroy(); } catch (e) {} if (r) r.close(); }, 250); if (was) on.end(null); }
  addEventListener('pagehide', () => { if (role) all({ k: 'bye' }); });

  return { on, host, join, leave, send, all, cleanCode, CODE_LEN, get role() { return role; }, get online() { return !!role; }, get isHost() { return role === 'host'; }, get isGuest() { return role === 'guest'; }, get busy() { return busy; }, get code() { return code; }, get id() { return myId; }, VERSION, get relayed() { return [...conns.values()].some((k) => k.conn.relay); }, link: () => location.href.split(/[?#]/)[0] + '?room=' + code };
})();

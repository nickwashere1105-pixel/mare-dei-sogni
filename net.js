// Mare dei Sogni — online rooms. Only the connection lives here (codes, joining, leaving, timeouts); what the messages mean is in game.js, section CO-OP.
// Browsers talk directly to each other (WebRTC). The free PeerJS server is only used to find the host from the room code.
'use strict';
window.NET = (() => {
  const VERSION = 13; // raise it whenever a message changes: different versions cannot share a room
  const PREFIX = 'mare-dei-sogni-isle-', LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', CODE_LEN = 5;
  const SILENCE = 9000, JOIN_WAIT = 20000; // ms
  const on = { msg() {}, peer() {}, leave() {}, end() {} };
  let role = null, peer = null, code = '', myId = 0, nextId = 1, busy = false, timer = null, ticker = null, session = 0;
  const conns = new Map(); // host: id -> { conn, last } · guest: 0 -> { conn, last }

  const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LEN);
  const newCode = () => [...crypto.getRandomValues(new Uint8Array(CODE_LEN))].map((n) => LETTERS[n % LETTERS.length]).join('');
  let lib = null;
  const loadLib = () => lib || (lib = new Promise((ok, no) => { if (window.Peer) return ok(); const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = ok; s.onerror = () => { lib = null; no(new Error('The online part of the game could not be loaded.')); }; document.head.appendChild(s); }));
  const makePeer = (id) => { const o = { debug: 0, ...(window.MDS_BROKER || {}) }; return id ? new Peer(id, o) : new Peer(o); };
  const WHY = { 'peer-unavailable': 'No open room with that code. Check it with the host.', network: 'Can’t reach the online service. Check your connection and try again.', 'server-error': 'The online service is not answering. Try again in a minute.', 'socket-error': 'Can’t reach the online service. Try again.', 'socket-closed': 'Can’t reach the online service. Try again.', 'browser-incompatible': 'This browser can’t play online. Try Chrome, Edge or Firefox.', webrtc: 'The direct connection failed. One of the two networks may be blocking it.' };
  const explain = (e) => new Error(WHY[e && e.type] || (e && e.message) || 'The connection failed.');

  const raw = (c, m) => { try { if (c && c.open) c.send(m); } catch (e) {} };
  const backlog = (c) => (c.dataChannel ? c.dataChannel.bufferedAmount : 0) > 60000; // slow line: skip position updates, never events
  const send = (id, m, skippable) => { const k = conns.get(id); if (k && !(skippable && backlog(k.conn))) raw(k.conn, m); };
  const all = (m, except, skippable) => { for (const id of conns.keys()) if (id !== except) send(id, m, skippable); };

  // a worker keeps the shared island alive while the tab is in the background (normal timers almost stop there)
  function startTicker() { try { const u = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'], { type: 'text/javascript' })); ticker = new Worker(u); URL.revokeObjectURL(u); ticker.onmessage = () => on.tick && on.tick(); } catch (e) { ticker = null; } }
  function watch() { timer = setInterval(() => { const now = Date.now(); for (const [id, k] of [...conns]) if (now - k.last > SILENCE) drop(id, 'timeout'); }, 1000); startTicker(); }
  function drop(id, why) {
    const k = conns.get(id); if (!k) return; conns.delete(id); try { k.conn.close(); } catch (e) {}
    if (role === 'host') on.leave(id, why); else finish('The host left or the connection dropped.');
  }
  function shut() { session++; clearInterval(timer); if (ticker) ticker.terminate(); ticker = null; const p = peer; peer = null; role = null; code = ''; busy = false; conns.clear(); if (p) try { p.destroy(); } catch (e) {} }
  function finish(reason) { if (!role) return; shut(); on.end(reason); }
  const feed = (id, conn) => (m) => { const k = conns.get(id); if (!k || k.conn !== conn || !m || typeof m !== 'object') return; k.last = Date.now(); if (m.k === 'bye') return drop(id, 'left'); on.msg(id, m); };

  function accept(conn, max) {
    conn.on('open', () => {
      const v = conn.metadata && conn.metadata.v; let no = null;
      if (v !== VERSION) no = 'The host has a different version of the game. Both of you should reload the page.'; else if (conns.size + 1 >= max) no = `That room is full (${max} pirates).`;
      if (no) { raw(conn, { k: 'no', why: no }); setTimeout(() => conn.close(), 800); return; }
      const id = nextId++; conns.set(id, { conn, last: Date.now() });
      conn.on('data', feed(id, conn)); conn.on('close', () => { if ((conns.get(id) || {}).conn === conn) drop(id, 'left'); }); conn.on('error', () => {});
      raw(conn, { k: 'you', id }); on.peer(id);
    });
  }

  async function host(max) {
    if (role || busy) throw new Error('Already online.'); busy = true; const s = ++session;
    try {
      await loadLib();
      for (let tries = 0; ; tries++) {
        const c = newCode();
        try {
          await new Promise((ok, no) => {
            const p = peer = makePeer(PREFIX + c), t = setTimeout(() => no({ type: 'network' }), JOIN_WAIT);
            p.on('open', () => { clearTimeout(t); ok(); }); p.on('error', (e) => { clearTimeout(t); no(e); });
            p.on('connection', (conn) => accept(conn, max));
            p.on('disconnected', () => setTimeout(() => { if (peer === p && !p.destroyed) try { p.reconnect(); } catch (e) {} }, 2500)); // keeps the code valid for late friends
          });
          if (s !== session) throw new Error('Cancelled.');
          role = 'host'; code = c; myId = 0; nextId = 1; busy = false; watch(); return c;
        } catch (e) { if (peer) peer.destroy(); if (e.type !== 'unavailable-id' || tries > 3) throw e; }
      }
    } catch (e) { busy = false; peer = null; throw e instanceof Error && !e.type ? e : explain(e); }
  }

  async function join(raws) {
    const c = cleanCode(raws); if (c.length !== CODE_LEN) throw new Error(`A room code has ${CODE_LEN} letters or numbers.`);
    if (role || busy) throw new Error('Already online.'); busy = true; const s = ++session;
    try {
      await loadLib();
      await new Promise((ok, no) => {
        const p = peer = makePeer(), t = setTimeout(() => no({ type: 'webrtc' }), JOIN_WAIT), fail = (e) => { clearTimeout(t); no(e); };
        p.on('error', fail);
        p.on('open', () => {
          if (s !== session) return fail(new Error('Cancelled.'));
          const conn = p.connect(PREFIX + c, { reliable: true, serialization: 'json', metadata: { v: VERSION } });
          conn.on('error', fail);
          conn.on('close', () => { if (role === 'guest' && peer === p) drop(0, 'left'); else fail({ type: 'webrtc' }); });
          const first = (m) => { if (!m) return; if (m.k === 'no') return fail(new Error(m.why)); if (m.k !== 'you') return; clearTimeout(t); conn.off('data', first); myId = m.id; role = 'guest'; code = c; conns.set(0, { conn, last: Date.now() }); conn.on('data', feed(0, conn)); busy = false; watch(); ok(); };
          conn.on('data', first);
        });
      });
      return c;
    } catch (e) { busy = false; const p = peer; peer = null; if (p) p.destroy(); throw e instanceof Error && !e.type ? e : explain(e); }
  }

  function leave() { if (!role && !busy) return; all({ k: 'bye' }); const p = peer; peer = null; const was = role; session++; clearInterval(timer); if (ticker) ticker.terminate(); ticker = null; role = null; code = ''; busy = false; conns.clear(); setTimeout(() => { if (p) try { p.destroy(); } catch (e) {} }, 250); if (was) on.end(null); }
  addEventListener('pagehide', () => { if (role) all({ k: 'bye' }); });

  return { on, host, join, leave, send, all, cleanCode, CODE_LEN, get role() { return role; }, get online() { return !!role; }, get isHost() { return role === 'host'; }, get isGuest() { return role === 'guest'; }, get busy() { return busy; }, get code() { return code; }, get id() { return myId; }, link: () => location.href.split(/[?#]/)[0] + '?room=' + code };
})();

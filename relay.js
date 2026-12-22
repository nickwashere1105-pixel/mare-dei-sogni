// Mare dei Sogni: the second road between friends. When two networks do not let the browsers talk directly (many routers and phone lines do not), the messages pass through a public MQTT server.
// net.js decides when to use it. open(code, 'host' | 'guest') → the station of a room; station.listen(f) for the host, station.call(meta) for a guest. What comes out looks like a PeerJS connection: open, send, close, on('open' | 'data' | 'close').
// These servers are free and open to anybody, so everything is encrypted with a key made from the room code. The code is short: this keeps strangers from reading or disturbing a game by chance, it is not made for secrets.
'use strict';
window.RELAY = (() => {
  const SERVERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'], PING = 20000, RETRY = 3000, HELLO = 1500;
  const te = new TextEncoder(), td = new TextDecoder(), rid = () => [...crypto.getRandomValues(new Uint8Array(9))].map((n) => (n % 36).toString(36)).join('');

  // ================= the few words of MQTT 3.1.1 that are needed =================
  const str = (s) => { const b = te.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  function packet(head, ...parts) { let n = parts.reduce((a, p) => a + p.length, 0); const L = []; do { let b = n & 127; n >>= 7; if (n) b |= 128; L.push(b); } while (n); const out = new Uint8Array(1 + L.length + parts.reduce((a, p) => a + p.length, 0)); out[0] = head; out.set(L, 1); let i = 1 + L.length; for (const p of parts) { out.set(p, i); i += p.length; } return out; }
  // one server: connects, stays connected, and tells the station what arrives
  function server(url, topics, on) {
    let ws = null, dead = false, ready = false, ping = 0, again = 0, buf = new Uint8Array(0);
    const S = { url, get ready() { return ready; }, get waiting() { return ws ? ws.bufferedAmount : 0; }, publish(topic, data) { if (ready && ws.readyState === 1) ws.send(packet(0x30, str(topic), data)); }, stop() { dead = true; ready = false; clearInterval(ping); clearTimeout(again); try { ws && ws.close(); } catch (e) {} } };
    function read() { // a message can arrive in pieces, or several together
      for (;;) { let n = 0, k = 1, m = 1; for (;; k++) { if (k >= buf.length) return; if (k > 4) { ws.close(); return; } n += (buf[k] & 127) * m; m *= 128; if (!(buf[k] & 128)) break; } const at = k + 1; if (buf.length < at + n) return; const type = buf[0] >> 4, body = buf.subarray(at, at + n); buf = buf.slice(at + n);
        if (type === 2) { if (body[1]) { ws.close(); return; } ws.send(packet(0x82, [0, 1], ...topics.map((t) => [...str(t), 0]))); } else if (type === 9) { ready = true; on.ready(S); } else if (type === 3) { const l = (body[0] << 8) | body[1]; on.data(S, td.decode(body.subarray(2, 2 + l)), body.slice(2 + l)); } }
    }
    function start() {
      if (dead) return; buf = new Uint8Array(0); const w = ws = (() => { try { return new WebSocket(url, 'mqtt'); } catch (e) { return null; } })(); if (!w) return; w.binaryType = 'arraybuffer';
      w.onopen = () => { if (dead) return w.close(); w.send(packet(0x10, str('MQTT'), [4, 2, 0, 60], str('mds' + rid()))); clearInterval(ping); ping = setInterval(() => { if (w.readyState === 1) w.send(packet(0xc0)); }, PING); };
      w.onmessage = (e) => { const d = new Uint8Array(e.data), b = new Uint8Array(buf.length + d.length); b.set(buf); b.set(d, buf.length); buf = b; read(); };
      w.onclose = () => { ready = false; clearInterval(ping); if (!dead) again = setTimeout(start, RETRY); };
    }
    start(); return S;
  }

  // ================= one side of a conversation =================
  function line(st, S, to, id, meta) {
    const F = { open: [], data: [], close: [] }, say = (k, v) => { for (const f of [...F[k]]) f(v); };
    const L = { relay: true, open: false, metadata: meta, id, dataChannel: { get bufferedAmount() { return S.waiting; } }, on(k, f) { (F[k] || (F[k] = [])).push(f); return L; }, off(k, f) { F[k] = (F[k] || []).filter((v) => v !== f); }, say,
      send(m) { if (L.open) st.post(S, to, { t: 'd', id, m }); }, close() { if (st.lines.get(id) !== L) return; st.post(S, to, { t: 'x', id }); L.end(); }, end() { if (st.lines.get(id) === L) st.lines.delete(id); if (L.open) { L.open = false; say('close'); } } };
    st.lines.set(id, L); return L;
  }

  // ================= the station of a room =================
  async function open(code, role) {
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('mare-dei-sogni'), iterations: 120000 }, await crypto.subtle.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']), 384)), key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
    const root = 'mds/' + [...bits.slice(32)].map((b) => b.toString(16).padStart(2, '0')).join('') + '/', lines = new Map(), me = rid(); let out = Promise.resolve(), into = Promise.resolve(), over = false, all = [], hear = null, calls = null, wake = [];
    const st = { lines, get ready() { return all.some((s) => s.ready); },
      post(S, to, m) { out = out.then(async () => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(m)))), b = new Uint8Array(12 + c.length); b.set(iv); b.set(c, 12); S.publish(root + to, b); }).catch(() => {}); }, // one after the other: the order of the messages must hold
      // resolves when at least one server answers
      up: (ms) => new Promise((ok, no) => { if (st.ready) return ok(); const t = setTimeout(() => no({ type: 'relay' }), ms); wake.push(() => { clearTimeout(t); ok(); }); }),
      listen(f) { hear = f; }, // the host: f(line) for every guest that calls
      call(meta) { // a guest: rings on every server, answers come back as lines
        calls = { meta, got: [], id: rid() }; const ring = () => all.forEach((S) => S.ready && st.post(S, 'host', { t: 'c', id: calls.id + '@' + all.indexOf(S), from: me, meta })); ring(); calls.timer = setInterval(ring, HELLO); return { on: (f) => { calls.f = f; }, stop: () => clearInterval(calls.timer) }; },
      close() { over = true; if (calls) clearInterval(calls.timer); for (const L of [...lines.values()]) L.close(); out = out.then(() => new Promise((r) => setTimeout(r, 150))).then(() => all.forEach((s) => s.stop())); } };
    function got(S, m) {
      if (!m || typeof m.id !== 'string') return; const L = lines.get(m.id);
      if (m.t === 'c' && hear) { if (L) { st.post(S, m.from, { t: 'o', id: m.id }); return; } if (typeof m.from !== 'string' || lines.size > 12) return; const N = line(st, S, m.from, m.id, m.meta || {}); st.post(S, m.from, { t: 'o', id: m.id }); hear(N); N.open = true; N.say('open'); }
      else if (m.t === 'o' && calls && !L && !calls.got.includes(m.id) && m.id.startsWith(calls.id)) { calls.got.push(m.id); const N = line(st, S, 'host', m.id, calls.meta); N.open = true; if (calls.f) calls.f(N); }
      else if (m.t === 'd' && L && L.open) L.say('data', m.m); else if (m.t === 'x' && L) L.end();
    }
    all = (window.MDS_RELAYS || SERVERS).map((u) => server(u, [root + (role === 'host' ? 'host' : me)], { ready() { wake.splice(0).forEach((f) => f()); }, data(S, topic, b) { into = into.then(async () => { if (over && !lines.size) return; got(S, JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12))))); }).catch(() => {}); } })); return st;
  }
  return { SERVERS, open };
})();

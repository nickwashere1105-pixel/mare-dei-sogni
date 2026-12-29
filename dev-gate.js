// Developer Testing Mode: the lock and the separate save. Loaded before everything else, on both pages.
// Lock: a developer session starts only from a key file (ECDSA P-256). The public half is below; the private half is not in this repository.
// Separate save: while a tab is in a developer session, every 'mds.' entry of the browser's storage is read and written under 'mdsdev:' instead,
// so nothing done there can reach a normal pirate. Online play is refused in such a tab (net.js).
// Without a session this file changes nothing. The page is public: the lock keeps the menu away from players, it cannot stop somebody who rewrites the scripts in their own browser.
'use strict';
window.MDSGATE = (() => {
  const PUBLIC = { kty: 'EC', crv: 'P-256', x: 'uKwjcOmprzNOvs00_f-P7-klMprxSwqhNxmCa3koXgk', y: 'NYbo2d8kgk3kS8vrGn-LnjpYmZuUKLqgJIinSJ5bHMQ' };
  const SESSION = 'mds.dev.proof', KEPT = 'mds.dev.key', PREFIX = 'mdsdev:';
  const SHARED = new Set(['mds.controls.v1', 'mds.shake', 'mds.hints', 'mds.tab', SESSION, KEPT]); // settings of the computer, not progress
  const P = Storage.prototype, raw = { get: P.getItem, set: P.setItem, del: P.removeItem };
  const get = (s, k) => { try { return raw.get.call(window[s], k); } catch (e) { return null; } };

  // decided once, when the page loads: a page never changes which save it writes to
  let proof = null; try { proof = JSON.parse(get('sessionStorage', SESSION)); } catch (e) {}
  const isolated = !!proof;
  let frozen = false; // the test save is being replaced: the page on its way out must not write its own back over it
  if (isolated) {
    const map = (k) => { k = String(k); return k.startsWith('mds.') && !SHARED.has(k) ? PREFIX + k : k; };
    P.getItem = function (k) { return raw.get.call(this, map(k)); };
    P.setItem = function (k, v) { if (frozen && map(k) !== String(k)) return; return raw.set.call(this, map(k), v); };
    P.removeItem = function (k) { return raw.del.call(this, map(k)); };
  }

  const bytes = (s) => new TextEncoder().encode(s), b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))), unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const ALG = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' };
  const verify = async (p) => { try { const key = await crypto.subtle.importKey('jwk', PUBLIC, ALG, false, ['verify']); return !!p && typeof p.n === 'string' && await crypto.subtle.verify(SIG, key, unb64(p.s), bytes('mare-dev:' + p.n)); } catch (e) { return false; } };
  // signs a fresh number with the private key and checks it against the public one
  async function prove(jwk) {
    try {
      const key = await crypto.subtle.importKey('jwk', jwk, ALG, false, ['sign']), n = b64(crypto.getRandomValues(new Uint8Array(18)));
      const p = { n, s: b64(await crypto.subtle.sign(SIG, key, bytes('mare-dev:' + n))) };
      return (await verify(p)) ? p : null;
    } catch (e) { return null; }
  }

  // the two things a developer session may read from, and write to, past the redirect
  const own = () => { const out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(PREFIX)) out.push(k); } } catch (e) {} return out; };
  const normal = (k) => get('localStorage', k);
  // the test pirate starts as a copy of the pirate last played: the normal entries are only read
  function copyNormal() {
    wipe();
    const names = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('mds.') && !SHARED.has(k)) names.push(k); } } catch (e) {}
    for (const k of names) raw.set.call(localStorage, PREFIX + k, normal(k));
  }
  function wipe(keep = []) { for (const k of own()) if (!keep.includes(k.slice(PREFIX.length))) raw.del.call(localStorage, k); }

  const bare = () => location.pathname;
  async function enter(jwk, remember) {
    const p = await prove(jwk); if (!p) return false;
    if (!own().length) copyNormal();
    raw.set.call(sessionStorage, SESSION, JSON.stringify(p));
    if (remember) raw.set.call(localStorage, KEPT, JSON.stringify(jwk)); else raw.del.call(localStorage, KEPT);
    location.href = bare(); return true;
  }
  function leave() { raw.del.call(sessionStorage, SESSION); location.href = bare(); }
  const forget = () => raw.del.call(localStorage, KEPT);

  // game.html?dev=1 asks for the key · ?dev=0 goes back to the normal game
  const asked = new URLSearchParams(location.search).get('dev');
  const ready = isolated ? verify(proof).then((ok) => { if (!ok) leave(); return ok; }) : Promise.resolve(false);
  if (asked === '0' && isolated) leave();
  else if (asked === '1' && !isolated) addEventListener('DOMContentLoaded', async () => {
    let kept = null; try { kept = JSON.parse(get('localStorage', KEPT)); } catch (e) {}
    if (kept && await enter(kept, true)) return;
    askForKey();
  });

  function askForKey() {
    const box = document.createElement('div'); box.id = 'devlock';
    box.style.cssText = 'position:fixed;inset:0;z-index:200;display:grid;place-items:center;background:rgba(20,10,12,.85);font:22px "Jersey 15",monospace;color:#4a2a1c';
    box.innerHTML = '<div style="width:min(520px,92vw);padding:18px 24px;background:#e8d3a0;border:6px solid #6b4e2c;box-shadow:0 0 0 3px #120c06;text-align:center"><h2 style="margin:0 0 8px;font-weight:400;font-size:38px">Developer Testing Mode</h2><p style="margin:0 0 12px">Choose your developer key file.</p><input type="file" accept=".json,application/json" style="font:inherit;max-width:100%"><p style="margin:12px 0"><label><input type="checkbox" checked> Remember the key in this browser</label></p><p class="why" style="margin:0 0 10px;color:#9c2c38;min-height:1em"></p><button type="button" style="font:inherit;cursor:pointer;padding:4px 16px">Back to the game</button></div>';
    for (const e of ['mousedown', 'keydown', 'keyup']) box.addEventListener(e, (ev) => ev.stopPropagation());
    const [file, keep] = box.querySelectorAll('input'), why = box.querySelector('.why');
    file.onchange = async () => { let key = null; try { key = JSON.parse(await file.files[0].text()).key; } catch (e) {} if (!key || !(await enter(key, keep.checked))) { why.textContent = 'That file is not the developer key.'; file.value = ''; } };
    box.querySelector('button').onclick = () => (location.href = bare());
    document.body.appendChild(box);
  }

  const freeze = () => { frozen = true; };
  return { isolated, ready, freeze, leave, forget, copyNormal, wipe, get remembered() { return !!get('localStorage', KEPT); } };
})();
